import React, { useState, useEffect, useRef } from 'react';
import Dropdown from './components/Dropdown';
import VolumeSlider from './components/VolumeSlider';

const api = window.api;

const App = () => {
	const [volumeV, setVolumeV] = useState(80);
	const [soundFiles, setSoundFiles] = useState([]);
	const [selectedSound, setSelectedSound] = useState('');

	// Refs so the single global click listener always sees current values
	const volumeRef = useRef(80);
	const selectedRef = useRef('');
	const storedSelectRef = useRef(null);
	const filesRef = useRef(null);

	useEffect(() => {
		volumeRef.current = volumeV;
	}, [volumeV]);

	useEffect(() => {
		selectedRef.current = selectedSound;
	}, [selectedSound]);

	useEffect(() => {
		if (!api) return undefined;

		// Reconcile stored selection with available packs once both are known
		const reconcile = () => {
			const files = filesRef.current;
			const stored = storedSelectRef.current;
			if (files === null || stored === null) return;
			if (stored && files.includes(stored)) {
				setSelectedSound(stored);
			} else if (files.length > 0) {
				setSelectedSound(files[0]);
			} else {
				setSelectedSound('');
			}
		};

		const unsubs = [
			api.receive('gotVolume', (val) => {
				const n = Number(val);
				if (val !== undefined && val !== null && !Number.isNaN(n)) {
					setVolumeV(Math.max(0, Math.min(100, n)));
				}
			}),
			api.receive('gotSelect', (val) => {
				storedSelectRef.current = typeof val === 'string' ? val : '';
				reconcile();
			}),
			api.receive('gotFiles', (files) => {
				const list = Array.isArray(files) ? files : [];
				filesRef.current = list;
				setSoundFiles(list);
				reconcile();
			}),
			api.receive('mouseclick', () => {
				const selected = selectedRef.current;
				if (!selected) return;
				const clickSound = new Audio(`./sounds/${encodeURIComponent(selected)}/click.mp3`);
				clickSound.volume = Math.max(0, Math.min(1, volumeRef.current / 100));
				clickSound.play().catch((err) => console.log('Audio playback error:', err));
			})
		];

		api.send('getFromStore', 'volume');
		api.send('getFromStore', 'select');
		api.send('getFiles');

		return () => unsubs.forEach((u) => typeof u === 'function' && u());
	}, []);

	const handleVolumeChange = (newVol) => {
		setVolumeV(newVol);
		if (api) api.send('saveToStore', ['volume', newVol]);
	};

	const handleSelectChange = (newSound) => {
		setSelectedSound(newSound);
		if (api) api.send('saveToStore', ['select', newSound]);
	};

	const exitApp = () => api && api.send('exit', 'true');
	const hideApp = () => api && api.send('hide', 'true');

	return (
		<div className="content">
			<div className="topBar">
				<div className="titleBar">
					<h1>clicket</h1>
				</div>
				<div id="close" onClick={exitApp} title="Close" />
				<div id="hide" onClick={hideApp} title="Hide to tray" />
			</div>

			<h1 className="title is-1" id="mainTitle">clicket</h1>

			<Dropdown
				options={soundFiles}
				selected={selectedSound}
				onChange={handleSelectChange}
			/>

			<VolumeSlider
				volume={volumeV}
				onChange={handleVolumeChange}
			/>

			<h1 id="volumeValue">{volumeV}</h1>

			<p id="footer">
				Made by{' '}
				<a
					href="https://github.com/spreyo"
					onClick={(e) => {
						e.preventDefault();
						if (api) api.send('openExternal', 'https://github.com/spreyo');
					}}
				>
					spreyo
				</a>
			</p>
		</div>
	);
};

export default App;
