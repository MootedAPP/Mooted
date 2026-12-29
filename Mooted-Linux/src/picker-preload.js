'use strict';
const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('mootedPicker', {
  sources: () => ipcRenderer.invoke('picker:sources'),
  choose: choice => ipcRenderer.send('picker:choose', choice ? {id: String(choice.id), audio: Boolean(choice.audio)} : null),
});
