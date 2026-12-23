const { contextBridge, ipcRenderer } = require('electron');

// "Error invoking remote method 'x': Error: message" → "message"
const call = (ch) => (...a) => ipcRenderer.invoke(ch, ...a).catch((e) => { throw new Error(e.message.replace(/^Error invoking remote method '[^']*': (\w*Error: )?/, '')); });

contextBridge.exposeInMainWorld('api', {
  ...Object.fromEntries(['init', 'scan', 'save', 'lang', 'pickFolder', 'pickUsage', 'openFolder', 'uninstall', 'gone', 'leftovers', 'showLeftover', 'clean', 'openBin', 'checkUpdate', 'restart', 'openRelease', 'kofi'].map((ch) => [ch, call(ch)])),
  on: (ch, fn) => { if (['progress', 'update'].includes(ch)) ipcRenderer.on(ch, (_e, data) => fn(data)); },
});
