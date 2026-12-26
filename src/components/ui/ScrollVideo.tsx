"use client";

import { type ReactNode, type Ref, type RefObject, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MOBILE_PORTRAIT_QUERY } from "./MobileOnly";
import { coverPoint, loopLayers, revealAmount, scrollProgress } from "./scrollVideoTimeline";
import { ScrollDownHint } from "./ScrollDownHint";
import { ScrollVideoCurtain } from "./ScrollVideoCurtain";

// Share of the remaining distance the playhead covers each frame, so a flick of
// the thumb glides to a stop instead of jumping frames.
const EASE = 0.12;
// Kept clear of the very last frame: some browsers paint black when asked to
// seek exactly to a video's end.
const END_GUARD = 0.05;
// Below this gap (seconds) the frame on screen is already the right one.
const SEEK_TOLERANCE = 1 / 60;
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

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

// Where a freshly loaded video is parked: its first frame. Not exactly 0, because
// seeking to 0 straight after loading can leave the picture blank in Safari
// (WebKit bug 225963). Well inside the seek tolerance, so nothing moves it to 0.
const FIRST_FRAME = 0.001;
// How far a paused video may drift from where it was sent before it counts as running.
const DRIFT_TOLERANCE = 0.2;
// Times a video may be caught running before its element is replaced.
const MAX_DRIFTS = 2;

// The videos are never played, except as a last resort in `attach`. Anything else
// that starts one (the browser resuming media when the phone wakes, say) is
// stopped at once, so nothing on screen moves without a scroll.
const priming = new WeakSet<HTMLMediaElement>();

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

/**
 * Loads `url` into `video` and leaves it paused on its first frame, ready to seek.
 * Also used to bring a video back after the phone has slept, with the same `url`.
 */
async function attach(video: HTMLVideoElement, url: string, report?: (message: string) => void) {
    video.muted = true;
    video.preload = "auto";
    // Both events, as iOS Safari can start a video ("playing") without a fresh "play".
    const holdStill = () => {
        if (priming.has(video) || video.paused) return;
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
    /** Scroll length given to each video, in screen heights × 100. */
    vhPerVideo?: number;
    /** Scroll length given to each dark-blue transition, in screen heights × 100. */
    vhPerTransition?: number;
    /** Blur at the darkest point of a dissolve, in pixels. */
    maxBlur?: number;
    /** Shows a readout of progress and playheads. */
    debug?: boolean;
};

/**
 * Videos pinned to the screen that play forward as the page scrolls down and
 * backward as it scrolls up, passing from one to the next through the dark blue of
 * the site. After the last, the scroll leads back into the first and starts over.
 */
export function ScrollVideo({ scenes, vhPerVideo = 300, vhPerTransition = 90, maxBlur = 24, debug = false }: Props) {
    const sectionRef = useRef<HTMLElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const overlayRefs = useRef<(HTMLDivElement | null)[]>([]);
    const sources = scenes.map(scene => scene.src);
    const overlays = scenes.flatMap((scene, sceneIndex) =>
        (scene.overlays ?? []).map(overlay => ({ ...overlay, sceneIndex })),
    );
    const hudRef = useRef<HTMLDivElement>(null);
    const ornamentRef = useRef<HTMLDivElement>(null);
    const [loaded, setLoaded] = useState(0);
    const [ready, setReady] = useState(false);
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

    // A reload opens at the first video, not wherever the page had been scrolled to:
    // the browser's own restore would land after the videos had started, and they
    // would then run on by themselves to catch up with it.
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

    // Each file is downloaded whole into memory before anything plays. Seeking a
    // streamed video asks the server for a new byte range on every jump, which is
    // what makes scrubbing backwards stutter; a local copy seeks instantly.
    useEffect(() => {
        if (!started) return;
        let cancelled = false;
        const abort = new AbortController();
        const objectUrls: string[] = [];
        const fractions = sources.map(() => 0);

        async function load(src: string, i: number) {
            const response = await fetch(src, { signal: abort.signal });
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
                if (total && !cancelled) {
                    fractions[i] = received / total;
                    setLoaded(fractions.reduce((a, b) => a + b, 0) / fractions.length);
                }
            }
            if (cancelled) return;

            const url = URL.createObjectURL(new Blob(chunks, { type: "video/mp4" }));
            objectUrls.push(url);
            urlsRef.current[i] = url;
            const video = videoRefs.current[i];
            if (video) await attach(video, url, message => log(`v${i + 1} ${message}`));
        }

        const startedAt = performance.now();
        Promise.all(sources.map(load))
            .then(() => {
                if (cancelled) return;
                log(`loaded in ${Math.round(performance.now() - startedAt)} ms`);
                setReady(true);
            })
            .catch((e: Error) => {
                if (cancelled) return;
                log(`load failed: ${e.message}`);
                setError(e.message);
            });

        return () => {
            cancelled = true;
            abort.abort();
            objectUrls.forEach(url => URL.revokeObjectURL(url));
        };
        // `sourceKey` stands in for `sources`, whose identity may change each render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sourceKey, started]);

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
            setReady(false);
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

    useEffect(() => {
        if (session === 0) return;
        let cancelled = false;
        const startedAt = performance.now();
        const videos = videoRefs.current.filter((v): v is HTMLVideoElement => v != null);
        const revive = Promise.all(
            videos.map((video, i) => attach(video, urlsRef.current[i], message => log(`v${i + 1} ${message}`))),
        );
        const timeout = wait(REVIVE_TIMEOUT_MS).then(() => {
            throw new Error("took too long");
        });
        Promise.race([revive, timeout])
            .then(() => {
                if (cancelled) return;
                log(
                    `restarted in ${Math.round(performance.now() - startedAt)} ms, ` +
                        `states ${videos.map(v => v.readyState).join("")}`,
                );
                setReady(true);
            })
            .catch((e: Error) => {
                if (cancelled) return;
                // The last resort: a fresh page, which always starts clean.
                log(`restart failed (${e.message}), reloading`);
                window.location.reload();
            });
        return () => {
            cancelled = true;
        };
    }, [session, log]);

    // Scroll drives a playhead that eases toward it; each frame, every visible
    // video is styled and seeked straight through the DOM, with no React render.
    useEffect(() => {
        if (!ready) return;
        const section = sectionRef.current;
        const stage = stageRef.current;
        const videos = videoRefs.current.filter((v): v is HTMLVideoElement => v != null);
        if (!section || !stage || videos.length === 0) return;

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const transition = vhPerTransition / vhPerVideo;
        let target = 0;
        let shown = Number.NaN;
        let frame = 0;

        // Every time the videos become ready, they start from the very beginning.
        window.scrollTo({ top: 0, behavior: "instant" });

        const measure = () => {
            const rect = section.getBoundingClientRect();
            target = scrollProgress(rect.top, rect.height, window.innerHeight);
        };

        // The end of the scroll shows the same picture as its start (the first frame
        // of the first video), so reaching it jumps back up by one lap, unseen. The
        // eased playhead moves back with it rather than rewinding through every video.
        const wrapAtEnd = () => {
            const rect = section.getBoundingClientRect();
            const lap = rect.height - window.innerHeight;
            if (lap <= 0 || -rect.top < lap) return;
            window.scrollTo({ top: window.scrollY - lap, behavior: "instant" });
            if (!Number.isNaN(shown)) shown -= 1;
        };

        const tick = () => {
            frame = 0;
            shown = Number.isNaN(shown) || reduceMotion ? target : shown + (target - shown) * EASE;
            if (Math.abs(target - shown) < 0.0005) shown = target;

            const { layers, dip } = loopLayers(shown, videos.length, {
                transition,
                maxBlur: reduceMotion ? 0 : maxBlur,
            });
            const shortSide = Math.min(window.innerWidth, window.innerHeight);
            let settled = shown === target;

            layers.forEach((layer, i) => {
                const video = videos[i];
                video.style.visibility = layer.visible ? "visible" : "hidden";
                if (!layer.visible) {
                    // Parked out of sight on the frame it will be needed at, one seek
                    // at a time, so it appears with no catching up.
                    if (layer.standby && !video.seeking) {
                        const parked = layer.playhead * Math.max(0, video.duration - END_GUARD);
                        if (Math.abs(video.currentTime - parked) > SEEK_TOLERANCE) seekTo(video, parked);
                    }
                    return;
                }

                video.style.opacity = String(layer.opacity);
                video.style.filter = layer.blur > 0.1 ? `blur(${layer.blur}px)` : "none";
                // A blurred edge fades to transparent; growing the video by twice
                // the blur keeps that soft rim off screen.
                video.style.transform = `scale(${1 + (2 * layer.blur) / shortSide})`;

                const time = layer.playhead * Math.max(0, video.duration - END_GUARD);
                if (Math.abs(video.currentTime - time) > SEEK_TOLERANCE) {
                    settled = false;
                    // One seek at a time: queuing more only makes the decoder fall behind.
                    if (!video.seeking) seekTo(video, time);
                }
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
                const layer = layers[overlay.sceneIndex];
                const video = videos[overlay.sceneIndex];
                if (!element || !layer || !video) return;

                const amount = layer.visible
                    ? revealAmount(layer.playhead, overlay.revealAt, REVEAL_SPAN) * layer.presence
                    : 0;
                element.style.visibility = amount > 0 ? "visible" : "hidden";
                if (amount === 0) return;

                // Pinned to its spot in the frame, wherever the crop puts it on this screen,
                // but never under the navbar or off the bottom.
                const scale = overlay.scale ?? 1;
                const halfHeight = (element.offsetHeight * scale) / 2;
                const spot = coverPoint(
                    overlay,
                    { width: video.videoWidth, height: video.videoHeight },
                    stageSize,
                );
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
                    `scroll ${(target * 100).toFixed(1)}%  ·  ` +
                    layers
                        .map((l, i) => `v${i + 1} ${l.visible ? `${videos[i].currentTime.toFixed(2)}s` : "—"}`)
                        .join("  ");
            }

            if (!settled) frame = requestAnimationFrame(tick);
        };

        const wake = () => {
            measure();
            if (!frame) frame = requestAnimationFrame(tick);
        };
        const onScroll = () => {
            wrapAtEnd();
            wake();
        };

        // A backstop to the play guard in `attach`, which only hears about plays the
        // browser announces: anything found running is stopped and put back on the
        // frame the scroll position calls for.
        // It also catches a video that moves on while reporting itself paused, as
        // Safari's can; one that keeps doing so gets a brand-new element.
        const drifts = videos.map(() => 0);
        const watchdog = window.setInterval(() => {
            videos.forEach((video, i) => {
                // Skips elements already emptied by a restart.
                if (priming.has(video) || !video.hasAttribute("src")) return;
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

        wake();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", wake);
        return () => {
            clearInterval(watchdog);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", wake);
            cancelAnimationFrame(frame);
        };
        // `overlays` is rebuilt each render from `scenes`, which only change with `sourceKey`.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, vhPerVideo, vhPerTransition, maxBlur, debug, sourceKey, log]);

    return (
        <>
            <ScrollVideoCurtain
                // A fresh curtain for each restart, over the videos while they come back.
                key={session}
                ready={ready || error != null}
                progress={session > 0 ? 1 : loaded}
                active={isMobilePortrait}
            />
            <section
                ref={sectionRef}
                className="relative"
                // One lap of videos and transitions, plus the screen the stage is pinned in.
                style={{ height: `${sources.length * (vhPerVideo + vhPerTransition) + 100}svh` }}
            >
                <div
                    ref={stageRef}
                    className="sticky top-0 h-dvh overflow-hidden"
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
                    <ScrollDownHint ready={ready} />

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

// Whether a media query matches, kept up to date. False on the server, which cannot know.
function useMediaQuery(query: string) {
    const subscribe = useCallback(
        (onChange: () => void) => {
            const list = window.matchMedia(query);
            list.addEventListener("change", onChange);
            return () => list.removeEventListener("change", onChange);
        },
        [query],
    );
    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
        () => false,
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
