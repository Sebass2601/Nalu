"use client";

import { type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOBILE_PORTRAIT_QUERY, useMediaQuery } from "./PhoneOrDesktop";
import {
    afterVideoEnds,
    arrival,
    coverPoint,
    type Direction,
    orderFrom,
    type Phase,
    rememberedIndex,
    revealAmount,
    rubberBand,
    stepFor,
    swipeCompletes,
} from "./scrollVideoTimeline";
import { ScrollDownHint } from "./ScrollDownHint";
import { ScrollVideoCurtain } from "./ScrollVideoCurtain";

// The dark-blue gap between two videos side by side, in pixels.
const SLIDE_GAP = 16;
// A full slide from one video to the next, in ms; a swipe let go partway takes the rest of it.
const SLIDE_MS = 420;
const MIN_SLIDE_MS = 160;
// The castle's approach running on into the first room, with no finger behind it.
const AUTO_SLIDE_MS = 700;
// A drag let go short of the next video, springing back.
const SPRING_MS = 320;
// How far a finger must move (px) before it counts as a drag, and which way.
const DRAG_SLOP = 10;
// The stretch of a drag (ms) its speed at release is measured over.
const VELOCITY_WINDOW_MS = 100;
// How long after a drag (ms) a click is taken to be the drag's own, and ignored.
const CLICK_AFTER_DRAG_MS = 500;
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
// The videos the page waits for before it opens: the one it opens on and those after
// it. The rest download one at a time behind them, in the order they are reached.
const OPENING_VIDEOS = 4;
// Longest the page stays under its curtain waiting for the opening videos. Past it, it
// opens with a still picture in place of each one that is not here yet.
const OPENING_TIMEOUT_MS = 12_000;
// The same for a video the visitor has moved on to before it arrived.
const HOLD_TIMEOUT_MS = 5000;

// Which video the visitor was last on, per list of videos. sessionStorage, as with the swipe
// hint: it lasts through other sections, other sites and reloads, until the tab is
// closed. A new visit opens on the castle, which is what introduces the school.
const LAST_VIDEO = "nalu:scroll-video-last";

function recallVideo(sourceKey: string, count: number) {
    try {
        return rememberedIndex(sessionStorage.getItem(`${LAST_VIDEO}:${sourceKey}`), count);
    } catch {
        return 0;
    }
}

function rememberVideo(sourceKey: string, index: number) {
    try {
        sessionStorage.setItem(`${LAST_VIDEO}:${sourceKey}`, String(index));
    } catch {}
}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

// Where a freshly loaded video is parked: its first frame. Not exactly 0, because
// seeking to 0 straight after loading can leave the picture blank in Safari
// (WebKit bug 225963).
const FIRST_FRAME = 0.001;
// How far a paused video may drift from where it was sent before it counts as running.
const DRIFT_TOLERANCE = 0.2;
// Times a video may be caught running before its element is replaced.
const MAX_DRIFTS = 2;

// Videos play only when a swipe or an arrow (or arriving at a room) says so,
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
    /** How far through its video (0 to 1) it starts to appear; 0 means from the start. */
    revealAt: number;
    /** Size multiplier. */
    scale?: number;
    /** Fades away as its video starts playing. Over a video standing still, or its still picture, it stays. */
    leavesOnPlay?: boolean;
    node: ReactNode;
};

export type ScrollScene = {
    /** MP4 file. Prepare it with `pnpm video:encode-scroll`. */
    src: string;
    /** Its first frame, shown in its place if it fails or takes too long. Made by the same command. */
    still: string;
    overlays?: ScrollOverlay[];
};

type Props = {
    /** Videos in play order, each with whatever floats over it. */
    scenes: ScrollScene[];
    /** Shows a readout of progress and playheads. */
    debug?: boolean;
};

/**
 * Videos side by side, swiped through like an iPhone's photos: a swipe to the left
 * (or the right arrow) brings the next, a swipe to the right (or the left arrow) the
 * one before. The first, the castle, stands still and has nothing before it; going
 * forward from it plays its approach, which runs straight on into the first room.
 * Every room plays from its start on arriving and stays on its last frame. Forward
 * from the last room leads back to the castle.
 *
 * Leaving and coming back finds the page on the video it was left on, from its
 * start: a room plays again, the castle stands still.
 *
 * A video that fails or takes too long is stood in for by its first frame, and
 * everything else goes on as usual: the still counts as a video that has already
 * ended. If the video turns up later it takes its place, unnoticed, since it is
 * parked on that same frame.
 *
 * Named for the scroll that drove it at first; the rules now live in
 * `scrollVideoTimeline`.
 */
export function ScrollVideo({ scenes, debug = false }: Props) {
    const stageRef = useRef<HTMLDivElement>(null);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const stillRefs = useRef<(HTMLImageElement | null)[]>([]);
    const overlayRefs = useRef<(HTMLDivElement | null)[]>([]);
    const sources = scenes.map(scene => scene.src);
    const overlays = scenes.flatMap((scene, sceneIndex) =>
        (scene.overlays ?? []).map(overlay => ({ ...overlay, sceneIndex })),
    );
    const hudRef = useRef<HTMLDivElement>(null);
    // Download progress per video, 0 to 1, in whole percents.
    const [loaded, setLoaded] = useState<number[]>([]);
    // Bumped each time a download finishes, so it gets loaded into its element.
    const [fetched, setFetched] = useState(0);
    // Which videos are loaded and still in their current elements. The ref is the
    // same list for the drawing loop, which reads it every frame without rendering.
    const [primed, setPrimed] = useState<boolean[]>([]);
    const primedRef = useRef<boolean[]>([]);
    // Which videos the page has stopped waiting for: their stills stand in until they
    // are primed, if they ever are. Also kept twice, for the same reason.
    const [standIns, setStandIns] = useState<boolean[]>([]);
    const standInsRef = useRef<boolean[]>([]);
    // A video the visitor moved on to before it arrived. The transition waits in its
    // solid blue under a curtain until it is ready, then carries on into it.
    const [hold, setHold] = useState<{ index: number; id: number } | null>(null);
    const holdRef = useRef<number | null>(null);
    // Moves one video either way, for the arrows; set while the videos are ready.
    const goRef = useRef<((direction: Direction) => void) | null>(null);
    // The video on screen, for the arrows and the dots.
    const [current, setCurrent] = useState(0);
    // Whether the visitor has swiped or pressed an arrow yet, which retires the hint.
    const [moved, setMoved] = useState(false);
    // Counts returns to the page after it was hidden. Each one starts the videos over
    // in brand-new <video> elements, since a phone can leave the old ones stuck.
    const [session, setSession] = useState(0);
    // The downloaded copies, kept for loading into those new elements.
    const urlsRef = useRef<string[]>([]);
    // Starts the videos over in new elements; set while they are ready.
    const restartRef = useRef<((why: string) => void) | null>(null);
    // Draws the stage again; set while the videos are ready.
    const wakeRef = useRef<(() => void) | null>(null);
    const logRef = useRef<HTMLDivElement>(null);
    const log = useEventLog(debug, logRef);
    const sourceKey = sources.join("|");
    const showable = (i: number) => primed[i] === true || standIns[i] === true;
    // The videos the page opens with, by index; null until it is seen on a phone. After
    // a restart, only those already in memory.
    const [awaited, setAwaited] = useState<number[] | null>(null);
    const started = awaited != null;
    // The page opens once those (or their stills) are in place, not all of them.
    const ready = awaited != null && sources.length > 0 && awaited.every(showable);

    const standInFor = useCallback(
        (indexes: number[], why: string) => {
            log(`stills for ${indexes.map(i => `v${i + 1}`).join(" ")} (${why})`);
            for (const i of indexes) standInsRef.current[i] = true;
            setStandIns([...standInsRef.current]);
        },
        [log, setStandIns],
    );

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
    if (isMobilePortrait && !started) {
        setAwaited(orderFrom(recallVideo(sourceKey, sources.length), sources.length).slice(0, OPENING_VIDEOS));
    }

    // Each file is downloaded whole into memory before it is shown, so it starts at
    // once and never stalls to buffer (see `download`).
    // The opening videos download together, starting with the one the page opens on;
    // the rest follow one at a time, in order, so the next one the visitor reaches is always the one arriving first. Leaving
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
        // One that fails leaves its still in its place, and the rest carry on.
        const bring = (src: string, i: number) =>
            fetchInto(src, i).catch((e: Error) => {
                if (!cancelled) standInFor([i], `download failed: ${e.message}`);
            });

        const startedAt = performance.now();
        const elapsed = () => `${Math.round(performance.now() - startedAt)} ms`;
        (async () => {
            const order = orderFrom(recallVideo(sourceKey, sources.length), sources.length);
            await Promise.all(order.slice(0, OPENING_VIDEOS).map(i => bring(sources[i], i)));
            log(`opening videos done in ${elapsed()}`);
            for (const i of order.slice(OPENING_VIDEOS)) {
                if (cancelled) return;
                await bring(sources[i], i);
            }
            log(`all videos done in ${elapsed()}`);
        })();

        return () => {
            cancelled = true;
            unsubscribes.forEach(unsubscribe => unsubscribe());
        };
        // `sourceKey` stands in for `sources`, whose identity may change each render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sourceKey, started]);

    // The wait has a limit, both for the opening videos and for one the visitor moved
    // on to. Reaching it means a slow connection, so none of the others is waited for
    // either. The downloads carry on behind the stills.
    const waitLimit =
        started && !ready ? OPENING_TIMEOUT_MS : hold && !showable(hold.index) ? HOLD_TIMEOUT_MS : null;
    useEffect(() => {
        if (waitLimit == null) return;
        const timer = setTimeout(
            () => standInFor(Array.from({ length: sources.length }, (_, i) => i), "took too long"),
            waitLimit,
        );
        return () => clearTimeout(timer);
    }, [waitLimit, sources.length, standInFor]);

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
                    // Forgotten, so a restart does not wait for it again.
                    urlsRef.current[i] = "";
                    standInFor([i], `load failed: ${e.message}`);
                },
            );
        });
    }, [fetched, session, log, standInFor]);

    // Turning the screen off, switching apps or coming back with the back button
    // all start the video on screen over. Phones suspend video while the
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
            // Those already in memory come back as videos; the rest keep their stills.
            standInsRef.current = standInsRef.current.map((standsIn, i) => standsIn && !urlsRef.current[i]);
            setStandIns([...standInsRef.current]);
            // Nothing still downloading is waited for here: if it is the one on screen,
            // it is held for like any other the visitor reaches too soon.
            const count = videoRefs.current.length;
            setAwaited(
                orderFrom(recallVideo(sourceKey, count), count)
                    .slice(0, OPENING_VIDEOS)
                    .filter(i => urlsRef.current[i]),
            );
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
        // `session` too: with stills standing in, a restart can leave `ready` true.
    }, [ready, session, sourceKey, log]);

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


    // Swipes, the arrows and the ends of videos move the page from one video to the
    // next (see `scrollVideoTimeline`). The videos sit side by side like an iPhone's
    // photos: a drag pulls the one on screen along under the finger with its
    // neighbour coming in from the edge, and letting go either finishes the move or
    // springs back. Each frame of a drag, a slide or a playing video, every video and
    // overlay is placed straight through the DOM, with no React render; a video
    // standing still costs nothing.
    useEffect(() => {
        if (!ready) return;
        const stage = stageRef.current;
        const videos = videoRefs.current.filter((v): v is HTMLVideoElement => v != null);
        if (!stage || videos.length === 0) return;
        const count = videos.length;
        const isShowable = (i: number) => primedRef.current[i] === true || standInsRef.current[i] === true;

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        // Where the visitor left off, or the castle.
        const start = recallVideo(sourceKey, count);
        let phase: Phase = { kind: "still", index: start };
        // Arrived at a video that has not downloaded yet: it waits under the curtain.
        let waitingFor: number | null = null;
        // How far the video on screen is pulled sideways, and the neighbour coming in.
        let offset = 0;
        let towards: { to: number; direction: Direction } | null = null;
        let drag: {
            id: number;
            x0: number;
            y0: number;
            axis: "x" | "y" | null;
            samples: { x: number; t: number }[];
        } | null = null;
        let slide: { from: number; to: number; start: number; duration: number; done: () => void } | null = null;
        // When the last drag ended, so the click the browser may send straight after it
        // does not press the button the finger was over. Timed, rather than a flag
        // cleared by the next touch, so a later click with no touch before it (the
        // keyboard on an arrow) still works.
        let dragEndedAt = Number.NEGATIVE_INFINITY;
        // Whether the browser has refused a play that was not inside a gesture (iOS in
        // Low Power Mode). From then on a swipe or an arrow starts the next room playing
        // as the finger lifts, still inside the gesture, rather than once it has slid in.
        let restricted = false;
        let frame = 0;

        // Every time the videos become ready, they are all on their first frame: also on
        // the way back from another section, where they may have been left anywhere.
        window.scrollTo({ top: 0, behavior: "instant" });
        videos.forEach((video, i) => {
            if (!primedRef.current[i] || video.seeking) return;
            if (Math.abs(video.currentTime - FIRST_FRAME) > 0.01) seekTo(video, FIRST_FRAME);
        });

        // The distance between two videos side by side.
        const pitch = () => stage.clientWidth + SLIDE_GAP;
        const playhead = (video: HTMLVideoElement) =>
            video.duration > 0 ? Math.min(1, video.currentTime / video.duration) : 0;

        const play = (video: HTMLVideoElement) => {
            allowed.add(video);
            wanted.delete(video);
            video.play().catch(() => {
                // An earlier play, cut short by a pause, that has since been asked for
                // again: news of it arrives late, and must not stop the new one.
                if (!video.paused) return;
                // Refused, as in Low Power Mode outside a gesture: it waits on its frame,
                // and the next arrow plays it from inside the gesture.
                restricted = true;
                allowed.delete(video);
                wanted.set(video, video.currentTime);
                log("a play was refused; waiting for a gesture");
            });
        };
        const stop = (video: HTMLVideoElement) => {
            allowed.delete(video);
            video.pause();
            wanted.set(video, video.currentTime);
        };
        // Back to its first frame, out of sight, for the next time it comes in.
        const park = (index: number) => {
            const video = videos[index];
            if (!primedRef.current[index] || video.seeking) return;
            if (Math.abs(video.currentTime - FIRST_FRAME) > 0.01) seekTo(video, FIRST_FRAME);
        };

        const enter = (next: Phase) => {
            phase = next;
            setCurrent(next.index);
            rememberVideo(sourceKey, next.index);
            log(`${next.kind} v${next.index + 1}`);
            const video = videos[next.index];
            if (next.kind === "playing" && !primedRef.current[next.index]) {
                // A still has nothing to play: straight to what follows the end.
                const step = afterVideoEnds(next, count);
                if (step.kind === "slide") slideTo(step.to, "next", AUTO_SLIDE_MS);
                else if (step.kind === "phase") enter(step.phase);
                return;
            }
            if (next.kind === "playing") {
                if (video.currentTime > 0.05 && video.ended) seekTo(video, FIRST_FRAME);
                play(video);
            } else stop(video);
            wake();
        };

        // On a video that is not here yet: waits for it under the curtain.
        const holdFor = (index: number) => {
            waitingFor = index;
            phase = { kind: "still", index };
            setCurrent(index);
            rememberVideo(sourceKey, index);
            holdRef.current = index;
            log(`v${index + 1} not here yet, holding`);
            setHold({ index, id: performance.now() });
            wake();
        };

        // The slide has finished: the neighbour is the video on screen now.
        const arrive = (index: number) => {
            const from = phase.index;
            offset = 0;
            towards = null;
            if (from !== index) {
                stop(videos[from]);
                park(from);
            }
            if (isShowable(index)) enter(arrival(index));
            else holdFor(index);
        };

        const animate = (to: number, duration: number, done: () => void) => {
            if (reduceMotion || duration <= 0) {
                offset = to;
                done();
                wake();
                return;
            }
            slide = { from: offset, to, start: performance.now(), duration, done };
            wake();
        };
        const slideTo = (to: number, direction: Direction, duration: number) => {
            towards = { to, direction };
            park(to);
            animate(direction === "next" ? -pitch() : pitch(), duration, () => arrive(to));
        };
        const springBack = () =>
            animate(0, SPRING_MS, () => {
                towards = null;
            });

        // An arrow, or the castle's approach running on into the first room.
        const go = (direction: Direction, duration = SLIDE_MS) => {
            if (drag || slide || waitingFor != null) return;
            // A play the browser refused outside a gesture is retried inside this one.
            const video = videos[phase.index];
            if (phase.kind === "playing" && video.paused && !video.ended) {
                play(video);
                wake();
                return;
            }
            const step = stepFor(phase, direction, count);
            if (step.kind === "slide") {
                slideTo(step.to, direction, duration);
                // Inside the press, when plays outside a gesture are refused.
                if (restricted && arrival(step.to).kind === "playing" && primedRef.current[step.to]) {
                    play(videos[step.to]);
                }
            } else if (step.kind === "phase") enter(step.phase);
        };

        const tick = () => {
            frame = 0;
            const now = performance.now();
            let moving = false;

            if (slide) {
                const t = Math.min(1, (now - slide.start) / slide.duration);
                // Ease out: quick to leave the finger, gentle to land.
                offset = slide.from + (slide.to - slide.from) * (1 - (1 - t) ** 3);
                if (t >= 1) {
                    const done = slide.done;
                    offset = slide.to;
                    slide = null;
                    done();
                }
                // One more frame after landing, to catch a video that ended meanwhile.
                moving = true;
            }

            if (waitingFor != null) {
                if (isShowable(waitingFor)) {
                    const index = waitingFor;
                    waitingFor = null;
                    holdRef.current = null;
                    enter(arrival(index));
                    return;
                }
                moving = true;
            }

            const current = videos[phase.index];
            if (phase.kind === "playing" && !drag && !slide && waitingFor == null) {
                if (current.ended) {
                    const step = afterVideoEnds(phase, count);
                    if (step.kind === "slide") slideTo(step.to, "next", AUTO_SLIDE_MS);
                    else if (step.kind === "phase") enter(step.phase);
                    return;
                }
            }
            // A playing video keeps the loop going for its overlays; a refused play rests.
            if (phase.kind === "playing" && !current.paused) moving = true;

            const step = pitch();
            const placeOf = (i: number) => {
                if (i === phase.index) return offset;
                if (towards && i === towards.to) return offset + (towards.direction === "next" ? step : -step);
                return null;
            };

            const place = (element: HTMLElement | null, x: number | null) => {
                if (!element) return;
                if (x == null || Math.abs(x) >= step) {
                    element.style.visibility = "hidden";
                    return;
                }
                element.style.visibility = "visible";
                element.style.transform = `translate3d(${x}px, 0, 0)`;
            };
            videos.forEach((video, i) => {
                const x = isShowable(i) ? placeOf(i) : null;
                // The still lies under its video, and shows when there is none.
                place(stillRefs.current[i], x);
                place(video, primedRef.current[i] ? x : null);
            });

            const stageSize = { width: stage.clientWidth, height: stage.clientHeight };
            overlays.forEach((overlay, i) => {
                const element = overlayRefs.current[i];
                const video = videos[overlay.sceneIndex];
                if (!element || !video) return;
                // Compared, as a video not here yet has no entry at all, and `toggleAttribute`
                // takes undefined as "flip it".
                const isPrimed = primedRef.current[overlay.sceneIndex] === true;
                const x = isShowable(overlay.sceneIndex) ? placeOf(overlay.sceneIndex) : null;

                // Over a still, everything is there: it counts as a video already seen.
                const seen = isPrimed ? playhead(video) : 1;
                const amount = x == null ? 0 : revealAmount(seen, overlay.revealAt, REVEAL_SPAN);
                element.style.visibility = amount > 0 ? "visible" : "hidden";
                if (amount === 0 || x == null) return;

                // Pinned to its spot in the frame, wherever the crop puts it on this screen,
                // but never under the navbar or off the bottom; carried along by a slide.
                const scale = overlay.scale ?? 1;
                const halfHeight = (element.offsetHeight * scale) / 2;
                const still = stillRefs.current[overlay.sceneIndex];
                const frameSize = isPrimed
                    ? { width: video.videoWidth, height: video.videoHeight }
                    : still && still.naturalWidth > 0
                      ? { width: still.naturalWidth, height: still.naturalHeight }
                      : // Not even the still has arrived: placed by the screen alone.
                        stageSize;
                const spot = coverPoint(overlay, frameSize, stageSize);
                const top = Math.min(
                    Math.max(spot.top, SAFE_TOP + halfHeight),
                    stageSize.height - SAFE_BOTTOM - halfHeight,
                );
                const rise = reduceMotion ? 0 : (1 - amount) * REVEAL_RISE;
                element.style.opacity = String(amount);
                element.style.transform =
                    `translate(${spot.left + x}px, ${top}px) translate(-50%, -50%) ` +
                    `translateY(${rise}px) scale(${scale})`;
                if (overlay.leavesOnPlay) {
                    // Still gone once the video has ended and is sliding away: by then it
                    // reports itself paused, as one whose play was refused does, but the
                    // refused one never left its first frame.
                    const started = !video.paused || video.currentTime > DRIFT_TOLERANCE;
                    const playing = phase.kind === "playing" && phase.index === overlay.sceneIndex;
                    element.toggleAttribute("data-gone", isPrimed && playing && started);
                }
                // Only pressable once it is clearly there, and not mid-move.
                element.style.pointerEvents = amount > 0.6 && offset === 0 ? "auto" : "none";
            });

            if (debug && hudRef.current) {
                hudRef.current.textContent =
                    `${phase.kind} v${phase.index + 1} offset ${Math.round(offset)}  ·  ` +
                    videos.map((v, i) => `v${i + 1} ${v.currentTime.toFixed(2)}s`).join("  ");
            }

            if (moving) frame = requestAnimationFrame(tick);
        };

        function wake() {
            if (!frame) frame = requestAnimationFrame(tick);
        }

        const onPointerDown = (event: PointerEvent) => {
            if (!event.isPrimary || drag || slide || waitingFor != null) return;
            // The arrows are pressed, not dragged.
            if ((event.target as Element).closest("[data-video-arrow]")) return;
            drag = {
                id: event.pointerId,
                x0: event.clientX,
                y0: event.clientY,
                axis: null,
                samples: [{ x: event.clientX, t: event.timeStamp }],
            };
        };
        const onPointerMove = (event: PointerEvent) => {
            if (!drag || event.pointerId !== drag.id) return;
            const dx = event.clientX - drag.x0;
            const dy = event.clientY - drag.y0;
            if (drag.axis == null) {
                if (Math.hypot(dx, dy) < DRAG_SLOP) return;
                drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
                if (drag.axis === "x") {
                    stage.setPointerCapture(event.pointerId);
                    setMoved(true);
                }
            }
            if (drag.axis !== "x") return;
            drag.samples.push({ x: event.clientX, t: event.timeStamp });
            while (drag.samples.length > 2 && event.timeStamp - drag.samples[0].t > VELOCITY_WINDOW_MS) {
                drag.samples.shift();
            }
            const direction: Direction = dx < 0 ? "next" : "previous";
            const step = stepFor(phase, direction, count);
            if (step.kind === "slide") {
                if (towards?.to !== step.to) park(step.to);
                towards = { to: step.to, direction };
                offset = dx;
            } else {
                // Nothing to slide to this way (or the castle, which plays rather than
                // slides): it gives a little and comes back.
                towards = null;
                offset = rubberBand(dx, stage.clientWidth);
            }
            wake();
        };
        const onPointerUp = (event: PointerEvent) => {
            if (!drag || event.pointerId !== drag.id) return;
            const finished = drag;
            drag = null;
            if (finished.axis !== "x") return;
            dragEndedAt = event.timeStamp;
            const dx = event.clientX - finished.x0;
            const first = finished.samples[0];
            const last = { x: event.clientX, t: event.timeStamp };
            const velocity = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
            const direction: Direction = dx < 0 ? "next" : "previous";
            const step = stepFor(phase, direction, count);
            if (event.type === "pointerup" && swipeCompletes(dx, velocity, stage.clientWidth)) {
                if (step.kind === "slide") {
                    // The rest of the way at about the speed it was going.
                    const remaining = 1 - Math.min(1, Math.abs(dx) / pitch());
                    slideTo(step.to, direction, Math.max(MIN_SLIDE_MS, SLIDE_MS * remaining));
                    if (restricted && arrival(step.to).kind === "playing" && primedRef.current[step.to]) {
                        play(videos[step.to]);
                    }
                    return;
                }
                if (step.kind === "phase") {
                    springBack();
                    enter(step.phase);
                    return;
                }
            }
            springBack();
        };
        // A drag ends in the browser's click on whatever it started over; that click
        // must not press the button the finger happened to land on.
        const onClickCapture = (event: MouseEvent) => {
            if (event.timeStamp - dragEndedAt > CLICK_AFTER_DRAG_MS) return;
            dragEndedAt = Number.NEGATIVE_INFINITY;
            event.preventDefault();
            event.stopPropagation();
        };

        goRef.current = direction => {
            setMoved(true);
            go(direction);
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

        wakeRef.current = wake;
        if (isShowable(start)) enter(arrival(start));
        else holdFor(start);
        stage.addEventListener("pointerdown", onPointerDown);
        stage.addEventListener("pointermove", onPointerMove);
        stage.addEventListener("pointerup", onPointerUp);
        stage.addEventListener("pointercancel", onPointerUp);
        stage.addEventListener("click", onClickCapture, true);
        window.addEventListener("resize", wake);
        return () => {
            goRef.current = null;
            wakeRef.current = null;
            clearInterval(watchdog);
            stage.removeEventListener("pointerdown", onPointerDown);
            stage.removeEventListener("pointermove", onPointerMove);
            stage.removeEventListener("pointerup", onPointerUp);
            stage.removeEventListener("pointercancel", onPointerUp);
            stage.removeEventListener("click", onClickCapture, true);
            window.removeEventListener("resize", wake);
            cancelAnimationFrame(frame);
            // Leaving the page (or a restart): nothing plays on unseen.
            videos.forEach(video => {
                allowed.delete(video);
                video.pause();
                video.style.transform = "";
            });
        };
        // `overlays` is rebuilt each render from `scenes`, which only change with `sourceKey`.
        // `session` is here because a restart brings new elements, and with stills
        // standing in `ready` can stay true through it.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, session, debug, sourceKey, log]);

    return (
        <>
            <ScrollVideoCurtain
                // A fresh curtain for each restart, over the videos while they come back.
                key={session}
                ready={ready}
                progress={
                    session > 0
                        ? 1
                        : (awaited ?? []).reduce((sum, i) => sum + (loaded[i] ?? 0), 0) /
                          Math.max(1, awaited?.length ?? 0)
                }
                active={isMobilePortrait}
            />
            {hold && (
                <ScrollVideoCurtain
                    key={`hold-${hold.id}`}
                    ready={showable(hold.index)}
                    progress={loaded[hold.index] ?? 0}
                    active={isMobilePortrait}
                    fadeIn
                />
            )}
            <section className="relative">
                {/* One screen, swiped sideways. `touch-none` hands every finger
                    movement on it to the page rather than to the browser's own
                    scrolling and zooming, so a drag follows the finger. */}
                <div
                    ref={stageRef}
                    className="relative h-dvh touch-none overflow-hidden select-none"
                    // The blue between the videos as they slide: the site's navy, lifted toward the centre.
                    style={{ background: "radial-gradient(ellipse at center, #16294a 0%, #0a1628 70%)" }}
                >
                    {/* Fetched with the first videos, not once one fails: by then the
                        connection may be gone. Together they weigh a sixth of one video. */}
                    {started &&
                        scenes.map((scene, i) => (
                            <Image
                                key={scene.still}
                                ref={el => {
                                    stillRefs.current[i] = el;
                                }}
                                src={scene.still}
                                alt=""
                                fill
                                unoptimized
                                loading="eager"
                                fetchPriority="high"
                                draggable={false}
                                // Overlays are placed by its size, known only now.
                                onLoad={() => wakeRef.current?.()}
                                className="object-cover will-change-transform"
                                style={{ visibility: i === 0 ? "visible" : "hidden" }}
                            />
                        ))}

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
                            className="absolute inset-0 size-full object-cover will-change-transform"
                            style={{ visibility: i === 0 ? "visible" : "hidden" }}
                        />
                    ))}

                    {/* Whoever comes back to a room has swiped already. */}
                    <ScrollDownHint ready={ready} dismissed={moved || current > 0} />

                    {overlays.map((overlay, i) => (
                        <div
                            key={`${overlay.sceneIndex}-${overlay.key}`}
                            ref={el => {
                                overlayRefs.current[i] = el;
                            }}
                            className="group/overlay absolute top-0 left-0 will-change-[opacity,transform]"
                            style={{ visibility: "hidden", pointerEvents: "none" }}
                        >
                            {overlay.leavesOnPlay ? (
                                // Its own element: the one around it is placed anew every frame.
                                <div className="transition-[opacity,translate] duration-700 ease-out group-data-gone/overlay:-translate-y-6 group-data-gone/overlay:opacity-0 motion-reduce:transition-none">
                                    {overlay.node}
                                </div>
                            ) : (
                                overlay.node
                            )}
                        </div>
                    ))}

                    {ready && (
                        <>
                            <SlideArrow
                                direction="previous"
                                hidden={current === 0}
                                onPress={() => goRef.current?.("previous")}
                            />
                            <SlideArrow direction="next" onPress={() => goRef.current?.("next")} />
                            <PageDots count={sources.length} current={current} />
                        </>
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

// One of the two arrows at the screen's sides: where there is more to see, and a
// way there for anyone who does not think to swipe. Drifts gently outward, toward
// what it leads to.
function SlideArrow({
    direction,
    hidden = false,
    onPress,
}: {
    direction: Direction;
    hidden?: boolean;
    onPress: () => void;
}) {
    const next = direction === "next";
    const Icon = next ? ChevronRightIcon : ChevronLeftIcon;
    return (
        <button
            type="button"
            data-video-arrow
            aria-label={next ? "Siguiente" : "Anterior"}
            aria-hidden={hidden}
            tabIndex={hidden ? -1 : 0}
            onClick={onPress}
            className={cn(
                "absolute top-1/2 z-30 flex size-12 -translate-y-1/2 items-center justify-center rounded-full",
                "border border-gold/50 bg-[#0a1628]/70 text-gold shadow-lg shadow-black/40 backdrop-blur-sm",
                "transition-opacity duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none",
                next ? "right-3" : "left-3",
                hidden && "pointer-events-none opacity-0",
            )}
        >
            <Icon
                aria-hidden
                className={cn(
                    "size-7 motion-reduce:animate-none",
                    next ? "animate-drift-out-right" : "animate-drift-out-left",
                )}
            />
        </button>
    );
}

// Where the visitor is among the videos, as an iPhone shows which page it is on:
// one dot per video, the current one long and gold.
function PageDots({ count, current }: { count: number; current: number }) {
    return (
        <div className="pointer-events-none absolute inset-x-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom))] z-30 flex justify-center gap-2">
            <span className="sr-only" aria-live="polite">
                {`Video ${current + 1} de ${count}`}
            </span>
            {Array.from({ length: count }, (_, i) => (
                <span
                    key={i}
                    aria-hidden
                    className={cn(
                        "h-2 rounded-full shadow shadow-black/50 transition-all duration-300",
                        i === current ? "w-6 bg-gold" : "w-2 bg-gold/40",
                    )}
                />
            ))}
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
