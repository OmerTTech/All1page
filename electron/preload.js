"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("grid", {
  syncPanels(panels) {
    ipcRenderer.send("grid:sync-panels", panels);
  },
  setLayout(rects, order) {
    ipcRenderer.send("grid:set-layout", rects, order);
  },
  navigate(id, url) {
    ipcRenderer.send("grid:navigate", { id, url });
  },
  reload(id) {
    ipcRenderer.send("grid:reload", id);
  },
  back(id) {
    ipcRenderer.send("grid:back", id);
  },
  forward(id) {
    ipcRenderer.send("grid:forward", id);
  },
  toggleSleep(id) {
    ipcRenderer.send("grid:sleep", id);
  },
  fullscreen() {
    ipcRenderer.send("grid:fullscreen");
  },
  setAutoHide(on) {
    ipcRenderer.send("grid:set-autohide", !!on);
  },
  onToolbarState(callback) {
    const listener = (_event, value) => callback(value);
    ipcRenderer.on("grid:toolbar-state", listener);
    return () => ipcRenderer.removeListener("grid:toolbar-state", listener);
  },
  onFullscreenState(callback) {
    const listener = (_event, value) => callback(value);
    ipcRenderer.on("grid:fullscreen-state", listener);
    return () => ipcRenderer.removeListener("grid:fullscreen-state", listener);
  },
  onState(callback) {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on("grid:state", listener);
    return () => ipcRenderer.removeListener("grid:state", listener);
  },
  onFocus(callback) {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on("grid:focus", listener);
    return () => ipcRenderer.removeListener("grid:focus", listener);
  },
  focusPanel(id) {
    ipcRenderer.send("grid:focus-panel", id);
  },
  onUpdateStatus(callback) {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on("grid:update-status", listener);
    return () => ipcRenderer.removeListener("grid:update-status", listener);
  },
  checkForUpdates() {
    ipcRenderer.send("grid:check-updates");
  },
  installUpdate() {
    ipcRenderer.send("grid:install-update");
  },
  getVersion() {
    return ipcRenderer.invoke("grid:get-version");
  },
  getChromeMode() {
    return ipcRenderer.invoke("grid:get-chrome-mode");
  },
  openChromeLogin() {
    return ipcRenderer.invoke("grid:open-chrome-login");
  },
  getInstallerLang() {
    return ipcRenderer.invoke("grid:get-installer-lang");
  },
  setSettingsOverlay(open) {
    ipcRenderer.send("grid:set-settings-overlay", !!open);
  },
  setFullscreen(on) {
    ipcRenderer.send("grid:set-fullscreen", !!on);
  },
  setFpsMode(on) {
    ipcRenderer.send("grid:set-fps-mode", !!on);
  },
  wakeAll() {
    ipcRenderer.send("grid:wake-all");
  },
  resetAll() {
    return ipcRenderer.invoke("grid:reset-all");
  },
  getLaunchConfig() {
    return ipcRenderer.invoke("grid:get-launch-config");
  },
  getShowLauncher() {
    return ipcRenderer.invoke("grid:get-show-launcher");
  },
  setShowLauncher(on) {
    ipcRenderer.send("grid:set-show-launcher", !!on);
  },
  onShortcut(callback) {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("grid:shortcut", listener);
    return () => ipcRenderer.removeListener("grid:shortcut", listener);
  },
  onClosePanel(callback) {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("grid:close-panel", listener);
    return () => ipcRenderer.removeListener("grid:close-panel", listener);
  },
  // Gizli eklenti köprüleri (bkz. app/src/extensions). Eklenti kapalıyken
  // hiçbir arayüz bunları çağırmaz.
  getExtensionFlags() {
    return ipcRenderer.invoke("grid:get-extension-flags");
  },
  broadcast(payload) {
    return ipcRenderer.invoke("grid:broadcast", payload);
  },
  submitAll() {
    return ipcRenderer.invoke("grid:submit-all");
  },
  onBroadcastProgress(callback) {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("grid:broadcast-progress", listener);
    return () => ipcRenderer.removeListener("grid:broadcast-progress", listener);
  },
});