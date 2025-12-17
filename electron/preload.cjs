const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("timetable", {
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setSettings: (partial) => ipcRenderer.invoke("settings:set", partial),
  minimize: () => ipcRenderer.invoke("window:minimize"),
  close: () => ipcRenderer.invoke("window:close"),
  toggleAlwaysOnTop: (value) => ipcRenderer.invoke("window:toggleAlwaysOnTop", value),
});
