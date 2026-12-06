import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Music,
  Play,
  Pause,
  RotateCcw,
  Repeat,
  Square,
  Volume2,
  VolumeX,
  Link2,
  X,
  Loader2,
  AlertCircle,
  Disc,
  Radio,
  ExternalLink
} from "lucide-react";

interface VideoTrack {
  id: string;
  title: string;
  channel: string;
  thumbnail: string;
}

// Curated high-quality, embedding-enabled background music videos
const PRESET_TRACKS: VideoTrack[] = [
  {
    id: "jfKfPfyJRdk",
    title: "Lofi Hip Hop Radio - Beats to Relax/Study to",
    channel: "Lofi Girl",
    thumbnail: "https://img.youtube.com/vi/jfKfPfyJRdk/hqdefault.jpg"
  },
  {
    id: "3t8S22y6p4Q",
    title: "Himalayan Flute Instrumental - Soothing Mountain Air",
    channel: "Spiritual Nepal Sounds",
    thumbnail: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?q=80&w=300&auto=format&fit=crop"
  },
  {
    id: "reZ5_7V2gO0",
    title: "Coffee Shop Lofi Chill Beats (Cozy Evening Vibes)",
    channel: "Lofi Cafe Music",
    thumbnail: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=300&auto=format&fit=crop"
  },
  {
    id: "Z_D6A8YvI0E",
    title: "Himalayan Singing Bowls Meditation & Deep Relaxation",
    channel: "Nirvana Soundscapes",
    thumbnail: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?q=80&w=300&auto=format&fit=crop"
  },
  {
    id: "Zp959z1W-bA",
    title: "Nepalese Folk Fusion & Sitar Ambient Chillout",
    channel: "Himalayan Records",
    thumbnail: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?q=80&w=300&auto=format&fit=crop"
  }
];

// Robust YouTube Video ID extractor supporting all common YouTube URL formats & bare IDs
function extractYoutubeVideoId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // 1. Direct 11-character Video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // 2. Try parsing as URL (prepend https:// if user omitted protocol)
  const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const urlObj = new URL(normalizedUrl);
    const host = urlObj.hostname.toLowerCase();

    if (host.includes("youtube.com") || host.includes("youtube-nocookie.com")) {
      // Standard watch?v=... or music.youtube.com/watch?v=...
      const vParam = urlObj.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      // /shorts/ID, /live/ID, /embed/ID, /v/ID
      const pathParts = urlObj.pathname.split("/").filter(Boolean);
      const markerIdx = pathParts.findIndex((seg) =>
        ["shorts", "live", "embed", "v"].includes(seg.toLowerCase())
      );
      if (markerIdx !== -1 && pathParts[markerIdx + 1]) {
        const candidate = pathParts[markerIdx + 1].slice(0, 11);
        if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
          return candidate;
        }
      }

      // attribution_link?u=/watch%3Fv%3D...
      const uParam = urlObj.searchParams.get("u");
      if (uParam) {
        const nestedMatch = decodeURIComponent(uParam).match(/[?&]v=([a-zA-Z0-9_-]{11})/);
        if (nestedMatch) return nestedMatch[1];
      }
    } else if (host.includes("youtu.be")) {
      const pathParts = urlObj.pathname.split("/").filter(Boolean);
      if (pathParts[0]) {
        const candidate = pathParts[0].slice(0, 11);
        if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
          return candidate;
        }
      }
    }
  } catch {
    // Fall through to regex extraction
  }

  // 3. Fallback regex extraction for any embedded or partial string
  const regexMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  if (regexMatch && regexMatch[1]) {
    return regexMatch[1];
  }

  return null;
}

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: any;
  }
}

export default function BackgroundMusicPlayer() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [currentTrack, setCurrentTrack] = useState<VideoTrack | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [volume, setVolume] = useState(50);
  const [isMuted, setIsMuted] = useState(false);
  const [fallbackEmbedId, setFallbackEmbedId] = useState<string | null>(null);

  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const isPlayerReadyRef = useRef(false);
  const loopRef = useRef(isLooping);
  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);
  const ytApiPromiseRef = useRef<Promise<any> | null>(null);

  useEffect(() => {
    loopRef.current = isLooping;
  }, [isLooping]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Dynamically load YouTube Player IFrame API with timeout and error handling
  const loadYoutubeAPI = useCallback(() => {
    if (window.YT && window.YT.Player) {
      return Promise.resolve(window.YT);
    }
    if (ytApiPromiseRef.current) {
      return ytApiPromiseRef.current;
    }

    ytApiPromiseRef.current = new Promise<any>((resolve, reject) => {
      let settled = false;

      const checkInterval = window.setInterval(() => {
        if (window.YT && window.YT.Player) {
          if (!settled) {
            settled = true;
            window.clearInterval(checkInterval);
            window.clearTimeout(timeoutId);
            resolve(window.YT);
          }
        }
      }, 50);

      const timeoutId = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          window.clearInterval(checkInterval);
          ytApiPromiseRef.current = null;
          reject(new Error("YouTube API timed out."));
        }
      }, 8000);

      const previousCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (previousCallback) previousCallback();
        if (!settled && window.YT && window.YT.Player) {
          settled = true;
          window.clearInterval(checkInterval);
          window.clearTimeout(timeoutId);
          resolve(window.YT);
        }
      };

      if (!document.getElementById("youtube-iframe-api-script")) {
        const tag = document.createElement("script");
        tag.id = "youtube-iframe-api-script";
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        tag.onerror = () => {
          if (!settled) {
            settled = true;
            window.clearInterval(checkInterval);
            window.clearTimeout(timeoutId);
            ytApiPromiseRef.current = null;
            reject(new Error("YouTube script blocked or unreachable."));
          }
        };
        const firstScriptTag = document.getElementsByTagName("script")[0];
        if (firstScriptTag && firstScriptTag.parentNode) {
          firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        } else {
          document.head.appendChild(tag);
        }
      }
    });

    return ytApiPromiseRef.current;
  }, []);

  // Preload YouTube IFrame API on mount so user click immediately triggers playback
  useEffect(() => {
    loadYoutubeAPI().catch(() => {
      // Silent preload catch; handled during playTrack fallback
    });
  }, [loadYoutubeAPI]);

  // Destroy existing YT.Player cleanly and reset host DOM container
  const destroyPlayerInstance = useCallback(() => {
    isPlayerReadyRef.current = false;
    if (playerRef.current && typeof playerRef.current.destroy === "function") {
      try {
        playerRef.current.destroy();
      } catch (e) {
        console.warn("Error while destroying player:", e);
      }
    }
    playerRef.current = null;
    if (playerHostRef.current) {
      playerHostRef.current.innerHTML = "";
    }
  }, []);

  // Optionally resolve video title/author via CORS-friendly noembed endpoint
  const enrichTrackMetadata = useCallback(async (trackId: string) => {
    try {
      const res = await fetch(
        `https://noembed.com/embed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${trackId}`)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.title) {
        setCurrentTrack((prev) =>
          prev && prev.id === trackId
            ? {
                ...prev,
                title: data.title,
                channel: data.author_name || prev.channel,
                thumbnail: data.thumbnail_url || prev.thumbnail
              }
            : prev
        );
      }
    } catch {
      // Metadata lookup is best-effort only
    }
  }, []);

  // Create or load YouTube player instance
  const playTrack = async (track: VideoTrack) => {
    setErrorMsg(null);
    setFallbackEmbedId(null);
    setCurrentTrack(track);
    setIsLoading(true);

    // Fetch real title in background if generic
    if (track.channel === "YouTube Playback") {
      enrichTrackMetadata(track.id);
    }

    try {
      await loadYoutubeAPI();

      if (!window.YT || !window.YT.Player) {
        throw new Error("YouTube API unavailable");
      }

      // Reuse player ONLY if it is already initialized and ready
      if (
        playerRef.current &&
        isPlayerReadyRef.current &&
        typeof playerRef.current.loadVideoById === "function"
      ) {
        playerRef.current.loadVideoById({ videoId: track.id, startSeconds: 0 });
        if (isMutedRef.current) {
          playerRef.current.mute?.();
          playerRef.current.setVolume?.(0);
        } else {
          playerRef.current.unMute?.();
          playerRef.current.setVolume?.(volumeRef.current);
        }
        playerRef.current.playVideo();
        setIsPlaying(true);
        setIsLoading(false);
        return;
      }

      // Cleanly build a fresh mount node inside playerHostRef
      destroyPlayerInstance();

      if (!playerHostRef.current) {
        throw new Error("Player container unavailable.");
      }

      const mountEl = document.createElement("div");
      mountEl.id = "global-youtube-player-iframe";
      playerHostRef.current.appendChild(mountEl);

      playerRef.current = new window.YT.Player(mountEl, {
        height: "135",
        width: "240",
        videoId: track.id,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          iv_load_policy: 3
        },
        events: {
          onReady: (event: any) => {
            isPlayerReadyRef.current = true;
            setIsLoading(false);
            try {
              // Explicitly grant autoplay permission on generated iframe
              const iframeEl = event.target?.getIframe?.();
              if (iframeEl) {
                iframeEl.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture");
              }
              if (isMutedRef.current) {
                event.target.mute();
                event.target.setVolume(0);
              } else {
                event.target.unMute();
                event.target.setVolume(volumeRef.current);
              }
              event.target.playVideo();
              setIsPlaying(true);
            } catch (e) {
              console.warn("onReady playback start issue:", e);
            }
          },
          onStateChange: (event: any) => {
            const state = event.data;
            if (state === window.YT.PlayerState.ENDED) {
              if (loopRef.current) {
                event.target.seekTo(0);
                event.target.playVideo();
                setIsPlaying(true);
              } else {
                setIsPlaying(false);
              }
            } else if (state === window.YT.PlayerState.PLAYING) {
              setIsLoading(false);
              setIsPlaying(true);
              setErrorMsg(null);
            } else if (state === window.YT.PlayerState.BUFFERING) {
              setIsLoading(false);
            } else if (state === window.YT.PlayerState.PAUSED) {
              setIsLoading(false);
              setIsPlaying(false);
            } else if (state === window.YT.PlayerState.CUED) {
              event.target.playVideo();
            }
          },
          onError: (event: any) => {
            console.error("YouTube Player Error Code:", event.data);
            setIsLoading(false);
            setIsPlaying(false);
            isPlayerReadyRef.current = false;
            let userFriendlyError = "Failed to play video. This track might have embedding restricted by creator.";
            if (event.data === 2) userFriendlyError = "Invalid YouTube video ID.";
            if (event.data === 5) userFriendlyError = "Embedded HTML5 player error. Try another track or reload.";
            if (event.data === 100) userFriendlyError = "Requested video was not found or is private.";
            if (event.data === 101 || event.data === 150 || event.data === 153) {
              userFriendlyError = "The video owner disabled embedded playback for this video. Try a different YouTube link.";
            }
            setErrorMsg(userFriendlyError);
          }
        }
      });
    } catch (err: any) {
      // Fallback: use standard YouTube embed iframe directly if IFrame JS API is blocked/unavailable
      console.warn("YouTube JS API unavailable, switching to direct embed iframe fallback:", err);
      destroyPlayerInstance();
      setFallbackEmbedId(track.id);
      setIsLoading(false);
      setIsPlaying(true);
      setErrorMsg(null);
    }
  };

  // Pause playback
  const handlePause = () => {
    if (fallbackEmbedId) {
      setFallbackEmbedId(null);
      setIsPlaying(false);
      return;
    }
    if (playerRef.current && typeof playerRef.current.pauseVideo === "function") {
      playerRef.current.pauseVideo();
      setIsPlaying(false);
    }
  };

  // Resume playback
  const handlePlay = () => {
    if (currentTrack && fallbackEmbedId === null && !playerRef.current) {
      playTrack(currentTrack);
      return;
    }
    if (playerRef.current && isPlayerReadyRef.current && typeof playerRef.current.playVideo === "function") {
      if (!isMuted) {
        playerRef.current.unMute?.();
        playerRef.current.setVolume?.(volume);
      }
      playerRef.current.playVideo();
      setIsPlaying(true);
    } else if (currentTrack) {
      playTrack(currentTrack);
    } else if (PRESET_TRACKS.length > 0) {
      playTrack(PRESET_TRACKS[0]);
    }
  };

  // Restart song (seek to 0)
  const handleRestart = () => {
    if (fallbackEmbedId && currentTrack) {
      setFallbackEmbedId(null);
      setTimeout(() => setFallbackEmbedId(currentTrack.id), 50);
      setIsPlaying(true);
      return;
    }
    if (playerRef.current && isPlayerReadyRef.current && typeof playerRef.current.seekTo === "function") {
      playerRef.current.seekTo(0, true);
      playerRef.current.playVideo();
      setIsPlaying(true);
    } else if (currentTrack) {
      playTrack(currentTrack);
    }
  };

  // Completely destroy the player instance and clean up states
  const handleTerminate = () => {
    destroyPlayerInstance();
    setFallbackEmbedId(null);
    setCurrentTrack(null);
    setIsPlaying(false);
    setIsLoading(false);
    setErrorMsg(null);
  };

  // Volume slider control
  const handleVolumeChange = (newVal: number) => {
    setVolume(newVal);
    if (newVal > 0 && isMuted) {
      setIsMuted(false);
    }
    if (playerRef.current && isPlayerReadyRef.current && typeof playerRef.current.setVolume === "function") {
      if (newVal > 0) playerRef.current.unMute?.();
      playerRef.current.setVolume(newVal);
    }
  };

  // Toggle Mute
  const handleToggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (playerRef.current && isPlayerReadyRef.current && typeof playerRef.current.setVolume === "function") {
      if (nextMute) {
        playerRef.current.mute?.();
        playerRef.current.setVolume(0);
      } else {
        playerRef.current.unMute?.();
        playerRef.current.setVolume(volume);
      }
    }
  };

  // Play YouTube Video from Link (URL) or Video ID
  const handlePlayLink = (inputVal: string = searchQuery) => {
    const finalId = extractYoutubeVideoId(inputVal);
    if (!finalId) {
      setErrorMsg(
        inputVal.trim()
          ? "Invalid YouTube link. Please paste a valid YouTube URL (watch, youtu.be, shorts, music) or 11-character Video ID."
          : "Please enter a YouTube link or video ID."
      );
      return;
    }

    const customTrack: VideoTrack = {
      id: finalId,
      title: `YouTube Track [${finalId}]`,
      channel: "YouTube Playback",
      thumbnail: `https://img.youtube.com/vi/${finalId}/hqdefault.jpg`
    };

    setErrorMsg(null);
    playTrack(customTrack);
    setSearchQuery("");
  };

  // Auto clean up player on unmount
  useEffect(() => {
    return () => {
      destroyPlayerInstance();
    };
  }, [destroyPlayerInstance]);

  return (
    <>
      {/* In-viewport ultra-low-opacity host so browsers never suspend playback on off-screen 0x0 iframes */}
      <div
        className="fixed bottom-2 right-2 pointer-events-none opacity-[0.002] select-none overflow-hidden -z-50"
        style={{ width: "240px", height: "135px" }}
        aria-hidden="true"
      >
        <div ref={playerHostRef} className="w-full h-full" />
        {fallbackEmbedId && (
          <iframe
            key={fallbackEmbedId}
            width="240"
            height="135"
            src={`https://www.youtube.com/embed/${fallbackEmbedId}?autoplay=1&playsinline=1&rel=0&loop=${isLooping ? 1 : 0}&playlist=${fallbackEmbedId}`}
            title="YouTube Background Fallback Player"
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>

      {/* Floating circular button at the bottom-right corner */}
      <div className="fixed bottom-24 right-6 z-50 flex flex-col items-end">
        {/* Expanded Panel */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ duration: 0.2 }}
              className="mb-3.5 w-80 md:w-96 rounded-3xl bg-slate-900/95 backdrop-blur-xl border border-slate-800 shadow-2xl p-4 text-white overflow-hidden flex flex-col max-h-[520px]"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-full bg-orange-500/10 text-orange-400 ${isPlaying ? "animate-spin" : ""}`} style={{ animationDuration: "6s" }}>
                    <Disc className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black tracking-widest uppercase text-slate-100">Himalayan Beats</h4>
                    <p className="text-[9px] text-slate-400 font-medium">Persistent Background Music</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body Content - Scrollable */}
              <div className="flex-1 overflow-y-auto py-3 space-y-3 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                {/* Now Playing Widget */}
                {currentTrack && (
                  <div className="p-3 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-2.5">
                    <div className="flex items-center gap-3">
                      <img
                        referrerPolicy="no-referrer"
                        src={currentTrack.thumbnail}
                        alt={currentTrack.title}
                        className="w-12 h-12 rounded-lg object-cover bg-slate-800 shadow shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="overflow-hidden whitespace-nowrap">
                          {isPlaying ? (
                            <div className="inline-block animate-marquee font-bold text-xs text-orange-400">
                              {currentTrack.title} &nbsp;&bull;&nbsp; {currentTrack.title}
                            </div>
                          ) : (
                            <p className="font-bold text-xs text-slate-200 truncate">{currentTrack.title}</p>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{currentTrack.channel}</p>
                      </div>

                      {isLoading ? (
                        <Loader2 className="w-4 h-4 text-orange-400 animate-spin shrink-0" />
                      ) : isPlaying ? (
                        <div className="flex items-end gap-0.5 h-4 shrink-0 px-1">
                          <span className="w-0.5 bg-orange-400 rounded-full animate-pulse h-3" style={{ animationDelay: "0.1s" }} />
                          <span className="w-0.5 bg-orange-400 rounded-full animate-pulse h-4" style={{ animationDelay: "0.3s" }} />
                          <span className="w-0.5 bg-orange-400 rounded-full animate-pulse h-2" style={{ animationDelay: "0.5s" }} />
                        </div>
                      ) : null}
                    </div>

                    {/* Volume slider */}
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <button
                        onClick={handleToggleMute}
                        className="text-slate-400 hover:text-white transition-colors shrink-0 cursor-pointer"
                        title={isMuted ? "Unmute" : "Mute"}
                      >
                        {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-slate-300" />}
                      </button>

                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={volume}
                        onChange={(e) => handleVolumeChange(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500 hover:accent-orange-400 transition-colors"
                        style={{ backgroundSize: `${volume}% 100%` }}
                        title={`Volume: ${volume}%`}
                      />
                      <span className="text-[9px] font-mono text-slate-400 w-6 text-right shrink-0">
                        {volume}%
                      </span>
                    </div>

                    {/* Compact controls block */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-700/60">
                      <div className="flex items-center gap-1.5">
                        {isPlaying ? (
                          <button
                            onClick={handlePause}
                            className="p-1.5 rounded-full bg-white text-slate-900 hover:bg-slate-200 transition-all flex items-center justify-center cursor-pointer shadow"
                            title="Pause"
                          >
                            <Pause className="w-3.5 h-3.5 fill-current" />
                          </button>
                        ) : (
                          <button
                            onClick={handlePlay}
                            className="p-1.5 rounded-full bg-orange-500 text-white hover:bg-orange-400 transition-all flex items-center justify-center cursor-pointer shadow"
                            title="Play"
                          >
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          </button>
                        )}

                        <button
                          onClick={handleRestart}
                          className="p-1.5 rounded-full bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                          title="Restart Song"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => setIsLooping(!isLooping)}
                          className={`p-1.5 rounded-full transition-all cursor-pointer ${
                            isLooping
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold"
                              : "bg-slate-800 text-slate-400 hover:text-white"
                          }`}
                          title="Toggle Loop"
                        >
                          <Repeat className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={handleTerminate}
                        className="px-2.5 py-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 transition-colors text-[10px] font-bold flex items-center gap-1 cursor-pointer border border-rose-500/20"
                        title="Shutdown Player"
                      >
                        <Square className="w-3 h-3 fill-current" />
                        <span>Stop Music</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* API Info / Error Notification panel */}
                {errorMsg && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl flex gap-2 items-start">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                    <div className="leading-relaxed flex-1">
                      <p className="font-semibold text-[11px]">{errorMsg}</p>
                      {currentTrack && (
                        <a
                          href={`https://www.youtube.com/watch?v=${currentTrack.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] text-orange-400 hover:underline font-bold mt-1"
                        >
                          <span>Open directly on YouTube</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* YouTube Link Paste Input */}
                <div className="space-y-2 p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/70">
                  <label className="text-[10px] font-black text-orange-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    <span>Paste YouTube Video Link</span>
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="Paste link (e.g. https://youtu.be/...)"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setErrorMsg(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handlePlayLink();
                        }
                      }}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 font-semibold"
                    />
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handlePlayLink(searchQuery)}
                      className="px-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl text-xs font-black hover:from-orange-400 hover:to-amber-400 transition-all cursor-pointer flex items-center gap-1 shrink-0 shadow-lg hover:shadow-orange-500/10 active:scale-95 disabled:opacity-60"
                    >
                      {isLoading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Play className="w-3 h-3 fill-current ml-0.5" />
                      )}
                      <span>{isLoading ? "Loading" : "Play"}</span>
                    </button>
                  </div>
                  <p className="text-[9.5px] text-slate-400 leading-normal">
                    Supports YouTube watch links, youtu.be, YouTube Music, Shorts, Live, or 11-character Video IDs.
                  </p>
                </div>

                {/* List Header */}
                <div className="pt-1.5">
                  <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <Radio className="w-3 h-3 text-orange-400 shrink-0" />
                    <span>Nepalese Curated Chill Presets</span>
                  </h5>

                  {/* Tracks list */}
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5 scrollbar-thin scrollbar-thumb-slate-800">
                    {PRESET_TRACKS.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => playTrack(track)}
                        className={`w-full flex items-center gap-2.5 p-1.5 rounded-xl text-left transition-all group border cursor-pointer ${
                          currentTrack?.id === track.id
                            ? "bg-orange-500/15 border-orange-500/30 text-orange-400"
                            : "bg-slate-800/50 border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
                        }`}
                      >
                        <img
                          referrerPolicy="no-referrer"
                          src={track.thumbnail}
                          alt={track.title}
                          className="w-9 h-9 rounded-lg object-cover shrink-0 bg-slate-800 border border-slate-700/50"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold truncate group-hover:text-orange-400 transition-colors leading-tight">
                            {track.title}
                          </p>
                          <p className="text-[9px] text-slate-500 truncate mt-0.5 font-medium">{track.channel}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer hint */}
              <div className="pt-2 border-t border-slate-800/50 flex justify-between items-center text-[8.5px] text-slate-500 font-mono">
                <span>YouTube IFrame Audio Stream</span>
                <span className="text-orange-400">Continuous Navigation Active</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating circular button itself */}
        <button
          id="btn-bg-music-player-toggle"
          onClick={() => setIsOpen(!isOpen)}
          className={`h-12 w-12 rounded-full bg-gradient-to-r from-[#FF6B35] to-[#8B1A1A] hover:from-[#ff7d4e] hover:to-[#a11f1f] text-white flex items-center justify-center shadow-2xl shadow-orange-500/30 hover:shadow-orange-500/50 transition-all transform hover:-translate-y-0.5 active:scale-95 cursor-pointer relative z-50 ${
            isPlaying ? "ring-4 ring-orange-500/20" : ""
          }`}
          title="Toggle Background Music Player"
        >
          {isPlaying && (
            <>
              <span className="absolute inset-0 rounded-full bg-orange-500/40 animate-ping opacity-60 pointer-events-none" style={{ animationDuration: "2.5s" }} />
              <span className="absolute inset-[-4px] rounded-full bg-[#8B1A1A]/20 animate-pulse pointer-events-none" />
            </>
          )}

          <div className={isPlaying ? "animate-spin" : ""} style={{ animationDuration: "6s" }}>
            <Music className="w-5 h-5 fill-current" />
          </div>
        </button>
      </div>

      <style>{`
        @keyframes marquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .animate-marquee {
          display: inline-block;
          white-space: nowrap;
          padding-left: 100%;
          animation: marquee 15s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </>
  );
}
