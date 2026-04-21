import type { COBEOptions } from "cobe";

export interface CobeSunOptions extends COBEOptions {
	/** Unit vector (world space) pointing from Earth center toward the sun. */
	sunDirection?: [number, number, number];
	/** Base color tint on the unlit hemisphere. Blends with baseColor across the terminator. */
	nightColor?: [number, number, number];
}

export interface CobeSunGlobe {
	update: (state: Partial<CobeSunOptions>) => void;
	destroy: () => void;
}

declare const createGlobe: (
	canvas: HTMLCanvasElement,
	opts: CobeSunOptions
) => CobeSunGlobe;

export default createGlobe;
