/**
 * Bauhaus building blocks shared by the home page composer, generated course covers and decorations.
 * A composition is a grid of tiles; each tile is a background color with one shape on top.
 */

export const BH_COLORS = {
	blue: '#1E3F8F',
	red: '#D72B1F',
	yellow: '#F2B705',
	ink: '#141414',
	paper: '#F2E9DC'
} as const;

export type BhColor = keyof typeof BH_COLORS;
export type BhShape = 'circle' | 'quarter' | 'half' | 'triangle' | 'square' | 'none';

export const SHAPES: BhShape[] = ['circle', 'quarter', 'half', 'triangle', 'square', 'none'];
export const COLORS: BhColor[] = ['blue', 'red', 'yellow', 'ink', 'paper'];

export const SHAPE_LABEL: Record<BhShape, string> = {
	circle: 'lingkaran',
	quarter: 'seperempat lingkaran',
	half: 'setengah lingkaran',
	triangle: 'segitiga',
	square: 'persegi',
	none: 'kosong'
};
export const COLOR_LABEL: Record<BhColor, string> = {
	blue: 'biru',
	red: 'merah',
	yellow: 'kuning',
	ink: 'hitam',
	paper: 'krem'
};

export type Tile = {
	shape: BhShape;
	/** Quarter turns. Never wrapped, so the CSS transition always spins forward. */
	turns: number;
	bg: BhColor;
	fg: BhColor;
};

/** Path data in a 1×1 box (rotation is applied around its center). */
export const SHAPE_PATH: Record<Exclude<BhShape, 'none'>, string> = {
	circle: 'M.5 .1a.4 .4 0 1 1 0 .8a.4 .4 0 1 1 0-.8Z',
	quarter: 'M0 0H1A1 1 0 0 1 0 1Z',
	half: 'M0 1A.5 .5 0 0 1 1 1Z',
	triangle: 'M0 1L1 0V1Z',
	square: 'M.2 .2H.8V.8H.2Z'
};

/** Small deterministic PRNG (mulberry32), so a course title always gets the same cover. */
export function rng(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function hash(text: string) {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
	return h >>> 0;
}

const pick = <T>(rand: () => number, list: readonly T[]) => list[Math.floor(rand() * list.length)];

/** A random tile whose shape color differs from its background. */
export function randomTile(rand: () => number = Math.random, turns = 0): Tile {
	const bg = pick(rand, COLORS);
	const fg = pick(
		rand,
		COLORS.filter((c) => c !== bg)
	);
	const shape = pick(rand, SHAPES.slice(0, 5));
	return { shape, bg, fg, turns: turns + Math.floor(rand() * 4) };
}

export function randomComposition(count: number, rand: () => number = Math.random, previous?: Tile[]) {
	return Array.from({ length: count }, (_, i) => randomTile(rand, previous?.[i]?.turns ?? 0));
}
