const { app, BrowserWindow, ipcMain, nativeTheme } = require("electron");
const path = require("path");
const Store = require("electron-store");

const store = new Store({
  defaults: {
    year: 1,
    batch: "1G",
    autoRefreshMinutes: 15,
    windowBounds: { width: 360, height: 520 },
  },
});

let win;

function createWindow() {
  const bounds = store.get("windowBounds");

  win = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    frame: false,
    transparent: false,
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.on("close", () => {
    const b = win.getBounds();
    store.set("windowBounds", b);
  });

  // Optional: force dark, since widget looks better
  nativeTheme.themeSource = "dark";

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) win.loadURL(devUrl);
  else win.loadFile(path.join(__dirname, "../dist/index.html"));
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("settings:get", () => store.store);
ipcMain.handle("settings:set", (_evt, partial) => {
  const next = { ...store.store, ...partial };
  store.store = next;
  return store.store;
});

ipcMain.handle("window:minimize", () => win?.minimize());
ipcMain.handle("window:close", () => win?.close());
ipcMain.handle("window:toggleAlwaysOnTop", (_evt, value) => {
  win?.setAlwaysOnTop(!!value);
  return win?.isAlwaysOnTop() ?? false;
});
