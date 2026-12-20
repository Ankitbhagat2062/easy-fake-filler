const $ = (id) => document.getElementById(id);
const TEXT = ["provider", "apiKey", "model", "baseUrl", "aboutMe", "longStyle", "hotkey", "chromePath"];
const NUMBER = ["startDelaySec", "fieldDelayMs", "debugPort"];
const CHECK = ["keepCapsOff", "openChromeOnStart", "autoStart"];
let providers = {};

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
  updateProviderUI();
  updateHotkeyUI();
}

$("provider").addEventListener("change", () => { $("model").value = ""; updateProviderUI(); });
$("hotkey").addEventListener("change", updateHotkeyUI);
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
