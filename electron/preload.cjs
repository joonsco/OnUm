const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('klangdeckDesktop', {
  platform: process.platform,
  setLocale: (locale) => ipcRenderer.send('klangdeck:set-locale', locale),
  setWindowMode: (mode) => ipcRenderer.send('klangdeck:set-window-mode', mode),
  updateTrayPlayback: (state) => ipcRenderer.send('klangdeck:tray-playback', state),
  onTrayCommand: (callback) => {
    const handler = (_event, command) => callback(command);
    ipcRenderer.on('klangdeck:tray-command', handler);
    return () => ipcRenderer.removeListener('klangdeck:tray-command', handler);
  },
  onWindowModeChanged: (callback) => {
    const handler = (_event, mode) => callback(mode);
    ipcRenderer.on('klangdeck:window-mode-changed', handler);
    return () => ipcRenderer.removeListener('klangdeck:window-mode-changed', handler);
  },
  getPathForFile: (file) => {
    try {
      return webUtils?.getPathForFile ? webUtils.getPathForFile(file) : '';
    } catch {
      return '';
    }
  },
});
