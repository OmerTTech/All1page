"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("launcher", {
  init: () => ipcRenderer.invoke("launcher:init"),
  accounts: (force) => ipcRenderer.invoke("launcher:accounts", !!force),
  addAccount: () => ipcRenderer.invoke("launcher:add-account"),
  open: (cfg) => ipcRenderer.invoke("launcher:open", cfg),
});
