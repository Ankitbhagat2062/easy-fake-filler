const $ = (id) => document.getElementById(id);
const TEXT = ["provider", "apiKey", "model", "baseUrl", "aboutMe", "longStyle", "hotkey", "popupStyle", "chromePath"];
const NUMBER = ["startDelaySec", "fieldDelayMs", "debugPort"];
const CHECK = ["keepCapsOff", "openChromeOnStart", "autoStart"];
let providers = {};
let previewTimer = null;
const DOT_COLORS = ["#ef4444", "#3b82f6", "#ec4899", "#f59e0b", "#8b5cf6", "#14b8a6"]; // red, blue, pink, orange, purple, teal

// A live sample of the chosen popup style.
function renderPreview() {
  clearInterval(previewTimer);
  const style = $("popupStyle").value;
  const box = $("previewBox");
  box.replaceChildren();
  if (style === "full") {
    const sample = document.createElement("div");
    sample.className = "sampleBox";
    sample.textContent = "AI is writing long answer 2 of 3...";
    box.appendChild(sample);
    $("popupHelp").textContent = "A message box in the corner of the page tells you what the AI is doing, and how many fields it answered at the end.";
  } else if (style === "dot") {
    const dot = document.createElement("div");
    dot.className = "sampleDot";
    box.appendChild(dot);
    let i = 0;
    const step = () => {
      dot.style.backgroundColor = DOT_COLORS[i++ % DOT_COLORS.length];
      dot.style.transform = i % 2 ? "scale(1.25)" : "scale(1)";
    };
    step();
    previewTimer = setInterval(step, 700);
    $("popupHelp").textContent = "The dot changes colour while the AI works, turns green when done and red with ! if something went wrong. Click it on the page to read the message. Problems also appear as a system notification.";
  } else {
    box.textContent = "(nothing is shown on the page)";
    $("popupHelp").textContent = "Nothing appears on the page. Problems still appear as a system notification.";
  }
}

function applyPlatform(platform) {
  const label = $("autoStartLabel");
  if (platform === "linux") $("autoStartRow").hidden = true; // Linux has no such setting
  label.textContent = platform === "win32" ? "Start this app when Windows starts" : "Start this app when I log in";
  $("chromePath").placeholder =
    platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    : platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : "/usr/bin/google-chrome";
}

function say(text, good) {
  $("status").textContent = text;
  $("status").className = good === undefined ? "" : good ? "ok" : "bad";
}

function updateProviderUI() {
  const info = providers[$("provider").value] || {};
  $("keyLink").hidden = !info.keyUrl;
  $("baseUrlRow").hidden = $("provider").value !== "custom";
  $("model").placeholder = info.model || "model name";
}

function updateHotkeyUI() {
  $("capsRow").hidden = $("hotkey").value !== "CapsLock";
}

function collect() {
  const out = {};
  for (const id of TEXT) out[id] = $(id).value.trim();
  for (const id of NUMBER) out[id] = Number($(id).value);
  for (const id of CHECK) out[id] = $(id).checked;
  return out;
}

async function load() {
  const data = await window.eff.load();
  providers = data.providers;
  for (const [id, info] of Object.entries(providers)) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = info.label;
    $("provider").appendChild(option);
  }
  for (const key of data.hotkeys) {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = key;
    $("hotkey").appendChild(option);
  }
  for (const id of [...TEXT, ...NUMBER]) $(id).value = data.settings[id];
  for (const id of CHECK) $(id).checked = !!data.settings[id];
  $("hotkeyWarn").hidden = data.hotkeyAvailable;
  $("browserFound").textContent = data.browserFound ? "Found: " + data.browserFound : "No Chrome or Edge found yet. Browse to it here.";
  applyPlatform(data.platform);
  updateProviderUI();
  updateHotkeyUI();
  renderPreview();
}

$("provider").addEventListener("change", () => { $("model").value = ""; updateProviderUI(); });
$("hotkey").addEventListener("change", updateHotkeyUI);
$("popupStyle").addEventListener("change", renderPreview);
$("keyLink").addEventListener("click", () => window.eff.openKeyPage($("provider").value));

$("toggleKey").addEventListener("click", () => {
  const hidden = $("apiKey").type === "password";
  $("apiKey").type = hidden ? "text" : "password";
  $("toggleKey").textContent = hidden ? "Hide" : "Show";
});

$("pickBrowser").addEventListener("click", async () => {
  const file = await window.eff.pickBrowser();
  if (file) $("chromePath").value = file;
});

$("save").addEventListener("click", async () => {
  await window.eff.save(collect());
  say("Saved.", true);
});

$("test").addEventListener("click", async () => {
  say("Testing...");
  $("test").disabled = true;
  const reply = await window.eff.test(collect());
  $("test").disabled = false;
  if (reply && reply.ok) say("It works! The AI answered: " + reply.text + " (model: " + reply.model + ")", true);
  else say((reply && reply.error) || "Something went wrong.", false);
});

$("loadModels").addEventListener("click", async () => {
  say("Loading models...");
  const reply = await window.eff.models({ provider: $("provider").value, apiKey: $("apiKey").value.trim(), baseUrl: $("baseUrl").value.trim() });
  if (!reply || !reply.ok) return say((reply && reply.error) || "Could not load models.", false);
  $("modelList").replaceChildren(...reply.models.map((id) => Object.assign(document.createElement("option"), { value: id })));
  say("Found " + reply.models.length + " models. Click the Model box and pick one.", true);
});

load();
