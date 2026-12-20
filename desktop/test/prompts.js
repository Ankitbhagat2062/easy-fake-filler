// Test: what does the AI actually receive for each box? (prints the real prompts)
const http = require("http");
const { Filler } = require("../src/fill");
const ai = require("../src/ai");
const settings = { provider: "custom", apiKey: "k", model: "m", baseUrl: "http://127.0.0.1:5056/v1", aboutMe: "I am Sam Rai, 24, BCA student", longStyle: "short", startDelaySec: 0, fieldDelayMs: 0, debugPort: 9444 };
ai.setSettingsSource(async () => settings);
const seen = [];
const server = http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c));
  req.on("end", () => {
    const d = JSON.parse(body); const prompt = d.messages[1].content; seen.push(prompt);
    let content = "mock long answer";
    if (!prompt.includes("Write the answer to type into this text box.")) {
      const fields = JSON.parse(prompt.slice(prompt.indexOf("["), prompt.lastIndexOf("]") + 1));
      content = JSON.stringify(Object.fromEntries(fields.map((f) => [f.id, f.kind === "choice" ? f.options[0] : "x"])));
    }
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }] }));
  });
});
(async () => {
  await new Promise((r) => server.listen(5056, "127.0.0.1", r));
  const filler = new Filler({ getSettings: () => settings });
  const r = await filler.aiFill({ strict: false });
  console.log("REPORT", JSON.stringify(r.report));
  seen.forEach((p, i) => console.log("\n=================== REQUEST " + (i + 1) + " ===================\n" + p));
  filler.disconnect(); server.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
