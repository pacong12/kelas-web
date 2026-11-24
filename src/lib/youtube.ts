/**
 * YouTube helpers. A lesson video's `ref` may be a bare video ID or any common YouTube link
 * (watch?v=, youtu.be/, /embed/, /shorts/, /live/, m./music. hosts), optionally with a start time.
 */

const ID = /^[A-Za-z0-9_-]{11}$/;

export function youTubeId(input: string | null | undefined): string | null {
	const s = input?.trim();
	if (!s) return null;
	if (ID.test(s)) return s;
	let url: URL;
	try {
		url = new URL(s.includes('://') ? s : `https://${s}`);
	} catch {
		return null;
	}
	const host = url.hostname.replace(/^(www|m|music)\./, '');
	let id: string | null = null;
	if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
	else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
		id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/)?.[1] ?? null;
	}
	return id && ID.test(id) ? id : null;
}

/** Start offset from a link (?t=90, ?t=1m30s, ?start=90), in seconds. */
export function youTubeStart(input: string | null | undefined): number {
	if (!input?.includes('://') && !input?.includes('youtu')) return 0;
	try {
		const url = new URL(input.includes('://') ? input : `https://${input}`);
		const t = url.searchParams.get('t') ?? url.searchParams.get('start');
		if (!t) return 0;
		if (/^\d+$/.test(t)) return Number(t);
		const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
		return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
	} catch {
		return 0;
	}
}

type YTPlayer = {
	getCurrentTime(): number;
	destroy(): void;
};
type YTNamespace = {
	Player: new (
		el: HTMLElement,
		opts: {
			videoId: string;
			host?: string;
			playerVars?: Record<string, string | number>;
			events?: { onStateChange?: (e: { data: number }) => void };
		}
	) => YTPlayer;
	PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
};

declare global {
	interface Window {
		YT?: YTNamespace;
		onYouTubeIframeAPIReady?: () => void;
	}
}

let loading: Promise<YTNamespace> | null = null;

/** Loads the YouTube IFrame Player API once (needed to read playback position and the "ended" event). */
export function loadYouTubeApi(): Promise<YTNamespace> {
	if (window.YT?.Player) return Promise.resolve(window.YT);
	loading ??= new Promise((resolve, reject) => {
		const previous = window.onYouTubeIframeAPIReady;
		window.onYouTubeIframeAPIReady = () => {
			previous?.();
			resolve(window.YT!);
		};
		const script = document.createElement('script');
		script.src = 'https://www.youtube.com/iframe_api';
		script.async = true;
		script.onerror = () => {
			loading = null;
			reject(new Error('YouTube API gagal dimuat.'));
		};
		document.head.append(script);
	});
	return loading;
}

export type { YTPlayer };
