# Choosing an AI Provider

Easy Fake Filler uses **your own key**; nothing goes through a server of this project.

| Provider | Key page | Notes |
|---|---|---|
| Google Gemini | https://aistudio.google.com/apikey | Free tier, good all-round |
| Groq | https://console.groq.com/keys | Very fast, free tier |
| OpenRouter | https://openrouter.ai/keys | Many models, some free (names end in `:free`) |
| Other | your service's page | Any OpenAI-style service: enter its base URL (for example ending in `/v1`), key and model |

**Free plans change often.** Limits, model names and what the provider may do with your data are set by the provider, so read their page. If a model stops working, click **Load models** and pick another one.

**Tips**
- Bigger models answer quiz and reasoning questions better; small models are fine for forms.
- "Rate limit" or "quota" errors mean you sent too many requests: wait a minute or switch model.
- Never share your key. If it leaks, delete it on the provider's page and create a new one.
