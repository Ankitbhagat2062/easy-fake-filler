// The only doorway between the settings window and the rest of the app.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("eff", {
  load: () => ipcRenderer.invoke("settings:load"),
  save: (settings) => ipcRenderer.invoke("settings:save", settings),
  test: (settings) => ipcRenderer.invoke("settings:test", settings),
  models: (info) => ipcRenderer.invoke("settings:models", info),
  openKeyPage: (provider) => ipcRenderer.invoke("settings:open-key-page", provider),
  pickBrowser: () => ipcRenderer.invoke("settings:pick-browser"),
});
