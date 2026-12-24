const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  toggleFullscreen: () => ipcRenderer.send('window-toggle-fullscreen'),
  isMaximized: () => ipcRenderer.invoke('window-is-maximized'),
  onMaximizedChange: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('window-maximized-state', listener);
    return () => ipcRenderer.removeListener('window-maximized-state', listener);
  },
  sendOtpEmail: (payload) => ipcRenderer.invoke('send-otp-email', payload),
  sendWelcomeEmail: (payload) => ipcRenderer.invoke('send-welcome-email', payload),
  sendFriendStatusEmail: (payload) => ipcRenderer.invoke('send-friend-status-email', payload),
});
