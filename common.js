// Little helpers shared by filler.js (random data) and ai-filler.js (AI answers).
// Also draws the small progress popup in the page corner.
self.EFF = (function () {
  "use strict";

  // Is this thing actually showing on the screen?
  function isVisible(el) {
    if (!el.getClientRects().length) return false;
    const style = window.getComputedStyle(el);
    return style.visibility !== "hidden" && style.display !== "none";
  }

  // Radio buttons and checkboxes are sometimes hidden behind a pretty label.
  function isVisibleOrHasVisibleLabel(el) {
    return isVisible(el) || Array.from(el.labels || []).some(isVisible);
  }

  // Squash extra spaces and line breaks.
  const normalize = (text) => String(text || "").replace(/\s+/g, " ").trim();

  // Collect clues about what a field is for: its name, label, placeholder...
  function hintsOf(el) {
    const parts = [
      el.name,
      el.id,
      el.placeholder,
      el.title,
      el.getAttribute("aria-label"),
      el.getAttribute("autocomplete"),
    ];
    for (const label of el.labels || []) parts.push(label.textContent);
    return parts.filter(Boolean).join(" ").toLowerCase();
  }

  // Tell the page "hey, this field changed" so websites built with
  // React, Vue, Angular etc. notice the new value.
  function notify(el) {
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur"));
    el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  }

  function setValue(el, value) {
    const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value");
    if (descriptor && descriptor.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
    notify(el);
  }

  const SKIP_TYPES = ["hidden", "submit", "button", "reset", "image", "file"];

  /* ================= progress popup (bottom-right corner of the page) =================
     Style "full" = a message box, "dot" = a small dot that changes colour while the AI works
     (click it to read the message), "none" = nothing.  state: "working" | "done" | "error". */

  const POPUP_ID = "__easy_fake_filler_toast";
  const POPUP_STYLES = ["full", "dot", "none"];
  const DOT_COLORS = ["#ef4444", "#3b82f6", "#ec4899", "#f59e0b", "#8b5cf6", "#14b8a6"]; // red, blue, pink, orange, purple, teal
  let storedStyle = null;
  let dotTimer = null;

  // In the Chrome extension the style is saved in chrome.storage; the desktop app passes it in __EFF_SETTINGS.
  async function loadPopupStyle() {
    try {
      const saved = await chrome.storage.local.get({ popupStyle: "full" });
      storedStyle = saved.popupStyle;
    } catch (e) { /* not running inside the extension */ }
  }

  function popupStyle() {
    const wanted = (self.__EFF_SETTINGS && self.__EFF_SETTINGS.popupStyle) || storedStyle || "full";
    return POPUP_STYLES.includes(wanted) ? wanted : "full";
  }

  function removePopup() {
    clearInterval(dotTimer);
    const old = document.getElementById(POPUP_ID);
    if (old) {
      clearTimeout(old.__timer);
      old.remove();
    }
  }

  function popup(text, state) {
    const style = popupStyle();
    let box = document.getElementById(POPUP_ID);
    if (style === "none") return removePopup();
    if (box && box.dataset.style !== style) {
      removePopup();
      box = null;
    }

    if (style === "full") {
      if (!box) {
        box = document.createElement("div");
        box.id = POPUP_ID;
        box.dataset.style = "full";
        box.style.cssText =
          "position:fixed;z-index:2147483647;right:16px;bottom:16px;max-width:320px;padding:10px 14px;" +
          "background:#2d2250;color:#fff;font:14px system-ui,sans-serif;border-radius:10px;" +
          "box-shadow:0 4px 14px rgba(0,0,0,.3);line-height:1.35;";
        document.documentElement.appendChild(box);
      }
      box.textContent = text;
      clearTimeout(box.__timer);
      if (state !== "working") box.__timer = setTimeout(() => box.remove(), 8000);
      return;
    }

    // style === "dot"
    if (!box) {
      box = document.createElement("div");
      box.id = POPUP_ID;
      box.dataset.style = "dot";
      box.style.cssText = "position:fixed;z-index:2147483647;right:16px;bottom:16px;width:18px;height:18px;";
      const dot = document.createElement("div");
      dot.className = "eff-dot";
      dot.style.cssText =
        "width:18px;height:18px;border-radius:50%;box-sizing:border-box;cursor:pointer;color:#fff;" +
        "font:bold 12px/18px system-ui,sans-serif;text-align:center;transition:background-color .5s,transform .3s;" +
        "box-shadow:0 0 0 2px rgba(255,255,255,.9),0 2px 8px rgba(0,0,0,.45);";
      const bubble = document.createElement("div");
      bubble.className = "eff-bubble";
      bubble.style.cssText =
        "display:none;position:absolute;right:0;bottom:26px;width:max-content;max-width:280px;padding:8px 12px;" +
        "background:#2d2250;color:#fff;font:13px system-ui,sans-serif;border-radius:8px;line-height:1.35;" +
        "box-shadow:0 4px 14px rgba(0,0,0,.3);";
      dot.addEventListener("click", () => {
        bubble.style.display = bubble.style.display === "none" ? "block" : "none";
      });
      box.append(bubble, dot);
      document.documentElement.appendChild(box);
    }
    const dot = box.querySelector(".eff-dot");
    box.querySelector(".eff-bubble").textContent = text;
    dot.title = text;
    clearTimeout(box.__timer);
    clearInterval(dotTimer);

    if (state === "working") {
      dot.textContent = "";
      dot.style.transform = "scale(1)";
      let i = Math.floor(Math.random() * DOT_COLORS.length);
      const step = () => {
        dot.style.backgroundColor = DOT_COLORS[i++ % DOT_COLORS.length];
        dot.style.transform = i % 2 ? "scale(1.25)" : "scale(1)";
      };
      step();
      dotTimer = setInterval(step, 700);
    } else if (state === "error") {
      dot.style.transform = "scale(1.3)";
      dot.style.backgroundColor = "#b91c1c";
      dot.textContent = "!";
      box.__timer = setTimeout(removePopup, 10000);
    } else {
      dot.style.transform = "scale(1)";
      dot.style.backgroundColor = "#22c55e";
      dot.textContent = "";
      box.__timer = setTimeout(removePopup, 3000);
    }
  }

  return {
    isVisible, isVisibleOrHasVisibleLabel, normalize, hintsOf, notify, setValue, SKIP_TYPES,
    popup, loadPopupStyle, popupStyle, POPUP_STYLES,
  };
})();
