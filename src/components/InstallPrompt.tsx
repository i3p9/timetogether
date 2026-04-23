import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Smartphone, X, ArrowLeft } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
	prompt(): Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type InstructionsKind = "ios" | "fallback";

export function InstallPrompt() {
	const [deferredPrompt, setDeferredPrompt] =
		useState<BeforeInstallPromptEvent | null>(null);
	const [showPrompt, setShowPrompt] = useState(false);
	const [isInstalled, setIsInstalled] = useState(false);
	const [instructions, setInstructions] = useState<InstructionsKind | null>(
		null
	);

	useEffect(() => {
		const isStandalone = window.matchMedia(
			"(display-mode: standalone)"
		).matches;
		const isInWebAppiOS =
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			(window.navigator as any).standalone === true;

		if (isStandalone || isInWebAppiOS) {
			setIsInstalled(true);
			return;
		}

		const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
		const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

		if (isIOS && isSafari) {
			const dismissed = localStorage.getItem("time-together-install-dismissed");
			if (
				!dismissed ||
				Date.now() - parseInt(dismissed) > 24 * 60 * 60 * 1000
			) {
				setTimeout(() => setShowPrompt(true), 1000);
			}
			return;
		}

		const handleBeforeInstallPrompt = (e: Event) => {
			e.preventDefault();
			setDeferredPrompt(e as BeforeInstallPromptEvent);
			setShowPrompt(true);
		};

		const handleAppInstalled = () => {
			setIsInstalled(true);
			setShowPrompt(false);
			setDeferredPrompt(null);
		};

		window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
		window.addEventListener("appinstalled", handleAppInstalled);

		const isDev =
			location.hostname === "localhost" ||
			location.hostname.includes("192.168");
		if (isDev) {
			const timer = setTimeout(() => {
				if (!deferredPrompt && !isInstalled) {
					setShowPrompt(true);
				}
			}, 2000);

			return () => {
				clearTimeout(timer);
				window.removeEventListener(
					"beforeinstallprompt",
					handleBeforeInstallPrompt
				);
				window.removeEventListener("appinstalled", handleAppInstalled);
			};
		}

		return () => {
			window.removeEventListener(
				"beforeinstallprompt",
				handleBeforeInstallPrompt
			);
			window.removeEventListener("appinstalled", handleAppInstalled);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const handleInstallClick = async () => {
		const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
		const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

		if (isIOS && isSafari) {
			setInstructions("ios");
			return;
		}

		if (!deferredPrompt) {
			setInstructions("fallback");
			return;
		}

		try {
			await deferredPrompt.prompt();
			const { outcome } = await deferredPrompt.userChoice;

			if (outcome === "accepted") {
				setShowPrompt(false);
				setDeferredPrompt(null);
			}
		} catch (error) {
			console.error("Error installing app:", error);
		}
	};

	const handleDismiss = () => {
		setShowPrompt(false);
		setInstructions(null);
		localStorage.setItem(
			"time-together-install-dismissed",
			Date.now().toString()
		);
	};

	useEffect(() => {
		const dismissed = localStorage.getItem("time-together-install-dismissed");
		if (dismissed) {
			const dismissedTime = parseInt(dismissed);
			const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
			if (dismissedTime > dayAgo) {
				setShowPrompt(false);
			}
		}
	}, []);

	if (isInstalled || !showPrompt) {
		return null;
	}

	const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
	const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

	return (
		<div className='fixed bottom-0 left-0 right-0 z-50 p-4 animate-slide-up'>
			<div className='max-w-md mx-auto bg-white/95 backdrop-blur-xl rounded-3xl border border-gray-200/50 shadow-2xl ios-card overflow-hidden'>
				<div className='p-6'>
					<AnimatePresence mode='wait' initial={false}>
						{instructions ? (
							<motion.div
								key='instructions'
								initial={{ opacity: 0, x: 16 }}
								animate={{ opacity: 1, x: 0 }}
								exit={{ opacity: 0, x: -16 }}
								transition={{ duration: 0.2 }}
							>
								<InstructionsPanel
									kind={instructions}
									onBack={() => setInstructions(null)}
									onDismiss={handleDismiss}
								/>
							</motion.div>
						) : (
							<motion.div
								key='cta'
								initial={{ opacity: 0, x: -16 }}
								animate={{ opacity: 1, x: 0 }}
								exit={{ opacity: 0, x: 16 }}
								transition={{ duration: 0.2 }}
								className='flex items-start gap-4'
							>
								<div className='w-12 h-12 bg-gradient-to-br from-sky-600 to-cyan-600 rounded-2xl flex items-center justify-center text-white flex-shrink-0'>
									<Smartphone size={24} />
								</div>
								<div className='flex-1'>
									<h3 className='font-display text-xl font-medium tracking-tight text-black mb-1'>
										Install TimeTogether
									</h3>
									<p className='text-sm text-gray-600 mb-4'>
										{isIOS && isSafari
											? "Add to your Home Screen for the best experience."
											: "Get the full app — works offline, feels native."}
									</p>
									<div className='flex gap-3'>
										<button
											onClick={handleInstallClick}
											className='flex-1 bg-sky-600 text-white py-3 px-4 rounded-2xl text-sm font-medium native-button shadow-lg shadow-sky-600/25'
										>
											{isIOS && isSafari ? "Show Instructions" : "Install App"}
										</button>
										<button
											onClick={handleDismiss}
											className='px-4 py-3 text-gray-500 text-sm font-medium native-button'
										>
											Not now
										</button>
									</div>
								</div>
								<button
									onClick={handleDismiss}
									aria-label='Dismiss install prompt'
									className='w-8 h-8 bg-gray-100/80 rounded-full flex items-center justify-center text-gray-500 native-button flex-shrink-0'
								>
									<X size={16} />
								</button>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			</div>
		</div>
	);
}

interface InstructionsPanelProps {
	kind: InstructionsKind;
	onBack: () => void;
	onDismiss: () => void;
}

function InstructionsPanel({
	kind,
	onBack,
	onDismiss,
}: InstructionsPanelProps) {
	const steps =
		kind === "ios"
			? [
					"Tap the Share button at the bottom of Safari.",
					'Scroll down and tap "Add to Home Screen".',
					'Tap "Add" — TimeTogether will appear on your Home Screen.',
				]
			: [
					"Chrome: click the install icon in the address bar.",
					"Safari: tap Share, then Add to Home Screen.",
					"Edge: open the menu, then Apps → Install TimeTogether.",
				];

	const heading =
		kind === "ios" ? "Add to Home Screen" : "Install TimeTogether";

	return (
		<div>
			<div className='flex items-center justify-between mb-3'>
				<button
					onClick={onBack}
					className='flex items-center gap-1 text-sm text-gray-500 native-button -ml-1 px-1 py-1'
					aria-label='Back'
				>
					<ArrowLeft size={16} />
					<span>Back</span>
				</button>
				<button
					onClick={onDismiss}
					aria-label='Dismiss install prompt'
					className='w-8 h-8 bg-gray-100/80 rounded-full flex items-center justify-center text-gray-500 native-button'
				>
					<X size={16} />
				</button>
			</div>
			<h3 className='font-display text-xl font-medium tracking-tight text-black mb-3'>
				{heading}
			</h3>
			<ol className='space-y-3 text-sm text-gray-700'>
				{steps.map((step, i) => (
					<li key={i} className='flex gap-3'>
						<span className='flex-shrink-0 w-6 h-6 rounded-full bg-sky-100 text-sky-700 font-medium flex items-center justify-center text-xs'>
							{i + 1}
						</span>
						<span className='pt-0.5'>{step}</span>
					</li>
				))}
			</ol>
		</div>
	);
}
