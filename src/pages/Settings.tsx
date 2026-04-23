import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, CheckCircle, Smartphone, Globe } from "lucide-react";
import type { GlobeFrameRate, Settings } from "../types";

interface SettingsPageProps {
	settings: Settings;
	onSettingsChange: (settings: Settings) => void;
}

export function SettingsPage({
	settings,
	onSettingsChange,
}: SettingsPageProps) {
	const [isInstalled, setIsInstalled] = useState(false);

	useEffect(() => {
		// Check if app is installed
		const isStandalone = window.matchMedia(
			"(display-mode: standalone)"
		).matches;
		const isInWebAppiOS =
			(window.navigator as Navigator & { standalone?: boolean }).standalone ===
			true;
		setIsInstalled(isStandalone || isInWebAppiOS);
	}, []);

	const getInstallInstructions = () => {
		const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
		const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

		if (isIOS && isSafari) {
			return {
				title: "How to Install on iOS",
				steps: [
					"Tap the Share button (⬆️) at the bottom",
					'Scroll down and tap "Add to Home Screen"',
					'Tap "Add" to install the app',
				],
			};
		}

		return {
			title: "How to Install",
			steps: [
				"Look for the install icon in your browser address bar",
				'Click "Install TimeTogether" when prompted',
				"The app will be added to your device",
			],
		};
	};

	const installInstructions = getInstallInstructions();

	return (
		<div className='settings-dark h-[100svh] md:h-[100dvh] flex flex-col font-system overflow-hidden safe-area-top safe-area-bottom'>
			{/* Header */}
			<header className='border-b border-white/10 px-4 py-4 flex items-center'>
				<Link
					to='/'
					className='text-sky-300 text-base font-medium native-button flex items-center gap-1 no-underline'
				>
					<ChevronLeft size={20} />
					Back
				</Link>
				<h1 className='flex-1 text-center text-lg font-semibold text-white mr-12'>
					Settings
				</h1>
			</header>

			{/* Content */}
			<main className='flex-1 overflow-y-auto native-scroll'>
				<div className='p-4 space-y-6'>
					{/* Preferences Section */}
					<div>
						<h2 className='text-xs font-medium text-white/50 uppercase tracking-wide mb-3 px-2'>
							Preferences
						</h2>
						<div className='settings-card overflow-hidden divide-y divide-white/10'>
							<ToggleRow
								title='24-Hour Format'
								description='Show times in 24-hour format'
								checked={settings.is24HourFormat}
								onChange={(v) =>
									onSettingsChange({ ...settings, is24HourFormat: v })
								}
							/>
							<ToggleRow
								title='Sky colors'
								description='Tint each card with the live sky at their local time. Turn off for a flat look.'
								checked={settings.skyGradient}
								onChange={(v) =>
									onSettingsChange({ ...settings, skyGradient: v })
								}
							/>
							<ToggleRow
								title='24-hour strip'
								description="Show a thin day/night gradient under each card with a marker on the friend's current hour."
								checked={settings.showDayStrip}
								onChange={(v) =>
									onSettingsChange({ ...settings, showDayStrip: v })
								}
							/>
							<SegmentedRow
								title='Globe FPS'
								description='30 uses less battery. 60 is smoother. Max uses whatever the browser/display will actually give you.'
								value={settings.globeFrameRate}
								options={[
									{ value: 30, label: "30" },
									{ value: 60, label: "60" },
									{ value: "max", label: "Max" },
								]}
								onChange={(value) =>
									onSettingsChange({ ...settings, globeFrameRate: value })
								}
							/>
						</div>
					</div>

					{/* Install Section */}
					<div>
						<h2 className='text-xs font-medium text-white/50 uppercase tracking-wide mb-3 px-2'>
							Installation
						</h2>
						<div className='settings-card overflow-hidden'>
							{isInstalled ? (
								/* App Installed */
								<div className='p-4 flex items-start gap-4'>
									<div className='w-12 h-12 bg-emerald-500/90 rounded-2xl flex items-center justify-center text-white flex-shrink-0'>
										<CheckCircle size={24} />
									</div>
									<div className='flex-1'>
										<h3 className='text-base font-semibold text-white mb-1'>
											App Installed
										</h3>
										<p className='text-sm text-white/70'>
											Congrats! You have the app installed and can use it
											offline.
										</p>
									</div>
								</div>
							) : (
								/* Installation Instructions */
								<div className='p-4'>
									<div className='flex items-start gap-4 mb-4'>
										<div className='w-12 h-12 bg-gradient-to-br from-sky-500/90 to-indigo-500/90 rounded-2xl flex items-center justify-center text-white flex-shrink-0'>
											<Smartphone size={24} />
										</div>
										<div className='flex-1'>
											<h3 className='text-base font-semibold text-white mb-1'>
												{installInstructions.title}
											</h3>
											<p className='text-sm text-white/70 mb-3'>
												Get the full app experience with offline support
											</p>
										</div>
									</div>

									<div className='space-y-3'>
										{installInstructions.steps.map((step, index) => (
											<div key={index} className='flex items-start gap-3'>
												<div className='w-6 h-6 bg-sky-400/20 border border-sky-300/30 rounded-full flex items-center justify-center text-sky-200 text-xs font-semibold flex-shrink-0 mt-0.5'>
													{index + 1}
												</div>
												<p className='text-sm text-white/80 flex-1'>{step}</p>
											</div>
										))}
									</div>
								</div>
							)}
						</div>
					</div>

					{/* About Section */}
					<div>
						<h2 className='text-xs font-medium text-white/50 uppercase tracking-wide mb-3 px-2'>
							About
						</h2>
						<div className='settings-card overflow-hidden'>
							<div className='p-4 text-center'>
								<div className='w-16 h-16 bg-gradient-to-br from-sky-500/90 to-indigo-500/90 rounded-3xl flex items-center justify-center text-white mx-auto mb-3'>
									<Globe size={32} />
								</div>
								<h3 className='font-display text-lg font-semibold text-white mb-1'>
									TimeTogether
								</h3>
								<p className='text-sm text-white/70'>
									Track time zones for friends, family, and colleagues worldwide
								</p>
							</div>
						</div>
					</div>
				</div>
			</main>
		</div>
	);
}

interface ToggleRowProps {
	title: string;
	description: string;
	checked: boolean;
	onChange: (value: boolean) => void;
}

function ToggleRow({ title, description, checked, onChange }: ToggleRowProps) {
	return (
		<label className='flex items-center justify-between gap-4 p-4 cursor-pointer'>
			<div className='pr-2 min-w-0'>
				<h3 className='text-base font-medium text-white'>{title}</h3>
				<p className='text-sm text-white/60'>{description}</p>
			</div>
			<span
				className={`relative shrink-0 w-12 h-7 rounded-full transition-colors duration-200 ${
					checked ? "bg-sky-500" : "bg-white/20"
				}`}
			>
				<input
					type='checkbox'
					checked={checked}
					onChange={(e) => onChange(e.target.checked)}
					className='sr-only'
				/>
				<span
					className='absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200'
					style={{
						transform: checked ? "translateX(20px)" : "translateX(0)",
					}}
				/>
			</span>
		</label>
	);
}

interface SegmentedRowProps {
	title: string;
	description: string;
	value: GlobeFrameRate;
	options: Array<{ value: GlobeFrameRate; label: string }>;
	onChange: (value: GlobeFrameRate) => void;
}

function SegmentedRow({
	title,
	description,
	value,
	options,
	onChange,
}: SegmentedRowProps) {
	return (
		<div className='p-4'>
			<div className='mb-3 pr-2 min-w-0'>
				<h3 className='text-base font-medium text-white'>{title}</h3>
				<p className='text-sm text-white/60'>{description}</p>
			</div>
			<div className='grid grid-cols-3 gap-2'>
				{options.map((option) => {
					const active = option.value === value;
					return (
						<button
							key={option.label}
							type='button'
							onClick={() => onChange(option.value)}
							className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors native-button ${
								active
									? "border-sky-400/60 bg-sky-400/20 text-sky-100"
									: "border-white/10 bg-white/5 text-white/70"
							}`}
						>
							{option.label}
						</button>
					);
				})}
			</div>
		</div>
	);
}
