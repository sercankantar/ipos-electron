const { contextBridge, ipcRenderer } = require('electron')

// Güvenli API'yi expose et
contextBridge.exposeInMainWorld('electronAPI', {
  getDatabasePath: () => ipcRenderer.invoke('get-database-path'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  generatePdf: (html) => ipcRenderer.invoke('generate-pdf', html),
  isElectron: true,
})

