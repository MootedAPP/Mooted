'use strict';
// Preload for the game overlay (pages/overlay.html). The main process checks every action again.
const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('mootedOverlay', {
  onState: callback => ipcRenderer.on('overlay:state', (_event, state) => callback(state)),
  onReplied: callback => ipcRenderer.on('overlay:replied', (_event, result) => callback(result)),
  action: value => ipcRenderer.send('overlay:action', value),
});
