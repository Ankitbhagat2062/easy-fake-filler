# How It Works

When you start a fill:

1. **Find the fields.** The page script looks for text boxes, text areas, radio buttons, checkboxes and dropdowns that are visible and editable. It skips hidden, disabled and read-only fields and buttons. Password boxes are handled separately: the AI never sees them, a random password made on your computer is typed in (the same in every password box), and it is not saved, so note it down if you need it.
2. **Work out each question.** For every field it gathers the label, nearby text, option texts, and the **question text printed above it** (the "stem"), even when that text is outside the field's own wrapper.
3. **Group the boxes.** Boxes under the same question text share a group, so the AI knows that "a) name, b) degree, c) job" belongs to three boxes.
4. **Ask the AI.** Short fields and choices go in one request. Each long answer is its own request that includes the question text, the list of boxes under it, and which box this is.
5. **Write the answers.** Values are typed in the way sites expect (so React/Angular forms notice). While it works, the page shows a popup as you chose (message box, colour-changing dot, or nothing) and reports how many fields were answered.

The AI instructions say: answer exactly what the question asks, use "About me" for personal facts and invent plausible fake details otherwise, treat the page title and placeholders as background only, and never repeat one box's answer in another.

**Desktop app extras:** `desktop/src/fill.js` connects to the browser's local control port and injects the same page scripts; the AI request is made by the app, so the page never sees your key.

Source: `ai-filler.js` (page), `background.js` or `desktop/src/ai.js` (AI requests).
