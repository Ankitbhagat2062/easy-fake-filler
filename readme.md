# Easy Fake Filler

Easy Fake Filler is a Chrome extension that fills web forms with realistic fake data or uses an AI model to answer questions in form fields. It can handle text boxes, multiple-choice questions, and longer written answers.

## Features

- Fill common form fields with consistent, randomly generated demo data.
- Use an AI provider to answer questions based on the form and optional profile information.
- Choose answer length for longer responses.
- Use keyboard shortcuts: `Alt+Shift+F` for fake data and `Alt+Shift+A` for AI answers.

## Install the extension

1. Download or clone this repository.
2. In Chrome, open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select this repository folder (the folder containing `manifest.json`).
4. Pin **Easy Fake Filler** to the toolbar for easy access.

## Configure AI

1. Click the extension icon, then click **AI settings**.
2. Choose a provider and get an API key from its website. The extension supports Google Gemini, Groq, OpenRouter, and compatible custom OpenAI-style services. Free-model availability and limits depend on the provider.
3. Paste your key and leave the suggested model selected, or load available models if needed.
4. Optionally add profile details to personalize answers, then click **Save** or **Save and test my key**.
5. Open a form, click the extension, and choose **Answer with AI**.

Your key is stored in this browser and sent to the selected AI provider. The page's questions and any profile details you provide are sent to that provider to generate answers. Avoid entering sensitive information.

![Easy Fake Filler AI settings](docs/images/ai-settings.png)

## Try it with the local exam demo

The repository includes a Flask exam app in `exam-site`. It asks for a name and roll number or email, then presents questions that you can try answering with the extension.

1. Open a terminal in the `exam-site` folder.
2. Install the demo's Python dependencies:

   ```sh
   pip install -r requirements.txt
   ```

3. Copy `.env.example` to `.env` (in PowerShell, run `Copy-Item .env.example .env`) and add a Gemini API key as `GEMINI_API_KEY`. This key is used by the exam app to grade written answers; it is separate from the key configured in the extension.
4. Start the demo:

   ```sh
   python app.py
   ```

5. Open [http://127.0.0.1:5000/](http://127.0.0.1:5000/), enter demo name and roll/email details, and start the exam.
6. Use **Answer with AI** to try filling the visible question. The exam shows one question at a time; navigate between questions as needed.

Use demo details only. The local exam app saves submissions, including the entered student details and score, to `exam-site/results.jsonl`.