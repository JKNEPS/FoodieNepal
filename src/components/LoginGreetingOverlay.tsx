import React, { useEffect, useRef, useState, useCallback } from "react";
import { Volume2, VolumeX, SkipForward, Sparkles } from "lucide-react";

/**
 * ============================================================================
 * SIMPLE LOGIN GREETING — TRIM & SYNC CONFIGURATION
 * Adjust these start/end offsets (in seconds) without editing the media files.
 * ============================================================================
 */
export const GREETING_TRIM_CONFIG = {
  /** Muted character video (1.3 MB — under 3 MB limit) */
  videoSrc: "/assets/aistudio/46c9-42c7-4994-b936-f7b2d8c6c1e7_097449b7.mp4",
  /** Recorded greeting voice ("Hello! Namaste, welcome to our Foodie Nepal app") */
  audioSrc: "/assets/aistudio/foodie_nepal_namaste_greeting_trimmed_b5ffbc8e.mp3",
  /** Video trim start (skips initial static frame, starts as hand raises to wave) */
  videoStart: 0.15,
  /** Video trim end (last clean open-hands greeting frame before dancing starts at ~5.50s) */
  videoEnd: 5.25,
  /** Audio trim start (0.0s keeps frame-0 decoding + 175ms natural wake-up cushion right before "Hello") */
  audioStart: 0.0,
  /** Audio trim end (ends right after last word "app", skipping trailing dead air) */
  audioEnd: 3.55,
  /** Resync threshold (seconds) when audio drifts from video master clock */
  driftThresholdSec: 0.15,
  /** Overlay fade-out duration in milliseconds */
  fadeOutMs: 500,
  /** Still frame timestamp (seconds) shown when prefers-reduced-motion is enabled */
  reducedMotionPoseTimeSec: 4.5,
};

export const GREETING_SESSION_KEY = "foodienepal_login_greeting_shown";

export function hasShownGreetingThisSession(): boolean {
  try {
    return sessionStorage.getItem(GREETING_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function markGreetingShownThisSession(): void {
  try {
    sessionStorage.setItem(GREETING_SESSION_KEY, "1");
  } catch {
    // Ignore storage quota errors
  }
}

export function clearGreetingSessionFlag(): void {
  try {
    sessionStorage.removeItem(GREETING_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface LoginGreetingOverlayProps {
  onComplete: () => void;
  userName?: string;
}

export default function LoginGreetingOverlay({
  onComplete,
  userName,
}: LoginGreetingOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const hasStartedRef = useRef(false);
  const audioBlockedRef = useRef(false);
  const closingRef = useRef(false);
  const holdingLastFrameRef = useRef(false);
  const isMutedRef = useRef(false);
  const playbackStartedAtRef = useRef<number>(0);
  const lastDriftFixAtRef = useRef<number>(0);

  const [videoReady, setVideoReady] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [needsAudioTap, setNeedsAudioTap] = useState(false);
  const [showWelcomeCaption, setShowWelcomeCaption] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const stopAllMedia = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const video = videoRef.current;
    const audio = audioRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        // Ignore
      }
    }
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = GREETING_TRIM_CONFIG.audioStart;
      } catch {
        // Ignore
      }
    }
  }, []);

  const finishWithFade = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    stopAllMedia();
    setIsFadingOut(true);
    window.setTimeout(() => {
      onComplete();
    }, GREETING_TRIM_CONFIG.fadeOutMs);
  }, [onComplete, stopAllMedia]);

  const handleSkip = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    stopAllMedia();
    onComplete();
  }, [onComplete, stopAllMedia]);

  const handleMediaLoadFailure = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    stopAllMedia();
    onComplete();
  }, [onComplete, stopAllMedia]);

  // Create one preloaded audio instance on mount (StrictMode-safe)
  useEffect(() => {
    closingRef.current = false;
    const audio = new Audio();
    audio.src = GREETING_TRIM_CONFIG.audioSrc;
    audio.preload = "auto";
    audioRef.current = audio;

    const markReady = () => {
      if (audio.readyState >= 3) {
        setAudioReady(true);
      }
    };
    const markLoadedFallback = () => {
      if (audio.readyState >= 2) {
        setAudioReady(true);
      }
    };
    const onError = () => handleMediaLoadFailure();

    audio.addEventListener("canplaythrough", markReady);
    audio.addEventListener("canplay", markReady);
    audio.addEventListener("error", onError);
    audio.load();

    if (audio.readyState >= 3) {
      setAudioReady(true);
    }

    const readyTimer = window.setTimeout(markLoadedFallback, 1200);

    return () => {
      window.clearTimeout(readyTimer);
      audio.removeEventListener("canplaythrough", markReady);
      audio.removeEventListener("canplay", markReady);
      audio.removeEventListener("error", onError);
      stopAllMedia();
      audioRef.current = null;
      hasStartedRef.current = false;
    };
  }, [handleMediaLoadFailure, stopAllMedia]);

  // Check if video is already cached/ready on mount
  useEffect(() => {
    const video = videoRef.current;
    if (video && video.readyState >= 3) {
      setVideoReady(true);
    }
  }, []);

  // Keep mute state synced on the audio instance while video stays permanently muted
  useEffect(() => {
    isMutedRef.current = isMuted;
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
    if (videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.defaultMuted = true;
    }
  }, [isMuted]);

  // Sync audio to video master clock & enforce trim boundaries
  const syncPlaybackFrame = useCallback(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio || closingRef.current) return;

    const { videoStart, videoEnd, audioStart, audioEnd, driftThresholdSec } =
      GREETING_TRIM_CONFIG;
    const voiceSpan = Math.max(0.1, audioEnd - audioStart);
    const now = performance.now();

    if (prefersReducedMotion) {
      if (audio.currentTime >= audioEnd || audio.ended) {
        finishWithFade();
      }
      return;
    }

    // Hold last greeting frame if video reaches videoEnd before voice finishes
    if (holdingLastFrameRef.current || video.currentTime >= videoEnd) {
      if (!holdingLastFrameRef.current) {
        holdingLastFrameRef.current = true;
        try {
          video.pause();
          video.currentTime = videoEnd;
        } catch {
          // Ignore
        }
      }
      if (audio.currentTime >= audioEnd || audio.ended || audioBlockedRef.current) {
        finishWithFade();
      }
      return;
    }

    const elapsed = Math.max(0, video.currentTime - videoStart);

    // End cleanly right after the last spoken word (never cut off before audio reaches audioEnd)
    if (audioBlockedRef.current || isMutedRef.current) {
      if (elapsed >= voiceSpan) {
        finishWithFade();
        return;
      }
    } else if (audio.currentTime >= audioEnd || audio.ended) {
      finishWithFade();
      return;
    }

    // Allow warm-up after shared start so MP3 hardware output does not skip "Hello! Namaste"
    const msSinceStart = now - playbackStartedAtRef.current;
    const msSinceLastFix = now - lastDriftFixAtRef.current;

    if (
      !audioBlockedRef.current &&
      !isMutedRef.current &&
      msSinceStart > 900 &&
      msSinceLastFix > 600 &&
      audio.currentTime >= 0.35
    ) {
      const expectedAudioTime = Math.min(audioEnd, audioStart + elapsed);
      if (
        !audio.seeking &&
        !audio.paused &&
        Math.abs(audio.currentTime - expectedAudioTime) > driftThresholdSec
      ) {
        lastDriftFixAtRef.current = now;
        try {
          audio.currentTime = expectedAudioTime;
        } catch {
          // Ignore transient seek exception
        }
      }
    }
  }, [finishWithFade, prefersReducedMotion]);

  // Helper to pre-seek a media element while paused and wait until seek settles
  const seekBeforePlay = (el: HTMLMediaElement, targetTime: number): Promise<void> => {
    return new Promise((resolve) => {
      if (Math.abs(el.currentTime - targetTime) < 0.03) {
        resolve();
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        el.removeEventListener("seeked", done);
        resolve();
      };
      el.addEventListener("seeked", done);
      try {
        el.currentTime = targetTime;
      } catch {
        done();
        return;
      }
      window.setTimeout(done, 180);
    });
  };

  // Shared start action — fires only once when both video and audio finish preloading
  useEffect(() => {
    if (!videoReady || !audioReady || hasStartedRef.current || closingRef.current) {
      return;
    }
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return;

    hasStartedRef.current = true;
    holdingLastFrameRef.current = false;

    const { videoStart, audioStart, reducedMotionPoseTimeSec } =
      GREETING_TRIM_CONFIG;

    let cancelled = false;

    const beginSyncedPlayback = async () => {
      if (prefersReducedMotion) {
        await Promise.all([
          seekBeforePlay(video, reducedMotionPoseTimeSec),
          seekBeforePlay(audio, audioStart),
        ]);
        if (cancelled || closingRef.current) return;

        setShowWelcomeCaption(true);
        setIsPlaying(true);
        playbackStartedAtRef.current = performance.now();
        audio.volume = 1.0;

        const audioPlay = audio.play();
        if (audioPlay && typeof audioPlay.catch === "function") {
          audioPlay.catch((err) => {
            if (err && err.name === "NotAllowedError") {
              audioBlockedRef.current = true;
              setNeedsAudioTap(true);
            }
          });
        }
      } else {
        video.muted = true;
        video.defaultMuted = true;

        // Pre-seek both streams while paused so neither skips "Hello! Namaste" at start
        await Promise.all([
          seekBeforePlay(video, videoStart),
          seekBeforePlay(audio, audioStart),
        ]);
        if (cancelled || closingRef.current) return;

        setShowWelcomeCaption(true);
        setIsPlaying(true);
        playbackStartedAtRef.current = performance.now();
        lastDriftFixAtRef.current = performance.now();
        audio.volume = 1.0;

        // Start audio and video together from one shared action
        const audioPlay = audio.play();
        if (audioPlay && typeof audioPlay.catch === "function") {
          audioPlay.catch((err) => {
            if (err && err.name === "NotAllowedError") {
              audioBlockedRef.current = true;
              setNeedsAudioTap(true);
            }
          });
        }

        const videoPlay = video.play();
        if (videoPlay && typeof videoPlay.catch === "function") {
          videoPlay.catch((err) => {
            if (err && err.name === "AbortError") {
              window.setTimeout(() => {
                if (!closingRef.current && videoRef.current) {
                  videoRef.current.play().catch(() => {});
                }
              }, 60);
            } else if (err && err.name === "NotAllowedError") {
              setNeedsAudioTap(true);
            }
          });
        }
      }

      if (cancelled || closingRef.current) return;
      const tick = () => {
        if (closingRef.current || cancelled) return;
        syncPlaybackFrame();
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    };

    beginSyncedPlayback();

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      hasStartedRef.current = false;
    };
  }, [
    videoReady,
    audioReady,
    prefersReducedMotion,
    syncPlaybackFrame,
  ]);

  const handleTapToHearNamaste = () => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!audio) return;

    audioBlockedRef.current = false;
    setNeedsAudioTap(false);
    setIsMuted(false);
    audio.muted = false;
    audio.volume = 1.0;

    const { videoStart, audioStart, audioEnd } = GREETING_TRIM_CONFIG;
    if (prefersReducedMotion) {
      audio.currentTime = audioStart;
    } else if (video) {
      if (audio.currentTime < 0.2) {
        // Restart cleanly from the opening wave so user hears "Hello! Namaste" too
        holdingLastFrameRef.current = false;
        video.currentTime = videoStart;
        audio.currentTime = audioStart;
      } else {
        const elapsed = Math.max(0, video.currentTime - videoStart);
        audio.currentTime = Math.min(audioEnd, audioStart + elapsed);
      }
      if (video.paused) {
        video.muted = true;
        video.play().catch(() => {});
      }
    }

    playbackStartedAtRef.current = performance.now();
    lastDriftFixAtRef.current = performance.now();
    audio.play().catch(() => {});
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && needsAudioTap) {
      handleTapToHearNamaste();
    }
  };

  const bothReady = videoReady && audioReady;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Foodie Nepal welcome greeting"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center p-4 sm:p-6 select-none transition-opacity duration-500 ${
        isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      style={{
        background:
          "radial-gradient(circle at 50% 35%, #7E1919 0%, #4A0B0B 48%, #182C22 100%)",
      }}
    >
      {/* Nepal-inspired Himalayan backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-[#D4AF37]/12 blur-3xl" />
        <div className="absolute bottom-0 inset-x-0 h-48 opacity-20">
          <svg
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            className="w-full h-full fill-[#FFF8F0]"
          >
            <path d="M0,288L120,240L240,265L390,150L520,235L690,95L850,220L990,130L1160,245L1310,175L1440,256L1440,320L0,320Z" />
          </svg>
        </div>
      </div>

      {/* Top Controls Bar: Mute & Skip */}
      <div className="relative z-20 w-full max-w-2xl flex items-center justify-between mb-3 sm:mb-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 border border-[#D4AF37]/40 text-[#FFF8F0] backdrop-blur-md">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span className="text-[11px] font-mono uppercase tracking-widest font-bold">
            Foodie<span className="text-[#FF6B35]">Nepal</span> Welcome
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? "Unmute greeting voice" : "Mute greeting voice"}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-[#FFF8F0] border border-white/20 text-xs font-bold backdrop-blur-md transition-all cursor-pointer"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-4 h-4 text-orange-300" />
                <span className="hidden sm:inline">Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-[#D4AF37]" />
                <span className="hidden sm:inline">Sound On</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSkip}
            id="btn-skip-login-greeting"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF8F0] hover:bg-[#D4AF37] text-[#590C0C] text-xs font-extrabold uppercase tracking-wider shadow-lg transition-all cursor-pointer active:scale-95"
          >
            <span>Skip</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center Stage Card */}
      <div className="relative z-10 w-full max-w-xl flex flex-col items-center justify-center">
        <div className="relative w-full flex flex-col items-center">
          {/* Short loading overlay while video & audio preload */}
          {!bothReady && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full border-3 border-[#D4AF37]/30 border-t-[#D4AF37] animate-spin" />
              <p className="text-xs font-mono tracking-widest uppercase text-[#FFF8F0]/85 font-bold">
                Preparing your Namaste greeting...
              </p>
            </div>
          )}

          {/* Video Container: feathered edges blend studio background into Nepal backdrop */}
          <div
            className={`relative w-full max-w-[440px] sm:max-w-[500px] rounded-[2rem] overflow-hidden shadow-2xl border border-[#D4AF37]/35 bg-[#c4c4c6]/20 transition-opacity duration-300 ${
              bothReady ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
            style={{
              boxShadow:
                "0 25px 60px -15px rgba(0,0,0,0.65), 0 0 40px rgba(212,175,55,0.18)",
            }}
          >
            <video
              ref={videoRef}
              src={GREETING_TRIM_CONFIG.videoSrc}
              muted
              playsInline
              preload="auto"
              onCanPlay={() => setVideoReady(true)}
              onCanPlayThrough={() => setVideoReady(true)}
              onLoadedData={() => setVideoReady(true)}
              onError={handleMediaLoadFailure}
              onEnded={() => {
                const audio = audioRef.current;
                if (
                  audio &&
                  !audioBlockedRef.current &&
                  !audio.ended &&
                  audio.currentTime < GREETING_TRIM_CONFIG.audioEnd - 0.1
                ) {
                  holdingLastFrameRef.current = true;
                  return;
                }
                finishWithFade();
              }}
              className="w-full max-h-[58vh] sm:max-h-[62vh] object-contain mx-auto block"
              style={{
                maskImage:
                  "radial-gradient(ellipse 88% 92% at 50% 50%, black 68%, transparent 100%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse 88% 92% at 50% 50%, black 68%, transparent 100%)",
              }}
            />

            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 90% 92% at 50% 50%, transparent 62%, rgba(74, 11, 11, 0.55) 100%)",
              }}
            />
          </div>

          {/* Autoplay Fallback CTA (shown only if browser blocked audio) */}
          {needsAudioTap && isPlaying && (
            <button
              type="button"
              onClick={handleTapToHearNamaste}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D4AF37] hover:bg-[#e5c458] text-[#3A0707] font-black text-xs uppercase tracking-wider shadow-xl animate-bounce cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>Tap to hear Namaste</span>
            </button>
          )}

          {/* Welcome Message shown below character as the voice starts */}
          <div className="mt-4 min-h-[56px] flex flex-col items-center justify-center text-center px-4">
            <div
              className={`transition-all duration-300 ${
                showWelcomeCaption
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-2 pointer-events-none"
              }`}
            >
              <p className="text-xl sm:text-2xl font-serif italic font-extrabold text-[#FFF8F0] tracking-tight drop-shadow-md">
                Namaste! Welcome to{" "}
                <span className="text-[#D4AF37]">Foodie Nepal</span>
              </p>
              {userName && userName !== "Anonymous Guest" && (
                <p className="text-xs font-mono text-amber-200/90 mt-1">
                  Warm wishes to {userName}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
