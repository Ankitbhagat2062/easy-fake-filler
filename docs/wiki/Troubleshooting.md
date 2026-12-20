# Troubleshooting

**"No API key yet"**: open Settings, paste your key, click **Save and test my key**.

**"Model not found" / 404**: in Settings click **Load models** and pick one from the list.

**"Rate limit" / "quota"**: the free plan is exhausted for now. Wait a minute, or pick another model or provider.

**Windows app: CapsLock does nothing**
- Click on the web page first: the key only works when the page has focus (not when you are in the address bar).
- Use the browser the app opened, not another Chrome window.
- Right-click the tray icon > **Fill this page with AI now** works without the key. If that works but the key does not, some security software may block key listeners: allow the app or pick a different key in Settings.
- Tray icon missing? Click the small arrow near the clock; it may be hidden there.

**"The browser is not open" / port problems**: choose **Open browser** from the tray menu. If port 9333 is used by another program, change **Control port** in Settings > Advanced.

**"Windows protected your PC"**: the app is not code-signed. Click **More info**, then **Run anyway**. Verify the file with `SHA256SUMS.txt` if you want.

**Nothing was filled / "found no fields"**: the form may be inside a cross-origin iframe, or the page loads its form late. Scroll so the questions are visible and try again. The extension cannot run on `chrome://` pages.

**A box got a wrong or unrelated answer**: make sure you are on version 1.0.2 or newer (older versions mishandled merged questions, see [Known Issues and History](Known-Issues-and-History.md)). If it still happens, open an issue with the HTML around the question.

**Answers look random**: add details under **About me**; without it the AI invents fake personal details. A bigger model also helps.

**Extension: "Chrome doesn't allow filling this kind of page"**: use a normal website.
