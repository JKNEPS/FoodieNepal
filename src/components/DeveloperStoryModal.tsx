import { useState, useEffect, useRef, useCallback } from "react";
import { 
  X, 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles, 
  Bot, 
  Code2, 
  Cpu, 
  Heart, 
  UtensilsCrossed, 
  ExternalLink, 
  CheckCircle2, 
  Mail, 
  Award, 
  Layers, 
  Rocket, 
  BookOpen,
  Box,
  Film,
  Mic,
  MicOff,
  Radio
} from "lucide-react";
import Character3DViewer from "./Character3DViewer";

interface DeveloperStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVisitFoodieNepal?: () => void;
}

export interface DialogueLine {
  speaker: "jenish" | "zyro";
  speakerName: string;
  text: string;
}

interface SceneData {
  id: number;
  title: string;
  tagline: string;
  image: string;
  durationMs: number;
  dialogues: DialogueLine[];
  characterSpeech?: string;
  robotSpeech?: string;
  soundType?: "whoosh" | "munch" | "eureka" | "teleport" | "beep" | "cook" | "celebrate";
  badge: string;
  description: string;
}

const SCENES: SceneData[] = [
  {
    id: 1,
    title: "Scene 1: The Culinary Spark",
    tagline: "Colorful Nepali spices and ingredients converge",
    image: "/src/assets/images/jenish_scene_ingredients_1792650434936.jpg",
    durationMs: 3500,
    badge: "Curiosity & Passion",
    description: "Jenish stands curious as colorful food ingredients fly in from all four corners of the screen toward the center.",
    characterSpeech: "Look at all these authentic Nepali spices! The vibrant colors and rich aromas are truly inspiring.",
    dialogues: [
      {
        speaker: "jenish",
        speakerName: "Jenish Sapkota",
        text: "Look at all these authentic Nepali spices! The vibrant colors and rich aromas are truly inspiring."
      }
    ],
    soundType: "whoosh"
  },
  {
    id: 2,
    title: "Scene 2: Pure Gastronomic Delight",
    tagline: "Savoring the rich authenticity of Nepali taste",
    image: "/src/assets/images/jenish_scene_delight_1792650435690.jpg",
    durationMs: 3400,
    badge: "Culinary Heritage",
    description: "He eats the ingredients happily, sunglasses pushed up on his head, eyes closed in pure delight.",
    characterSpeech: "Mmm, absolute perfection! The authentic taste of Nepal is unmatched.",
    dialogues: [
      {
        speaker: "jenish",
        speakerName: "Jenish Sapkota",
        text: "Mmm, absolute perfection! The authentic taste of Nepal is unmatched."
      }
    ],
    soundType: "munch"
  },
  {
    id: 3,
    title: "Scene 3: The Eureka Moment",
    tagline: "A flash of inspiration strikes",
    image: "/src/assets/images/jenish_scene_lightbulb_1792650436732.jpg",
    durationMs: 3700,
    badge: "Innovation Awakens",
    description: "A glowing light bulb appears above his head, showing his brain becoming energized and full of ideas.",
    characterSpeech: "A eureka moment! What if we bring all of Nepal's finest culinary dishes into one smart app?",
    dialogues: [
      {
        speaker: "jenish",
        speakerName: "Jenish Sapkota",
        text: "A eureka moment! What if we bring all of Nepal's finest culinary dishes into one smart app?"
      }
    ],
    soundType: "eureka"
  },
  {
    id: 4,
    title: "Scene 4: Entering the Innovation Lab",
    tagline: "Translating bold ideas into digital reality",
    image: "/src/assets/images/jenish_scene_zyro_lab_1792650437041.jpg",
    durationMs: 3400,
    badge: "High-Tech Lab",
    description: "He walks confidently into a futuristic, modern tech laboratory ready to build.",
    characterSpeech: "Stepping into the innovation lab. Time to engineer the ultimate platform.",
    dialogues: [
      {
        speaker: "jenish",
        speakerName: "Jenish Sapkota",
        text: "Stepping into the innovation lab. Time to engineer the ultimate platform."
      }
    ],
    soundType: "teleport"
  },
  {
    id: 5,
    title: "Scene 5: Teaming up with Zyro",
    tagline: "Meeting the AI Robotics Companion",
    image: "/src/assets/images/jenish_scene_zyro_lab_1792650437041.jpg",
    durationMs: 4800,
    badge: "Human + AI Synergy",
    characterSpeech: "Hey Zyro, how are you?",
    robotSpeech: "Doing great, what are we working on today?",
    dialogues: [
      {
        speaker: "jenish",
        speakerName: "Jenish Sapkota",
        text: "Hey Zyro, how are you?"
      },
      {
        speaker: "zyro",
        speakerName: "Zyro (AI Companion)",
        text: "Doing great, what are we working on today?"
      }
    ],
    description: "Inside the lab, he stands beside small friendly robot Zyro (white & teal, glowing AI chip, expressive LED eyes) waving hello.",
    soundType: "beep"
  },
  {
    id: 6,
    title: "Scene 6: The Mission",
    tagline: "Formulating the ultimate food tech platform",
    image: "/src/assets/images/jenish_scene_cooking_app_1792650436846.jpg",
    durationMs: 4600,
    badge: "The Grand Plan",
    characterSpeech: "We need to make something.",
    robotSpeech: "Then let's cook up Foodie Nepal!",
    dialogues: [
      {
        speaker: "jenish",
        speakerName: "Jenish Sapkota",
        text: "We need to make something."
      },
      {
        speaker: "zyro",
        speakerName: "Zyro (AI Companion)",
        text: "Then let's cook up Foodie Nepal!"
      }
    ],
    description: "Jenish shares the vision, and Zyro is thrilled: 'Then let's cook up Foodie Nepal!'",
    soundType: "cook"
  },
  {
    id: 7,
    title: "Scene 7: Foodie Nepal Comes to Life",
    tagline: "Nepal's premier smart dining app is unleashed",
    image: "/src/assets/images/jenish_scene_cooking_app_1792650436846.jpg",
    durationMs: 5200,
    badge: "Creation Complete 🚀",
    characterSpeech: "Foodie Nepal is live! Nepal's authentic heritage meets modern tech.",
    robotSpeech: "All systems online and ready to serve hunger across Nepal!",
    dialogues: [
      {
        speaker: "jenish",
        speakerName: "Jenish Sapkota",
        text: "Foodie Nepal is live! Celebrating our culinary heritage with modern tech."
      },
      {
        speaker: "zyro",
        speakerName: "Zyro (AI Companion)",
        text: "All systems online and ready to serve hunger across Nepal!"
      }
    ],
    description: "The two characters stand together as the app comes to life around them, ending with a grand reveal of the Foodie Nepal logo and interactive launch controls.",
    soundType: "celebrate"
  }
];

export default function DeveloperStoryModal({
  isOpen,
  onClose,
  onVisitFoodieNepal
}: DeveloperStoryModalProps) {
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"3d" | "cinematic">("3d");
  const [isPlaying, setIsPlaying] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [voiceoverEnabled, setVoiceoverEnabled] = useState(true);
  const [speakingCharacter, setSpeakingCharacter] = useState<"jenish" | "zyro" | null>(null);
  const [speakingLine, setSpeakingLine] = useState<string>("");
  const [showBioModal, setShowBioModal] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const ambientNodesRef = useRef<(AudioNode)[]>([]);
  const isSpeakingRef = useRef<boolean>(false);
  const speechTimeoutRef = useRef<number | null>(null);
  const sceneTimerRef = useRef<number | null>(null);
  const availableVoicesRef = useRef<SpeechSynthesisVoice[]>([]);

  const currentScene = SCENES[currentSceneIndex];
  const isFinalScene = currentSceneIndex === SCENES.length - 1;

  // Initialize available speech synthesis voices
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        availableVoicesRef.current = voices;
      }
    };

    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // Web Audio Synthesizer: Sound Effects
  const playSoundEffect = useCallback((type?: string) => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === "whoosh") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.3);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === "munch") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.setValueAtTime(320, now + 0.1);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "eureka") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        osc.frequency.setValueAtTime(1046.50, now + 0.3);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
      } else if (type === "teleport") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.35);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === "beep") {
        osc.type = "square";
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.setValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === "cook") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(587.33, now + 0.12);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === "celebrate") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.1);
        osc.frequency.setValueAtTime(659.25, now + 0.2);
        osc.frequency.setValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        osc.start(now);
        osc.stop(now + 0.8);
      }
    } catch {
      // Audio context error or blocked by autoplay
    }
  }, [soundEnabled]);

  // Ambient Cinematic Audio Bed (Gentle background music pad for movie atmosphere)
  useEffect(() => {
    if (!isOpen || !soundEnabled) {
      ambientNodesRef.current.forEach((n) => {
        try {
          if ("stop" in n && typeof (n as any).stop === "function") {
            (n as any).stop();
          }
          n.disconnect();
        } catch {}
      });
      ambientNodesRef.current = [];
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      if (ambientNodesRef.current.length > 0) return;

      const masterGain = ctx.createGain();
      // Keep background music very soft (0.02) so voiceover is crisp & prominent
      masterGain.gain.setValueAtTime(0.022, ctx.currentTime);
      masterGain.connect(ctx.destination);
      ambientNodesRef.current.push(masterGain);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(600, ctx.currentTime);
      filter.connect(masterGain);
      ambientNodesRef.current.push(filter);

      // Warm cinematic chord: D3 (146.83Hz), A3 (220.00Hz), D4 (293.66Hz), F#4/F4 (349.23Hz)
      const chordFrequencies = [146.83, 220.0, 293.66, 349.23];
      chordFrequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.detune.setValueAtTime((idx - 1.5) * 4, ctx.currentTime);
        oscGain.gain.setValueAtTime(0.25, ctx.currentTime);
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
        ambientNodesRef.current.push(osc, oscGain);
      });
    } catch {}

    return () => {
      ambientNodesRef.current.forEach((n) => {
        try {
          if ("stop" in n && typeof (n as any).stop === "function") {
            (n as any).stop();
          }
          n.disconnect();
        } catch {}
      });
      ambientNodesRef.current = [];
    };
  }, [isOpen, soundEnabled]);

  // Clean stop for speech synthesis
  const stopAllSpeech = useCallback(() => {
    if (speechTimeoutRef.current !== null) {
      clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }
    if (sceneTimerRef.current !== null) {
      clearTimeout(sceneTimerRef.current);
      sceneTimerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    setSpeakingCharacter(null);
    setSpeakingLine("");
  }, []);

  // Background Character Dialogue Voiceover Engine
  const playSceneVoiceover = useCallback((sceneIndex: number) => {
    stopAllSpeech();

    if (!isOpen || typeof window === "undefined") return;

    // Trigger SFX
    const targetScene = SCENES[sceneIndex];
    if (targetScene) {
      playSoundEffect(targetScene.soundType);
    }

    if (!soundEnabled || !voiceoverEnabled) {
      if (isPlaying && sceneIndex < SCENES.length - 1) {
        sceneTimerRef.current = setTimeout(() => {
          setCurrentSceneIndex((prev) => Math.min(prev + 1, SCENES.length - 1));
        }, targetScene?.durationMs || 3000) as unknown as number;
      }
      return;
    }

    const hasSpeechSynthesis = typeof window !== "undefined" && "speechSynthesis" in window;
    if (!hasSpeechSynthesis) {
      if (isPlaying && sceneIndex < SCENES.length - 1) {
        sceneTimerRef.current = setTimeout(() => {
          setCurrentSceneIndex((prev) => Math.min(prev + 1, SCENES.length - 1));
        }, targetScene?.durationMs || 3000) as unknown as number;
      }
      return;
    }

    const dialogues = targetScene?.dialogues || [];
    if (dialogues.length === 0) {
      if (isPlaying && sceneIndex < SCENES.length - 1) {
        sceneTimerRef.current = setTimeout(() => {
          setCurrentSceneIndex((prev) => Math.min(prev + 1, SCENES.length - 1));
        }, targetScene?.durationMs || 3000) as unknown as number;
      }
      return;
    }

    const voices = availableVoicesRef.current.length > 0 
      ? availableVoicesRef.current 
      : window.speechSynthesis.getVoices();

    // Voice selectors:
    // Jenish: Natural, warm English male voice
    const jenishVoice = voices.find((v) => 
      v.lang.startsWith("en") && 
      (v.name.toLowerCase().includes("male") ||
       v.name.toLowerCase().includes("david") ||
       v.name.toLowerCase().includes("george") ||
       v.name.toLowerCase().includes("guy") ||
       v.name.toLowerCase().includes("daniel") ||
       v.name.toLowerCase().includes("us english"))
    ) || voices.find((v) => v.lang.startsWith("en")) || voices[0] || null;

    // Zyro: Electronic / bright robot voice
    const zyroVoice = voices.find((v) => 
      v.lang.startsWith("en") && 
      (v.name.toLowerCase().includes("samantha") ||
       v.name.toLowerCase().includes("zira") ||
       v.name.toLowerCase().includes("victoria") ||
       v.name.toLowerCase().includes("female") ||
       v.name.toLowerCase().includes("natural"))
    ) || voices.find((v) => v.lang.startsWith("en")) || voices[0] || null;

    isSpeakingRef.current = true;

    const speakLine = (index: number) => {
      if (index >= dialogues.length) {
        isSpeakingRef.current = false;
        setSpeakingCharacter(null);
        setSpeakingLine("");

        if (isPlaying && sceneIndex < SCENES.length - 1) {
          sceneTimerRef.current = setTimeout(() => {
            setCurrentSceneIndex((prev) => Math.min(prev + 1, SCENES.length - 1));
          }, 850) as unknown as number;
        }
        return;
      }

      const item = dialogues[index];
      setSpeakingCharacter(item.speaker);
      setSpeakingLine(item.text);

      const utterance = new SpeechSynthesisUtterance(item.text);

      if (item.speaker === "jenish") {
        utterance.pitch = 0.98;
        utterance.rate = 1.0;
        if (jenishVoice) utterance.voice = jenishVoice;
      } else {
        utterance.pitch = 1.55;
        utterance.rate = 1.15;
        if (zyroVoice) utterance.voice = zyroVoice;
      }

      utterance.onend = () => {
        speechTimeoutRef.current = setTimeout(() => {
          speakLine(index + 1);
        }, 320) as unknown as number;
      };

      utterance.onerror = () => {
        speechTimeoutRef.current = setTimeout(() => {
          speakLine(index + 1);
        }, 1200) as unknown as number;
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        speakLine(index + 1);
      }
    };

    speakLine(0);
  }, [isOpen, soundEnabled, voiceoverEnabled, isPlaying, playSoundEffect, stopAllSpeech]);

  // Synchronize voiceover when scene changes or modal opens
  useEffect(() => {
    if (isOpen) {
      playSceneVoiceover(currentSceneIndex);
    } else {
      stopAllSpeech();
    }

    return () => {
      stopAllSpeech();
    };
  }, [currentSceneIndex, isOpen, playSceneVoiceover, stopAllSpeech]);

  // Handle Play/Pause
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!isOpen) return;

    if (!isPlaying) {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
      }
      if (sceneTimerRef.current) {
        window.clearTimeout(sceneTimerRef.current);
      }
    } else {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      } else if (!window.speechSynthesis.speaking) {
        playSceneVoiceover(currentSceneIndex);
      }
    }
  }, [isPlaying, isOpen, currentSceneIndex, playSceneVoiceover]);

  if (!isOpen) return null;

  const handleRestart = () => {
    stopAllSpeech();
    setCurrentSceneIndex(0);
    setIsPlaying(true);
    playSoundEffect("whoosh");
  };

  const handleVisitApp = () => {
    stopAllSpeech();
    onClose();
    if (onVisitFoodieNepal) {
      onVisitFoodieNepal();
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div 
        className="relative w-full max-w-4xl bg-[#0F141C] border border-orange-500/30 rounded-3xl overflow-hidden shadow-2xl flex flex-col text-white my-auto max-h-[96vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="px-5 py-3.5 border-b border-gray-800 bg-[#161D29]/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B35] animate-ping" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-white tracking-wide flex items-center gap-1.5">
                  <span>The Origin of Foodie Nepal</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF6B35]/20 text-[#FF8C42] border border-[#FF6B35]/30">
                    Story by Jenish Sapkota
                  </span>
                </h3>
              </div>
              <p className="text-[11px] text-gray-400 hidden sm:block">
                A 3D animated journey of culinary passion, robotics innovation with Zyro, and platform engineering
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Switcher: 3D vs Cinematic */}
            <div className="flex items-center bg-gray-900/90 p-1 rounded-xl border border-gray-700/80">
              <button
                onClick={() => setViewMode("3d")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "3d"
                    ? "bg-[#FF6B35] text-white shadow-sm"
                    : "text-gray-400 hover:text-gray-200"
                }`}
                title="Switch to Interactive 3D Model Character (Three.js)"
              >
                <Box className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">3D Character</span>
                <span className="sm:hidden">3D</span>
              </button>

              <button
                onClick={() => setViewMode("cinematic")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "cinematic"
                    ? "bg-[#FF6B35] text-white shadow-sm"
                    : "text-gray-400 hover:text-gray-200"
                }`}
                title="Switch to 7-Scene Cinematic Storyboard"
              >
                <Film className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Story Film</span>
                <span className="sm:hidden">Film</span>
              </button>
            </div>

            {/* Character Dialogue Voiceover Toggle */}
            <button
              onClick={() => {
                const nextState = !voiceoverEnabled;
                setVoiceoverEnabled(nextState);
                if (!nextState) {
                  stopAllSpeech();
                } else {
                  playSceneVoiceover(currentSceneIndex);
                }
              }}
              title={voiceoverEnabled ? "Mute character dialogue voiceover" : "Enable character dialogue voiceover"}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                voiceoverEnabled
                  ? "bg-orange-500/15 text-[#FF8C42] border-orange-500/40 shadow-sm"
                  : "bg-gray-800 text-gray-400 border-gray-700 hover:text-white"
              }`}
            >
              {voiceoverEnabled ? (
                <Mic className="w-3.5 h-3.5 text-[#FF6B35] animate-pulse" />
              ) : (
                <MicOff className="w-3.5 h-3.5 text-gray-400" />
              )}
              <span className="hidden sm:inline">Voiceover</span>
              <span className={`w-1.5 h-1.5 rounded-full ${voiceoverEnabled && speakingCharacter ? "bg-emerald-400 animate-ping" : voiceoverEnabled ? "bg-emerald-400" : "bg-gray-500"}`} />
            </button>

            {/* Audio SFX & Bed Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Mute audio sound effects & background music" : "Unmute audio effects & music"}
              className={`p-2 rounded-xl text-xs font-semibold transition-all border ${
                soundEnabled 
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20" 
                  : "bg-gray-800 text-gray-400 border-gray-700 hover:text-white"
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Read About Jenish Sapkota Text Form */}
            <button
              onClick={() => setShowBioModal(true)}
              className="px-3 py-1.5 rounded-xl bg-orange-500/15 text-[#FF8C42] hover:bg-orange-500/25 border border-orange-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm hover:shadow-orange-500/20"
              title="Read complete biography and tech story"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">About Jenish Sapkota</span>
              <span className="sm:hidden">About</span>
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-gray-800 hover:bg-rose-500/20 text-gray-400 hover:text-rose-400 border border-gray-700 transition-all cursor-pointer"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Global Active Dialogue Voiceover Overlay HUD */}
        {voiceoverEnabled && speakingLine && (
          <div className="absolute top-16 left-4 right-4 z-40 pointer-events-none flex justify-center animate-fade-in">
            <div className={`px-4 py-2.5 rounded-2xl backdrop-blur-md shadow-2xl border flex items-center gap-3 max-w-xl transition-all duration-300 pointer-events-auto ${
              speakingCharacter === "jenish"
                ? "bg-gradient-to-r from-[#1A0E08]/95 to-[#2E1609]/95 border-orange-500/60 shadow-orange-500/20 text-white"
                : "bg-gradient-to-r from-[#031525]/95 to-[#06243A]/95 border-cyan-400/60 shadow-cyan-500/20 text-white"
            }`}>
              <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border ${
                speakingCharacter === "jenish"
                  ? "bg-[#FF6B35]/20 border-orange-500/50 text-[#FF8C42]"
                  : "bg-cyan-500/20 border-cyan-400/50 text-[#00E5FF]"
              }`}>
                {speakingCharacter === "jenish" ? <Mic className="w-3.5 h-3.5 animate-pulse" /> : <Bot className="w-3.5 h-3.5 animate-pulse" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-black uppercase tracking-wider ${
                    speakingCharacter === "jenish" ? "text-[#FF8C42]" : "text-[#00E5FF]"
                  }`}>
                    {speakingCharacter === "jenish" ? "Jenish Sapkota" : "Zyro (AI Companion)"}
                  </span>
                  <span className="text-[9px] text-gray-400 font-mono">Character Voiceover</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-gray-100 truncate sm:whitespace-normal">
                  "{speakingLine}"
                </p>
              </div>

              <div className="flex items-end gap-1 h-4 px-1 shrink-0 text-orange-400">
                <span className="w-1 bg-[#FF6B35] rounded-full animate-bounce h-3" style={{ animationDelay: "0ms" }} />
                <span className="w-1 bg-[#00E5FF] rounded-full animate-bounce h-4" style={{ animationDelay: "150ms" }} />
                <span className="w-1 bg-[#FF6B35] rounded-full animate-bounce h-2" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}

        {/* Display Area: 3D Character Mode vs Cinematic Storyboard */}
        {viewMode === "3d" ? (
          <div className="relative w-full">
            <Character3DViewer
              activeScene={currentScene.id}
              onSceneSelect={(sceneId) => {
                setCurrentSceneIndex(sceneId - 1);
                setIsPlaying(false);
              }}
              onExploreApp={handleVisitApp}
              speakingCharacter={speakingCharacter}
              activeSpokenText={speakingLine}
              voiceoverEnabled={voiceoverEnabled}
            />
          </div>
        ) : (
          <div className="relative w-full aspect-video sm:max-h-[480px] bg-black overflow-hidden flex items-center justify-center select-none group">
            {/* Main Visual Image */}
            <img
              key={currentScene.id}
              src={currentScene.image}
              alt={currentScene.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-all duration-700 transform scale-100 group-hover:scale-[1.01]"
            />

            {/* Floating Subtle Ambient Overlay & Grain */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

            {/* Top Left Scene Badge */}
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-black/70 backdrop-blur-md text-[#FF6B35] border border-orange-500/40 shadow-lg">
                {currentScene.title}
              </span>
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/10 backdrop-blur-md text-white/90 border border-white/15">
                {currentScene.badge}
              </span>
            </div>

            {/* Interactive Floating Comic-Style Speech Bubbles (Scenes 5 & 6) */}
            {(currentScene.id === 5 || currentScene.id === 6) && (
              <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 sm:p-10 z-30">
                {/* Jenish's Speech Bubble (Top Right / Center) */}
                {currentScene.characterSpeech && (
                  <div className={`self-end max-w-[75%] sm:max-w-[45%] transition-all duration-300 ${
                    speakingCharacter === "jenish" ? "scale-105" : "opacity-90"
                  }`}>
                    <div className={`relative bg-white text-gray-900 px-4 py-3 rounded-2xl rounded-tr-none shadow-2xl border-2 font-extrabold text-xs sm:text-sm tracking-wide transition-all ${
                      speakingCharacter === "jenish" 
                        ? "border-orange-500 ring-4 ring-orange-500/40 shadow-orange-500/30" 
                        : "border-orange-400"
                    }`}>
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[#FF6B35] font-black text-[10px] uppercase tracking-wider">
                          Jenish
                        </span>
                        {speakingCharacter === "jenish" && (
                          <div className="flex items-end gap-0.5 h-3">
                            <span className="w-1 bg-[#FF6B35] rounded-full animate-bounce h-2" style={{ animationDelay: "0ms" }} />
                            <span className="w-1 bg-[#FF6B35] rounded-full animate-bounce h-3" style={{ animationDelay: "150ms" }} />
                            <span className="w-1 bg-[#FF6B35] rounded-full animate-bounce h-1.5" style={{ animationDelay: "300ms" }} />
                          </div>
                        )}
                      </div>
                      <p>"{currentScene.characterSpeech}"</p>
                      {/* Comic tail */}
                      <div className="absolute top-0 -right-2 w-0 h-0 border-t-[8px] border-t-white border-r-[8px] border-r-transparent" />
                    </div>
                  </div>
                )}

                {/* Zyro's Speech Bubble (Bottom Left / Center) */}
                {currentScene.robotSpeech && (
                  <div className={`self-start max-w-[80%] sm:max-w-[48%] mt-auto transition-all duration-300 ${
                    speakingCharacter === "zyro" ? "scale-105" : "opacity-90"
                  }`}>
                    <div className={`relative bg-[#00E5FF]/10 backdrop-blur-md text-[#E0F7FA] px-4 py-3 rounded-2xl rounded-bl-none shadow-2xl border-2 font-black text-xs sm:text-sm tracking-wide bg-gradient-to-r from-[#0f2027]/90 to-[#203a43]/90 transition-all ${
                      speakingCharacter === "zyro"
                        ? "border-[#00E5FF] ring-4 ring-cyan-400/40 shadow-cyan-400/30"
                        : "border-[#00E5FF]/70"
                    }`}>
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <div className="flex items-center gap-1.5 text-[#00E5FF] font-black text-[10px] uppercase tracking-wider">
                          <Bot className="w-3.5 h-3.5" />
                          <span>Zyro (AI Companion)</span>
                        </div>
                        {speakingCharacter === "zyro" && (
                          <div className="flex items-end gap-0.5 h-3">
                            <span className="w-1 bg-[#00E5FF] rounded-full animate-bounce h-2" style={{ animationDelay: "0ms" }} />
                            <span className="w-1 bg-[#00E5FF] rounded-full animate-bounce h-3" style={{ animationDelay: "150ms" }} />
                            <span className="w-1 bg-[#00E5FF] rounded-full animate-bounce h-1.5" style={{ animationDelay: "300ms" }} />
                          </div>
                        )}
                      </div>
                      <p className="text-white drop-shadow">"{currentScene.robotSpeech}"</p>
                      {/* Comic tail */}
                      <div className="absolute -bottom-2 left-2 w-0 h-0 border-t-[8px] border-t-[#00E5FF] border-l-[8px] border-l-transparent" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Scene 7: Reveal Overlay with Direct Action Buttons */}
            {currentScene.id === 7 && (
              <div className="absolute inset-0 z-30 bg-black/40 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center animate-fade-in">
                <div className="max-w-md bg-[#0F141C]/90 p-6 rounded-3xl border border-orange-500/40 shadow-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/20 text-[#FF8C42] border border-orange-500/40 text-xs font-black uppercase tracking-wider mb-3">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>The Vision Realized</span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-2">
                    Foodie Nepal is Live! 🥟✨
                  </h2>

                  <p className="text-xs sm:text-sm text-gray-300 mb-6 leading-relaxed">
                    Crafted by <strong className="text-white">Jenish Sapkota</strong> with love for authentic Nepali culinary traditions and modern engineering excellence.
                  </p>

                  {/* The Two Requested Clickable Buttons */}
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
                    <button
                      onClick={handleVisitApp}
                      className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF6B35] to-[#E85D04] hover:from-[#E85D04] hover:to-[#2D6A4F] text-white text-xs font-black shadow-lg shadow-orange-500/25 transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <UtensilsCrossed className="w-4 h-4" />
                      <span>Visit Foodie Nepal</span>
                    </button>

                    <button
                      onClick={() => setShowBioModal(true)}
                      className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black border border-white/20 transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-[#FF8C42]" />
                      <span>More about Jenish Sapkota</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Floating Scene Narration Subtitle */}
            <div className="absolute bottom-3 left-4 right-4 z-20 pointer-events-none">
              <div className="inline-block bg-black/75 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 text-xs sm:text-sm text-gray-200 shadow-xl max-w-2xl font-medium">
                <span className="text-[#FF8C42] font-black mr-2">{currentScene.tagline}</span>
                <span className="text-gray-300 hidden sm:inline">&mdash; {currentScene.description}</span>
              </div>
            </div>
          </div>
        )}

        {/* Timeline Progress Bar (10 - 15 Seconds Progression) */}
        <div className="w-full bg-gray-900 h-1.5 flex">
          {SCENES.map((scene, idx) => (
            <div
              key={scene.id}
              onClick={() => {
                setCurrentSceneIndex(idx);
                setIsPlaying(false);
              }}
              title={`Jump to Scene ${idx + 1}: ${scene.title}`}
              className="h-full flex-1 border-r border-black/50 cursor-pointer relative group/bar"
            >
              <div
                className={`h-full transition-all duration-300 ${
                  idx < currentSceneIndex
                    ? "bg-[#FF6B35]"
                    : idx === currentSceneIndex
                    ? "bg-gradient-to-r from-[#FF6B35] to-[#00E5FF] animate-pulse"
                    : "bg-gray-800"
                }`}
              />
            </div>
          ))}
        </div>

        {/* Interactive Bottom Control Toolbar */}
        <div className="p-4 bg-[#121824] border-t border-gray-800 flex flex-wrap items-center justify-between gap-3">
          {/* Play/Pause & Replay */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2.5 rounded-xl bg-[#FF6B35] hover:bg-[#E85D04] text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? "Pause" : "Play Animation"}</span>
            </button>

            <button
              onClick={handleRestart}
              className="p-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white text-xs font-semibold border border-gray-700 transition-all flex items-center gap-1.5 cursor-pointer"
              title="Restart story from Scene 1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>
          </div>

          {/* Scene Selectors */}
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto py-1">
            <button
              disabled={currentSceneIndex === 0}
              onClick={() => {
                setCurrentSceneIndex((prev) => Math.max(0, prev - 1));
                setIsPlaying(false);
              }}
              className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {SCENES.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => {
                  setCurrentSceneIndex(idx);
                  setIsPlaying(false);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  currentSceneIndex === idx
                    ? "bg-[#FF6B35] text-white shadow-sm"
                    : "bg-gray-800/80 text-gray-400 hover:text-gray-200 hover:bg-gray-700"
                }`}
              >
                {idx + 1}
              </button>
            ))}

            <button
              disabled={currentSceneIndex === SCENES.length - 1}
              onClick={() => {
                setCurrentSceneIndex((prev) => Math.min(SCENES.length - 1, prev + 1));
                setIsPlaying(false);
              }}
              className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBioModal(true)}
              className="px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-bold border border-gray-700 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>Read About Jenish</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#FF6B35]" />
            </button>

            <button
              onClick={handleVisitApp}
              className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-emerald-600 text-white text-xs font-black shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <span>Visit App</span>
            </button>
          </div>
        </div>
      </div>

      {/* COMPREHENSIVE TEXT FORM: "ABOUT JENISH SAPKOTA" MODAL */}
      {showBioModal && (
        <div 
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-lg p-3 sm:p-6 overflow-y-auto animate-fade-in"
          onClick={() => setShowBioModal(false)}
        >
          <div 
            className="relative w-full max-w-2xl bg-[#0F141C] border border-orange-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl text-white my-auto max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-gray-800 pb-5 mb-6">
              <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                {/* Real Photo */}
                <div className="relative group">
                  <img
                    src="/public/assets/aistudio/IMG_20261003_100858_f430d7aa.jpg"
                    alt="Jenish Sapkota (Real Photo)"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-emerald-500/80 shadow-lg shadow-emerald-500/20"
                  />
                  <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-full bg-emerald-600 text-[9px] font-black uppercase text-white shadow">
                    Photo
                  </span>
                </div>

                {/* 3D Cartoon Avatar Representation */}
                <div className="relative">
                  <img
                    src="/src/assets/images/jenish_scene_ingredients_1792650434936.jpg"
                    alt="Jenish Sapkota (3D Model Avatar)"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-orange-500 shadow-lg shadow-orange-500/20"
                  />
                  <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-full bg-orange-600 text-[9px] font-black uppercase text-white shadow">
                    3D Model
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      Jenish Sapkota
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-orange-500/20 text-[#FF8C42] border border-orange-500/30">
                      Creator & Lead Architect
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Full-Stack Engineer &bull; Creative Technologist &bull; Kathmandu, Nepal
                  </p>
                  <p className="text-xs text-emerald-400 font-mono mt-0.5">
                    jenishsapkota272@gmail.com
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowBioModal(false)}
                className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Information */}
            <div className="space-y-6 text-xs sm:text-sm text-gray-300 leading-relaxed font-sans">
              {/* Mission Statement */}
              <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#FF8C42] flex items-center gap-2 mb-1.5">
                  <Rocket className="w-4 h-4" />
                  <span>The Vision: Why Foodie Nepal?</span>
                </h4>
                <p className="text-gray-200">
                  Foodie Nepal was conceptualized and built by Jenish Sapkota to celebrate Nepal's extraordinary culinary tapestry — from Kathmandu’s steaming buff and jhol momos, Newari samay baji, and crispy sel roti to rich Thakali thalis — while elevating the digital ordering experience with cutting-edge web architecture, anti-bot security, and real-time GIS delivery dispatch.
                </p>
              </div>

              {/* Background & Bio */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 flex items-center gap-2 mb-2 font-mono">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>About Jenish</span>
                </h4>
                <p className="text-gray-300 mb-2">
                  Jenish Sapkota is a forward-thinking software craftsman with deep expertise in designing responsive, high-performance web applications, resilient backend architectures, and delightful micro-interactions. With an eye for aesthetic typography, clean code structures, and human-centered design, he brings digital products to life from initial sketch to full-scale deployment.
                </p>
                <p className="text-gray-300">
                  He believes technology should not only solve functional logistics but also spark joy. That passion inspired the creation of <strong>Zyro</strong>, the cute robotics AI companion featured in the app's animated origin story who helps guide hungry foodies, curate restaurant recommendations, and ensure every order is dispatched with pinpoint precision.
                </p>
              </div>

              {/* Engineering Highlights */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 flex items-center gap-2 mb-3 font-mono">
                  <Code2 className="w-4 h-4 text-[#00E5FF]" />
                  <span>Platform Engineering Highlights</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-gray-800/60 border border-gray-700/60 flex items-start gap-2.5">
                    <Cpu className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-bold text-white text-xs">Full-Stack React & Node</h5>
                      <p className="text-[11px] text-gray-400">Vite, React 19, TypeScript, Express REST API, and Tailwind CSS engine.</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-800/60 border border-gray-700/60 flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-bold text-white text-xs">Multi-Role Architecture</h5>
                      <p className="text-[11px] text-gray-400">Integrated portals for Customers, Kitchen Vendors, Delivery Riders, and Platform Admins.</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-800/60 border border-gray-700/60 flex items-start gap-2.5">
                    <Bot className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-bold text-white text-xs">Discord Sentinel & Webhooks</h5>
                      <p className="text-[11px] text-gray-400">Live order dispatch channel notifications, audit logs, and instant customer alerts.</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-800/60 border border-gray-700/60 flex items-start gap-2.5">
                    <Award className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-bold text-white text-xs">Anti-Spam & Bot Shield</h5>
                      <p className="text-[11px] text-gray-400">Honeypot trap fields, dynamic mathematical verification challenges, and rate limiting.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact & Social Links */}
              <div className="pt-2 border-t border-gray-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <a
                    href="mailto:jenishsapkota272@gmail.com"
                    className="flex items-center gap-1.5 text-gray-300 hover:text-white hover:underline transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-orange-400" />
                    <span>jenishsapkota272@gmail.com</span>
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setShowBioModal(false);
                      handleRestart();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#FF6B35]" />
                    <span>Replay Origin Story</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowBioModal(false);
                      handleVisitApp();
                    }}
                    className="px-4 py-1.5 rounded-xl bg-[#FF6B35] hover:bg-[#E85D04] text-white text-xs font-black shadow-md transition-all cursor-pointer"
                  >
                    <span>Explore Foodie Nepal</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
