'use strict';
// Preload for the window's own page (pages/titlebar.html): window buttons only.
const {contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('mootedTitlebar', {
  control: action => ipcRenderer.send('titlebar:control', String(action)),
  onState: callback => {
    if (typeof callback !== 'function') return;
    ipcRenderer.on('titlebar:state', (_event, state) => { try { callback(state); } catch {} });
  },
});
