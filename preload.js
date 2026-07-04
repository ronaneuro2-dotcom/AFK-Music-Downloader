const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('afk', {
  platform: process.platform,

  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (p) => ipcRenderer.invoke('save-settings', p),

  getHistory: () => ipcRenderer.invoke('get-history'),
  clearHistory: () => ipcRenderer.invoke('clear-history'),
  showInFolder: (fp) => ipcRenderer.invoke('show-in-folder', fp),

  selectTxtFile: () => ipcRenderer.invoke('select-txt-file'),
  selectOutputFolder: () => ipcRenderer.invoke('select-output-folder'),
  selectRecordingsFolder: () => ipcRenderer.invoke('select-recordings-folder'),

  checkBinaries: () => ipcRenderer.invoke('check-binaries'),
  openFolder: (f) => ipcRenderer.invoke('open-folder', f),
  openExternal: (u) => ipcRenderer.invoke('open-external', u),

  startDownload: (p) => ipcRenderer.invoke('start-download', p),
  stopDownload: () => ipcRenderer.invoke('stop-download'),

  listAudioDevices: () => ipcRenderer.invoke('list-audio-devices'),
  startRecording: (o) => ipcRenderer.invoke('start-recording', o),
  stopRecording: (o) => ipcRenderer.invoke('stop-recording', o),

  onLog: (cb) => ipcRenderer.on('download-log', (e, d) => cb(d)),
  onProgress: (cb) => ipcRenderer.on('download-progress', (e, d) => cb(d)),
  onComplete: (cb) => ipcRenderer.on('download-complete', (e, d) => cb(d)),
  onRecordingProgress: (cb) => ipcRenderer.on('recording-progress', (e, d) => cb(d)),
  onRecordingLog: (cb) => ipcRenderer.on('recording-log', (e, d) => cb(d))
});
