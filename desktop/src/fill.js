// The "hands" of the app. It connects to your browser, finds the page you are looking at,
// puts the page scripts into it, and lets those scripts ask the AI (through ai.js).
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const puppeteer = require("puppeteer-core");
const ai = require("./ai");

const readScript = (name) => fs.readFileSync(path.join(__dirname, "..", "inject", name), "utf8");

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Filler {
  // getSettings: () => current settings object.  say: (text) => show a message outside the page.
  constructor({ getSettings, say }) {
    this.getSettings = getSettings;
    this.say = say || (() => {});
    this.browser = null;
    this.bound = new WeakSet();
    this.bindingName = "__eff_" + crypto.randomBytes(6).toString("hex");
    this.busy = false;
    this.token = null; // a one-time pass, valid only while a fill is running
    this.scripts = {
      common: readScript("common.js") + "\n;void 0;",
      ai: readScript("ai-filler.js"),
      random: readScript("filler.js"),
    };
  }

  async connect() {
    if (this.browser && this.browser.connected) return this.browser;
    const port = this.getSettings().debugPort;
    try {
      this.browser = await puppeteer.connect({
        browserURL: "http://127.0.0.1:" + port,
        defaultViewport: null,
        protocolTimeout: 10 * 60 * 1000, // long answers can take a while
      });
    } catch (error) {
      this.browser = null;
      return null;
    }
    this.bound = new WeakSet();
    this.browser.on("disconnected", () => { this.browser = null; });
    return this.browser;
  }

  // Which tab is the person looking at?
  // strict = only a tab whose window has the keyboard focus (used for the hotkey).
  async pickPage(browser, strict) {
    const pages = (await browser.pages()).filter((p) => /^(https?|file|about):/.test(p.url()));
    const states = await Promise.all(
      pages.map((page) =>
        withTimeout(page.evaluate(() => ({ visible: document.visibilityState === "visible", focus: document.hasFocus() })), 1500)
          .then((s) => ({ page, ...s }))
          .catch(() => ({ page, visible: false, focus: false }))
      )
    );
    const focused = states.find((s) => s.focus);
    if (focused) return focused.page;
    if (strict) return null;
    const visible = states.find((s) => s.visible);
    return visible ? visible.page : null;
  }

  async bind(page) {
    if (this.bound.has(page)) return;
    await page.exposeFunction(this.bindingName, async (json) => {
      let reply;
      try {
        const payload = JSON.parse(json);
        const type = payload && payload.m && payload.m.type;
        // Only the fill script of the fill that is running right now may ask, and only for answers.
        if (!this.token || payload.t !== this.token || (type !== "ai-short" && type !== "ai-long")) {
          throw new Error("Not allowed.");
        }
        reply = await ai.handle(payload.m);
      } catch (error) {
        reply = { ok: false, error: (error && error.message) || String(error) };
      }
      return JSON.stringify(reply);
    });
    this.bound.add(page);
  }

  async toast(page, text) {
    await page
      .evaluate((message) => {
        let box = document.getElementById("__easy_fake_filler_toast");
        if (!box) {
          box = document.createElement("div");
          box.id = "__easy_fake_filler_toast";
          box.style.cssText =
            "position:fixed;z-index:2147483647;right:16px;bottom:16px;max-width:320px;padding:10px 14px;" +
            "background:#2d2250;color:#fff;font:14px system-ui,sans-serif;border-radius:10px;" +
            "box-shadow:0 4px 14px rgba(0,0,0,.3);line-height:1.35;";
          document.documentElement.appendChild(box);
        }
        box.textContent = message;
        clearTimeout(box.__timer);
        box.__timer = setTimeout(() => box.remove(), 8000);
      }, text)
      .catch(() => {});
  }

  shim(settings, token) {
    const name = JSON.stringify(this.bindingName);
    return `(() => {
      const send = (msg) => window[${name}](JSON.stringify({ t: ${JSON.stringify(token)}, m: msg })).then((r) => JSON.parse(r));
      const c = (window.chrome = window.chrome || {});
      try { const rt = c.runtime || {}; rt.sendMessage = send; c.runtime = rt; } catch (e) {}
      if (!c.runtime || c.runtime.sendMessage !== send) {
        try { Object.defineProperty(c, "runtime", { value: { sendMessage: send }, configurable: true }); } catch (e) {}
      }
      window.__EFF_SETTINGS = ${JSON.stringify({ fieldDelayMs: settings.fieldDelayMs })};
    })(); void 0;`;
  }

  // Returns { handled, report?, message? }.  handled=false means "you were not in the browser, ignore me".
  async aiFill({ strict = true, onClaimed } = {}) {
    if (this.busy) return { handled: true, message: "Still working on the last fill. One moment." };
    const browser = await this.connect();
    if (!browser) return strict ? { handled: false } : { handled: true, message: "The browser is not open. Right-click the tray icon and choose Open browser." };
    const page = await this.pickPage(browser, strict);
    if (!page) return strict ? { handled: false } : { handled: true, message: "I could not find a web page to fill." };
    if (onClaimed) onClaimed(); // tells the hotkey code "this key press is mine, the filling has begun"

    const s = this.getSettings();
    this.busy = true;
    try {
      if (!s.apiKey) {
        await this.toast(page, "Easy Fake Filler: no API key yet. Right-click the tray icon, open Settings and paste your key.");
        return { handled: true, message: "No API key yet. Open Settings and paste your key." };
      }
      if (s.startDelaySec > 0) {
        await this.toast(page, "Easy Fake Filler: starting in " + s.startDelaySec + " s...");
        await sleep(s.startDelaySec * 1000);
      }
      await this.bind(page);
      this.token = crypto.randomBytes(16).toString("hex");
      await page.evaluate(this.shim(s, this.token));
      await page.evaluate(this.scripts.common);
      const report = await page.evaluate(this.scripts.ai); // the page script shows its own progress box
      return { handled: true, report };
    } catch (error) {
      let message = (error && error.message) || String(error);
      if (/context was destroyed|navigat/i.test(message)) message = "The page changed while I was working. Press the key again.";
      await this.toast(page, "Easy Fake Filler: " + message);
      return { handled: true, message };
    } finally {
      this.busy = false;
      this.token = null; // the pass stops working the moment the fill ends
      await page.evaluate(() => { try { delete window.chrome.runtime.sendMessage; } catch (e) { /* ignore */ } }).catch(() => {});
    }
  }

  async randomFill() {
    const browser = await this.connect();
    if (!browser) return { handled: true, message: "The browser is not open. Right-click the tray icon and choose Open browser." };
    const page = await this.pickPage(browser, false);
    if (!page) return { handled: true, message: "I could not find a web page to fill." };
    let total = 0;
    for (const frame of page.frames()) {
      try {
        await frame.evaluate(this.scripts.common);
        const n = await frame.evaluate(this.scripts.random);
        if (typeof n === "number") total += n;
      } catch (e) { /* some frames can't be filled */ }
    }
    await this.toast(page, total ? "Easy Fake Filler: filled " + total + " fields with random data." : "Easy Fake Filler: I couldn't find any form fields.");
    return { handled: true, report: { ok: true, filled: total, total } };
  }

  disconnect() {
    try { if (this.browser) this.browser.disconnect(); } catch (e) { /* ignore */ }
    this.browser = null;
  }
}

module.exports = { Filler };
