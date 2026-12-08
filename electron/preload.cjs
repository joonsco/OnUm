const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('klangdeckDesktop', {
  platform: process.platform,
  setLocale: (locale) => ipcRenderer.send('klangdeck:set-locale', locale),
  setWindowMode: (mode) => ipcRenderer.send('klangdeck:set-window-mode', mode),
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
