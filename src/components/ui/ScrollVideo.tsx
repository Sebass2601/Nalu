"use client";

import { type ReactNode, type Ref, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { MOBILE_PORTRAIT_QUERY, useMediaQuery } from "./PhoneOrDesktop";
import {
    afterTap,
    afterTransition,
    afterVideoEnds,
    coverPoint,
    dissolve,
    HOLD_POINT,
    type Phase,
    revealAmount,
} from "./scrollVideoTimeline";
import { ScrollDownHint } from "./ScrollDownHint";
import { ScrollVideoCurtain } from "./ScrollVideoCurtain";

// Share of a video's length an overlay takes to fade in once its moment arrives.
const REVEAL_SPAN = 0.08;
// How far an overlay rises as it fades in, in pixels.
const REVEAL_RISE = 16;
// Overlays are kept below the fixed navbar (96px) and clear of the screen's bottom edge.
const SAFE_TOP = 96 + 12;
const SAFE_BOTTOM = 12;
// Longest wait for a downloaded video to be primed before the page opens anyway.
const PRIME_TIMEOUT_MS = 1500;

// How often the videos are checked for having started playing by themselves.
const WATCHDOG_MS = 200;
// How long the page must stay visible after being hidden before it starts over.
const WAKE_SETTLE_MS = 300;
// Longest a restart may take before the page is reloaded instead.
const REVIVE_TIMEOUT_MS = 8000;
// Longest wait for a downloaded video to report its size and length.
const METADATA_TIMEOUT_MS = 5000;
// The videos the page waits for before it opens. The rest download one at a time
// behind them, in the order they are reached.
const OPENING_VIDEOS = 4;

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

// Where a freshly loaded video is parked: its first frame. Not exactly 0, because
// seeking to 0 straight after loading can leave the picture blank in Safari
// (WebKit bug 225963).
const FIRST_FRAME = 0.001;
// How far a paused video may drift from where it was sent before it counts as running.
const DRIFT_TOLERANCE = 0.2;
// Times a video may be caught running before its element is replaced.
const MAX_DRIFTS = 2;

// Videos play only when a tap (or the castle running into the first room) says so,
// and as the last resort in `attach`. Anything else that starts one (the browser
// resuming media when the phone wakes, say) is stopped at once, so nothing on
// screen moves that the visitor did not ask for.
const priming = new WeakSet<HTMLMediaElement>();
// Videos playing because the page started them.
const allowed = new WeakSet<HTMLMediaElement>();
// Elements already given their video, so each is loaded once. A restart brings new
// elements, which are not in it.
const attached = new WeakSet<HTMLMediaElement>();

// Where each video was last sent, to catch one that moves on by itself.
const wanted = new WeakMap<HTMLMediaElement, number>();
function seekTo(video: HTMLMediaElement, time: number) {
    wanted.set(video, time);
    video.currentTime = time;
}

/**
 * Resolves true once `video` has finished seeking and has a frame to show, or false
 * after `timeout` ms. A seek in progress drops a video back to "metadata only", so
 * the frame events that arrive meanwhile are not, on their own, enough.
 */
function frameShown(video: HTMLMediaElement, timeout: number) {
    return new Promise<boolean>(resolve => {
        const events = ["seeked", "loadeddata", "canplay"] as const;
        const finish = (shown: boolean) => {
            clearTimeout(timer);
            events.forEach(type => video.removeEventListener(type, check));
            resolve(shown);
        };
        const check = () => {
            if (!video.seeking && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) finish(true);
        };
        const timer = setTimeout(() => finish(false), timeout);
        events.forEach(type => video.addEventListener(type, check));
        check();
    });
}

type Download = {
    /** The in-memory copy, once it has arrived. */
    url: Promise<string>;
    /** How much has arrived, 0 to 1. */
    fraction: number;
    /** Told whenever `fraction` moves on by a whole percent. */
    listeners: Set<(fraction: number) => void>;
};

// Every video downloaded during this visit, by file. Kept, and never released, for
// as long as the page is open: Next keeps the castle page alive but hidden while
// the visitor looks at another section, with its <video> elements still pointing at
// these copies. Releasing them on the way out left those elements pointing at
// nothing, which on an iPhone shows as a blank blue screen on the way back. Kept
// here, a return (or a remount) reuses them instead of downloading 60 MB again.
const downloads = new Map<string, Download>();

function download(src: string): Download {
    const existing = downloads.get(src);
    if (existing) return existing;
    const entry: Download = { url: Promise.resolve(""), fraction: 0, listeners: new Set() };
    entry.url = (async () => {
        const response = await fetch(src);
        if (!response.ok || !response.body) throw new Error(`${src} (${response.status})`);
        const total = Number(response.headers.get("content-length")) || 0;
        const reader = response.body.getReader();
        const chunks: Uint8Array<ArrayBuffer>[] = [];
        let received = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.length;
            // Told only when the whole percent changes, not on every chunk.
            const fraction = total ? Math.floor((received / total) * 100) / 100 : 0;
            if (fraction !== entry.fraction) {
                entry.fraction = fraction;
                entry.listeners.forEach(listener => listener(fraction));
            }
        }
        return URL.createObjectURL(new Blob(chunks, { type: "video/mp4" }));
    })();
    // A failed download is forgotten, so the next visit to the page tries again.
    entry.url.catch(() => downloads.delete(src));
    downloads.set(src, entry);
    return entry;
}

/**
 * Loads `url` into `video` and leaves it paused on its first frame, ready to seek.
 * Also used to bring a video back after the phone has slept, with the same `url`.
 */
async function attach(video: HTMLVideoElement, url: string, report?: (message: string) => void) {
    video.muted = true;
    video.preload = "auto";
    // Both events, as iOS Safari can start a video ("playing") without a fresh "play".
    const holdStill = () => {
        if (priming.has(video) || allowed.has(video) || video.paused) return;
        video.pause();
        report?.("stopped a play nobody asked for");
    };
    video.onplay = holdStill;
    video.onplaying = holdStill;
    // Metadata, not `loadeddata`: iOS Safari loads no frame data until the video
    // is played, so waiting for frames here never ends.
    await Promise.race([
        new Promise<void>((resolve, reject) => {
            video.onloadedmetadata = () => resolve();
            video.onerror = () => reject(new Error(`${url} could not be decoded`));
            video.src = url;
            video.load();
        }),
        wait(METADATA_TIMEOUT_MS).then(() => {
            throw new Error("a video took too long to open");
        }),
    ]);
    // The first frame is fetched by seeking to it, not by playing. Playing and then
    // pausing at once is what iOS Safari gets wrong with in-memory (blob:) videos:
    // the pause can come late or not at all, and the video can keep running while
    // reporting itself paused (WebKit bugs 234066, 237323, 281024). On a reload the
    // files come from the cache in an instant, which brings the two closest together.
    seekTo(video, FIRST_FRAME);
    if (await frameShown(video, PRIME_TIMEOUT_MS)) return;

    // Last resort, for a browser that will not decode a frame without playing: play
    // once, and pause only after the play has taken hold, never straight after it.
    report?.("no frame without playing; playing once");
    priming.add(video);
    const playing = video.play();
    try {
        await Promise.race([playing, wait(PRIME_TIMEOUT_MS)]);
    } catch {
        // Refused (Low Power Mode, say): the seek above will have to do.
    }
    priming.delete(video);
    video.pause();
    // If the play only takes hold later, pause again then.
    playing.then(() => video.pause(), () => {});
    seekTo(video, FIRST_FRAME);
}

export type ScrollOverlay = {
    key: string;
    /** Where its centre sits in the video frame, as fractions of the frame's width and height. */
    x: number;
    y: number;
    /** How far through its video (0 to 1) it starts to appear. */
    revealAt: number;
    /** Size multiplier. */
    scale?: number;
    node: ReactNode;
};

export type ScrollScene = {
    /** MP4 file. Prepare it with `pnpm video:encode-scroll`. */
    src: string;
    overlays?: ScrollOverlay[];
};

type Props = {
    /** Videos in play order, each with whatever floats over it. */
    scenes: ScrollScene[];
    /** How long the dark-blue passage from one video to the next takes, in ms. */
    transitionMs?: number;
    /** Blur at the darkest point of a dissolve, in pixels. */
    maxBlur?: number;
    /** Shows a readout of progress and playheads. */
    debug?: boolean;
};

/**
 * Videos filling the screen that move only when it is tapped. The first (the
 * castle) stands still until a tap plays it, and runs straight on into the second.
 * From there each video plays once and stays on its last frame; a tap anywhere but
 * a button passes through the dark blue of the site to the next, which plays. After
 * the last, a tap leads back to the first, standing still, and it all starts over.
 *
 * Named for the scroll that drove it at first; the rules now live in
 * `scrollVideoTimeline`.
 */
export function ScrollVideo({ scenes, transitionMs = 1500, maxBlur = 24, debug = false }: Props) {
    const stageRef = useRef<HTMLDivElement>(null);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const overlayRefs = useRef<(HTMLDivElement | null)[]>([]);
    const sources = scenes.map(scene => scene.src);
    const overlays = scenes.flatMap((scene, sceneIndex) =>
        (scene.overlays ?? []).map(overlay => ({ ...overlay, sceneIndex })),
    );
    const hudRef = useRef<HTMLDivElement>(null);
    const ornamentRef = useRef<HTMLDivElement>(null);
    // Download progress per video, 0 to 1, in whole percents.
    const [loaded, setLoaded] = useState<number[]>([]);
    // Bumped each time a download finishes, so it gets loaded into its element.
    const [fetched, setFetched] = useState(0);
    // Which videos are loaded and still in their current elements. The ref is the
    // same list for the drawing loop, which reads it every frame without rendering.
    const [primed, setPrimed] = useState<boolean[]>([]);
    const primedRef = useRef<boolean[]>([]);
    // A video the visitor moved on to before it arrived. The transition waits in its
    // solid blue under a curtain until it is ready, then carries on into it.
    const [hold, setHold] = useState<{ index: number; id: number } | null>(null);
    const holdRef = useRef<number | null>(null);
    // Handles a tap on the stage; set while the videos are ready.
    const tapRef = useRef<(() => void) | null>(null);
    // Whether the visitor has tapped yet, which retires the hint.
    const [tapped, setTapped] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // Counts returns to the page after it was hidden. Each one starts the videos over
    // in brand-new <video> elements, since a phone can leave the old ones stuck.
    const [session, setSession] = useState(0);
    // The downloaded copies, kept for loading into those new elements.
    const urlsRef = useRef<string[]>([]);
    // Starts the videos over in new elements; set while they are ready.
    const restartRef = useRef<((why: string) => void) | null>(null);
    const logRef = useRef<HTMLDivElement>(null);
    const log = useEventLog(debug, logRef);
    const sourceKey = sources.join("|");
    const opening = Math.min(OPENING_VIDEOS, sources.length);
    // The page opens once the opening videos are in place, not all of them.
    const ready = opening > 0 && Array.from({ length: opening }, (_, i) => primed[i] === true).every(Boolean);

    // A reload opens at the top, not wherever the browser last left the page.
    useEffect(() => {
        const previous = history.scrollRestoration;
        history.scrollRestoration = "manual";
        window.scrollTo({ top: 0, behavior: "instant" });
        return () => {
            history.scrollRestoration = previous;
        };
    }, []);

    // Nothing downloads until the page is seen on a phone held upright. Latched, so
    // turning the phone sideways mid-download does not throw away what has arrived.
    const isMobilePortrait = useMediaQuery(MOBILE_PORTRAIT_QUERY);
    const [started, setStarted] = useState(false);
    if (isMobilePortrait && !started) setStarted(true);

    // Each file is downloaded whole into memory before it is shown, so it starts at
    // once and never stalls to buffer (see `download`).
    // The opening videos download together; the rest follow one at a time, in order,
    // so the next one the visitor reaches is always the one arriving first. Leaving
    // the page stops only the listening: a download under way carries on, and is
    // waiting on the way back.
    useEffect(() => {
        if (!started) return;
        let cancelled = false;
        const unsubscribes: (() => void)[] = [];

        async function fetchInto(src: string, i: number) {
            const entry = download(src);
            const report = (fraction: number) => {
                if (!cancelled) setLoaded(previous => Object.assign([...previous], { [i]: fraction }));
            };
            report(entry.fraction);
            entry.listeners.add(report);
            unsubscribes.push(() => entry.listeners.delete(report));
            const url = await entry.url;
            entry.listeners.delete(report);
            if (cancelled) return;
            report(1);
            urlsRef.current[i] = url;
            setFetched(n => n + 1);
        }

        const startedAt = performance.now();
        const elapsed = () => `${Math.round(performance.now() - startedAt)} ms`;
        (async () => {
            await Promise.all(sources.slice(0, opening).map((src, i) => fetchInto(src, i)));
            log(`opening videos in ${elapsed()}`);
            for (let i = opening; i < sources.length && !cancelled; i++) await fetchInto(sources[i], i);
            log(`all videos in ${elapsed()}`);
        })().catch((e: Error) => {
            if (cancelled) return;
            log(`download failed: ${e.message}`);
            setError(e.message);
        });

        return () => {
            cancelled = true;
            unsubscribes.forEach(unsubscribe => unsubscribe());
        };
        // `sourceKey` stands in for `sources`, whose identity may change each render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sourceKey, started]);

    // Every downloaded video goes into its element as soon as both exist: when its
    // download finishes, and again into the new elements after a restart.
    useEffect(() => {
        urlsRef.current.forEach((url, i) => {
            const video = videoRefs.current[i];
            if (!url || !video || attached.has(video)) return;
            attached.add(video);
            attach(video, url, message => log(`v${i + 1} ${message}`)).then(
                () => {
                    // A restart may have replaced the element meanwhile.
                    if (videoRefs.current[i] !== video) return;
                    primedRef.current[i] = true;
                    setPrimed([...primedRef.current]);
                },
                (e: Error) => {
                    if (videoRefs.current[i] !== video) return;
                    if (session > 0) {
                        // The last resort after a restart: a fresh page, which always starts clean.
                        log(`restart failed (${e.message}), reloading`);
                        window.location.reload();
                        return;
                    }
                    log(`load failed: ${e.message}`);
                    setError(e.message);
                },
            );
        });
    }, [fetched, session, log]);

    // Turning the screen off, switching apps or coming back with the back button
    // all start the page over at the first video. Phones suspend video while the
    // page is hidden and do not reliably bring it back, so the old elements are
    // emptied and replaced, and the copies already in memory are loaded into new
    // ones under the curtain. Nothing is downloaded again.
    useEffect(() => {
        if (!ready) return;
        let wasHidden = false;
        let settle = 0;
        const restart = (why: string) => {
            restartRef.current = null;
            log(`restart (${why})`);
            for (const video of videoRefs.current) {
                if (!video) continue;
                video.pause();
                video.removeAttribute("src");
                video.load();
            }
            primedRef.current = [];
            setPrimed([]);
            holdRef.current = null;
            setHold(null);
            setSession(n => n + 1);
        };
        const onVisibilityChange = () => {
            log(document.visibilityState);
            clearTimeout(settle);
            if (document.visibilityState === "hidden") {
                wasHidden = true;
                return;
            }
            // Waits for the phone to finish waking: it can report the page visible
            // and hide it again within a moment, as when the lock screen is swiped.
            if (wasHidden) {
                settle = window.setTimeout(() => {
                    if (document.visibilityState === "visible") restart("shown again");
                }, WAKE_SETTLE_MS);
            }
        };
        const onPageShow = (event: PageTransitionEvent) => {
            log(`pageshow persisted=${event.persisted}`);
            if (event.persisted) restart("back from cache");
        };
        restartRef.current = restart;
        document.addEventListener("visibilitychange", onVisibilityChange);
        window.addEventListener("pageshow", onPageShow);
        return () => {
            restartRef.current = null;
            clearTimeout(settle);
            document.removeEventListener("visibilitychange", onVisibilityChange);
            window.removeEventListener("pageshow", onPageShow);
        };
    }, [ready, log]);

    // A restart that has not brought the opening videos back in time reloads the page.
    useEffect(() => {
        if (session === 0) return;
        if (ready) {
            log(`restarted, states ${videoRefs.current.map(v => v?.readyState ?? "-").join("")}`);
            return;
        }
        const timer = window.setTimeout(() => {
            log("restart took too long, reloading");
            window.location.reload();
        }, REVIVE_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [session, ready, log]);


    // Taps and the ends of videos move the page from one phase to the next (see
    // `scrollVideoTimeline`). Each frame of a playing video or a transition, every
    // video and overlay is styled straight through the DOM, with no React render; a
    // video standing still costs nothing.
    useEffect(() => {
        if (!ready) return;
        const stage = stageRef.current;
        const videos = videoRefs.current.filter((v): v is HTMLVideoElement => v != null);
        if (!stage || videos.length === 0) return;

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const passage = reduceMotion ? 0 : transitionMs;
        let phase: Phase = { kind: "still", index: 0 };
        let transitionStart = 0;
        let frame = 0;

        // Every time the videos become ready, they start from the castle, standing still:
        // also on the way back from another section, where they may have been left
        // anywhere.
        window.scrollTo({ top: 0, behavior: "instant" });
        videos.forEach((video, i) => {
            if (!primedRef.current[i] || video.seeking) return;
            if (Math.abs(video.currentTime - FIRST_FRAME) > 0.01) seekTo(video, FIRST_FRAME);
        });

        const playhead = (video: HTMLVideoElement) =>
            video.duration > 0 ? Math.min(1, video.currentTime / video.duration) : 0;

        const play = (video: HTMLVideoElement) => {
            allowed.add(video);
            wanted.delete(video);
            video.play().catch(() => {
                // Refused, as in Low Power Mode outside a tap: it waits on its frame,
                // and the next tap plays it from inside the gesture.
                allowed.delete(video);
                wanted.set(video, video.currentTime);
                log("a play was refused; waiting for a tap");
            });
        };
        const stop = (video: HTMLVideoElement) => {
            allowed.delete(video);
            video.pause();
            wanted.set(video, video.currentTime);
        };

        const enter = (next: Phase) => {
            const previous = phase;
            phase = next;
            log(`${previous.kind} → ${next.kind} ${next.kind === "transition" ? `v${next.from + 1}→v${next.to + 1}` : `v${next.index + 1}`}`);
            if (next.kind === "playing") play(videos[next.index]);
            if (next.kind === "still") stop(videos[next.index]);
            if (next.kind === "transition") {
                // The outgoing video freezes on the frame it had reached; the incoming
                // one waits, unseen, on its first.
                stop(videos[next.from]);
                if (primedRef.current[next.to] && next.to !== next.from) seekTo(videos[next.to], FIRST_FRAME);
                transitionStart = performance.now();
            }
            wake();
        };

        const tick = () => {
            frame = 0;
            const now = performance.now();
            const layers: ({ opacity: number; blur: number; presence: number } | null)[] = videos.map(() => null);
            let dip = 0;
            let moving = false;

            if (phase.kind === "transition") {
                let t = passage > 0 ? (now - transitionStart) / passage : 1;
                // The next video has not arrived: the transition waits in its solid blue.
                if (!primedRef.current[phase.to] && t >= HOLD_POINT) {
                    t = HOLD_POINT;
                    transitionStart = now - HOLD_POINT * passage;
                    if (holdRef.current == null) {
                        holdRef.current = phase.to;
                        log(`v${phase.to + 1} not here yet, holding`);
                        setHold({ index: phase.to, id: now });
                    }
                }
                if (t >= 1) {
                    holdRef.current = null;
                    // Back to its first frame, out of sight, for the next time round.
                    if (phase.from !== phase.to) seekTo(videos[phase.from], FIRST_FRAME);
                    enter(afterTransition(phase));
                    return;
                }
                const fade = dissolve(t);
                dip = fade.dip;
                layers[phase.from] = { opacity: fade.out, blur: (1 - fade.out) * maxBlur, presence: fade.out };
                if (phase.to !== phase.from || t >= HOLD_POINT) {
                    layers[phase.to] = { opacity: fade.into, blur: (1 - fade.into) * maxBlur, presence: fade.into };
                }
                moving = true;
            } else {
                const video = videos[phase.index];
                layers[phase.index] = { opacity: 1, blur: 0, presence: 1 };
                if (phase.kind === "playing") {
                    if (video.ended) {
                        enter(afterVideoEnds(phase, videos.length));
                        return;
                    }
                    // A refused play leaves it paused; the loop rests until a tap.
                    moving = !video.paused;
                }
            }

            const shortSide = Math.min(window.innerWidth, window.innerHeight);
            videos.forEach((video, i) => {
                const layer = primedRef.current[i] ? layers[i] : null;
                if (!layer || layer.opacity <= 0) {
                    video.style.visibility = "hidden";
                    return;
                }
                video.style.visibility = "visible";
                video.style.opacity = String(layer.opacity);
                const blur = reduceMotion ? 0 : layer.blur;
                video.style.filter = blur > 0.1 ? `blur(${blur}px)` : "none";
                // A blurred edge fades to transparent; growing the video by twice
                // the blur keeps that soft rim off screen.
                video.style.transform = `scale(${1 + (2 * blur) / shortSide})`;
            });

            const ornament = ornamentRef.current;
            if (ornament) {
                // Shows only near the darkest point, growing slightly as it comes.
                const amount = Math.min(1, Math.max(0, (dip - 0.6) / 0.4));
                ornament.style.opacity = String(amount);
                ornament.style.transform = `translate(-50%, -50%) scale(${0.92 + 0.08 * amount})`;
            }

            const stageSize = { width: stage.clientWidth, height: stage.clientHeight };
            overlays.forEach((overlay, i) => {
                const element = overlayRefs.current[i];
                const layer = primedRef.current[overlay.sceneIndex] ? layers[overlay.sceneIndex] : null;
                const video = videos[overlay.sceneIndex];
                if (!element || !video) return;

                const amount = layer ? revealAmount(playhead(video), overlay.revealAt, REVEAL_SPAN) * layer.presence : 0;
                element.style.visibility = amount > 0 ? "visible" : "hidden";
                if (amount === 0) return;

                // Pinned to its spot in the frame, wherever the crop puts it on this screen,
                // but never under the navbar or off the bottom.
                const scale = overlay.scale ?? 1;
                const halfHeight = (element.offsetHeight * scale) / 2;
                const spot = coverPoint(overlay, { width: video.videoWidth, height: video.videoHeight }, stageSize);
                const top = Math.min(
                    Math.max(spot.top, SAFE_TOP + halfHeight),
                    stageSize.height - SAFE_BOTTOM - halfHeight,
                );
                const rise = reduceMotion ? 0 : (1 - amount) * REVEAL_RISE;
                element.style.opacity = String(amount);
                element.style.transform =
                    `translate(${spot.left}px, ${top}px) translate(-50%, -50%) ` +
                    `translateY(${rise}px) scale(${scale})`;
                // Only pressable once it is clearly there.
                element.style.pointerEvents = amount > 0.6 ? "auto" : "none";
            });

            if (debug && hudRef.current) {
                hudRef.current.textContent =
                    `${phase.kind}  ·  ` +
                    videos.map((v, i) => `v${i + 1} ${layers[i] ? `${v.currentTime.toFixed(2)}s` : "—"}`).join("  ");
            }

            if (moving) frame = requestAnimationFrame(tick);
        };

        function wake() {
            if (!frame) frame = requestAnimationFrame(tick);
        }

        tapRef.current = () => {
            // A play the browser refused outside a tap is retried inside this one.
            if (phase.kind === "playing") {
                const video = videos[phase.index];
                if (video.paused && !video.ended) {
                    play(video);
                    wake();
                    return;
                }
            }
            const next = afterTap(phase, videos.length);
            if (next !== phase) enter(next);
        };

        // A backstop to the play guard in `attach`, which only hears about plays the
        // browser announces: anything found running that the page did not start is
        // stopped and put back on the frame it was left at.
        // It also catches a video that moves on while reporting itself paused, as
        // Safari's can; one that keeps doing so gets a brand-new element.
        const drifts = videos.map(() => 0);
        const watchdog = window.setInterval(() => {
            videos.forEach((video, i) => {
                // Skips elements already emptied by a restart, or not yet loaded.
                if (priming.has(video) || allowed.has(video) || !video.hasAttribute("src")) return;
                if (!video.paused) {
                    video.pause();
                    log(`v${i + 1} was playing by itself, stopped`);
                    wake();
                    return;
                }
                const expected = wanted.get(video);
                if (expected === undefined || video.seeking) return;
                if (Math.abs(video.currentTime - expected) <= DRIFT_TOLERANCE) return;
                drifts[i] += 1;
                log(`v${i + 1} ran on while paused (${expected.toFixed(2)}→${video.currentTime.toFixed(2)}s)`);
                if (drifts[i] > MAX_DRIFTS) {
                    restartRef.current?.("a video would not stay still");
                    return;
                }
                video.pause();
                seekTo(video, expected);
            });
        }, WATCHDOG_MS);

        enter(phase);
        window.addEventListener("resize", wake);
        return () => {
            tapRef.current = null;
            clearInterval(watchdog);
            window.removeEventListener("resize", wake);
            cancelAnimationFrame(frame);
            // Leaving the page (or a restart): nothing plays on unseen.
            videos.forEach(video => {
                allowed.delete(video);
                video.pause();
            });
        };
        // `overlays` is rebuilt each render from `scenes`, which only change with `sourceKey`.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, transitionMs, maxBlur, debug, sourceKey, log]);

    return (
        <>
            <ScrollVideoCurtain
                // A fresh curtain for each restart, over the videos while they come back.
                key={session}
                ready={ready || error != null}
                progress={
                    session > 0
                        ? 1
                        : Array.from({ length: opening }, (_, i) => loaded[i] ?? 0).reduce((a, b) => a + b, 0) /
                          Math.max(1, opening)
                }
                active={isMobilePortrait}
            />
            {hold && (
                <ScrollVideoCurtain
                    key={`hold-${hold.id}`}
                    ready={primed[hold.index] === true || error != null}
                    progress={loaded[hold.index] ?? 0}
                    active={isMobilePortrait}
                    fadeIn
                />
            )}
            <section className="relative">
                {/* One screen, tapped rather than scrolled. Taps on a link or button
                    (the "Ver Cursos" doorways) do what they say and nothing else.
                    `touch-manipulation` drops the double-tap zoom, so a tap answers
                    at once. */}
                <div
                    ref={stageRef}
                    onClick={event => {
                        if ((event.target as Element).closest("a, button, [role='button']")) return;
                        setTapped(true);
                        tapRef.current?.();
                    }}
                    className="relative h-dvh cursor-pointer touch-manipulation overflow-hidden select-none"
                    // The blue the videos fade into: the site's navy, lifted toward the centre.
                    style={{ background: "radial-gradient(ellipse at center, #16294a 0%, #0a1628 70%)" }}
                >
                    {sources.map((src, i) => (
                        <video
                            key={`${src}#${session}`}
                            ref={el => {
                                videoRefs.current[i] = el;
                            }}
                            muted
                            playsInline
                            preload="none"
                            disablePictureInPicture
                            aria-hidden
                            className="absolute inset-0 size-full object-cover will-change-[opacity,filter,transform]"
                            style={{ visibility: i === 0 ? "visible" : "hidden" }}
                        />
                    ))}

                    <TransitionOrnament ref={ornamentRef} />
                    <ScrollDownHint ready={ready} dismissed={tapped} />

                    {overlays.map((overlay, i) => (
                        <div
                            key={`${overlay.sceneIndex}-${overlay.key}`}
                            ref={el => {
                                overlayRefs.current[i] = el;
                            }}
                            className="absolute top-0 left-0 will-change-[opacity,transform]"
                            style={{ visibility: "hidden", pointerEvents: "none" }}
                        >
                            {overlay.node}
                        </div>
                    ))}

                    {error && (
                        <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
                            <p className="text-lg tracking-widest text-gold uppercase">No se pudo cargar: {error}</p>
                        </div>
                    )}

                    {debug && (
                        <div className="absolute right-4 bottom-20 left-4 flex flex-col gap-1">
                            <div
                                ref={logRef}
                                className="rounded bg-black/70 px-2 py-1 font-mono text-[10px] leading-tight whitespace-pre-wrap text-white/90"
                            />
                            <div
                                ref={hudRef}
                                className="rounded bg-black/70 px-2 py-1 font-mono text-xs text-white"
                            />
                        </div>
                    )}
                </div>
            </section>
        </>
    );
}

// The mark shown at the darkest point of a transition: a gold diamond between two
// rules, after the ornament under "NALU" on the home page, with a soft glow.
function TransitionOrnament({ ref }: { ref: Ref<HTMLDivElement> }) {
    return (
        <div
            ref={ref}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 flex w-56 items-center gap-4 opacity-0 will-change-[opacity,transform]"
            style={{ filter: "drop-shadow(0 0 10px rgba(250,206,73,0.45))" }}
        >
            <span className="h-px flex-1 bg-linear-to-r from-transparent to-gold/80" />
            <span className="flex items-center gap-2">
                <span className="size-1.5 rotate-45 bg-gold/70" />
                <span className="size-3 rotate-45 border border-gold bg-gold/20" />
                <span className="size-1.5 rotate-45 bg-gold/70" />
            </span>
            <span className="h-px flex-1 bg-linear-to-l from-transparent to-gold/80" />
        </div>
    );
}

const LOG_KEY = "scroll-video-log";
const LOG_LINES = 10;

// The debug readout's record of what the page and its videos went through, newest
// last. Kept for the tab's lifetime in session storage, so it survives a reload:
// whether the phone reloaded the page by itself is one of the things it shows.
function useEventLog(enabled: boolean, ref: RefObject<HTMLDivElement | null>) {
    const log = useCallback(
        (message: string) => {
            if (!enabled) return;
            const time = new Date().toLocaleTimeString("es", { hour12: false });
            let lines: string[] = [];
            try {
                lines = JSON.parse(sessionStorage.getItem(LOG_KEY) ?? "[]");
            } catch {}
            lines = [...lines, `${time} ${message}`].slice(-LOG_LINES);
            try {
                sessionStorage.setItem(LOG_KEY, JSON.stringify(lines));
            } catch {}
            if (ref.current) ref.current.textContent = lines.join("\n");
        },
        [enabled, ref],
    );

    useEffect(() => {
        if (!enabled) return;
        const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        log(`page opened (${navigation?.type ?? "?"})`);
        const onPageHide = (event: PageTransitionEvent) => log(`pagehide persisted=${event.persisted}`);
        const onFreeze = () => log("freeze");
        const onResume = () => log("resume");
        window.addEventListener("pagehide", onPageHide);
        document.addEventListener("freeze", onFreeze);
        document.addEventListener("resume", onResume);
        return () => {
            window.removeEventListener("pagehide", onPageHide);
            document.removeEventListener("freeze", onFreeze);
            document.removeEventListener("resume", onResume);
        };
    }, [enabled, log]);

    return log;
}
