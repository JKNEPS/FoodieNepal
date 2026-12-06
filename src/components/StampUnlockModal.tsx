import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, X, BookOpen, SkipForward, Ban } from "lucide-react";
import { CustomerCollectedStamp, PassportStamp } from "../types";
import PassportStampSvg from "./PassportStampSvg";
import { playMascotNepaliVoiceAndChime } from "./PassportMascot";
import mascotImg from "../assets/images/nepali_mascot_daura_topi_1796571513337.jpg";
import passportMapPaperImg from "../assets/images/nepal_passport_map_paper_1796571515242.jpg";

interface StampUnlockModalProps {
  unseenStamps: CustomerCollectedStamp[];
  catalogStamps: PassportStamp[];
  voiceEnabled: boolean;
  onViewPassport: () => void;
  onDismiss: () => void;
  onDisableAnimations: () => void;
}

export default function StampUnlockModal({
  unseenStamps,
  catalogStamps,
  voiceEnabled,
  onViewPassport,
  onDismiss,
  onDisableAnimations,
}: StampUnlockModalProps) {
  const [stage, setStage] = useState<"intro" | "stamped">("intro");
  const currentCollected = unseenStamps[0];
  const catalogStamp = catalogStamps.find((s) => s.id === currentCollected?.stampId);

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!currentCollected) return;
    if (prefersReduced) {
      setStage("stamped");
      return;
    }
    setStage("intro");
    playMascotNepaliVoiceAndChime(
      `Wow! Another delicious discovery! You've earned the ${currentCollected.stampTitle} Nepali food stamp!`,
      voiceEnabled
    );
    const timer = setTimeout(() => setStage("stamped"), 950);
    return () => clearTimeout(timer);
  }, [currentCollected?.id, prefersReduced, voiceEnabled]);

  if (!currentCollected || !catalogStamp) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="stamp-unlock-heading"
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-lg rounded-3xl overflow-hidden border-2 border-[#D4AF37] shadow-2xl bg-[#FFF8F0]"
        >
          {/* Decorative top gold & burgundy ribbon */}
          <div className="h-2.5 bg-gradient-to-r from-[#8B1A1A] via-[#D4AF37] to-[#2D6A4F]" />

          {/* Close / Skip Button */}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close stamp unlock celebration"
            className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-[#8B1A1A] text-[#8B1A1A] hover:text-white border border-[#8B1A1A]/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Animated inner spread */}
          <div
            className="p-6 sm:p-7 relative"
            style={{
              backgroundImage: `linear-gradient(rgba(255, 248, 240, 0.9), rgba(255, 248, 240, 0.94)), url(${passportMapPaperImg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            {/* Celebratory Golden Particles */}
            {stage === "stamped" && !prefersReduced && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {[...Array(10)].map((_, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 1, scale: 0, x: "50%", y: "45%" }}
                    animate={{
                      opacity: 0,
                      scale: [0, 1.3, 0.6],
                      x: `${15 + (i * 9) % 75}%`,
                      y: `${10 + ((i * 19) % 75)}%`,
                    }}
                    transition={{ duration: 1.4, delay: i * 0.05 }}
                    className="absolute w-2.5 h-2.5 rounded-full bg-[#D4AF37]"
                  />
                ))}
              </div>
            )}

            {/* Mascot Entrance & Speech */}
            <div className="flex items-center gap-3.5 bg-white/95 border border-[#D4AF37]/50 rounded-2xl p-3 mb-5 shadow-xs">
              <motion.img
                src={mascotImg}
                alt="Nepali Passport Mascot"
                initial={prefersReduced ? false : { x: -30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 20 }}
                className="w-16 h-20 rounded-xl object-cover object-top border border-[#D4AF37]"
              />
              <div className="text-left">
                <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-[#2D6A4F] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  NEW STAMP UNLOCKED!
                </span>
                <p className="text-xs sm:text-sm font-bold text-gray-800 mt-0.5 leading-snug">
                  “Wow! Another delicious discovery! You've earned a new Nepali food stamp!”
                </p>
              </div>
            </div>

            {/* Opened Passport Dish + Slamming Stamp Reveal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-[#FDFBF5] border border-[#8B1A1A]/20 rounded-2xl p-4 shadow-inner">
              <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-[#D4AF37]/70 shadow-md mb-2">
                  <img
                    src={catalogStamp.dishImage}
                    alt={catalogStamp.dishName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = mascotImg;
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#2D6A4F] font-bold">
                  {catalogStamp.categoryName}
                </span>
                <p className="text-xs font-extrabold text-gray-900 mt-0.5 line-clamp-2">
                  {catalogStamp.dishName.split("(")[0].trim()}
                </p>
              </div>

              <div className="flex flex-col items-center justify-center min-h-[140px]">
                <motion.div
                  initial={prefersReduced ? false : { scale: 2.1, opacity: 0, rotate: -18 }}
                  animate={
                    stage === "stamped"
                      ? { scale: 1, opacity: 1, rotate: 0 }
                      : { scale: 1.5, opacity: 0.25, rotate: -12 }
                  }
                  transition={{ type: "spring", stiffness: 280, damping: 18 }}
                >
                  <PassportStampSvg
                    stamp={catalogStamp}
                    collected={currentCollected}
                    count={currentCollected.collectionCount}
                    size="md"
                  />
                </motion.div>
              </div>
            </div>

            {/* Headline & Congratulation Copy */}
            <div className="text-center mt-5">
              <h2
                id="stamp-unlock-heading"
                className="text-xl sm:text-2xl font-serif font-extrabold text-[#8B1A1A] tracking-wide uppercase"
              >
                {catalogStamp.stampTitle}
              </h2>
              <p className="text-xs sm:text-sm text-gray-700 mt-1">
                Congratulations! You have discovered another delicious part of Nepal.
              </p>
              {unseenStamps.length > 1 && (
                <p className="text-[11px] font-mono font-bold text-[#2D6A4F] mt-1">
                  +{unseenStamps.length - 1} more new stamp{unseenStamps.length > 2 ? "s" : ""} added to your passport
                </p>
              )}
            </div>

            {/* Primary CTA & Preferences */}
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onViewPassport}
                className="flex-1 py-3 px-4 rounded-2xl bg-[#8B1A1A] hover:bg-[#2D6A4F] text-white text-xs sm:text-sm font-extrabold tracking-wider uppercase flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                VIEW MY PASSPORT
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="py-3 px-4 rounded-2xl bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" /> Skip
              </button>
            </div>

            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={onDisableAnimations}
                className="text-[11px] text-gray-500 hover:text-[#8B1A1A] inline-flex items-center gap-1 underline decoration-dotted cursor-pointer"
              >
                <Ban className="w-3 h-3" /> Disable celebration animations
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
