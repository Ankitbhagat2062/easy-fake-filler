// Easy Fake Filler
// Finds every form field on the page and fills it with random fake data.
// The very last line gives back how many fields were filled.

(function () {
  "use strict";

  /* ================= small helpers ================= */

  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pad = (n) => String(n).padStart(2, "0");
  const shuffle = (list) => list.slice().sort(() => Math.random() - 0.5);
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const randomString = (length, chars) =>
    Array.from({ length }, () => chars[randInt(0, chars.length - 1)]).join("");

  /* ================= fake data ================= */

  const FIRST_NAMES = ["Aarav", "Maya", "Liam", "Sofia", "Noah", "Emma", "Arjun", "Olivia", "Ethan", "Priya", "Lucas", "Zara", "Mateo", "Hana", "Omar", "Chloe"];
  const LAST_NAMES = ["Sharma", "Smith", "Johnson", "Patel", "Garcia", "Khan", "Brown", "Lee", "Martin", "Silva", "Miller", "Nguyen", "Davis", "Wilson"];
  const COMPANIES = ["Sunrise Labs", "Blue Harbor Co", "Northwind Traders", "Bright Path Ltd", "Maple & Sons", "Pixel Forge"];
  const STREETS = ["Oak Street", "Maple Avenue", "Cedar Road", "Park Lane", "River Drive", "Hill Street"];
  const CITIES = ["Springfield", "Riverton", "Lakewood", "Fairview", "Georgetown", "Madison", "Franklin", "Salem"];
  const STATES = ["California", "Texas", "New York", "Florida", "Ohio", "Oregon"];
  const COUNTRIES = ["United States", "Canada", "India", "Australia", "Germany"];
  const WORDS = ["apple", "river", "window", "happy", "green", "table", "music", "cloud", "simple", "garden", "orange", "bridge", "coffee", "planet", "silver", "forest", "pencil", "sunny", "button", "story"];

  const sentence = (min = 5, max = 10) =>
    capitalize(Array.from({ length: randInt(min, max) }, () => pick(WORDS)).join(" ")) + ".";
  const paragraph = () => [sentence(), sentence(), sentence()].join(" ");

  // One made-up person per click, so name / email / username all match each other.
  const firstName = pick(FIRST_NAMES);
  const lastName = pick(LAST_NAMES);
  const person = {
    first: firstName,
    last: lastName,
    full: firstName + " " + lastName,
    email: (firstName + "." + lastName + randInt(1, 99) + "@example.com").toLowerCase(),
    username: (firstName + lastName).toLowerCase() + randInt(10, 99),
    password:
      randomString(1, "ABCDEFGHJKLMNPQRSTUVWXYZ") +
      randomString(6, "abcdefghjkmnpqrstuvwxyz") +
      randomString(2, "23456789") +
      randomString(1, "!@#$%"),
    phone: String(randInt(200, 999)) + String(randInt(200, 999)) + String(randInt(1000, 9999)),
    company: pick(COMPANIES),
    street: randInt(10, 999) + " " + pick(STREETS),
    city: pick(CITIES),
    state: pick(STATES),
    country: pick(COUNTRIES),
    zip: String(randInt(10000, 99999)),
  };

  /* ================= talking to the page ================= */

  // Shared helpers (isVisible, hintsOf, setValue ...) live in common.js
  const { isVisible, isVisibleOrHasVisibleLabel, hintsOf, notify, setValue, SKIP_TYPES } = self.EFF;

  /* ================= making up values ================= */

  function numberValue(el, hints) {
    const num = (text, fallback) =>
      text !== "" && !isNaN(Number(text)) ? Number(text) : fallback;
    const isAge = /\bage\b/.test(hints);
    const min = num(el.min, isAge ? 18 : 0);
    let max = num(el.max, isAge ? 60 : min + 100);
    if (max < min) max = min;
    const step = el.step && el.step !== "any" && Number(el.step) > 0 ? Number(el.step) : 1;
    const steps = Math.max(0, Math.floor((max - min) / step));
    return String(Number((min + randInt(0, steps) * step).toFixed(6)));
  }

  function randomDate(minText, maxText, isBirthday) {
    const DAY = 86400000;
    const now = Date.now();
    let low = isBirthday ? Date.UTC(1970, 0, 1) : now - 365 * DAY;
    let high = isBirthday ? Date.UTC(2004, 11, 31) : now + 365 * DAY;
    const minTime = Date.parse(minText);
    const maxTime = Date.parse(maxText);
    if (!isNaN(minTime)) low = minTime;
    if (!isNaN(maxTime)) high = maxTime;
    if (!isNaN(minTime) && isNaN(maxTime) && high < low) high = low + 365 * DAY;
    if (!isNaN(maxTime) && isNaN(minTime) && low > high) low = high - 365 * DAY;
    if (high < low) high = low;
    return new Date(low + Math.random() * (high - low));
  }

  const formatDay = (d) => d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());

  function dateLikeValue(el, type, hints) {
    const isBirthday = /birth|dob|born/.test(hints);
    const date = randomDate(el.min, el.max, isBirthday);

    if (type === "date") return formatDay(date);
    if (type === "month") return formatDay(date).slice(0, 7);
    if (type === "week") return date.getUTCFullYear() + "-W" + pad(randInt(1, 52));
    if (type === "datetime-local") {
      return (
        date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) +
        "T" + pad(date.getHours()) + ":" + pad(date.getMinutes())
      );
    }
    // type === "time"
    const toMinutes = (text, fallback) => {
      const m = /^(\d{2}):(\d{2})/.exec(text || "");
      return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
    };
    const lo = toMinutes(el.min, 8 * 60);
    const hi = Math.max(lo, toMinutes(el.max, 18 * 60));
    const t = randInt(lo, hi);
    return pad(Math.floor(t / 60)) + ":" + pad(t % 60);
  }

  function textValue(el, type, hints) {
    if (type === "password") return person.password;
    if (type === "email" || /e-?mail/.test(hints)) return person.email;
    if (type === "tel" || /phone|mobile|\btel\b|telephone/.test(hints)) return person.phone;
    if (type === "url" || /\burl\b|website|web.?site|homepage/.test(hints)) return "https://www.example.com";
    if (/first.?name|given.?name|\bfname\b|forename/.test(hints)) return person.first;
    if (/last.?name|sur.?name|family.?name|\blname\b/.test(hints)) return person.last;
    if (/user.?name|\blogin\b|nick.?name/.test(hints)) return person.username;
    if (/company|business|organi[sz]ation|employer/.test(hints)) return person.company;
    if (/full.?name|your.?name|\bname\b/.test(hints)) return person.full;
    if (/zip|postal|post.?code|pin.?code/.test(hints)) return person.zip;
    if (/\bcity\b|\btown\b/.test(hints)) return person.city;
    if (/\bstate\b|province|region/.test(hints)) return person.state;
    if (/country/.test(hints)) return person.country;
    if (/address|street/.test(hints)) return person.street;
    if (/\bage\b/.test(hints)) return String(randInt(18, 60));
    if (/subject|title|headline/.test(hints)) return sentence(2, 4);
    if (el.tagName === "TEXTAREA") return paragraph();
    if (/comment|message|description|note|about|bio|feedback|reason|details/.test(hints)) return sentence();
    return capitalize(pick(WORDS)) + " " + pick(WORDS);
  }

  // Respect "minimum length" and "maximum length" rules on text boxes.
  function fitLength(el, value) {
    while (el.minLength > 0 && value.length < el.minLength) value += " " + pick(WORDS);
    if (el.maxLength > 0 && value.length > el.maxLength) value = value.slice(0, el.maxLength);
    return value;
  }

  /* ================= filling each kind of field ================= */

  function fillSelect(el) {
    const all = Array.from(el.options).filter((o) => !o.disabled && !o.hidden);
    const looksLikePlaceholder = (o) => /^\s*(-{2,}|select\b|choose\b|please\b|pick\b)/i.test(o.text);

    let usable = all.filter((o) => o.value !== "" && !looksLikePlaceholder(o));
    if (usable.length === 0) usable = all.filter((o) => o.value !== "");
    if (usable.length === 0) usable = all;
    if (usable.length === 0) return false;

    if (el.multiple) {
      for (const option of el.options) option.selected = false;
      const howMany = randInt(1, Math.min(3, usable.length));
      shuffle(usable).slice(0, howMany).forEach((o) => (o.selected = true));
    } else {
      el.selectedIndex = pick(usable).index;
    }
    notify(el);
    return true;
  }

  function fillCheckbox(el) {
    const hints = hintsOf(el);
    const mustBeChecked =
      el.required || /agree|terms|accept|consent|privacy|policy|conditions|i have read/.test(hints);
    const wantChecked = mustBeChecked ? true : Math.random() < 0.5;
    if (el.checked !== wantChecked) el.click();
  }

  /* ================= the main loop ================= */

  const radioGroups = new Map();
  const forms = Array.from(document.forms);
  let filled = 0;

  for (const el of document.querySelectorAll("input, textarea, select")) {
    if (el.disabled || el.readOnly) continue;

    if (el.tagName === "SELECT") {
      if (isVisible(el) && fillSelect(el)) filled++;
      continue;
    }

    const type = el.type; // textarea gives "textarea"; unknown input types give "text"
    if (SKIP_TYPES.includes(type)) continue;

    if (type === "radio") {
      if (!isVisibleOrHasVisibleLabel(el)) continue;
      // Radios with the same name belong together: only one can be chosen.
      const key = el.name ? forms.indexOf(el.form) + "|" + el.name : el;
      if (!radioGroups.has(key)) radioGroups.set(key, []);
      radioGroups.get(key).push(el);
      continue;
    }

    if (type === "checkbox") {
      if (!isVisibleOrHasVisibleLabel(el)) continue;
      fillCheckbox(el);
      filled++;
      continue;
    }

    if (!isVisible(el)) continue;
    if (type === "search" || el.getAttribute("role") === "searchbox") continue;

    const hints = hintsOf(el);
    let value;

    if (type === "number" || type === "range") {
      value = numberValue(el, hints);
    } else if (["date", "month", "week", "time", "datetime-local"].includes(type)) {
      value = dateLikeValue(el, type, hints);
    } else if (type === "color") {
      value = "#" + randomString(6, "0123456789abcdef");
    } else {
      value = textValue(el, type, hints);
      if (["text", "textarea", "tel", "password"].includes(type)) value = fitLength(el, value);
    }

    setValue(el, value);
    filled++;
  }

  // Pick one random radio button from each group.
  for (const group of radioGroups.values()) {
    pick(group).click();
    filled++;
  }

  // The last thing we return is how many fields we filled.
  return filled;
})();
