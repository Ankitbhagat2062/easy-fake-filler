// Test: the three popup styles (full / dot / none), including the dot's colour changes,
// and the extension way of choosing the style (chrome.storage).
const http = require("http");
const fs = require("fs");
const { Filler } = require("../src/fill");
const ai = require("../src/ai");

const settings = {
  provider: "custom", apiKey: "k", model: "m", baseUrl: "http://127.0.0.1:5057/v1", aboutMe: "", longStyle: "short",
  startDelaySec: 0, fieldDelayMs: 0, popupStyle: "full", debugPort: Number(process.env.TEST_PORT || 9444),
};
ai.setSettingsSource(async () => settings);

// A fake AI. Long answers are slow on purpose, so the popup can be watched while it works.
const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const prompt = JSON.parse(body).messages[1].content;
    const isLong = prompt.includes("Write the answer to type into this text box.");
    let content = "A long mock answer.";
    if (!isLong) {
      const fields = JSON.parse(prompt.slice(prompt.indexOf("["), prompt.lastIndexOf("]") + 1));
      content = JSON.stringify(Object.fromEntries(fields.map((f) => [f.id, f.kind === "choice" ? f.options[0] : "x"])));
    }
    setTimeout(() => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }] }));
    }, isLong ? 1500 : 50);
  });
});

const readPopup = (page) =>
  page.evaluate(() => {
    const box = document.getElementById("__easy_fake_filler_toast");
    if (!box) return null;
    const dot = box.querySelector(".eff-dot");
    return { style: box.dataset.style, text: dot ? dot.title : box.textContent, color: dot ? getComputedStyle(dot).backgroundColor : null, label: dot ? dot.textContent : null };
  });

const shot = (page, name) => page.screenshot({ path: "/tmp/popup-" + name + ".png", clip: { x: 500, y: 640, width: 400, height: 260 } }).catch(() => {});
let failures = 0;
const check = (ok, what) => { console.log((ok ? "  ok   " : "  FAIL ") + what); if (!ok) failures++; };

async function run(filler, page, style) {
  settings.popupStyle = style;
  await page.reload();
  const samples = [];
  let shotTaken = false;
  const timer = setInterval(async () => {
    const s = await readPopup(page).catch(() => null);
    samples.push(s);
    if (s && !shotTaken && samples.length === 8) { shotTaken = true; shot(page, style + "-working"); }
  }, 250);
  const result = await filler.aiFill({ strict: false });
  clearInterval(timer);
  await new Promise((r) => setTimeout(r, 900)); // let the 0.5 s colour fade finish
  const last = await readPopup(page);
  await shot(page, style + "-done");
  return { result, samples: samples.filter(Boolean), last };
}

(async () => {
  await new Promise((r) => server.listen(5057, "127.0.0.1", r));
  const filler = new Filler({ getSettings: () => settings });
  const browser = await filler.connect();
  const [page] = await browser.pages();
  await page.setViewport({ width: 900, height: 900 });

  console.log("FULL");
  let r = await run(filler, page, "full");
  check(r.result.report && r.result.report.ok, "fill worked");
  check(r.samples.some((s) => s.style === "full" && /AI is/.test(s.text)), "message box showed progress text");
  check(r.last && r.last.style === "full" && /AI answered \d+ of \d+/.test(r.last.text), "message box ended with the summary: " + (r.last && r.last.text));

  console.log("DOT");
  r = await run(filler, page, "dot");
  const colors = new Set(r.samples.filter((s) => s.style === "dot").map((s) => s.color));
  check(r.result.report && r.result.report.ok, "fill worked");
  check(colors.size >= 3, "dot changed colour while working (" + colors.size + " different colours: " + [...colors].join(" ") + ")");
  check(r.last && r.last.style === "dot" && r.last.color === "rgb(34, 197, 94)", "dot turned green at the end: " + (r.last && r.last.color));
  check(r.last && /AI answered/.test(r.last.text), "dot's hover text holds the summary");
  check(!r.samples.some((s) => s.style === "full"), "no message box appeared");

  console.log("NONE");
  r = await run(filler, page, "none");
  check(r.result.report && r.result.report.ok, "fill worked");
  check(r.samples.length === 0 && !r.last, "nothing was shown on the page");

  console.log("EXTENSION WAY (style read from chrome.storage, no app settings)");
  settings.popupStyle = "full";
  await page.reload();
  const outcome = await page.evaluate(async (common, aiScript) => {
    delete self.__EFF_SETTINGS;
    window.chrome = { storage: { local: { get: async () => ({ popupStyle: "dot" }) } }, runtime: { sendMessage: async (m) => (m.type === "ai-short" ? { ok: true, answers: {} } : { ok: true, text: "x" }) } };
    (0, eval)(common);
    const report = await (0, eval)(aiScript);
    const box = document.getElementById("__easy_fake_filler_toast");
    return { ok: report && report.ok, style: box && box.dataset.style };
  }, fs.readFileSync(__dirname + "/../inject/common.js", "utf8"), fs.readFileSync(__dirname + "/../inject/ai-filler.js", "utf8"));
  check(outcome.ok && outcome.style === "dot", "extension reads popupStyle from chrome.storage -> " + JSON.stringify(outcome));

  console.log(failures ? "\n" + failures + " CHECK(S) FAILED" : "\nALL POPUP CHECKS PASSED");
  filler.disconnect(); server.close(); process.exit(failures ? 1 : 0);
})().catch((e) => { console.error("TEST ERROR", e); process.exit(1); });
