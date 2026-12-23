const fillButton = document.getElementById("fill");
const aiButton = document.getElementById("ai");
const message = document.getElementById("message");

const BLOCKED =
  "Chrome doesn't allow filling this kind of page (like chrome:// pages or the Web Store). Try a normal website.";

function setBusy(busy) {
  fillButton.disabled = busy;
  aiButton.disabled = busy;
}

// Random fake data (works on every frame of the page)
fillButton.addEventListener("click", async () => {
  setBusy(true);
  message.textContent = "Filling...";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      files: ["common.js", "filler.js"],
    });
    const total = results.reduce((sum, r) => sum + (typeof r.result === "number" ? r.result : 0), 0);
    message.textContent =
      total > 0
        ? "Done! Filled " + total + (total === 1 ? " field." : " fields.")
        : "I couldn't find any form fields on this page.";
  } catch (error) {
    message.textContent = BLOCKED;
  } finally {
    setBusy(false);
  }
});

// AI answers
aiButton.addEventListener("click", async () => {
  const { apiKey } = await chrome.storage.local.get({ apiKey: "" });
  if (!apiKey) {
    message.textContent = "First paste your API key in the settings page.";
    chrome.runtime.openOptionsPage();
    return;
  }

  setBusy(true);
  message.textContent = "AI is working... (you can close this popup; progress shows on the page as you chose in the settings)";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["common.js", "ai-filler.js"],
    });
    const report = results[0] && results[0].result;
    if (!report) message.textContent = "Done.";
    else if (!report.ok) message.textContent = report.error;
    else if (report.total === 0) message.textContent = "I couldn't find any form fields on this page.";
    else message.textContent = "AI answered " + report.filled + " of " + report.total + " fields." + (report.problems.length ? " " + report.problems[0] : "");
  } catch (error) {
    message.textContent = BLOCKED;
  } finally {
    setBusy(false);
  }
});

document.getElementById("settings").addEventListener("click", () => chrome.runtime.openOptionsPage());
