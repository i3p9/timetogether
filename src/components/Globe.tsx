import { useEffect, useMemo, useRef } from "react";
import createGlobe from "../vendor/cobeSun";
import { getTimezoneRecord } from "../data/timezones";
import { getSubsolarPoint, type Subsolar } from "../utils/subsolar";
import { getSkyColors } from "../utils/skyColor";
import type { Friend, GlobeFrameRate } from "../types";

type GlobeInstance = {
	update: (opts: Record<string, unknown>) => void;
	destroy: () => void;
};

interface GlobeProps {
	friends: Friend[];
	currentTime: Date;
	frameRateLimit: GlobeFrameRate;
	userTimezone: string;
	onMarkerTap?: (friendId: string) => void;
}

interface Rgb {
	r: number;
	g: number;
	b: number;
}

interface FriendMarker {
	friendId: string;
	name: string;
	latLon: [number, number];
	location: [number, number];
	size: number;
	color: [number, number, number];
	night: boolean;
}

const AUTO_ROTATE_SPEED = 0.0015; // rad/frame at 60fps
const IDLE_BEFORE_AUTOROTATE_MS = 2500;
const SIXTY_FPS_FRAME_MS = 1000 / 60;
// iOS-style flick inertia tuned against UIScrollView decelerationRate.normal.
// Decay per 60fps frame; velocity is rad/frame. Below MIN_V the coast stops.
const INERTIA_DECAY = 0.95;
const MIN_V = 0.00025;
// How much of the raw pointer velocity carries into the coast on release.
const FLICK_GAIN = 0.9;
// EMA smoothing on drag velocity so a final slow pixel doesn't kill the flick.
const V_SMOOTHING = 0.35;

export function Globe({
	friends,
	currentTime,
	frameRateLimit,
	userTimezone,
	onMarkerTap,
}: GlobeProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const wrapperRef = useRef<HTMLDivElement>(null);
	const labelRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
	const globeRef = useRef<GlobeInstance | null>(null);
	const markersRef = useRef<FriendMarker[]>([]);

	const minuteKey = Math.floor(currentTime.getTime() / 60_000);

	const home = useMemo(() => {
		const record = getTimezoneRecord(userTimezone);
		return record ? { lat: record.lat, lon: record.lon } : { lat: 0, lon: 0 };
	}, [userTimezone]);

	const markers = useMemo<FriendMarker[]>(() => {
		return friends
			.map((friend) => {
				const record = getTimezoneRecord(friend.timezone);
				if (!record) return null;
				const sky = getSkyColors(currentTime, friend.timezone);
				const color = hexToRgb(sky.isDark ? sky.top : sky.bottom);
				return {
					friendId: friend.id,
					name: friend.name,
					latLon: [record.lat, record.lon] as [number, number],
					location: [record.lat, record.lon] as [number, number],
					size: sky.isDark ? 0.05 : 0.07,
					color: [color.r, color.g, color.b] as [number, number, number],
					night: sky.isDark,
				};
			})
			.filter((m): m is FriendMarker => m !== null);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [friends, minuteKey]);

	useEffect(() => {
		const canvas = canvasRef.current;
		const wrapper = wrapperRef.current;
		if (!canvas || !wrapper) return;

		const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
		const prefersReducedMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)"
		).matches;
		const targetFrameMs =
			frameRateLimit === "max" ? 0 : 1000 / frameRateLimit;
		const dpr = Math.min(coarsePointer ? 1.5 : 2, window.devicePixelRatio || 1);
		let width = wrapper.clientWidth || 360;
		let height = wrapper.clientHeight || 360;

		const drag = {
			dragging: false,
			lastX: 0,
			lastY: 0,
			lastMoveTime: 0,
			phi: 0, // user-applied offset (longitude)
			theta: 0.1, // user-applied offset (elevation)
			autoPhi: 0,
			lastInteraction: 0,
			// Smoothed instantaneous velocity while dragging (rad/frame). On
			// release we freeze these into vFlingPhi / vFlingTheta and coast.
			vSamplePhi: 0,
			vSampleTheta: 0,
			vFlingPhi: 0,
			vFlingTheta: 0,
		};

		// Orient the camera on the user's home location so the terminator is
		// visible across the rendered face (when it's night at home, the day
		// side peeks in from the edge, and vice versa).
		const cameraPhi = (lonDeg: number) =>
			-Math.PI / 2 - (lonDeg * Math.PI) / 180;
		const cameraTheta = (latDeg: number) => (latDeg * Math.PI) / 180;

		const initialSun = sunDirectionFromSubsolar(getSubsolarPoint());

		const globe = createGlobe(canvas, {
			devicePixelRatio: dpr,
			width: width * dpr,
			height: height * dpr,
			phi: cameraPhi(home.lon),
			theta: cameraTheta(home.lat) + drag.theta,
			dark: 1,
			diffuse: 1.4,
			mapSamples: coarsePointer ? 10_000 : 16_000,
			mapBrightness: 5.2,
			mapBaseBrightness: 0.06,
			baseColor: [0.38, 0.45, 0.58],
			markerColor: [1, 0.75, 0.4],
			glowColor: [0.22, 0.27, 0.45],
			sunDirection: initialSun,
			nightColor: [0.14, 0.18, 0.3],
			markers: markersRef.current,
		}) as GlobeInstance;
		globeRef.current = globe;

		let rafId = 0;
		let lastFrameAt = performance.now();

		const tick = (frameAt: number) => {
			if (document.hidden) {
				lastFrameAt = frameAt;
				rafId = requestAnimationFrame(tick);
				return;
			}

			const elapsedMs = frameAt - lastFrameAt;
			if (targetFrameMs > 0 && elapsedMs < targetFrameMs) {
				rafId = requestAnimationFrame(tick);
				return;
			}
			lastFrameAt = frameAt;

			const now = Date.now();
			const frameUnits = elapsedMs / SIXTY_FPS_FRAME_MS;
			const sub = getSubsolarPoint();
			const sunDir = sunDirectionFromSubsolar(sub);

			// Apply flick-inertia when the finger has lifted. Decays per frame;
			// stops (and hands back to auto-rotate) once velocity rounds to zero.
			if (!drag.dragging) {
				if (Math.abs(drag.vFlingPhi) > MIN_V) {
					drag.phi += drag.vFlingPhi * frameUnits;
					drag.vFlingPhi *= INERTIA_DECAY ** frameUnits;
				} else {
					drag.vFlingPhi = 0;
				}
				if (Math.abs(drag.vFlingTheta) > MIN_V) {
					drag.theta += drag.vFlingTheta * frameUnits;
					drag.vFlingTheta *= INERTIA_DECAY ** frameUnits;
				} else {
					drag.vFlingTheta = 0;
				}
			}

			// Auto-rotate only after the flick has fully settled AND the user's
			// been idle past the threshold, so a gentle flick doesn't snap into
			// auto-spin the instant it decays.
			const coasting =
				drag.vFlingPhi !== 0 || drag.vFlingTheta !== 0;
			if (
				!prefersReducedMotion &&
				!drag.dragging &&
				!coasting &&
				now - drag.lastInteraction > IDLE_BEFORE_AUTOROTATE_MS
			) {
				drag.autoPhi += AUTO_ROTATE_SPEED * frameUnits;
			}

			const phi = cameraPhi(home.lon) + drag.phi + drag.autoPhi;
			const theta = clamp(
				cameraTheta(home.lat) + drag.theta,
				-Math.PI / 2 + 0.15,
				Math.PI / 2 - 0.15
			);

			globe.update({
				phi,
				theta,
				sunDirection: sunDir,
				width: width * dpr,
				height: height * dpr,
			});
			projectLabels(
				markersRef.current,
				phi,
				theta,
				width,
				height,
				labelRefs.current
			);

			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);

		const resize = () => {
			const rect = wrapper.getBoundingClientRect();
			width = rect.width;
			height = rect.height;
		};
		resize();
		window.addEventListener("resize", resize);

		const onPointerDown = (e: PointerEvent) => {
			drag.dragging = true;
			drag.lastX = e.clientX;
			drag.lastY = e.clientY;
			drag.lastMoveTime = performance.now();
			drag.lastInteraction = Date.now();
			// Grabbing a spinning globe stops the coast — UIScrollView pattern.
			drag.vFlingPhi = 0;
			drag.vFlingTheta = 0;
			drag.vSamplePhi = 0;
			drag.vSampleTheta = 0;
			// Auto-rotate is resumed from wherever the coast stopped so it
			// doesn't snap back.
			canvas.style.cursor = "grabbing";
			try {
				canvas.setPointerCapture(e.pointerId);
			} catch {
				// ignore
			}
		};
		const onPointerMove = (e: PointerEvent) => {
			if (!drag.dragging) return;
			const dx = e.clientX - drag.lastX;
			const dy = e.clientY - drag.lastY;
			drag.lastX = e.clientX;
			drag.lastY = e.clientY;
			// Horizontal drag controls phi (spin); vertical drag controls theta (tilt).
			const deltaPhi = dx / 180;
			const deltaTheta = dy / 180;
			drag.phi += deltaPhi;
			drag.theta += deltaTheta;

			// Convert px/ms into rad/frame (60 fps frame = ~16.67 ms) and
			// smooth with an EMA so a single slow frame at lift doesn't zero
			// the flick.
			const nowHR = performance.now();
			const dt = Math.max(1, nowHR - drag.lastMoveTime);
			drag.lastMoveTime = nowHR;
			const instVPhi = (deltaPhi / dt) * 16.6667;
			const instVTheta = (deltaTheta / dt) * 16.6667;
			drag.vSamplePhi =
				drag.vSamplePhi * (1 - V_SMOOTHING) + instVPhi * V_SMOOTHING;
			drag.vSampleTheta =
				drag.vSampleTheta * (1 - V_SMOOTHING) + instVTheta * V_SMOOTHING;

			drag.lastInteraction = Date.now();
		};
		const onPointerUp = (e: PointerEvent) => {
			if (!drag.dragging) return;
			drag.dragging = false;
			drag.lastInteraction = Date.now();
			// If the last move was a pause (finger held still before lift),
			// the sample velocity has already decayed toward zero via the EMA
			// — no flick to commit. Otherwise hand the smoothed velocity to
			// the coast.
			const stalled =
				drag.lastMoveTime > 0 && performance.now() - drag.lastMoveTime > 80;
			drag.vFlingPhi = stalled ? 0 : drag.vSamplePhi * FLICK_GAIN;
			drag.vFlingTheta = stalled ? 0 : drag.vSampleTheta * FLICK_GAIN;
			canvas.style.cursor = "grab";
			try {
				canvas.releasePointerCapture(e.pointerId);
			} catch {
				// ignore
			}
		};

		canvas.addEventListener("pointerdown", onPointerDown);
		canvas.addEventListener("pointermove", onPointerMove);
		canvas.addEventListener("pointerup", onPointerUp);
		canvas.addEventListener("pointercancel", onPointerUp);

		return () => {
			cancelAnimationFrame(rafId);
			globe.destroy();
			globeRef.current = null;
			window.removeEventListener("resize", resize);
			canvas.removeEventListener("pointerdown", onPointerDown);
			canvas.removeEventListener("pointermove", onPointerMove);
			canvas.removeEventListener("pointerup", onPointerUp);
			canvas.removeEventListener("pointercancel", onPointerUp);
		};
	}, [frameRateLimit, home]);

	// Keep the globe's marker buffer in sync without recreating the context.
	// Destroy/recreate on every friends change leaks cobe's wrapper <div>s
	// around the canvas and can leave the last cycle rendering blank.
	useEffect(() => {
		markersRef.current = markers;
		globeRef.current?.update({ markers });
	}, [markers]);

	return (
		<div
			ref={wrapperRef}
			className='globe-wrapper relative w-full h-full select-none'
		>
			<canvas
				ref={canvasRef}
				style={{
					width: "100%",
					height: "100%",
					touchAction: "none",
					cursor: "grab",
					contain: "strict",
				}}
			/>
			<div className='globe-labels pointer-events-none absolute inset-0'>
				{markers.map((m) => (
					<button
						key={m.friendId}
						type='button'
						ref={(el) => {
							if (el) labelRefs.current.set(m.friendId, el);
							else labelRefs.current.delete(m.friendId);
						}}
						className={`globe-label absolute pointer-events-auto ${
							m.night ? "globe-label-night" : "globe-label-day"
						}`}
						onClick={(e) => {
							e.stopPropagation();
							onMarkerTap?.(m.friendId);
						}}
					>
						{m.name}
					</button>
				))}
			</div>
		</div>
	);
}

function projectLabels(
	markers: FriendMarker[],
	phi: number,
	theta: number,
	width: number,
	height: number,
	refs: Map<string, HTMLButtonElement>
): void {
	// Ported from cobe's U + O projection functions.
	const cosPhi = Math.cos(phi);
	const sinPhi = Math.sin(phi);
	const cosTheta = Math.cos(theta);
	const sinTheta = Math.sin(theta);
	const aspect = width / height;

	for (const m of markers) {
		const el = refs.get(m.friendId);
		if (!el) continue;

		const [lat, lon] = m.latLon;
		const latRad = (lat * Math.PI) / 180;
		const lonRad = (lon * Math.PI) / 180 - Math.PI;
		const c = Math.cos(latRad);
		const ax = -c * Math.cos(lonRad);
		const ay = Math.sin(latRad);
		const az = c * Math.sin(lonRad);

		// Apply cobe's rotation (matches vertex shader `be`).
		const lx = cosPhi * ax + sinPhi * az;
		const ly = sinPhi * sinTheta * ax + cosTheta * ay - cosPhi * sinTheta * az;
		const lz = -sinPhi * cosTheta * ax + sinTheta * ay + cosPhi * cosTheta * az;

		// Front/back visibility: cobe uses z>=0 OR |xy|^2 >= 0.64 (which catches
		// the globe-edge horizon). For labels we want strict front-facing only.
		const visible = lz >= 0.05;
		if (!visible) {
			el.style.opacity = "0";
			el.style.pointerEvents = "none";
			continue;
		}

		// cobe elevates markers slightly above sphere surface (0.8 + elevation),
		// with default markerElevation 0.05 → radius 0.85.
		const r = 0.85;
		const sx = lx * r;
		const sy = ly * r;
		// cobe's orthographic projection, scale=1, offset=[0,0]:
		//   clipX = sx / aspect
		//   clipY = sy
		// → screen % = (clip + 1) / 2
		const px = ((sx / aspect + 1) / 2) * width;
		const py = (1 - (sy + 1) / 2) * height; // invert Y for DOM (origin top-left)

		el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, calc(-100% - 10px))`;
		el.style.opacity = String(Math.min(1, lz * 2 + 0.2));
		el.style.pointerEvents = "auto";
	}
}

function clamp(v: number, lo: number, hi: number): number {
	return Math.max(lo, Math.min(hi, v));
}

// Unit vector from Earth center to the subsolar point, in the same world-space
// convention cobe's vertex shader uses for marker positions — must match cobe's
// internal `U(lat, lon)` so the shader's dot(normal, sunDir) aligns with the
// rendered continents.
function sunDirectionFromSubsolar(sub: Subsolar): [number, number, number] {
	const latRad = (sub.lat * Math.PI) / 180;
	const lonRad = (sub.lon * Math.PI) / 180 - Math.PI;
	const c = Math.cos(latRad);
	return [-c * Math.cos(lonRad), Math.sin(latRad), c * Math.sin(lonRad)];
}

function hexToRgb(hex: string): Rgb {
	const value = hex.replace("#", "");
	const n = parseInt(value, 16);
	return {
		r: ((n >> 16) & 0xff) / 255,
		g: ((n >> 8) & 0xff) / 255,
		b: (n & 0xff) / 255,
	};
}
