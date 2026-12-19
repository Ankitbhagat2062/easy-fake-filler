// Little helpers shared by filler.js (random data) and ai-filler.js (AI answers).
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

  return { isVisible, isVisibleOrHasVisibleLabel, normalize, hintsOf, notify, setValue, SKIP_TYPES };
})();
