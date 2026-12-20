# Known Issues and History

## Fixed in 1.0.2: merged questions
**Problem (1.0.1 and earlier).** Single questions and multiple-choice questions were answered well, but when **one question was split across several boxes** it failed. Example:

> 1. Write about your education.  a) your name, age and salary expectation  b) your highest degree  c) your job experience
> [box: "About yourself..."]  [box: "Job Experience"]

The AI was only given each box's short label ("Job Experience"), the page title and the placeholder text. The numbered question above the boxes was never sent. So it filled the second box with something unrelated (an essay about the page's topic, taken from the title and placeholder), or repeated the same answer in every box.

**Cause.** The script only looked at text inside a field's own wrapper. Question text printed above the field, shared by several boxes, was invisible to it. Multiple-choice questions worked because their question text usually sits inside the group's wrapper.

**Fix.** The AI now receives the question text above the boxes, the list of all boxes under it, and which one it is answering, and it is told to ignore the page title and placeholder as a source of topic. The same fix helps separately numbered questions and multiple-choice questions whose text sits outside the wrapper.

## Still open
- Questions drawn on a canvas or inside cross-origin iframes cannot be read.
- Pages that rebuild their form after every key press can lose answers; fill again.
- The Windows app is not code-signed (SmartScreen warning).
- Free models are slow, rate-limited or wrong at times.
- The AI prompt code exists twice (`background.js` and `desktop/src/ai.js`). Sharing one module is a welcome contribution.

## Ideas
Remember profiles per site, review-before-fill preview, better handling of tables and grids, signed Windows builds, Firefox and Edge extension builds.

Found a form that still goes wrong? [Open an issue](https://github.com/Ankitbhagat2062/easy-fake-filler/issues/new/choose) with the HTML around the question and its boxes.
