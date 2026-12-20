// Test helper: a bare browser window that can be remote-controlled, standing in for Chrome.
const { app, BrowserWindow } = require("electron");
const path = require("path");
app.commandLine.appendSwitch("remote-debugging-port", process.env.TEST_PORT || "9444");
app.commandLine.appendSwitch("no-sandbox");
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 900, height: 900, show: true });
  win.loadFile(process.env.TEST_PAGE ? path.join(__dirname, process.env.TEST_PAGE) : path.join(__dirname, "..", "..", "practice-form.html"));
});
