// Test: fake AI server + remote-controlled browser -> does the whole fill pipeline work?
const http = require("http");
const { Filler } = require("../src/fill");
const ai = require("../src/ai");

const settings = {
  provider: "custom", apiKey: "test-key", model: "mock-model", baseUrl: "http://127.0.0.1:5055/v1",
  aboutMe: "I am Sam Rai", longStyle: "short", startDelaySec: 0, fieldDelayMs: Number(process.env.FIELD_DELAY || 0),
  debugPort: Number(process.env.TEST_PORT || 9444),
};
ai.setSettingsSource(async () => settings);

let calls = [];
const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const data = JSON.parse(body);
    const prompt = data.messages[1].content;
    const isLong = prompt.includes("Write the answer to type into this text box."); calls.push(isLong ? "long" : "short");
    let content;
    if (isLong) {
      content = "This is a long mock answer written by the fake AI.";
    } else {
      const fields = JSON.parse(prompt.slice(prompt.indexOf("["), prompt.lastIndexOf("]") + 1));
      const out = {};
      for (const f of fields) {
        if (f.kind === "choice") {
          const want = /capital/i.test(f.question) ? "Paris" : /planet/i.test(f.question) ? "Mercury" : null;
          const pick = want ? f.options.find((o) => o.includes(want)) : f.options[0];
          out[f.id] = f.multiple ? [pick] : pick;
        } else if (f.kind === "yesno") out[f.id] = true;
        else if (f.type === "email") out[f.id] = "sam@example.com";
        else if (f.type === "number") out[f.id] = "25";
        else if (f.type === "date") out[f.id] = "2001-05-17";
        else out[f.id] = "Mock " + (f.question || "").slice(0, 12);
      }
      content = JSON.stringify(out);
    }
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }] }));
  });
});

(async () => {
  await new Promise((r) => server.listen(5055, "127.0.0.1", r));
  const filler = new Filler({ getSettings: () => settings, say: (t) => console.log("SAY:", t) });
  const t0 = Date.now();
  const result = await filler.aiFill({ strict: process.env.STRICT === "1" });
  console.log("result:", JSON.stringify(result), "ms:", Date.now() - t0, "ai calls:", calls.join(","));
  const browser = await filler.connect();
  const [page] = await browser.pages();
  const values = await page.evaluate(() => {
    const out = {};
    for (const el of document.querySelectorAll("input, select, textarea")) {
      const k = el.name || el.id;
      if (el.type === "radio" || el.type === "checkbox") { if (el.checked) (out[k] = out[k] || []).push(el.value || el.id); }
      else if (el.type !== "submit" && el.type !== "button") out[k] = el.value;
    }
    return out;
  });
  console.log(JSON.stringify(values, null, 1));
  const toast = await page.evaluate(() => (document.getElementById("__easy_fake_filler_toast") || {}).textContent);
  console.log("toast:", toast);
  const probe = await page.evaluate(async () => {
    const name = Object.keys(window).find((k) => k.startsWith("__eff_"));
    const out = { helperRemoved: !(window.chrome && window.chrome.runtime && window.chrome.runtime.sendMessage) };
    if (name) out.badPass = JSON.parse(await window[name](JSON.stringify({ t: "guess", m: { type: "ai-short", fields: [] } })));
    return out;
  });
  console.log("security probe:", JSON.stringify(probe));
  const rnd = await filler.randomFill();
  console.log("random fill:", JSON.stringify(rnd));
  filler.disconnect();
  server.close();
  process.exit(0);
})().catch((e) => { console.error("TEST FAILED", e); process.exit(1); });
