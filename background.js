// The "brain" of the extension. It runs in the background and:
//  1. listens for the keyboard shortcuts,
//  2. talks to the AI company (the page itself never sees your API key).

importScripts("providers.js");

/* ====================== keyboard shortcuts ====================== */

async function runOnActiveTab(files, allFrames) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames }, files });
  } catch (error) {
    // Some pages (like chrome:// pages) can't be filled. Nothing to do.
    console.warn("Easy Fake Filler could not run on this page:", error);
  }
}

chrome.commands.onCommand.addListener((command) => {
  if (command === "fill-page") runOnActiveTab(["common.js", "filler.js"], true);
  if (command === "ai-fill-page") runOnActiveTab(["common.js", "ai-filler.js"], false);
});

/* ====================== settings ====================== */

async function getSettings() {
  const saved = await chrome.storage.local.get({
    provider: "gemini",
    apiKey: "",
    model: "",
    baseUrl: "",
    aboutMe: "",
    longStyle: "detailed",
  });
  const provider = PROVIDERS[saved.provider] || PROVIDERS.gemini;
  return {
    ...saved,
    label: provider.label.replace(/ \(.*\)$/, ""),
    kind: provider.kind,
    model: saved.model || provider.model,
    baseUrl: (saved.baseUrl || provider.baseUrl || "").replace(/\/+$/, ""),
  };
}

/* ====================== talking to the AI ====================== */

class AIError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function friendlyHttpError(s, status, message) {
  const text = String(message || "").slice(0, 200);
  if (status === 401 || status === 403 || /api key not valid|invalid api key|incorrect api key/i.test(text)) {
    return new AIError("BAD_KEY", s.label + " did not accept the API key or model (" + status + "). Check them in the settings. " + text);
  }
  if (status === 404) {
    return new AIError("BAD_MODEL", 'Model "' + s.model + '" was not found. Open the settings and click "Load models" to pick one that works.');
  }
  if (status === 429) {
    return new AIError("LIMIT", "The free limit is used up for now. Wait a minute (or until tomorrow if it is the daily limit) and try again.");
  }
  return new AIError("HTTP_" + status, s.label + " error " + status + ": " + text);
}

// How many seconds does the server say we should wait?
function retrySecondsFrom(data, response) {
  const header = response.headers && response.headers.get && response.headers.get("retry-after");
  if (header && !isNaN(Number(header))) return Number(header);
  try {
    const details = (data && data.error && data.error.details) || [];
    for (const d of details) {
      const m = /^([\d.]+)s$/.exec(String(d.retryDelay || ""));
      if (m) return Number(m[1]);
    }
    const m2 = /retry in ([\d.]+)\s*s/i.exec(String((data && data.error && data.error.message) || ""));
    if (m2) return Number(m2[1]);
  } catch (e) { /* ignore */ }
  return undefined;
}

async function callGemini(s, { system, prompt, json, maxTokens }) {
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(s.model) + ":generateContent";
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { maxOutputTokens: maxTokens },
  };
  if (json) body.generationConfig.responseMimeType = "application/json";

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": s.apiKey },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { ok: false, status: response.status, message: data.error && data.error.message, retry: retrySecondsFrom(data, response) };
  }
  const candidate = (data.candidates && data.candidates[0]) || {};
  const parts = (candidate.content && candidate.content.parts) || [];
  const text = parts.filter((p) => !p.thought).map((p) => p.text || "").join("");
  if (!text.trim()) {
    const why = candidate.finishReason || (data.promptFeedback && data.promptFeedback.blockReason) || "empty reply";
    return { ok: false, status: 0, message: "The AI sent back nothing (" + why + ")." };
  }
  return { ok: true, text, truncated: candidate.finishReason === "MAX_TOKENS" };
}

async function callOpenAIStyle(s, { system, prompt, json, maxTokens }) {
  const response = await fetch(s.baseUrl + "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.apiKey },
    body: JSON.stringify({
      model: s.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      max_tokens: maxTokens,
      temperature: json ? 0.2 : 0.6,
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.error && (data.error.message || data.error);
    return { ok: false, status: response.status, message: typeof message === "string" ? message : JSON.stringify(message || ""), retry: retrySecondsFrom(data, response) };
  }
  const choice = (data.choices && data.choices[0]) || {};
  const text = (choice.message && choice.message.content) || "";
  if (!String(text).trim()) return { ok: false, status: 0, message: "The AI sent back nothing." };
  return { ok: true, text: String(text), truncated: choice.finish_reason === "length" };
}

// Sends one request. If the free limit says "slow down", wait a little and retry.
async function callModel(request) {
  const s = await getSettings();
  if (!s.apiKey) throw new AIError("NO_KEY", "No API key yet. Click the extension, press AI settings and paste your key.");
  if (!s.model) throw new AIError("BAD_MODEL", 'No model chosen. Open the settings and click "Load models".');
  if (s.kind === "openai" && !s.baseUrl) throw new AIError("NO_URL", "No web address (base URL) set in the settings.");

  const maxTokens = s.kind === "gemini" ? 8192 : 4096;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let result;
    try {
      const send = s.kind === "gemini" ? callGemini : callOpenAIStyle;
      result = await send(s, { ...request, maxTokens });
    } catch (error) {
      throw new AIError("NETWORK", "Could not reach the AI service. Check your internet connection.");
    }
    if (result.ok) return result;

    const canRetry = (result.status === 429 || result.status === 500 || result.status === 503) && attempt < 3;
    const wait = result.retry !== undefined ? result.retry : result.status === 429 ? 10 : 4 * attempt;
    if (canRetry && wait <= 60) {
      await sleep((Math.ceil(wait) + 1) * 1000);
      continue;
    }
    throw friendlyHttpError(s, result.status, result.message);
  }
}

/* ====================== what we ask the AI ====================== */

const SYSTEM_PROMPT =
  "You fill in web forms for the user. For every field give the best, correct answer. " +
  "Knowledge or quiz questions get the correct answer. " +
  "Personal details (name, email, phone, address, ...) come from the user's 'About me' notes; " +
  "if the notes do not cover something, invent realistic fake data. " +
  "The page title and any placeholder text are only background and may be unrelated or left over from another question: " +
  "never take the topic of an answer from them. Answer exactly what the question text asks. " +
  "When one question has several answer boxes (for example a) name b) degree c) job), give each box ONLY the part " +
  "that its own label is for, and never repeat one box's answer in another box. " +
  "Reply with only what was asked for: no explanations, no extra commentary.";

const LENGTH_STYLES = {
  short: "Keep it brief: 2 to 3 sentences.",
  medium: "Write one solid paragraph of about 100 words.",
  detailed:
    "Write a thorough, well-organised answer of several paragraphs (roughly 300 to 600 words) when the question deserves it; if it is a small question, a shorter answer is fine.",
};

function buildShortPrompt(s, msg) {
  return [
    "Page title (background only): " + (msg.pageTitle || "(none)"),
    "About me: " + (s.aboutMe || "(none given)"),
    "",
    ...(msg.groups && Object.keys(msg.groups).length
      ? [
          "",
          'Text printed on the page above the fields. A field with a "group" number belongs to the text with that number; several fields can share one group:',
          JSON.stringify(msg.groups, null, 1),
          'Fields of one group answer DIFFERENT parts of that text: give each field only the part its own question/label is for.',
        ]
      : []),
    "",
    "Fill in these form fields. Fields (JSON):",
    JSON.stringify(msg.fields, null, 1),
    "",
    "Reply with ONLY a JSON object (no markdown, no explanation) that maps each field id to its answer:",
    '- kind "text": a string that fits the field (follow "format" and "maxLength" if given).',
    '- kind "choice": the exact text of the option to pick; if "multiple" is true, an array of exact option texts.',
    '- kind "yesno": true or false (answer true for terms / consent boxes that are needed to submit).',
  ].join("\n");
}

function buildLongPrompt(s, msg) {
  const lines = [
    "Page title (background only): " + (msg.pageTitle || "(none)"),
    "About me: " + (s.aboutMe || "(none given)"),
    "",
  ];
  if (msg.stem) lines.push("Question text printed on the page above this box: " + JSON.stringify(msg.stem));
  if (msg.boxes && msg.boxes.length > 1) {
    lines.push("That question has " + msg.boxes.length + " answer boxes:");
    msg.boxes.forEach((label, i) => lines.push("  box " + (i + 1) + ": " + JSON.stringify(label)));
    lines.push(
      "You are writing box " + msg.boxNumber + " (" + JSON.stringify(msg.question) + "). " +
        "Write ONLY the part of the question that this box is for. Do not answer the other boxes' parts here."
    );
  } else {
    lines.push("Label of this box: " + msg.question);
  }
  if (msg.placeholder) lines.push("Placeholder (only a format hint from the page author; it may be generic or unrelated, so never take your topic from it): " + msg.placeholder);
  lines.push("", "Write the answer to type into this text box.", LENGTH_STYLES[s.longStyle] || LENGTH_STYLES.detailed);
  if (msg.maxLength > 0) lines.push("Hard limit: at most " + msg.maxLength + " characters in total.");
  lines.push(
    'Rules: plain text only (no markdown, no headings), no introduction such as "Sure" or "Here is", ' +
      "and no quotation marks around the whole answer. If the question itself asks for a particular length or format, follow that instead."
  );
  return lines.join("\n");
}

function parseJsonObject(text) {
  const clean = String(text).replace(/```(?:json)?/gi, "").trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start < 0 || end <= start) throw new AIError("BAD_REPLY", "The AI did not send a usable answer. Please try again.");
  try {
    return JSON.parse(clean.slice(start, end + 1));
  } catch (e) {
    throw new AIError("BAD_REPLY", "The AI's answer was cut off or garbled. Please try again.");
  }
}

/* ====================== listing models ====================== */

async function listModels({ provider, apiKey, baseUrl }) {
  const info = PROVIDERS[provider] || PROVIDERS.gemini;
  if (!apiKey) throw new AIError("NO_KEY", "Paste your API key first.");

  if (info.kind === "gemini") {
    const ids = [];
    let pageToken = "";
    for (let page = 0; page < 4; page++) {
      const url = "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200" + (pageToken ? "&pageToken=" + encodeURIComponent(pageToken) : "");
      const response = await fetch(url, { headers: { "x-goog-api-key": apiKey } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw friendlyHttpError({ label: "Gemini", model: "" }, response.status, data.error && data.error.message);
      for (const m of data.models || []) {
        const id = String(m.name || "").replace(/^models\//, "");
        const canWrite = (m.supportedGenerationMethods || []).includes("generateContent");
        if (canWrite && /^gemini/.test(id) && !/tts|image|live|embedding|transcribe|omni|banana|computer-use|robotics|native-audio/.test(id)) ids.push(id);
      }
      pageToken = data.nextPageToken || "";
      if (!pageToken) break;
    }
    return ids.sort();
  }

  const base = String(baseUrl || info.baseUrl || "").replace(/\/+$/, "");
  if (!base) throw new AIError("NO_URL", "Type the web address (base URL) first.");
  const response = await fetch(base + "/models", { headers: { Authorization: "Bearer " + apiKey } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw friendlyHttpError({ label: info.label, model: "" }, response.status, data.error && (data.error.message || data.error));
  const ids = (data.data || []).map((m) => m.id).filter(Boolean);
  // Put free models (OpenRouter marks them with ":free") first.
  return ids.sort((a, b) => Number(/:free$/.test(b)) - Number(/:free$/.test(a)) || a.localeCompare(b));
}

/* ====================== messages from the page script and settings page ====================== */

const HANDLERS = {
  async "ai-short"(msg) {
    const s = await getSettings();
    const result = await callModel({ system: SYSTEM_PROMPT, prompt: buildShortPrompt(s, msg), json: true });
    return { ok: true, answers: parseJsonObject(result.text) };
  },
  async "ai-long"(msg) {
    const s = await getSettings();
    const result = await callModel({ system: SYSTEM_PROMPT, prompt: buildLongPrompt(s, msg), json: false });
    return { ok: true, text: result.text, truncated: !!result.truncated };
  },
  async "ai-test"() {
    const s = await getSettings();
    const result = await callModel({ system: "Reply with exactly one word.", prompt: "Say OK.", json: false });
    return { ok: true, text: result.text.trim().slice(0, 40), model: s.model };
  },
  async "ai-models"(msg) {
    return { ok: true, models: await listModels(msg) };
  },
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const handler = msg && HANDLERS[msg.type];
  if (!handler) return false;
  handler(msg).then(sendResponse, (error) =>
    sendResponse({ ok: false, error: (error && error.message) || String(error), code: error && error.code })
  );
  return true; // tells Chrome we will answer a little later
});
