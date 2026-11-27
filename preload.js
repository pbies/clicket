const { contextBridge, ipcRenderer } = require('electron');

const sendChannels = ['getFromStore', 'saveToStore', 'getFiles', 'exit', 'hide', 'openExternal'];
const receiveChannels = ['gotVolume', 'gotSelect', 'gotFiles', 'mouseclick'];

function receive(channel, func) {
	if (!receiveChannels.includes(channel) || typeof func !== 'function') {
		return () => {};
	}
	const listener = (event, ...args) => func(...args);
	ipcRenderer.on(channel, listener);
	return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('api', {
	send: (channel, data) => {
		if (sendChannels.includes(channel)) {
			ipcRenderer.send(channel, data);
		}
	},
	receive,
	// Legacy misspelled alias
	recieve: receive
});
