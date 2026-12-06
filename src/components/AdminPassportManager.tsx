import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Download,
  Award,
  Gift,
  Plus,
  RefreshCw,
  Check,
  X,
  Eye,
  ShieldCheck,
  History,
  Trash2,
} from "lucide-react";
import {
  CustomerPassport,
  PassportCategory,
  PassportStamp,
  PassportAchievement,
  PassportReward,
  CustomerRewardRedemption,
  PassportStampTransaction,
  PassportSummaryResponse,
} from "../types";
import { authHeaders } from "../utils/passportClient";

interface MenuCatalogEntry {
  menuItemId: string;
  name: string;
  price: number;
  description: string;
  image: string;
  restaurantId: string;
  restaurantName: string;
  category: string;
}

interface AdminPassportOverview {
  totalPassports: number;
  totalStampsIssued: number;
  totalAchievementsUnlocked: number;
  pendingRedemptions: number;
  passports: CustomerPassport[];
  categories: PassportCategory[];
  stamps: PassportStamp[];
  achievements: PassportAchievement[];
  rewards: PassportReward[];
  redemptions: CustomerRewardRedemption[];
  transactions: PassportStampTransaction[];
  popularDishes: { stampId: string; dishName: string; stampTitle: string; count: number }[];
  menuCatalog: MenuCatalogEntry[];
}

export default function AdminPassportManager() {
  const [overview, setOverview] = useState<AdminPassportOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [subTab, setSubTab] = useState<
    "overview" | "customers" | "stamps" | "rewards" | "audit"
  >("overview");

  // Inspect customer modal/drawer state
  const [inspectedCustomer, setInspectedCustomer] = useState<PassportSummaryResponse | null>(null);
  const [adjustStampId, setAdjustStampId] = useState("");
  const [adjustAction, setAdjustAction] = useState<"grant" | "revoke">("grant");
  const [adjustReason, setAdjustReason] = useState("");

  // Category & Stamp creation states
  const [newCatKey, setNewCatKey] = useState("");
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("🍲");
  const [stampForm, setStampForm] = useState({
    menuItemId: "",
    stampTitle: "",
    stampSubtitle: "",
    categoryKey: "D",
    stampStyle: "circular" as "circular" | "rectangular" | "diamond",
    inkColor: "#8B1A1A",
    allowRepeatCollection: true,
    isActive: true,
  });

  // Reward creation state
  const [rewardForm, setRewardForm] = useState({
    title: "",
    description: "",
    requiredUniqueDishes: 8,
    rewardType: "custom" as PassportReward["rewardType"],
    adminNotes: "Requires restaurant manager approval.",
    requiresAdminApproval: true,
  });

  const loadOverview = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/passport/overview", {
        headers: authHeaders(true),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOverview(data as AdminPassportOverview);
        if (!stampForm.menuItemId && data.menuCatalog?.length > 0) {
          setStampForm((prev) => ({ ...prev, menuItemId: data.menuCatalog[0].menuItemId }));
        }
        if (!adjustStampId && data.stamps?.length > 0) {
          setAdjustStampId(data.stamps[0].id);
        }
      } else {
        setError(
          data.error ||
            "Admin session expired or unauthorized. Please re-enter the Admin Portal."
        );
      }
    } catch {
      setError("Failed to connect to Food Passport Admin API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const showSuccess = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4500);
  };

  const handleExport = async (format: "json" | "csv") => {
    try {
      const res = await fetch(`/api/admin/passport/export?format=${format}`, {
        headers: authHeaders(true),
      });
      if (!res.ok) {
        setError("Failed to export passport statistics.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        format === "csv"
          ? "nepali_food_passport_stats.csv"
          : "nepali_food_passport_stats.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Export download failed.");
    }
  };

  const handleInspectCustomer = async (customerId: string) => {
    try {
      const res = await fetch(`/api/admin/passport/customers/${encodeURIComponent(customerId)}`, {
        headers: authHeaders(true),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setInspectedCustomer(data as PassportSummaryResponse);
      } else {
        setError(data.error || "Could not load customer passport.");
      }
    } catch {
      setError("Network error inspecting customer passport.");
    }
  };

  const handleAdjustStamp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedCustomer || !adjustStampId || adjustReason.trim().length < 4) {
      setError("Please select a stamp and enter an audit reason (min 4 characters).");
      return;
    }
    try {
      const res = await fetch("/api/admin/passport/adjust-stamp", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          customerId: inspectedCustomer.passport.customerId,
          stampId: adjustStampId,
          action: adjustAction,
          reason: adjustReason.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showSuccess(
          `Successfully ${adjustAction === "grant" ? "granted" : "revoked"} stamp for ${inspectedCustomer.passport.customerName}.`
        );
        setAdjustReason("");
        await handleInspectCustomer(inspectedCustomer.passport.customerId);
        await loadOverview();
      } else {
        setError(data.error || "Stamp adjustment failed.");
      }
    } catch {
      setError("Network error adjusting stamp.");
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatKey.trim() || !newCatName.trim()) return;
    const res = await fetch("/api/admin/passport/categories", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({
        key: newCatKey.trim(),
        name: newCatName.trim(),
        icon: newCatIcon || "🍽️",
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showSuccess(`Saved category ${data.category.key}. ${data.category.name}`);
      setNewCatKey("");
      setNewCatName("");
      await loadOverview();
    } else {
      setError(data.error || "Could not save category.");
    }
  };

  const handleDeleteCategory = async (key: string) => {
    const res = await fetch(`/api/admin/passport/categories/${encodeURIComponent(key)}`, {
      method: "DELETE",
      headers: authHeaders(true),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showSuccess(`Deleted unused category ${key}.`);
      await loadOverview();
    } else {
      setError(data.error || "Category cannot be deleted while active stamps use it.");
    }
  };

  const handleSaveStamp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/passport/stamps", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(stampForm),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showSuccess(`Saved menu-linked stamp "${data.stamp.stampTitle}".`);
      setStampForm((prev) => ({ ...prev, stampTitle: "", stampSubtitle: "" }));
      await loadOverview();
    } else {
      setError(data.error || "Could not save stamp.");
    }
  };

  const handleToggleStampField = async (
    stamp: PassportStamp,
    field: "allowRepeatCollection" | "isActive"
  ) => {
    const res = await fetch("/api/admin/passport/stamps", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({
        id: stamp.id,
        menuItemId: stamp.menuItemId,
        stampTitle: stamp.stampTitle,
        categoryKey: stamp.categoryKey,
        [field]: !stamp[field],
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showSuccess(`Updated "${stamp.stampTitle}" setting.`);
      await loadOverview();
    }
  };

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/passport/rewards", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(rewardForm),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showSuccess(`Saved reward "${data.reward.title}".`);
      setRewardForm({
        title: "",
        description: "",
        requiredUniqueDishes: 8,
        rewardType: "custom",
        adminNotes: "Requires restaurant manager approval.",
        requiresAdminApproval: true,
      });
      await loadOverview();
    } else {
      setError(data.error || "Could not save reward.");
    }
  };

  const handleToggleRewardActive = async (reward: PassportReward) => {
    const res = await fetch("/api/admin/passport/rewards", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({
        id: reward.id,
        title: reward.title,
        requiredUniqueDishes: reward.requiredUniqueDishes,
        isActive: !reward.isActive,
      }),
    });
    if (res.ok) {
      showSuccess(`Toggled reward "${reward.title}".`);
      await loadOverview();
    }
  };

  const handleUpdateRedemption = async (
    id: string,
    status: CustomerRewardRedemption["status"]
  ) => {
    const res = await fetch(`/api/admin/passport/redemptions/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showSuccess(`Marked redemption as "${status.replace("_", " ")}".`);
      await loadOverview();
    } else {
      setError(data.error || "Failed to update redemption.");
    }
  };

  if (loading && !overview) {
    return (
      <div className="bg-white rounded-3xl p-10 border border-gray-200 text-center text-xs text-gray-500 font-mono">
        Loading My Nepali Food Passport Administration...
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Header Toolbar */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#8B1A1A]/15 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#8B1A1A] flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <span>My Nepali Food Passport Manager</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage menu-linked dish stamps, repeat collection rules, admin-approved rewards, and customer passport audits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadOverview}
            className="px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            className="px-3 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#1e4a37] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport("json")}
            className="px-3 py-2 rounded-xl bg-[#8B1A1A] hover:bg-[#6E1010] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-800 flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-red-600 hover:text-red-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#2D6A4F]">
          {notice}
        </div>
      )}

      {overview && (
        <>
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-xs">
              <span className="text-xs text-gray-500 font-medium block">
                Total Customer Passports
              </span>
              <p className="text-2xl font-serif font-extrabold text-[#8B1A1A] mt-1 tabular-nums">
                {overview.totalPassports}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-xs">
              <span className="text-xs text-gray-500 font-medium block">
                Active Stamps Issued
              </span>
              <p className="text-2xl font-serif font-extrabold text-[#2D6A4F] mt-1 tabular-nums">
                {overview.totalStampsIssued}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-xs">
              <span className="text-xs text-gray-500 font-medium block">
                Achievements Unlocked
              </span>
              <p className="text-2xl font-serif font-extrabold text-[#B45309] mt-1 tabular-nums">
                {overview.totalAchievementsUnlocked}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-xs">
              <span className="text-xs text-gray-500 font-medium block">
                Pending Reward Approvals
              </span>
              <p className="text-2xl font-serif font-extrabold text-gray-900 mt-1 tabular-nums">
                {overview.pendingRedemptions}
              </p>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-gray-200 overflow-x-auto w-full lg:w-max">
            {(
              [
                { k: "overview", label: "Overview & Popular Dishes" },
                { k: "customers", label: "Customer Passports" },
                { k: "stamps", label: "Stamps & Categories (A–G)" },
                { k: "rewards", label: "Rewards & Redemptions" },
                { k: "audit", label: "Audit Transactions" },
              ] as const
            ).map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setSubTab(t.k)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  subTab === t.k
                    ? "bg-[#8B1A1A] text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* SUBTAB 1: OVERVIEW */}
          {subTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs">
                <h3 className="font-serif font-bold text-lg text-[#8B1A1A] mb-3">
                  Most Collected Dish Stamps
                </h3>
                {overview.popularDishes.length === 0 ? (
                  <p className="text-xs text-gray-500 py-6 text-center">
                    No stamps collected yet. Once orders reach delivered status, top stamps will rank here.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {overview.popularDishes.map((d, idx) => (
                      <div
                        key={d.stampId}
                        className="py-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-gray-400 mr-2 tabular-nums">
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-gray-900">
                            {d.stampTitle}
                          </span>
                          <span className="text-gray-500 ml-2">
                            · {d.dishName.split("(")[0].trim()}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-[#2D6A4F] tabular-nums">
                          {d.count} stamps
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs">
                <h3 className="font-serif font-bold text-lg text-[#8B1A1A] mb-3">
                  Configured Achievements ({overview.achievements.length})
                </h3>
                <div className="space-y-2.5">
                  {overview.achievements.map((ach) => (
                    <div
                      key={ach.id}
                      className="p-3 rounded-xl bg-[#FFF8F0]/60 border border-[#8B1A1A]/10 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#8B1A1A]">{ach.title}</p>
                        <p className="text-gray-600 mt-0.5">{ach.description}</p>
                      </div>
                      <span className="font-mono font-bold text-[#2D6A4F] whitespace-nowrap tabular-nums">
                        Goal: {ach.threshold}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 2: CUSTOMER PASSPORTS & MANUAL ADJUSTMENT */}
          {subTab === "customers" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-gray-200 shadow-xs">
                <h3 className="font-serif font-bold text-lg text-[#8B1A1A] mb-4">
                  Customer Passports Directory ({overview.passports.length})
                </h3>
                <div className="divide-y divide-gray-100">
                  {overview.passports.map((p) => (
                    <div
                      key={p.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-gray-900">{p.customerName}</p>
                        <p className="font-mono text-gray-500 mt-0.5 tabular-nums">
                          {p.passportNumber} · {p.uniqueDishesCount} unique ·{" "}
                          {p.totalStampsCollected} total ({p.completionPercentage}%)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleInspectCustomer(p.customerId)}
                        className="px-3 py-1.5 rounded-xl bg-[#FFF8F0] hover:bg-[#8B1A1A] text-[#8B1A1A] hover:text-white border border-[#8B1A1A]/20 font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors w-max"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect & Adjust
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-gray-200 shadow-xs">
                {!inspectedCustomer ? (
                  <div className="py-12 text-center text-xs text-gray-500">
                    Select “Inspect & Adjust” on any customer passport to view their collected stamps or manually grant/revoke a stamp with an audit reason.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between border-b border-gray-100 pb-3">
                      <div>
                        <h4 className="font-serif font-bold text-base text-[#8B1A1A]">
                          {inspectedCustomer.passport.customerName}
                        </h4>
                        <p className="text-xs font-mono text-gray-500 tabular-nums">
                          {inspectedCustomer.passport.passportNumber} ·{" "}
                          {inspectedCustomer.passport.completionPercentage}% complete
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectedCustomer(null)}
                        className="text-gray-400 hover:text-gray-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Manual Grant / Revoke Form */}
                    <form
                      onSubmit={handleAdjustStamp}
                      className="bg-[#FFF8F0] border border-[#D4AF37]/40 rounded-2xl p-4 space-y-3"
                    >
                      <p className="text-xs font-bold text-[#8B1A1A]">
                        Manual Stamp Adjustment (Logged to Audit Ledger)
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={adjustAction}
                          onChange={(e) =>
                            setAdjustAction(e.target.value as "grant" | "revoke")
                          }
                          className="px-2.5 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold"
                        >
                          <option value="grant">Grant Stamp</option>
                          <option value="revoke">Revoke Stamp</option>
                        </select>
                        <select
                          value={adjustStampId}
                          onChange={(e) => setAdjustStampId(e.target.value)}
                          className="px-2.5 py-2 rounded-xl border border-gray-200 bg-white text-xs"
                        >
                          {overview.stamps.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.stampTitle}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        required
                        value={adjustReason}
                        onChange={(e) => setAdjustReason(e.target.value)}
                        placeholder="Mandatory audit reason (e.g. Verified offline catering order)"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs"
                      />
                      <button
                        type="submit"
                        className="w-full py-2 rounded-xl bg-[#8B1A1A] hover:bg-[#2D6A4F] text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        Apply & Record Audit Entry
                      </button>
                    </form>

                    {/* Collected list */}
                    <div>
                      <p className="text-xs font-bold text-gray-700 mb-2">
                        Collected Stamps ({inspectedCustomer.collectedStamps.length})
                      </p>
                      <div className="max-h-52 overflow-y-auto divide-y divide-gray-100 text-xs">
                        {inspectedCustomer.collectedStamps.map((cs) => (
                          <div
                            key={cs.id}
                            className="py-2 flex items-center justify-between"
                          >
                            <span>
                              {cs.stampTitle}{" "}
                              <span className="text-gray-400 font-mono">
                                ({cs.orderId})
                              </span>
                            </span>
                            <span className="text-gray-500 font-mono">
                              {new Date(cs.collectedAt).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUBTAB 3: STAMPS & CATEGORIES (A-G) */}
          {subTab === "stamps" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Category Manager */}
                <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4">
                  <h3 className="font-serif font-bold text-lg text-[#8B1A1A]">
                    Passport Categories (A–G)
                  </h3>
                  <form onSubmit={handleSaveCategory} className="grid grid-cols-6 gap-2">
                    <input
                      type="text"
                      maxLength={3}
                      required
                      value={newCatKey}
                      onChange={(e) => setNewCatKey(e.target.value)}
                      placeholder="Key (H)"
                      className="col-span-1 px-2.5 py-2 rounded-xl border border-gray-200 text-xs font-mono uppercase"
                    />
                    <input
                      type="text"
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Category Name"
                      className="col-span-3 px-3 py-2 rounded-xl border border-gray-200 text-xs"
                    />
                    <input
                      type="text"
                      value={newCatIcon}
                      onChange={(e) => setNewCatIcon(e.target.value)}
                      placeholder="Icon"
                      className="col-span-1 px-2.5 py-2 rounded-xl border border-gray-200 text-xs text-center"
                    />
                    <button
                      type="submit"
                      className="col-span-1 bg-[#8B1A1A] text-white rounded-xl text-xs font-bold flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="divide-y divide-gray-100">
                    {overview.categories.map((cat) => (
                      <div
                        key={cat.key}
                        className="py-2.5 flex items-center justify-between text-xs"
                      >
                        <span>
                          {cat.icon} <strong>{cat.key}.</strong> {cat.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.key)}
                          className="text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                          title="Delete unused category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add / Map Menu Dish to Stamp */}
                <form
                  onSubmit={handleSaveStamp}
                  className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-3"
                >
                  <h3 className="font-serif font-bold text-lg text-[#8B1A1A]">
                    Map Live Menu Dish to Stamp
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">
                        Menu Item (Actual Restaurant Menu)
                      </label>
                      <select
                        value={stampForm.menuItemId}
                        onChange={(e) =>
                          setStampForm({ ...stampForm, menuItemId: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                      >
                        {overview.menuCatalog.map((m) => (
                          <option key={m.menuItemId} value={m.menuItemId}>
                            {m.name.split("(")[0].trim()} (Rs. {m.price})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">
                        Category
                      </label>
                      <select
                        value={stampForm.categoryKey}
                        onChange={(e) =>
                          setStampForm({ ...stampForm, categoryKey: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                      >
                        {overview.categories.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.key}. {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">
                        Stamp Title
                      </label>
                      <input
                        type="text"
                        required
                        value={stampForm.stampTitle}
                        onChange={(e) =>
                          setStampForm({ ...stampForm, stampTitle: e.target.value })
                        }
                        placeholder="e.g. Momo Explorer"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-600 mb-1">
                        Stamp Shape & Ink
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={stampForm.stampStyle}
                          onChange={(e) =>
                            setStampForm({
                              ...stampForm,
                              stampStyle: e.target.value as any,
                            })
                          }
                          className="flex-1 px-2.5 py-2 rounded-xl border border-gray-200 bg-white"
                        >
                          <option value="circular">Circular</option>
                          <option value="rectangular">Rectangular</option>
                          <option value="diamond">Diamond</option>
                        </select>
                        <input
                          type="color"
                          value={stampForm.inkColor}
                          onChange={(e) =>
                            setStampForm({ ...stampForm, inkColor: e.target.value })
                          }
                          className="w-10 h-9 rounded-xl border border-gray-200 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-[#8B1A1A] hover:bg-[#2D6A4F] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Save Dish Stamp Mapping
                  </button>
                </form>
              </div>

              {/* Active Stamps Catalog Table */}
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs">
                <h3 className="font-serif font-bold text-lg text-[#8B1A1A] mb-3">
                  Configured Dish Stamps ({overview.stamps.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 text-gray-500">
                        <th className="py-2 pr-3">Cat</th>
                        <th className="py-2 pr-3">Stamp Title</th>
                        <th className="py-2 pr-3">Menu Dish</th>
                        <th className="py-2 pr-3">Repeat Collection</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {overview.stamps.map((s) => (
                        <tr key={s.id}>
                          <td className="py-2.5 pr-3 font-mono font-bold text-[#8B1A1A]">
                            {s.categoryKey}
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-gray-900">
                            {s.stampTitle}
                          </td>
                          <td className="py-2.5 pr-3 text-gray-600">
                            {s.dishName.split("(")[0].trim()} (Rs. {s.dishPrice})
                          </td>
                          <td className="py-2.5 pr-3">
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleStampField(s, "allowRepeatCollection")
                              }
                              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                                s.allowRepeatCollection
                                  ? "bg-emerald-50 text-[#2D6A4F]"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {s.allowRepeatCollection ? "Enabled" : "One-time Only"}
                            </button>
                          </td>
                          <td className="py-2.5">
                            <button
                              type="button"
                              onClick={() => handleToggleStampField(s, "isActive")}
                              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                                s.isActive
                                  ? "bg-[#8B1A1A]/10 text-[#8B1A1A]"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {s.isActive ? "Active" : "Paused"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 4: REWARDS & REDEMPTIONS */}
          {subTab === "rewards" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-lg text-[#8B1A1A]">
                  Configurable Rewards ({overview.rewards.length})
                </h3>
                <form
                  onSubmit={handleCreateReward}
                  className="bg-[#FFF8F0] p-4 rounded-2xl border border-[#8B1A1A]/10 space-y-3 text-xs"
                >
                  <p className="font-bold text-[#8B1A1A]">Add Custom Passport Reward</p>
                  <input
                    type="text"
                    required
                    value={rewardForm.title}
                    onChange={(e) =>
                      setRewardForm({ ...rewardForm, title: e.target.value })
                    }
                    placeholder="Reward Title (e.g. Complimentary Masala Chiya)"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={rewardForm.description}
                    onChange={(e) =>
                      setRewardForm({ ...rewardForm, description: e.target.value })
                    }
                    placeholder="Customer-facing description"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-gray-500 mb-1">
                        Required Unique Dishes
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={rewardForm.requiredUniqueDishes}
                        onChange={(e) =>
                          setRewardForm({
                            ...rewardForm,
                            requiredUniqueDishes: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-500 mb-1">Admin Notes</label>
                      <input
                        type="text"
                        value={rewardForm.adminNotes}
                        onChange={(e) =>
                          setRewardForm({ ...rewardForm, adminNotes: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-[#8B1A1A] text-white font-bold cursor-pointer"
                  >
                    Create Reward Tier
                  </button>
                </form>

                <div className="divide-y divide-gray-100">
                  {overview.rewards.map((r) => (
                    <div
                      key={r.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-gray-900">{r.title}</p>
                        <p className="text-gray-500">
                          {r.requiredUniqueDishes} unique dishes · {r.adminNotes}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleRewardActive(r)}
                        className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                          r.isActive
                            ? "bg-emerald-50 text-[#2D6A4F]"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {r.isActive ? "Active" : "Disabled"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs">
                <h3 className="font-serif font-bold text-lg text-[#8B1A1A] mb-3">
                  Customer Reward Redemption Queue ({overview.redemptions.length})
                </h3>
                {overview.redemptions.length === 0 ? (
                  <p className="text-xs text-gray-500 py-8 text-center">
                    No customer reward redemption requests yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {overview.redemptions.map((rr) => (
                      <div
                        key={rr.id}
                        className="p-4 rounded-2xl border border-gray-150 bg-gray-50/60 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#8B1A1A]">
                            {rr.rewardTitle}
                          </span>
                          <span className="font-mono font-bold text-[#2D6A4F]">
                            {rr.redemptionCode}
                          </span>
                        </div>
                        <p className="text-gray-600">
                          Customer: <strong>{rr.customerName || rr.customerId}</strong> ·
                          Status:{" "}
                          <strong className="capitalize">
                            {rr.status.replace("_", " ")}
                          </strong>
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleUpdateRedemption(rr.id, "approved")}
                            className="px-2.5 py-1 rounded-lg bg-[#2D6A4F] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateRedemption(rr.id, "fulfilled")}
                            className="px-2.5 py-1 rounded-lg bg-[#8B1A1A] text-white font-bold cursor-pointer"
                          >
                            Mark Fulfilled
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateRedemption(rr.id, "rejected")}
                            className="px-2.5 py-1 rounded-lg bg-red-100 text-red-700 font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUBTAB 5: AUDIT TRANSACTIONS */}
          {subTab === "audit" && (
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs">
              <h3 className="font-serif font-bold text-lg text-[#8B1A1A] mb-3 inline-flex items-center gap-2">
                <History className="w-4 h-4" />
                <span>Immutable Stamp Audit Log ({overview.transactions.length})</span>
              </h3>
              {overview.transactions.length === 0 ? (
                <p className="text-xs text-gray-500 py-8 text-center">
                  No stamp transactions recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 text-gray-500">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Stamp</th>
                        <th className="py-2 pr-3">Action</th>
                        <th className="py-2 pr-3">Delta</th>
                        <th className="py-2">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {overview.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-2 pr-3 font-mono text-gray-500 whitespace-nowrap tabular-nums">
                            {new Date(tx.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2 pr-3 font-mono">{tx.customerId}</td>
                          <td className="py-2 pr-3 font-bold text-[#8B1A1A]">
                            {tx.stampTitle || tx.stampId}
                          </td>
                          <td className="py-2 pr-3 font-mono">{tx.action}</td>
                          <td
                            className={`py-2 pr-3 font-mono font-bold tabular-nums ${
                              tx.quantityDelta >= 0 ? "text-[#2D6A4F]" : "text-red-700"
                            }`}
                          >
                            {tx.quantityDelta >= 0 ? `+${tx.quantityDelta}` : tx.quantityDelta}
                          </td>
                          <td className="py-2 text-gray-600">{tx.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
