// Easy Fake Filler - AI mode
// 1. Reads the questions on the page.  2. Asks the AI (through background.js).
// 3. Types the answers in.  The last line gives back a small report.

(async function () {
  "use strict";

  const { isVisible, isVisibleOrHasVisibleLabel, normalize, notify, setValue, SKIP_TYPES } = self.EFF;

  // DESKTOP APP ADDITION: the app can ask for a small pause between fields,
  // so the page fills in slowly like a person would (Settings > "Pause between fields").
  const fieldDelay = Math.max(0, Number((self.__EFF_SETTINGS && self.__EFF_SETTINGS.fieldDelayMs) || 0));
  async function pause(el) {
    if (!fieldDelay) return;
    try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { /* ignore */ }
    await new Promise((resolve) => setTimeout(resolve, fieldDelay));
  }

  const CONTROL_SELECTOR =
    "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]), select, textarea";

  /* ================= a little message box in the page corner ================= */

  function showToast(text, keepOpen) {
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
    box.textContent = text;
    clearTimeout(box.__timer);
    if (!keepOpen) box.__timer = setTimeout(() => box.remove(), 8000);
  }

  /* ================= reading the text around a field ================= */

  // Words you can really see inside a box (skips scripts, dropdown lists, hidden stuff).
  function visibleText(root, limit) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest("script,style,noscript,select,textarea,option,svg")) return NodeFilter.FILTER_REJECT;
        return normalize(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    let text = "";
    while (text.length < limit && walker.nextNode()) {
      if (!walker.currentNode.parentElement.getClientRects().length) continue;
      text += " " + normalize(walker.currentNode.nodeValue);
    }
    return normalize(text);
  }

  // The label(s) a field was given with <label>, aria-label, etc.
  function explicitLabel(el) {
    const parts = [];
    for (const label of el.labels || []) parts.push(normalize(label.textContent));
    const labelledBy = el.getAttribute("aria-labelledby");
    if (labelledBy) {
      for (const id of labelledBy.split(/\s+/)) {
        const node = document.getElementById(id);
        if (node) parts.push(normalize(node.textContent));
      }
    }
    if (el.getAttribute("aria-label")) parts.push(normalize(el.getAttribute("aria-label")));
    return parts.filter(Boolean).join(" ");
  }

  // The words describing one field (or one group of radio buttons): look for the
  // smallest wrapper that holds just these controls and has some words in it.
  function contextText(controls, removeTexts) {
    let exact = null;
    let node = controls[0].parentElement;
    for (let level = 0; node && node !== document.body && level < 6; level++, node = node.parentElement) {
      const count = node.querySelectorAll(CONTROL_SELECTOR).length;
      if (count > controls.length) break;
      if (count < controls.length || !controls.every((c) => node.contains(c))) continue;
      exact = exact || node;
      let text = visibleText(node, 800);
      for (const piece of removeTexts || []) if (piece) text = text.replace(piece, "");
      text = normalize(text);
      if (text.length >= 3) return text.slice(0, 400);
    }
    // Nothing inside the wrapper? Maybe the question is a heading/label just before it.
    if (exact) {
      for (let sib = exact.previousElementSibling; sib; sib = sib.previousElementSibling) {
        if (sib.querySelector(CONTROL_SELECTOR)) break;
        const text = visibleText(sib, 300);
        if (text.length >= 3) return text.slice(0, 300);
      }
    }
    return "";
  }

  function fieldQuestion(el) {
    const label = explicitLabel(el);
    const context = contextText([el], []);
    if (context && (!label || context.toLowerCase().includes(label.toLowerCase()))) return context;
    if (context) return label + " - " + context;
    return label || el.placeholder || el.name || el.id || "";
  }

  // The text beside one radio button / checkbox.
  function optionLabel(el) {
    const own = explicitLabel(el);
    if (own) return own;
    const wrapping = el.closest("label");
    if (wrapping && normalize(wrapping.textContent)) return normalize(wrapping.textContent);
    let next = el.nextSibling;
    while (next && next.nodeType === 3 && !normalize(next.nodeValue)) next = next.nextSibling;
    if (next && normalize(next.textContent)) return normalize(next.textContent).slice(0, 200);
    return normalize(el.value);
  }

  // The question text printed ABOVE a field, outside its own label/wrapper. Example:
  //   "1. Write about your education.  a) name, age  b) degree  c) job experience"
  // followed by several boxes. Looks at the blocks just before the field (stopping at the
  // previous field) and, if none, at the blocks before its wrapper.
  // Returns { text, hitControl }: hitControl = "the previous thing above me is another field".
  function stemAbove(el) {
    const own = new Set(el.labels ? Array.from(el.labels) : []);
    let unit = el;
    for (let i = 0; i < 6; i++) {
      const parent = unit.parentElement;
      if (!parent || parent === document.body || parent.querySelectorAll(CONTROL_SELECTOR).length > 1) break;
      unit = parent;
    }
    const parts = [];
    let total = 0;
    let hitControl = false;
    let node = unit;
    for (let level = 0; node && node !== document.body && level < 4; level++, node = node.parentElement) {
      for (let sib = node.previousElementSibling; sib; sib = sib.previousElementSibling) {
        if (own.has(sib) || sib.contains(el)) continue;
        if (sib.matches("script,style,noscript,nav,footer,aside")) continue;
        if (sib.matches(CONTROL_SELECTOR) || sib.querySelector(CONTROL_SELECTOR)) { hitControl = true; break; }
        if (sib.tagName === "LABEL" && sib.control) { hitControl = true; break; }
        const text = visibleText(sib, 500);
        if (text.length >= 2) { parts.unshift(text); total += text.length; }
        if (total >= 500) break;
      }
      if (hitControl || parts.length) break;
    }
    return { text: normalize(parts.join(" ")).slice(-500), hitControl };
  }

  function groupQuestion(controls, optionTexts) {
    const fieldset = controls[0].closest("fieldset");
    const legend = fieldset && fieldset.querySelector("legend");
    const legendText = legend ? normalize(legend.textContent) : "";
    const context = contextText(controls, optionTexts);
    if (context) return legendText && !context.includes(legendText) ? legendText + " - " + context : context;
    return legendText || controls[0].name || "Choose an option";
  }

  /* ================= finding every question on the page ================= */

  const looksLikePlaceholder = (o) => /^\s*(-{2,}|select\b|choose\b|please\b|pick\b)/i.test(o.text);
  const isUsableOption = (o) => !o.disabled && !o.hidden && o.value !== "" && !looksLikePlaceholder(o);

  function collectFields() {
    const fields = [];
    const passwords = [];
    const forms = Array.from(document.forms);
    const keyOf = (el) => (el.name ? forms.indexOf(el.form) + "|" + el.name : null);
    const radioGroups = new Map();
    const checkboxGroups = new Map();

    const checkboxCount = new Map();
    for (const box of document.querySelectorAll("input[type=checkbox]")) {
      const key = keyOf(box);
      if (key) checkboxCount.set(key, (checkboxCount.get(key) || 0) + 1);
    }

    for (const el of document.querySelectorAll("input, textarea, select")) {
      if (el.disabled || el.readOnly) continue;

      if (el.tagName === "SELECT") {
        if (!isVisible(el)) continue;
        const usable = Array.from(el.options).filter(isUsableOption);
        if (!usable.length) continue;
        fields.push({
          widget: "select", kind: "choice", multiple: el.multiple, controls: [el],
          optionEls: usable, options: usable.map((o) => normalize(o.text)), question: fieldQuestion(el),
        });
        continue;
      }

      const type = el.type;
      if (SKIP_TYPES.includes(type) || type === "search") continue;

      if (type === "password") {
        if (isVisible(el)) passwords.push(el);
        continue;
      }

      const isRadio = type === "radio";
      const isGroupedBox = type === "checkbox" && checkboxCount.get(keyOf(el)) > 1;
      if (isRadio || isGroupedBox) {
        if (!isVisibleOrHasVisibleLabel(el)) continue;
        const groups = isRadio ? radioGroups : checkboxGroups;
        const key = keyOf(el) || el;
        if (!groups.has(key)) {
          const group = { widget: isRadio ? "radio" : "checkbox-group", kind: "choice", multiple: !isRadio, controls: [] };
          groups.set(key, group);
          fields.push(group); // keeps the page order
        }
        groups.get(key).controls.push(el);
        continue;
      }

      if (type === "checkbox") {
        if (!isVisibleOrHasVisibleLabel(el)) continue;
        fields.push({ widget: "checkbox", kind: "yesno", controls: [el], question: fieldQuestion(el) });
        continue;
      }

      if (!isVisible(el)) continue;
      fields.push({
        widget: "text", kind: el.tagName === "TEXTAREA" ? "long" : "text", type, controls: [el],
        question: fieldQuestion(el), placeholder: el.placeholder || "", maxLength: el.maxLength,
      });
    }

    for (const group of fields) {
      if (group.widget === "radio" || group.widget === "checkbox-group") {
        group.options = group.controls.map(optionLabel);
        group.question = groupQuestion(group.controls, group.options);
      }
    }
    // Boxes that sit under one shared question get the same text ("stem") and the same group number.
    let previousField = null;
    let groupCount = 0;
    for (const f of fields) {
      const found = stemAbove(f.controls[0]);
      if (found.text.length >= 8) {
        f.stem = found.text;
        f.group = ++groupCount;
      } else if (found.hitControl && previousField && previousField.stem) {
        f.stem = previousField.stem;
        f.group = previousField.group;
      }
      previousField = f;
    }
    fields.forEach((f, i) => (f.id = "f" + (i + 1)));
    return { fields, passwords };
  }

  const FORMATS = {
    email: "email address", tel: "phone number", url: "web address starting with https://",
    number: "a plain number", range: "a plain number", date: "YYYY-MM-DD", "datetime-local": "YYYY-MM-DDTHH:MM",
    time: "HH:MM", month: "YYYY-MM", week: "YYYY-Www", color: "#rrggbb",
  };

  // What we tell the AI about each (short) field.
  function describe(f) {
    const d = { id: f.id, kind: f.kind, question: f.question };
    if (f.group) d.group = f.group;
    if (f.kind === "text") {
      d.type = f.type;
      if (FORMATS[f.type]) d.format = FORMATS[f.type];
      if (f.placeholder) d.placeholder = f.placeholder;
      if (f.maxLength > 0) d.maxLength = f.maxLength;
      const el = f.controls[0];
      if (el.min !== "") d.min = el.min;
      if (el.max !== "") d.max = el.max;
    }
    if (f.kind === "choice") {
      d.options = f.options;
      if (f.multiple) d.multiple = true;
    }
    return d;
  }

  /* ================= putting the answers in ================= */

  function cleanText(f, raw) {
    const el = f.controls[0];
    let v = String(raw).trim();
    if (!v) return "";
    switch (f.type) {
      case "number":
      case "range": {
        const m = v.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
        if (!m) return "";
        let n = Number(m[0]);
        if (el.min !== "" && n < Number(el.min)) n = Number(el.min);
        if (el.max !== "" && n > Number(el.max)) n = Number(el.max);
        return String(n);
      }
      case "date": return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
      case "datetime-local":
        v = v.replace(" ", "T").slice(0, 16);
        return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? v : "";
      case "time":
        v = v.slice(0, 5);
        return /^\d{2}:\d{2}$/.test(v) ? v : "";
      case "month": return /^\d{4}-\d{2}$/.test(v) ? v : "";
      case "week": return /^\d{4}-W\d{2}$/.test(v) ? v : "";
      case "color": return /^#[0-9a-f]{6}$/i.test(v) ? v : "";
    }
    if (el.maxLength > 0 && v.length > el.maxLength) v = v.slice(0, el.maxLength);
    return v;
  }

  // Clean a long answer: no markdown, and cut politely if the box has a length limit.
  function tidyLong(text, maxLength) {
    let t = String(text).replace(/\r/g, "").replace(/^```[a-z]*\n?/gim, "").replace(/```$/gm, "").trim();
    t = t.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#{1,6}\s+/gm, "");
    if (maxLength > 0 && t.length > maxLength) {
      const cut = t.slice(0, maxLength);
      const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".\n"), cut.lastIndexOf("?"), cut.lastIndexOf("!"));
      t = lastStop > maxLength * 0.6 ? cut.slice(0, lastStop + 1) : cut;
    }
    return t;
  }

  // Which option did the AI mean? Exact match first, then "close enough".
  function findOption(wanted, optionTexts) {
    const w = normalize(wanted).toLowerCase();
    if (!w) return -1;
    const texts = optionTexts.map((t) => t.toLowerCase());
    let i = texts.findIndex((t) => t === w);
    if (i < 0) i = texts.findIndex((t) => t.startsWith(w) || w.startsWith(t));
    if (i < 0) i = texts.findIndex((t) => t.includes(w) || (t.length >= 3 && w.includes(t)));
    return i;
  }

  const asList = (answer) => (Array.isArray(answer) ? answer : [answer]);

  // Returns true if the field got an answer.
  function applyAnswer(f, answer) {
    if (answer === undefined || answer === null || answer === "") return false;

    if (f.widget === "text") {
      if (typeof answer === "object") return false;
      const value = cleanText(f, answer);
      if (!value) return false;
      setValue(f.controls[0], value);
      return true;
    }

    if (f.widget === "checkbox") {
      const want = answer === true || /^(true|yes|y|checked)$/i.test(String(answer));
      if (f.controls[0].checked !== want) f.controls[0].click();
      return true;
    }

    const picks = asList(answer).map((a) => findOption(a, f.options)).filter((i) => i >= 0);
    if (!picks.length) return false;

    if (f.widget === "select") {
      const el = f.controls[0];
      if (el.multiple) {
        for (const o of el.options) o.selected = false;
        picks.forEach((i) => (f.optionEls[i].selected = true));
      } else {
        el.selectedIndex = f.optionEls[picks[0]].index;
      }
      notify(el);
      return true;
    }
    if (f.widget === "radio") {
      f.controls[picks[0]].click();
      return true;
    }
    // checkbox-group
    f.controls.forEach((box, i) => {
      if (box.checked !== picks.includes(i)) box.click();
    });
    return true;
  }

  function randomPassword() {
    const pick = (chars, n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return pick("ABCDEFGHJKLMNPQRSTUVWXYZ", 1) + pick("abcdefghjkmnpqrstuvwxyz", 6) + pick("23456789", 2) + pick("!@#$%", 1);
  }

  /* ================= the main job ================= */

  const ask = (message) => chrome.runtime.sendMessage(message);

  try {
    const { fields, passwords } = collectFields();
    if (!fields.length && !passwords.length) {
      showToast("Easy Fake Filler: I couldn't find any form fields on this page.");
      return { ok: true, filled: 0, total: 0, problems: [] };
    }

    const shortFields = fields.filter((f) => f.kind !== "long");
    const longFields = fields.filter((f) => f.kind === "long");
    const problems = [];
    let filled = 0;

    if (shortFields.length) {
      showToast("AI is reading the questions...", true);
      const groups = {};
      for (const f of shortFields) if (f.group) groups[f.group] = f.stem;
      const reply = await ask({ type: "ai-short", pageTitle: document.title, fields: shortFields.map(describe), groups });
      if (!reply || !reply.ok) throw new Error((reply && reply.error) || "No reply from the extension.");
      for (const f of shortFields) {
        if (applyAnswer(f, reply.answers[f.id])) filled++;
        await pause(f.controls[0]);
      }
    }

    // Long answers: one request each, so each one can be as long as it needs to be.
    for (let i = 0; i < longFields.length; i++) {
      const f = longFields[i];
      showToast("AI is writing long answer " + (i + 1) + " of " + longFields.length + "...", true);
      // Every box under the same question (short or long), in page order.
      const mates = f.group ? fields.filter((g) => g.group === f.group && g.widget === "text") : [];
      const reply = await ask({
        type: "ai-long", pageTitle: document.title, question: f.question.slice(0, 800),
        stem: f.stem || "",
        boxes: mates.length > 1 && mates.length <= 8 ? mates.map((g) => g.question.slice(0, 150)) : [],
        boxNumber: mates.indexOf(f) + 1,
        placeholder: f.placeholder, maxLength: f.maxLength,
      });
      if (!reply || !reply.ok) {
        if (reply && ["NO_KEY", "BAD_KEY", "BAD_MODEL"].includes(reply.code)) throw new Error(reply.error);
        problems.push((reply && reply.error) || "A long answer failed.");
        continue;
      }
      const text = tidyLong(reply.text, f.maxLength);
      if (text) {
        setValue(f.controls[0], text);
        filled++;
        await pause(f.controls[0]);
        if (reply.truncated) problems.push("One long answer hit the AI's length limit and may end early.");
      }
    }

    if (passwords.length) {
      const password = randomPassword();
      for (const el of passwords) {
        setValue(el, password);
        filled++;
      }
    }

    const total = fields.length + passwords.length;
    showToast(
      "Easy Fake Filler: AI answered " + filled + " of " + total + " fields." + (problems.length ? " " + problems[0] : "")
    );
    return { ok: true, filled, total, problems };
  } catch (error) {
    let message = (error && error.message) || String(error);
    if (/context invalidated/i.test(message)) message = "The extension was updated. Please reload this page and try again.";
    showToast("Easy Fake Filler: " + message);
    return { ok: false, error: message };
  }
})();
