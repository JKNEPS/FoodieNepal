import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BookOpen,
  Award,
  Gift,
  Compass,
  ChevronLeft,
  ChevronRight,
  Lock,
  CheckCircle2,
  Sparkles,
  Eye,
  Utensils,
  History,
  Ticket,
  KeyRound,
  ArrowLeft,
  UserCheck,
  Bell,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  PassportSummaryResponse,
  PassportStamp,
  PassportAchievement,
  User as UserType,
} from "../types";
import PassportStampSvg from "../components/PassportStampSvg";
import PassportMascot from "../components/PassportMascot";
import {
  redeemPassportReward,
  claimGuestOrderStamps,
  updatePassportPreferences,
} from "../utils/passportClient";
import mascotDauraTopiImg from "../assets/images/nepali_mascot_daura_topi_1796571513337.jpg";
import passportCoverImg from "../assets/images/nepali_passport_cover_1796571513468.jpg";
import passportMapPaperImg from "../assets/images/nepal_passport_map_paper_1796571515242.jpg";

interface FoodPassportProps {
  summary: PassportSummaryResponse | null;
  loading: boolean;
  googleUser: UserType | null;
  onRefreshPassport: () => Promise<void> | void;
  onBackHome: () => void;
  onOpenLogin: () => void;
  onViewDish: (restaurantId: string) => void;
  onOrderDish: (stamp: PassportStamp) => void;
}

const PAGE_TITLES = [
  { id: 1, short: "My Food Journey", label: "PAGE 1 · My Food Journey" },
  { id: 2, short: "Food Collection", label: "PAGE 2 · Nepali Food Collection" },
  { id: 3, short: "Achievements", label: "PAGE 3 · My Achievements" },
  { id: 4, short: "Rewards & Claims", label: "PAGE 4 · My Rewards" },
] as const;

export default function FoodPassport({
  summary,
  loading,
  googleUser,
  onRefreshPassport,
  onBackHome,
  onOpenLogin,
  onViewDish,
  onOrderDish,
}: FoodPassportProps) {
  const [isCoverOpen, setIsCoverOpen] = useState(false);
  const [activePage, setActivePage] = useState<1 | 2 | 3 | 4>(1);
  const [pageDir, setPageDir] = useState<1 | -1>(1);
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>("ALL");
  const [stampFilter, setStampFilter] = useState<"all" | "collected" | "uncollected">("all");

  // Reward & Guest Claim UI Feedback states
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [rewardMessage, setRewardMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [claimOrderId, setClaimOrderId] = useState("");
  const [claimContact, setClaimContact] = useState(googleUser?.email || googleUser?.phone || "");
  const [claimingGuest, setClaimingGuest] = useState(false);
  const [claimFeedback, setClaimFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isGuestOrLoggedOut = !googleUser || Boolean(googleUser.isGuest);

  const goToPage = (target: 1 | 2 | 3 | 4) => {
    setPageDir(target >= activePage ? 1 : -1);
    setActivePage(target);
  };

  // Build map of stampId -> { latest, totalCount }
  const collectedByStampId = useMemo(() => {
    const map = new Map<
      string,
      {
        latest: PassportSummaryResponse["collectedStamps"][number];
        count: number;
      }
    >();
    if (!summary) return map;
    for (const cs of summary.collectedStamps) {
      if (cs.isRevoked) continue;
      const existing = map.get(cs.stampId);
      if (!existing) {
        map.set(cs.stampId, { latest: cs, count: 1 });
      } else {
        existing.count += 1;
        if (new Date(cs.collectedAt) >= new Date(existing.latest.collectedAt)) {
          existing.latest = cs;
        }
      }
    }
    return map;
  }, [summary]);

  // Helper to compute achievement progress live
  const getAchievementProgress = (ach: PassportAchievement) => {
    if (!summary) return { current: 0, pct: 0 };
    const valid = summary.collectedStamps.filter((c) => !c.isRevoked);
    let current = 0;
    if (ach.ruleType === "first_order") {
      current = Math.min(ach.threshold, new Set(valid.map((c) => c.orderId)).size);
    } else if (ach.ruleType === "unique_dishes" || ach.ruleType === "all_collections") {
      current = summary.passport.uniqueDishesCount;
    } else if (ach.ruleType === "total_stamps") {
      current = summary.passport.totalStampsCollected;
    } else if (ach.ruleType === "distinct_categories") {
      current = new Set(valid.map((c) => c.categoryKey)).size;
    } else if (ach.ruleType === "category_count" && ach.targetCategoryKey) {
      current = new Set(
        valid.filter((c) => c.categoryKey === ach.targetCategoryKey).map((c) => c.stampId)
      ).size;
    }
    const target = Math.max(1, ach.ruleType === "all_collections" ? summary.stamps.length || ach.threshold : ach.threshold);
    return {
      current: Math.min(current, target),
      target,
      pct: Math.min(100, Math.round((current / target) * 100)),
    };
  };

  const handleTogglePreference = async (
    key: "animationsEnabled" | "voiceEnabled",
    value: boolean
  ) => {
    if (savingPrefs || !summary) return;
    setSavingPrefs(true);
    try {
      await updatePassportPreferences({ [key]: value });
      await onRefreshPassport();
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleRedeem = async (rewardId: string) => {
    setRedeemingId(rewardId);
    setRewardMessage(null);
    try {
      const res = await redeemPassportReward(rewardId);
      if (res.success) {
        setRewardMessage({
          type: "ok",
          text: `Reward request submitted! Reference Code: ${res.redemption?.redemptionCode}. An administrator will review and approve it shortly.`,
        });
        await onRefreshPassport();
      } else {
        setRewardMessage({
          type: "err",
          text: res.error || "Could not submit reward request.",
        });
      }
    } catch {
      setRewardMessage({ type: "err", text: "Network error submitting reward request." });
    } finally {
      setRedeemingId(null);
    }
  };

  const handleClaimGuestOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimOrderId.trim() || !claimContact.trim()) {
      setClaimFeedback({
        type: "err",
        text: "Please enter both your Order ID and the matching email or phone number.",
      });
      return;
    }
    setClaimingGuest(true);
    setClaimFeedback(null);
    try {
      const res = await claimGuestOrderStamps(claimOrderId.trim(), claimContact.trim());
      if (res.success) {
        const count = res.awarded?.length || 0;
        setClaimFeedback({
          type: "ok",
          text:
            count > 0
              ? `Success! Claimed ${count} new stamp${count > 1 ? "s" : ""} from Order #${claimOrderId.trim()}.`
              : `Order #${claimOrderId.trim()} verified — all eligible stamps were already in your passport.`,
        });
        setClaimOrderId("");
        await onRefreshPassport();
      } else {
        setClaimFeedback({
          type: "err",
          text: res.error || "Could not claim stamps for that order.",
        });
      }
    } catch {
      setClaimFeedback({ type: "err", text: "Network error claiming guest order." });
    } finally {
      setClaimingGuest(false);
    }
  };

  if (loading && !summary) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <div className="bg-[#FFF8F0] border border-[#D4AF37]/40 rounded-3xl p-10 shadow-sm max-w-md mx-auto">
          <BookOpen className="w-10 h-10 text-[#8B1A1A] mx-auto mb-3 animate-pulse" />
          <h2 className="font-serif text-xl font-bold text-[#8B1A1A]">
            Preparing Your Nepali Food Passport
          </h2>
          <p className="text-xs text-gray-600 mt-1">
            Loading culinary visa stamps and cultural milestones...
          </p>
        </div>
      </div>
    );
  }

  // Fallback skeleton values if unauthenticated guest views Cover first
  const passport = summary?.passport || {
    id: "preview",
    customerId: googleUser?.id || "guest",
    customerName: googleUser?.name || "Foodie Traveler",
    customerAvatar: googleUser?.avatar || "",
    passportNumber: "FNP-2026-GUEST0",
    totalDishesTried: 0,
    totalStampsCollected: 0,
    uniqueDishesCount: 0,
    completionPercentage: 0,
    animationsEnabled: true,
    voiceEnabled: true,
    issuedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const categories = summary?.categories || [];
  const allStamps = summary?.stamps || [];
  const achievements = summary?.achievements || [];
  const unlockedAchievements = summary?.unlockedAchievements || [];
  const rewards = summary?.rewards || [];
  const redemptions = summary?.redemptions || [];
  const transactions = summary?.transactions || [];
  const recommendations = summary?.recommendations || [];

  const unlockedAchievementIds = new Set(unlockedAchievements.map((ua) => ua.achievementId));

  const filteredStamps = allStamps.filter((st) => {
    const matchesCat = selectedCategoryKey === "ALL" || st.categoryKey === selectedCategoryKey;
    const hasCol = collectedByStampId.has(st.id);
    const matchesCol =
      stampFilter === "all" || (stampFilter === "collected" ? hasCol : !hasCol);
    return matchesCat && matchesCol;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B1A1A] hover:text-[#2D6A4F] bg-white border border-[#8B1A1A]/15 px-3.5 py-2 rounded-xl shadow-xs cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Restaurants & Menu</span>
        </button>

        <div className="flex items-center gap-2">
          {isCoverOpen && (
            <button
              type="button"
              onClick={() => setIsCoverOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B1A1A] bg-[#FFF8F0] hover:bg-[#8B1A1A] hover:text-white border border-[#D4AF37]/60 px-3.5 py-2 rounded-xl cursor-pointer transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Close Passport Cover</span>
            </button>
          )}
          {isGuestOrLoggedOut && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#2D6A4F] hover:bg-[#1f4e39] text-white px-4 py-2 rounded-xl cursor-pointer shadow-sm transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Sign In to Save Stamps Permanently</span>
            </button>
          )}
        </div>
      </div>

      {/* Guest Info Banner */}
      {isGuestOrLoggedOut && (
        <div className="mb-6 bg-[#FFF8F0] border border-[#D4AF37]/60 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="text-left">
            <p className="text-xs font-extrabold text-[#8B1A1A]">
              You are previewing My Nepali Food Passport in Guest Mode
            </p>
            <p className="text-xs text-gray-600 mt-0.5">
              Sign in with a registered customer account to collect permanent stamps automatically on delivered orders, unlock achievements, and claim guest order stamps later.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="px-4 py-2 rounded-xl bg-[#8B1A1A] text-white text-xs font-bold whitespace-nowrap shrink-0 hover:bg-[#2D6A4F] transition-colors cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      )}

      {/* === PASSPORT COVER VIEW === */}
      {!isCoverOpen ? (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl mx-auto"
        >
          <div
            className="relative rounded-[2rem] overflow-hidden shadow-2xl border-4 border-[#D4AF37] text-[#FFF8F0]"
            style={{
              backgroundImage: `linear-gradient(155deg, rgba(90, 12, 18, 0.92), rgba(27, 67, 50, 0.90)), url(${passportCoverImg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            {/* Embossed Gold Inner Frame */}
            <div className="m-3 sm:m-5 rounded-[1.5rem] border border-[#D4AF37]/60 p-6 sm:p-10 flex flex-col items-center text-center relative">
              <p className="text-[11px] font-mono tracking-[0.28em] uppercase text-[#D4AF37] font-bold">
                FOODIE NEPAL
              </p>

              <h1 className="mt-3 text-3xl sm:text-4xl font-serif font-extrabold tracking-wide text-[#FFF8F0] text-balance">
                MY NEPALI FOOD PASSPORT
              </h1>

              <p className="mt-2 text-xs sm:text-sm font-serif italic text-[#D4AF37]">
                A JOURNEY THROUGH NEPALI CUISINE
              </p>

              <p className="mt-1 text-xs text-[#FFF8F0]/80">
                “Taste Nepal, Explore Nepal, Collect Memories!”
              </p>

              {/* Illustrated Nepali Mascot Wearing Daura Suruwal & Dhaka Topi */}
              <div className="my-7 relative">
                <div className="w-36 h-44 sm:w-44 sm:h-52 rounded-2xl overflow-hidden border-2 border-[#D4AF37] shadow-xl bg-[#FFF8F0]/10 mx-auto">
                  <img
                    src={mascotDauraTopiImg}
                    alt="Illustrated Nepali mascot wearing traditional Daura Suruwal and Dhaka Topi"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="mt-2.5 text-[11px] font-mono tracking-wider uppercase text-[#D4AF37] font-bold">
                  Cultural Culinary Emblem · Kathmandu & Pokhara
                </div>
              </div>

              {/* Holder Passport Identity Card on Cover */}
              <div className="w-full bg-black/30 backdrop-blur-xs border border-[#D4AF37]/40 rounded-2xl p-4 text-left flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {passport.customerAvatar ? (
                    <img
                      src={passport.customerAvatar}
                      alt={passport.customerName}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-[#D4AF37] flex-shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[#8B1A1A] border-2 border-[#D4AF37] flex items-center justify-center font-serif font-bold text-lg text-[#D4AF37] flex-shrink-0">
                      {passport.customerName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4AF37]">
                      Passport Holder
                    </p>
                    <p className="text-sm sm:text-base font-bold text-white truncate">
                      {passport.customerName}
                    </p>
                    <p className="text-[11px] font-mono text-[#FFF8F0]/75 tabular-nums">
                      No. {passport.passportNumber}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-5 flex-shrink-0">
                  <div className="text-center">
                    <span className="block text-[10px] font-mono uppercase text-[#D4AF37]">
                      Stamps
                    </span>
                    <span className="text-lg font-extrabold font-mono text-white tabular-nums">
                      {passport.totalStampsCollected}
                    </span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[10px] font-mono uppercase text-[#D4AF37]">
                      Explored
                    </span>
                    <span className="text-lg font-extrabold font-mono text-white tabular-nums">
                      {passport.completionPercentage}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Open Booklet Primary Action */}
              <button
                type="button"
                id="btn-open-passport-book"
                onClick={() => setIsCoverOpen(true)}
                className="mt-7 w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#D4AF37] hover:bg-[#e5c152] text-[#3B0A0A] font-extrabold text-sm tracking-wide shadow-lg transition-transform hover:-translate-y-0.5 active:scale-95 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Open Passport</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        /* === OPEN PASSPORT SPREAD VIEW === */
        <div className="space-y-6">
          {/* Booklet Header & Page Tabs */}
          <div className="bg-[#FFF8F0] border border-[#D4AF37]/50 rounded-2xl p-3 sm:p-4 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#8B1A1A] text-[#D4AF37] flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0 text-left">
                <h1 className="font-serif font-extrabold text-base sm:text-lg text-[#8B1A1A] truncate">
                  MY NEPALI FOOD PASSPORT
                </h1>
                <p className="text-xs text-gray-600 truncate tabular-nums">
                  {passport.customerName} · {passport.passportNumber} ·{" "}
                  {passport.uniqueDishesCount}/{allStamps.length || 27} Dishes ({passport.completionPercentage}%)
                </p>
              </div>
            </div>

            {/* Segmented 4-Page Navigation Tabs */}
            <div className="flex items-center gap-1 bg-[#EFE5D5] p-1 rounded-xl overflow-x-auto">
              {PAGE_TITLES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => goToPage(p.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    activePage === p.id
                      ? "bg-[#8B1A1A] text-white shadow-xs"
                      : "text-[#5C1A1A] hover:bg-white/70"
                  }`}
                >
                  {p.id}. {p.short}
                </button>
              ))}
            </div>
          </div>

          {/* Open Booklet Sheet Container */}
          <div
            className="relative rounded-3xl border-2 border-[#D4AF37]/60 shadow-2xl overflow-hidden"
            style={{
              backgroundImage: `linear-gradient(rgba(255, 250, 242, 0.92), rgba(251, 244, 232, 0.94)), url(${passportMapPaperImg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            {/* Top Passport Spine & Watermark Strip */}
            <div className="border-b border-[#8B1A1A]/15 px-5 sm:px-8 py-3.5 bg-[#FBF3E4]/80 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-[#8B1A1A] tracking-wider uppercase">
                {PAGE_TITLES[activePage - 1].label}
              </span>
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <button
                  type="button"
                  onClick={() =>
                    activePage > 1
                      ? goToPage((activePage - 1) as 1 | 2 | 3 | 4)
                      : setIsCoverOpen(false)
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#8B1A1A]/20 hover:bg-[#8B1A1A] hover:text-white text-[#8B1A1A] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{activePage === 1 ? "Cover" : "Prev"}</span>
                </button>
                <span className="font-mono font-bold tabular-nums px-1.5">
                  {activePage} / 4
                </span>
                <button
                  type="button"
                  disabled={activePage === 4}
                  onClick={() => goToPage((activePage + 1) as 1 | 2 | 3 | 4)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#8B1A1A]/20 hover:bg-[#8B1A1A] hover:text-white disabled:opacity-40 text-[#8B1A1A] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Page-Turning Animation Wrapper */}
            <div className="p-5 sm:p-8 min-h-[540px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePage}
                  initial={
                    prefersReduced
                      ? false
                      : { opacity: 0, x: pageDir * 24 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    prefersReduced
                      ? undefined
                      : { opacity: 0, x: pageDir * -24 }
                  }
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* ========================================================= */}
                  {/* PAGE 1: MY FOOD JOURNEY                                    */}
                  {/* ========================================================= */}
                  {activePage === 1 && (
                    <div className="space-y-8 text-left">
                      {/* Passport Holder Bio Card */}
                      <div className="bg-white/90 border border-[#D4AF37]/50 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-4 min-w-0">
                          {passport.customerAvatar ? (
                            <img
                              src={passport.customerAvatar}
                              alt={passport.customerName}
                              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#D4AF37] flex-shrink-0"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#8B1A1A] text-[#D4AF37] border-2 border-[#D4AF37] flex items-center justify-center font-serif font-extrabold text-2xl flex-shrink-0">
                              {passport.customerName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-mono uppercase tracking-wider text-[#2D6A4F] font-bold">
                              Official Culinary Travel Document
                            </p>
                            <h2 className="text-xl sm:text-2xl font-serif font-extrabold text-[#8B1A1A] truncate">
                              {passport.customerName}
                            </h2>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 mt-1 tabular-nums">
                              <span className="font-mono font-bold text-[#8B1A1A]">
                                {passport.passportNumber}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                Issued{" "}
                                {new Date(passport.issuedAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Overall Progress Circle/Bar */}
                        <div className="w-full md:w-64 space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-gray-700">Passport Completion</span>
                            <span className="font-mono text-[#2D6A4F] tabular-nums">
                              {passport.completionPercentage}%
                            </span>
                          </div>
                          <div className="h-3 bg-[#EFE5D5] rounded-full overflow-hidden border border-[#D4AF37]/40">
                            <div
                              className="h-full bg-gradient-to-r from-[#8B1A1A] via-[#D4AF37] to-[#2D6A4F] transition-all duration-500"
                              style={{ width: `${passport.completionPercentage}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-gray-500">
                            Stamps are awarded automatically once orders reach verified delivered status.
                          </p>
                        </div>
                      </div>

                      {/* 4 Core Passport Metrics */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white/95 border border-[#8B1A1A]/15 rounded-2xl p-4 shadow-xs">
                          <span className="text-xs text-gray-500 font-medium block">
                            Total Dishes Tried
                          </span>
                          <p className="text-2xl sm:text-3xl font-serif font-extrabold text-[#8B1A1A] mt-1 tabular-nums">
                            {passport.totalDishesTried}
                          </p>
                        </div>

                        <div className="bg-white/95 border border-[#8B1A1A]/15 rounded-2xl p-4 shadow-xs">
                          <span className="text-xs text-gray-500 font-medium block">
                            Total Stamps Collected
                          </span>
                          <p className="text-2xl sm:text-3xl font-serif font-extrabold text-[#2D6A4F] mt-1 tabular-nums">
                            {passport.totalStampsCollected}
                          </p>
                        </div>

                        <div className="bg-white/95 border border-[#8B1A1A]/15 rounded-2xl p-4 shadow-xs">
                          <span className="text-xs text-gray-500 font-medium block">
                            Unique Dishes Discovered
                          </span>
                          <p className="text-2xl sm:text-3xl font-serif font-extrabold text-[#8B1A1A] mt-1 tabular-nums">
                            {passport.uniqueDishesCount}
                            <span className="text-sm text-gray-400 font-normal">
                              {" "}
                              / {allStamps.length || 27}
                            </span>
                          </p>
                        </div>

                        <div className="bg-white/95 border border-[#8B1A1A]/15 rounded-2xl p-4 shadow-xs">
                          <span className="text-xs text-gray-500 font-medium block">
                            Rewards Unlocked
                          </span>
                          <p className="text-2xl sm:text-3xl font-serif font-extrabold text-[#B45309] mt-1 tabular-nums">
                            {
                              rewards.filter(
                                (r) =>
                                  passport.uniqueDishesCount >= r.requiredUniqueDishes
                              ).length
                            }
                            <span className="text-sm text-gray-400 font-normal">
                              {" "}
                              / {rewards.length || 4}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Personalized Animated Nepali Mascot & Recommendation */}
                      <PassportMascot
                        customerName={passport.customerName}
                        uniqueCount={passport.uniqueDishesCount}
                        totalCatalogCount={allStamps.length || 27}
                        voiceEnabled={passport.voiceEnabled}
                        onToggleVoice={(enabled) =>
                          handleTogglePreference("voiceEnabled", enabled)
                        }
                        recommendation={recommendations[0]}
                        onViewDish={(stamp) => onViewDish(stamp.restaurantId)}
                        onOrderDish={onOrderDish}
                      />

                      {/* Category Progress Mini-Atlas */}
                      <div className="bg-white/90 border border-[#D4AF37]/40 rounded-2xl p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-base font-serif font-bold text-[#8B1A1A]">
                            Culinary Regions Across Nepal
                          </h3>
                          <button
                            type="button"
                            onClick={() => goToPage(2)}
                            className="text-xs font-bold text-[#2D6A4F] hover:text-[#8B1A1A] cursor-pointer"
                          >
                            Explore Full Visa Collection →
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {categories.map((cat) => {
                            const catStamps = allStamps.filter(
                              (s) => s.categoryKey === cat.key
                            );
                            const catCollectedCount = catStamps.filter((s) =>
                              collectedByStampId.has(s.id)
                            ).length;
                            const pct =
                              catStamps.length > 0
                                ? Math.round((catCollectedCount / catStamps.length) * 100)
                                : 0;

                            return (
                              <button
                                key={cat.key}
                                type="button"
                                onClick={() => {
                                  setSelectedCategoryKey(cat.key);
                                  goToPage(2);
                                }}
                                className="text-left p-3.5 rounded-xl bg-[#FFFDF9] hover:bg-[#FFF8F0] border border-[#8B1A1A]/15 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-[#8B1A1A] truncate">
                                    {cat.icon} {cat.key}. {cat.name}
                                  </span>
                                  <span className="text-xs font-mono font-bold text-[#2D6A4F] tabular-nums">
                                    {catCollectedCount}/{catStamps.length}
                                  </span>
                                </div>
                                <div className="mt-2 h-1.5 bg-[#EFE5D5] rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#2D6A4F]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* PAGE 2: NEPALI FOOD COLLECTION (A-G VISA STAMPS)          */}
                  {/* ========================================================= */}
                  {activePage === 2 && (
                    <div className="space-y-6 text-left">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h2 className="text-xl sm:text-2xl font-serif font-extrabold text-[#8B1A1A]">
                            Visas · Nepali Food Collection
                          </h2>
                          <p className="text-xs text-gray-600 mt-0.5">
                            Every dish stamp corresponds directly to an active item on our restaurant menus.
                          </p>
                        </div>

                        {/* Status Segmented Filter */}
                        <div className="flex items-center gap-1 bg-[#EFE5D5] p-1 rounded-xl w-max">
                          {(
                            [
                              { k: "all", label: "All Stamps" },
                              { k: "collected", label: "Collected" },
                              { k: "uncollected", label: "Discover Next" },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.k}
                              type="button"
                              onClick={() => setStampFilter(tab.k)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                                stampFilter === tab.k
                                  ? "bg-white text-[#8B1A1A] shadow-xs"
                                  : "text-gray-600 hover:text-[#8B1A1A]"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Category A-G Interactive Filter Tabs */}
                      <div className="flex items-center gap-2 overflow-x-auto pb-2">
                        <button
                          type="button"
                          onClick={() => setSelectedCategoryKey("ALL")}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                            selectedCategoryKey === "ALL"
                              ? "bg-[#8B1A1A] text-white border-[#8B1A1A]"
                              : "bg-white text-[#8B1A1A] border-[#8B1A1A]/20 hover:bg-[#FFF8F0]"
                          }`}
                        >
                          All Categories ({allStamps.length})
                        </button>
                        {categories.map((cat) => (
                          <button
                            key={cat.key}
                            type="button"
                            onClick={() => setSelectedCategoryKey(cat.key)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                              selectedCategoryKey === cat.key
                                ? "bg-[#2D6A4F] text-white border-[#2D6A4F]"
                                : "bg-white text-gray-700 border-[#8B1A1A]/15 hover:bg-[#FFF8F0]"
                            }`}
                          >
                            {cat.icon} {cat.key}. {cat.name}
                          </button>
                        ))}
                      </div>

                      {/* Visa Stamps Open-Spread Grid */}
                      {filteredStamps.length === 0 ? (
                        <div className="bg-white/90 border border-dashed border-[#8B1A1A]/25 rounded-2xl p-10 text-center">
                          <Compass className="w-8 h-8 text-[#8B1A1A]/60 mx-auto mb-2" />
                          <p className="text-sm font-bold text-[#8B1A1A]">
                            No stamps match this filter yet
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Switch to “All Stamps” or order any dish in this category to earn your first visa stamp.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                          {filteredStamps.map((stamp, idx) => {
                            const colEntry = collectedByStampId.get(stamp.id);
                            const tilt = idx % 3 === 0 ? -5 : idx % 3 === 1 ? 4 : -2;

                            return (
                              <div
                                key={stamp.id}
                                className={`rounded-2xl border p-4 flex flex-col justify-between transition-shadow ${
                                  colEntry
                                    ? "bg-white/95 border-[#D4AF37] shadow-md"
                                    : "bg-[#FDFBF7]/90 border-[#8B1A1A]/15 shadow-xs"
                                }`}
                              >
                                <div>
                                  {/* Quiet single-line metadata kicker (zero-pill discipline) */}
                                  <div className="flex items-center justify-between gap-2 text-xs text-gray-500 mb-3">
                                    <span className="font-medium text-[#2D6A4F] truncate">
                                      {stamp.categoryKey}. {stamp.categoryName}
                                    </span>
                                    <span className="font-mono font-bold text-[#8B1A1A] whitespace-nowrap tabular-nums">
                                      Rs. {stamp.dishPrice}
                                    </span>
                                  </div>

                                  {/* Top Visual Row: Dish Image + Authentic Ink Visa Stamp */}
                                  <div className="flex items-center justify-between gap-3 bg-[#FAF3E6]/70 border border-[#8B1A1A]/10 rounded-xl p-3">
                                    <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#D4AF37]/50 flex-shrink-0 bg-[#FFF8F0]">
                                      <img
                                        src={stamp.dishImage}
                                        alt={stamp.dishName}
                                        className={`w-full h-full object-cover ${
                                          colEntry ? "" : "grayscale opacity-75"
                                        }`}
                                        referrerPolicy="no-referrer"
                                        onError={(e) => {
                                          (e.currentTarget as HTMLImageElement).src =
                                            mascotDauraTopiImg;
                                        }}
                                      />
                                    </div>

                                    <div className="flex-1 flex justify-center">
                                      <PassportStampSvg
                                        stamp={stamp}
                                        collected={colEntry?.latest}
                                        count={colEntry?.count || 0}
                                        size="sm"
                                        tiltDeg={tilt}
                                      />
                                    </div>
                                  </div>

                                  {/* Dish & Stamp Description */}
                                  <div className="mt-3">
                                    <h3 className="font-serif font-bold text-base text-[#8B1A1A] leading-snug">
                                      {stamp.stampTitle}
                                    </h3>
                                    <p className="text-xs font-semibold text-gray-800 mt-0.5 line-clamp-1">
                                      {stamp.dishName.split("(")[0].trim()} ·{" "}
                                      <span className="text-gray-500 font-normal">
                                        {stamp.restaurantName}
                                      </span>
                                    </p>
                                    <p className="text-xs text-gray-600 mt-1.5 line-clamp-2 leading-relaxed">
                                      {stamp.dishDescription}
                                    </p>
                                  </div>
                                </div>

                                {/* Footer Status + Action Controls */}
                                <div className="mt-4 pt-3 border-t border-[#8B1A1A]/10 flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-mono text-gray-500 tabular-nums">
                                    {colEntry
                                      ? `Stamped ${new Date(
                                          colEntry.latest.collectedAt
                                        ).toLocaleDateString()}`
                                      : "Not stamped yet"}
                                  </span>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onViewDish(stamp.restaurantId)}
                                      className="px-2.5 py-1.5 rounded-lg border border-[#8B1A1A]/25 text-[#8B1A1A] hover:bg-[#FFF8F0] text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>VIEW DISH</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onOrderDish(stamp)}
                                      className="px-2.5 py-1.5 rounded-lg bg-[#8B1A1A] hover:bg-[#2D6A4F] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                                    >
                                      <Utensils className="w-3.5 h-3.5" />
                                      <span>ORDER NOW</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* PAGE 3: MY ACHIEVEMENTS                                   */}
                  {/* ========================================================= */}
                  {activePage === 3 && (
                    <div className="space-y-6 text-left">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h2 className="text-xl sm:text-2xl font-serif font-extrabold text-[#8B1A1A]">
                            My Cultural Achievements
                          </h2>
                          <p className="text-xs text-gray-600 mt-0.5">
                            Earn explorer honors as you sample momos, regional feasts, and Nepalese traditions.
                          </p>
                        </div>
                        <span className="text-xs font-mono font-bold text-[#2D6A4F] tabular-nums">
                          {unlockedAchievements.length} of {achievements.length} Unlocked
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {achievements.map((ach) => {
                          const isUnlocked = unlockedAchievementIds.has(ach.id);
                          const unlockedRecord = unlockedAchievements.find(
                            (ua) => ua.achievementId === ach.id
                          );
                          const prog = getAchievementProgress(ach);

                          return (
                            <div
                              key={ach.id}
                              className={`rounded-2xl border p-5 flex items-start gap-4 transition-all ${
                                isUnlocked
                                  ? "bg-white border-[#D4AF37] shadow-md"
                                  : "bg-white/75 border-[#8B1A1A]/15"
                              }`}
                            >
                              <div
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 border ${
                                  isUnlocked
                                    ? "bg-[#D4AF37]/20 border-[#D4AF37] text-[#8B1A1A]"
                                    : "bg-gray-100 border-gray-200 text-gray-400"
                                }`}
                              >
                                {isUnlocked ? (
                                  <Award className="w-6 h-6" />
                                ) : (
                                  <Lock className="w-5 h-5" />
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <h3 className="font-serif font-bold text-base text-[#8B1A1A]">
                                    {ach.title}
                                  </h3>
                                  <span
                                    className={`text-xs font-mono font-bold tabular-nums ${
                                      isUnlocked ? "text-[#2D6A4F]" : "text-gray-500"
                                    }`}
                                  >
                                    {isUnlocked
                                      ? "Unlocked"
                                      : `${prog.current}/${prog.target}`}
                                  </span>
                                </div>

                                <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                                  {ach.description}
                                </p>

                                <div className="mt-3 h-2 bg-[#EFE5D5] rounded-full overflow-hidden">
                                  <div
                                    className={`h-full transition-all duration-500 ${
                                      isUnlocked ? "bg-[#D4AF37]" : "bg-[#2D6A4F]"
                                    }`}
                                    style={{ width: `${isUnlocked ? 100 : prog.pct}%` }}
                                  />
                                </div>

                                {isUnlocked && unlockedRecord && (
                                  <p className="text-[11px] font-mono text-[#2D6A4F] mt-2 inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>
                                      Earned on{" "}
                                      {new Date(
                                        unlockedRecord.unlockedAt
                                      ).toLocaleDateString()}
                                    </span>
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* PAGE 4: MY REWARDS, GUEST CLAIMS & LEDGER                 */}
                  {/* ========================================================= */}
                  {activePage === 4 && (
                    <div className="space-y-8 text-left">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-serif font-extrabold text-[#8B1A1A]">
                          My Rewards & Guest Order Claims
                        </h2>
                        <p className="text-xs text-gray-600 mt-0.5">
                          Rewards are configured and verified by restaurant administration.
                        </p>
                      </div>

                      {rewardMessage && (
                        <div
                          className={`p-4 rounded-2xl border text-xs font-bold ${
                            rewardMessage.type === "ok"
                              ? "bg-emerald-50 border-emerald-200 text-[#2D6A4F]"
                              : "bg-red-50 border-red-200 text-[#8B1A1A]"
                          }`}
                        >
                          {rewardMessage.text}
                        </div>
                      )}

                      {/* Configurable Rewards Tier Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {rewards.map((reward) => {
                          const eligible =
                            passport.uniqueDishesCount >= reward.requiredUniqueDishes;
                          const existingRedemption = redemptions.find(
                            (rr) => rr.rewardId === reward.id && rr.status !== "rejected"
                          );

                          return (
                            <div
                              key={reward.id}
                              className={`rounded-2xl border p-5 flex flex-col justify-between ${
                                eligible
                                  ? "bg-white border-[#D4AF37] shadow-md"
                                  : "bg-white/80 border-[#8B1A1A]/15"
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-10 h-10 rounded-xl bg-[#8B1A1A]/10 text-[#8B1A1A] flex items-center justify-center flex-shrink-0">
                                      <Gift className="w-5 h-5" />
                                    </div>
                                    <div>
                                      <h3 className="font-serif font-bold text-base text-[#8B1A1A]">
                                        {reward.title}
                                      </h3>
                                      <p className="text-xs font-mono text-[#2D6A4F] tabular-nums">
                                        Milestone: {reward.requiredUniqueDishes} unique dishes
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <p className="text-xs text-gray-700 mt-3 leading-relaxed">
                                  {reward.description}
                                </p>
                                <p className="text-[11px] text-gray-500 mt-2">
                                  Admin policy: {reward.adminNotes}
                                </p>
                              </div>

                              <div className="mt-4 pt-3 border-t border-[#8B1A1A]/10 flex items-center justify-between gap-2">
                                {existingRedemption ? (
                                  <div className="flex items-center justify-between w-full text-xs">
                                    <span className="font-mono font-bold text-[#2D6A4F]">
                                      Code: {existingRedemption.redemptionCode}
                                    </span>
                                    <span className="font-bold capitalize text-[#8B1A1A]">
                                      {existingRedemption.status.replace("_", " ")}
                                    </span>
                                  </div>
                                ) : (
                                  <>
                                    <span className="text-xs font-mono text-gray-500 tabular-nums">
                                      {Math.min(
                                        passport.uniqueDishesCount,
                                        reward.requiredUniqueDishes
                                      )}
                                      /{reward.requiredUniqueDishes} dishes
                                    </span>
                                    <button
                                      type="button"
                                      disabled={
                                        !eligible ||
                                        isGuestOrLoggedOut ||
                                        redeemingId === reward.id
                                      }
                                      onClick={() => handleRedeem(reward.id)}
                                      className="px-4 py-2 rounded-xl bg-[#8B1A1A] hover:bg-[#2D6A4F] disabled:bg-gray-200 disabled:text-gray-500 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
                                    >
                                      {redeemingId === reward.id
                                        ? "Submitting..."
                                        : eligible
                                        ? "Request Reward Redemption"
                                        : "Keep Discovering"}
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Guest Order Stamp Claim + Preferences Split */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Claim Stamps from a Verified Guest Order */}
                        <form
                          onSubmit={handleClaimGuestOrder}
                          className="bg-white/95 border border-[#8B1A1A]/15 rounded-2xl p-5 space-y-4 shadow-xs"
                        >
                          <div className="flex items-center gap-2">
                            <KeyRound className="w-5 h-5 text-[#8B1A1A]" />
                            <h3 className="font-serif font-bold text-base text-[#8B1A1A]">
                              Claim Stamps from a Guest Order
                            </h3>
                          </div>
                          <p className="text-xs text-gray-600 leading-relaxed">
                            Ordered earlier as a guest? Enter your completed Order ID and matching delivery email or phone to transfer verified stamps into your passport.
                          </p>

                          {claimFeedback && (
                            <div
                              className={`p-3 rounded-xl text-xs font-bold border ${
                                claimFeedback.type === "ok"
                                  ? "bg-emerald-50 border-emerald-200 text-[#2D6A4F]"
                                  : "bg-red-50 border-red-200 text-[#8B1A1A]"
                              }`}
                            >
                              {claimFeedback.text}
                            </div>
                          )}

                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-bold text-gray-700 mb-1">
                                Delivered Order ID
                              </label>
                              <input
                                type="text"
                                value={claimOrderId}
                                onChange={(e) => setClaimOrderId(e.target.value)}
                                placeholder="e.g. ord_2004"
                                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-mono focus:outline-none focus:border-[#8B1A1A]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-gray-700 mb-1">
                                Order Email or Phone Number
                              </label>
                              <input
                                type="text"
                                value={claimContact}
                                onChange={(e) => setClaimContact(e.target.value)}
                                placeholder="Email or phone used on guest order"
                                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#8B1A1A]"
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={claimingGuest || isGuestOrLoggedOut}
                            className="w-full py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#1e4a37] disabled:bg-gray-200 disabled:text-gray-500 text-white text-xs font-bold cursor-pointer transition-colors"
                          >
                            {isGuestOrLoggedOut
                              ? "Sign In First to Claim Guest Stamps"
                              : claimingGuest
                              ? "Verifying Order..."
                              : "Verify & Claim Stamps"}
                          </button>
                        </form>

                        {/* Experience Preferences & Ledger Summary */}
                        <div className="bg-white/95 border border-[#8B1A1A]/15 rounded-2xl p-5 space-y-4 shadow-xs">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                            <h3 className="font-serif font-bold text-base text-[#8B1A1A]">
                              Passport Experience Preferences
                            </h3>
                          </div>

                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FFF8F0] border border-[#8B1A1A]/10">
                              <div>
                                <p className="text-xs font-bold text-gray-900">
                                  Stamp Celebration Animations
                                </p>
                                <p className="text-[11px] text-gray-600">
                                  Play mascot entrance and golden stamp popup after deliveries.
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={isGuestOrLoggedOut || savingPrefs}
                                onClick={() =>
                                  handleTogglePreference(
                                    "animationsEnabled",
                                    !passport.animationsEnabled
                                  )
                                }
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                                  passport.animationsEnabled
                                    ? "bg-[#2D6A4F] text-white"
                                    : "bg-gray-200 text-gray-700"
                                }`}
                              >
                                {passport.animationsEnabled ? "Enabled" : "Disabled"}
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FFF8F0] border border-[#8B1A1A]/10">
                              <div>
                                <p className="text-xs font-bold text-gray-900">
                                  Mascot Voice Narration
                                </p>
                                <p className="text-[11px] text-gray-600">
                                  Enable Himalayan chime & spoken English passport greetings.
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={isGuestOrLoggedOut || savingPrefs}
                                onClick={() =>
                                  handleTogglePreference(
                                    "voiceEnabled",
                                    !passport.voiceEnabled
                                  )
                                }
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                  passport.voiceEnabled
                                    ? "bg-[#8B1A1A] text-white"
                                    : "bg-gray-200 text-gray-700"
                                }`}
                              >
                                {passport.voiceEnabled ? (
                                  <>
                                    <Volume2 className="w-3.5 h-3.5" /> On
                                  </>
                                ) : (
                                  <>
                                    <VolumeX className="w-3.5 h-3.5" /> Muted
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Recent Stamp Transaction Ledger */}
                      <div className="bg-white/95 border border-[#8B1A1A]/15 rounded-2xl p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-serif font-bold text-base text-[#8B1A1A] inline-flex items-center gap-2">
                            <History className="w-4 h-4" />
                            <span>Stamp Activity Ledger</span>
                          </h3>
                          <span className="text-xs font-mono text-gray-500 tabular-nums">
                            {transactions.length} entries
                          </span>
                        </div>
                        {transactions.length === 0 ? (
                          <p className="text-xs text-gray-500 py-4 text-center">
                            No verified stamp transactions recorded yet. Complete an eligible delivery order to earn your first stamp!
                          </p>
                        ) : (
                          <div className="divide-y divide-gray-100 max-h-60 overflow-y-auto">
                            {transactions.map((tx) => (
                              <div
                                key={tx.id}
                                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                              >
                                <div>
                                  <span className="font-bold text-[#8B1A1A]">
                                    {tx.stampTitle || tx.stampId}
                                  </span>
                                  <span className="text-gray-500 ml-2">
                                    · {tx.reason}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                                  <span
                                    className={
                                      tx.quantityDelta >= 0
                                        ? "text-[#2D6A4F] font-bold"
                                        : "text-red-700 font-bold"
                                    }
                                  >
                                    {tx.quantityDelta >= 0
                                      ? `+${tx.quantityDelta}`
                                      : tx.quantityDelta}
                                  </span>
                                  <span className="text-gray-400">
                                    {new Date(tx.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
