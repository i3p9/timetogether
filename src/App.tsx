import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import PWABadge from "./PWABadge.tsx";
import { storage } from "./storage";
import { HomePage } from "./pages/Home";
import { SettingsPage } from "./pages/Settings";
import { OrientationPrompt } from "./components/OrientationPrompt";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { DEFAULT_SETTINGS, type Settings } from "./types";
import "./App.css";

function App() {
	const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

	// Load settings from storage on mount
	useEffect(() => {
		const savedSettings = storage.loadSettings();
		setSettings(savedSettings);
	}, []);

	// Save settings to storage whenever settings change
	useEffect(() => {
		storage.saveSettings(settings);
	}, [settings]);

	return (
		<ErrorBoundary>
			<Router>
				<Routes>
					<Route path='/' element={<HomePage settings={settings} />} />
					<Route
						path='/settings'
						element={
							<SettingsPage
								settings={settings}
								onSettingsChange={setSettings}
							/>
						}
					/>
				</Routes>
				<PWABadge />
				<OrientationPrompt />
			</Router>
		</ErrorBoundary>
	);
}

export default App;
