// The list of AI companies the extension knows how to talk to.
// "kind" tells background.js which "language" to speak to that company.
self.PROVIDERS = {
  gemini: {
    label: "Google Gemini (free key)",
    kind: "gemini",
    model: "gemini-3.5-flash-lite",
    baseUrl: "",
    keyUrl: "https://aistudio.google.com/apikey",
  },
  groq: {
    label: "Groq (free key)",
    kind: "openai",
    model: "llama-3.3-70b-versatile",
    baseUrl: "https://api.groq.com/openai/v1",
    keyUrl: "https://console.groq.com/keys",
  },
  openrouter: {
    label: "OpenRouter (free models)",
    kind: "openai",
    model: "meta-llama/llama-3.3-70b-instruct:free",
    baseUrl: "https://openrouter.ai/api/v1",
    keyUrl: "https://openrouter.ai/keys",
  },
  custom: {
    label: "Other (any OpenAI-style service)",
    kind: "openai",
    model: "",
    baseUrl: "",
    keyUrl: "",
  },
};
