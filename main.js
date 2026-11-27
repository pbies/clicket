const { app, BrowserWindow, ipcMain, Tray, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { uIOhook } = require('uiohook-napi');

const isDev = !app.isPackaged;

const iconPath = isDev
	? path.join(__dirname, 'icon.png')
	: path.join(process.resourcesPath, 'app.asar.unpacked', 'icon.png');

const soundsDir = path.join(__dirname, 'sounds');

// Simple JSON settings store in userData (replaces ESM-only electron-store)
const store = {
	file: null,
	data: {},
	load() {
		this.file = path.join(app.getPath('userData'), 'settings.json');
		try {
			this.data = JSON.parse(fs.readFileSync(this.file, 'utf8')) || {};
		} catch (e) {
			this.data = {};
		}
	},
	get(key, def) {
		return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : def;
	},
	set(key, value) {
		this.data[key] = value;
		try {
			fs.mkdirSync(path.dirname(this.file), { recursive: true });
			fs.writeFileSync(this.file, JSON.stringify(this.data, null, 2));
		} catch (e) {
			console.error('Failed to save settings:', e);
		}
	}
};

let win = null;
let tray = null;

function getSoundPacks() {
	try {
		return fs.readdirSync(soundsDir, { withFileTypes: true })
			.filter((d) => d.isDirectory() && fs.existsSync(path.join(soundsDir, d.name, 'click.mp3')))
			.map((d) => d.name)
			.sort((a, b) => a.localeCompare(b));
	} catch (e) {
		console.error('Failed to read sounds directory:', e);
		return [];
	}
}

function showWindow() {
	if (!win) return;
	if (win.isMinimized()) win.restore();
	win.show();
	win.focus();
}

function createWindow() {
	win = new BrowserWindow({
		width: 400,
		height: 600,
		resizable: false,
		maximizable: false,
		acceptFirstMouse: true,
		frame: false,
		transparent: true,
		hasShadow: true,
		show: false,
		icon: iconPath,
		backgroundColor: '#00000000',
		webPreferences: {
			preload: path.join(__dirname, 'preload.js'),
			nodeIntegration: false,
			contextIsolation: true,
			sandbox: true
		}
	});

	win.loadFile(path.join(__dirname, 'index.html'));

	// Hide to tray instead of closing
	win.on('close', (e) => {
		if (!app.isQuitting) {
			e.preventDefault();
			win.hide();
		}
	});

	win.on('closed', () => {
		win = null;
	});
}

function createTray() {
	tray = new Tray(iconPath);
	tray.setToolTip('clicket');

	const contextMenu = Menu.buildFromTemplate([
		{ label: 'Show Clicket', click: showWindow },
		{
			type: 'checkbox',
			id: 'runonstartup',
			label: 'Run on startup',
			checked: !!store.get('startup', false),
			click: (menuItem) => {
				app.setLoginItemSettings({ openAtLogin: menuItem.checked });
				store.set('startup', menuItem.checked);
			}
		},
		{ type: 'separator' },
		{
			label: 'Quit Clicket',
			click: () => {
				app.isQuitting = true;
				app.quit();
			}
		}
	]);

	tray.setContextMenu(contextMenu);
	tray.on('click', showWindow);
}

function startMouseHook() {
	uIOhook.on('mousedown', () => {
		if (win && !win.isDestroyed()) {
			win.webContents.send('mouseclick', 'click');
		}
	});
	try {
		uIOhook.start();
	} catch (e) {
		console.error('Failed to start global mouse hook:', e);
	}
}

ipcMain.on('getFromStore', (e, key) => {
	switch (key) {
		case 'volume':
			e.sender.send('gotVolume', store.get('volume', 80));
			break;
		case 'select':
			e.sender.send('gotSelect', store.get('select', ''));
			break;
		default:
			break;
	}
});

ipcMain.on('saveToStore', (e, message) => {
	if (!Array.isArray(message) || message.length !== 2) return;
	const [key, value] = message;
	if (key === 'volume' || key === 'select') {
		store.set(key, value);
	}
});

ipcMain.on('getFiles', (e) => {
	e.sender.send('gotFiles', getSoundPacks());
});

ipcMain.on('hide', () => {
	if (win) win.hide();
});

ipcMain.on('exit', () => {
	app.isQuitting = true;
	app.quit();
});

ipcMain.on('openExternal', (e, url) => {
	if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
		shell.openExternal(url);
	}
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
	app.quit();
} else {
	app.on('second-instance', showWindow);

	app.whenReady().then(() => {
		store.load();
		app.setLoginItemSettings({ openAtLogin: !!store.get('startup', false) });
		createWindow();
		createTray();
		startMouseHook();
	});

	// Keep running in tray when all windows are closed
	app.on('window-all-closed', () => {});

	app.on('before-quit', () => {
		app.isQuitting = true;
	});

	app.on('will-quit', () => {
		try {
			uIOhook.stop();
		} catch (e) {
			// ignore
		}
	});
}
