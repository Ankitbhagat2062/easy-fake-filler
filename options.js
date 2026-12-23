const $ = (id) => document.getElementById(id);
const DEFAULTS = { provider: "gemini", apiKey: "", model: "", baseUrl: "", aboutMe: "", longStyle: "detailed", popupStyle: "full" };

function say(text, good) {
  $("status").textContent = text;
  $("status").className = good === undefined ? "" : good ? "ok" : "bad";
}

function updateProviderUI() {
  const info = PROVIDERS[$("provider").value];
  $("keyLink").hidden = !info.keyUrl;
  $("keyLink").href = info.keyUrl || "#";
  $("baseUrlRow").hidden = $("provider").value !== "custom";
  $("model").placeholder = info.model || "model name";
}

async function load() {
  for (const [id, info] of Object.entries(PROVIDERS)) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = info.label;
    $("provider").appendChild(option);
  }
  const saved = await chrome.storage.local.get(DEFAULTS);
  for (const key of Object.keys(DEFAULTS)) $(key).value = saved[key];
  updateProviderUI();
}

// For "Other" services Chrome needs your OK to talk to that website.
async function askPermissionIfNeeded() {
  if ($("provider").value !== "custom") return true;
  let origin;
  try {
    origin = new URL($("baseUrl").value.trim()).origin + "/*";
  } catch (e) {
    say("Please type a full web address, like https://api.example.com/v1", false);
    return false;
  }
  const granted = await chrome.permissions.request({ origins: [origin] });
  if (!granted) say("Chrome needs your permission to talk to that address.", false);
  return granted;
}

async function save() {
  if (!(await askPermissionIfNeeded())) return false;
  await chrome.storage.local.set({
    provider: $("provider").value,
    apiKey: $("apiKey").value.trim(),
    model: $("model").value.trim(),
    baseUrl: $("baseUrl").value.trim(),
    aboutMe: $("aboutMe").value.trim(),
    longStyle: $("longStyle").value,
    popupStyle: $("popupStyle").value,
  });
  return true;
}

$("provider").addEventListener("change", () => {
  $("model").value = "";
  updateProviderUI();
});

$("toggleKey").addEventListener("click", () => {
  const hidden = $("apiKey").type === "password";
  $("apiKey").type = hidden ? "text" : "password";
  $("toggleKey").textContent = hidden ? "Hide" : "Show";
});

$("save").addEventListener("click", async () => {
  if (await save()) say("Saved.", true);
});

$("test").addEventListener("click", async () => {
  if (!(await save())) return;
  say("Testing...");
  const reply = await chrome.runtime.sendMessage({ type: "ai-test" });
  if (reply && reply.ok) say("It works! The AI answered: " + reply.text + " (model: " + reply.model + ")", true);
  else say((reply && reply.error) || "Something went wrong.", false);
});

$("loadModels").addEventListener("click", async () => {
  if (!(await askPermissionIfNeeded())) return;
  say("Loading models...");
  const reply = await chrome.runtime.sendMessage({
    type: "ai-models",
    provider: $("provider").value,
    apiKey: $("apiKey").value.trim(),
    baseUrl: $("baseUrl").value.trim(),
  });
  if (!reply || !reply.ok) return say((reply && reply.error) || "Could not load models.", false);
  $("modelList").replaceChildren(
    ...reply.models.map((id) => {
      const option = document.createElement("option");
      option.value = id;
      return option;
    })
  );
  say("Found " + reply.models.length + " models. Click the Model box and pick one.", true);
});

load();
