import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Volume2, VolumeX, Sparkles, Compass, Utensils, Eye } from "lucide-react";
import mascotDauraTopiImg from "../assets/images/nepali_mascot_daura_topi_1796571513337.jpg";
import { PassportRecommendation, PassportStamp } from "../types";

interface PassportMascotProps {
  customerName: string;
  uniqueCount: number;
  totalCatalogCount: number;
  voiceEnabled: boolean;
  onToggleVoice: (enabled: boolean) => void;
  recommendation?: PassportRecommendation;
  onViewDish: (stamp: PassportStamp) => void;
  onOrderDish: (stamp: PassportStamp) => void;
}

export function playMascotNepaliVoiceAndChime(englishText: string, voiceEnabled: boolean) {
  if (!voiceEnabled || typeof window === "undefined") return;

  // Warm Himalayan Sarangi/bell harmonic chime before English narration
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);
        gain.gain.setValueAtTime(0.06, ctx.currentTime + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.08);
        osc.stop(ctx.currentTime + i * 0.08 + 0.38);
      });
    }
  } catch {
    // Ignore audio context block before user gesture
  }

  // Natural English TTS narration via browser Web Speech API
  try {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(englishText);
      utterance.lang = "en-US";
      utterance.rate = 0.96;
      utterance.pitch = 1.04;
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // Ignore TTS restriction
  }
}

export default function PassportMascot({
  customerName,
  uniqueCount,
  totalCatalogCount,
  voiceEnabled,
  onToggleVoice,
  recommendation,
  onViewDish,
  onOrderDish,
}: PassportMascotProps) {
  const [tipIndex, setTipIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const tips = [
    `Namaste ${customerName.split(" ")[0]}! Welcome to your Nepali Food Passport. Every delicious dish you discover brings you one step closer to becoming a Nepali Food Explorer!`,
    uniqueCount === 0
      ? "Order any dish and wait until our rider completes your verified delivery—your first golden food stamp arrives automatically!"
      : `You have discovered ${uniqueCount} of ${totalCatalogCount} Nepali culinary treasures so far. Keep collecting across all seven traditions!`,
    "Check Page 3 for Food Explorer and Momo Lover milestones, and Page 4 for admin-approved kitchen rewards!",
  ];

  const activeMessage = recommendation && tipIndex === 1 ? recommendation.message : tips[tipIndex % tips.length];

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = () => {
    if (!voiceEnabled) {
      onToggleVoice(true);
    }
    setIsSpeaking(true);
    playMascotNepaliVoiceAndChime(activeMessage, true);
    setTimeout(() => setIsSpeaking(false), 4500);
  };

  return (
    <div className="bg-gradient-to-br from-[#FFFDF9] via-[#FFF8F0] to-[#F7ECDC] border-2 border-[#D4AF37]/40 rounded-3xl p-4 sm:p-5 shadow-md">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
        {/* Illustrated Nepali Mascot in Daura Suruwal & Dhaka Topi */}
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          className="relative flex-shrink-0"
        >
          <div className="w-24 h-28 sm:w-28 sm:h-32 rounded-2xl overflow-hidden border-2 border-[#D4AF37] shadow-md bg-[#FFF8F0]">
            <img
              src={mascotDauraTopiImg}
              alt="Daju Guide in Daura Suruwal and Dhaka Topi"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[#8B1A1A] text-[#FFF8F0] text-[9px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-[#D4AF37] whitespace-nowrap shadow-xs">
            Daju Guide
          </span>
        </motion.div>

        {/* Dialogue & Controls */}
        <div className="flex-1 min-w-0 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-[#8B1A1A]">
                Namaste Culinary Companion
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSpeak}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  isSpeaking
                    ? "bg-[#2D6A4F] text-white border-[#2D6A4F]"
                    : "bg-white text-[#8B1A1A] border-[#8B1A1A]/20 hover:bg-[#8B1A1A] hover:text-white"
                }`}
                title="Listen to Namaste guide"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{isSpeaking ? "Speaking..." : "Hear Greeting"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !voiceEnabled;
                  if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                  }
                  onToggleVoice(next);
                }}
                className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 hover:text-[#8B1A1A] cursor-pointer"
                title={voiceEnabled ? "Mute voice narration" : "Enable voice narration"}
                aria-label={voiceEnabled ? "Mute voice narration" : "Enable voice narration"}
              >
                {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#2D6A4F]" /> : <VolumeX className="w-3.5 h-3.5 text-gray-400" />}
              </button>
            </div>
          </div>

          <div className="bg-white/95 border border-[#8B1A1A]/15 rounded-2xl p-3.5 shadow-xs relative">
            <p className="text-xs sm:text-sm text-gray-800 font-medium leading-relaxed">
              “{activeMessage}”
            </p>
            <div className="flex items-center justify-center sm:justify-between mt-2.5 gap-2">
              <div className="flex items-center gap-1.5">
                {tips.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTipIndex(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      tipIndex === idx ? "w-6 bg-[#8B1A1A]" : "w-2 bg-gray-300 hover:bg-gray-400"
                    }`}
                    aria-label={`Guide tip ${idx + 1}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setTipIndex((prev) => (prev + 1) % tips.length)}
                className="text-[11px] font-bold text-[#2D6A4F] hover:text-[#8B1A1A] inline-flex items-center gap-1 cursor-pointer"
              >
                <Compass className="w-3 h-3" /> Next Tip
              </button>
            </div>
          </div>

          {/* Highlighted Dish Recommendation from Mascot */}
          {recommendation && (
            <div className="mt-3 bg-white border border-[#2D6A4F]/25 rounded-2xl p-3 flex flex-col sm:flex-row items-center gap-3 shadow-xs">
              <img
                src={recommendation.stamp.dishImage}
                alt={recommendation.stamp.dishName}
                className="w-16 h-16 rounded-xl object-cover border border-[#8B1A1A]/15 flex-shrink-0"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = mascotDauraTopiImg;
                }}
              />
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-[#2D6A4F]">
                  {recommendation.stamp.categoryName}
                </span>
                <h4 className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                  {recommendation.stamp.dishName.split("(")[0].trim()}
                </h4>
                <p className="text-[11px] text-gray-500 line-clamp-1">
                  Rs. {recommendation.stamp.dishPrice} • {recommendation.stamp.restaurantName}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => onViewDish(recommendation.stamp)}
                  className="px-3 py-1.5 rounded-xl border border-[#8B1A1A]/25 text-[#8B1A1A] hover:bg-[#FFF8F0] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3" /> VIEW DISH
                </button>
                <button
                  type="button"
                  onClick={() => onOrderDish(recommendation.stamp)}
                  className="px-3 py-1.5 rounded-xl bg-[#8B1A1A] hover:bg-[#2D6A4F] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Utensils className="w-3 h-3" /> ORDER NOW
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
