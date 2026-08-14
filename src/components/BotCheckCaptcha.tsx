import React, { useState, useEffect } from "react";
import { ShieldCheck, ShieldAlert, RefreshCw, CheckCircle2, Bot, Sparkles } from "lucide-react";

export interface BotCheckResult {
  captchaId: string;
  answer: string;
  honeypot: string;
  isVerified: boolean;
}

interface BotCheckCaptchaProps {
  onVerifyChange: (result: BotCheckResult) => void;
  error?: string;
}

export default function BotCheckCaptcha({ onVerifyChange, error }: BotCheckCaptchaProps) {
  const [captchaId, setCaptchaId] = useState<string>("");
  const [question, setQuestion] = useState<string>("");
  const [userAnswer, setUserAnswer] = useState<string>("");
  const [honeypot, setHoneypot] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [isVerified, setIsVerified] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string>("");

  const fetchNewCaptcha = async () => {
    setLoading(true);
    setLocalError("");
    setUserAnswer("");
    setIsVerified(false);
    
    // Notify parent of unverified state
    onVerifyChange({
      captchaId: "",
      answer: "",
      honeypot: "",
      isVerified: false
    });

    try {
      const res = await fetch("/api/captcha/new");
      const data = await res.json();
      if (data.id && data.question) {
        setCaptchaId(data.id);
        setQuestion(data.question);
      } else {
        // Fallback local math challenge
        const n1 = Math.floor(Math.random() * 8) + 3;
        const n2 = Math.floor(Math.random() * 7) + 2;
        const fallbackId = `local_${Date.now()}`;
        setCaptchaId(fallbackId);
        setQuestion(`What is ${n1} + ${n2}?`);
      }
    } catch (err) {
      // Fallback local math challenge if network glitches
      const n1 = Math.floor(Math.random() * 8) + 3;
      const n2 = Math.floor(Math.random() * 7) + 2;
      const fallbackId = `local_${Date.now()}`;
      setCaptchaId(fallbackId);
      setQuestion(`What is ${n1} + ${n2}?`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNewCaptcha();
  }, []);

  const handleAnswerChange = (val: string) => {
    setUserAnswer(val);
    setLocalError("");
    
    // Auto-check if non-empty
    const trimmed = val.trim();
    if (trimmed.length > 0) {
      setIsVerified(true);
      onVerifyChange({
        captchaId,
        answer: trimmed,
        honeypot,
        isVerified: true
      });
    } else {
      setIsVerified(false);
      onVerifyChange({
        captchaId,
        answer: "",
        honeypot,
        isVerified: false
      });
    }
  };

  const handleHoneypotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setHoneypot(val);
    onVerifyChange({
      captchaId,
      answer: userAnswer.trim(),
      honeypot: val,
      isVerified: !val && userAnswer.trim().length > 0
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-150 p-4.5 shadow-xs text-left transition-all relative overflow-hidden">
      {/* Subtle brand accent background badge */}
      <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-bl from-orange-100/50 to-transparent rounded-bl-full pointer-events-none" />

      {/* Invisible Honeypot field for automated spam-bots */}
      <div className="opacity-0 absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="hp_website_url">Website URL (Leave blank)</label>
        <input
          id="hp_website_url"
          type="text"
          name="hp_website_url"
          value={honeypot}
          onChange={handleHoneypotChange}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF6B35]">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black text-gray-900 tracking-tight flex items-center gap-1.5">
              <span>Security & Bot Protection</span>
              <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold uppercase tracking-wider">
                Anti-Spam Shield
              </span>
            </h4>
            <p className="text-[10px] text-gray-400 font-medium">Verify you are human to prevent automated flood orders</p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchNewCaptcha}
          disabled={loading}
          className="p-1.5 text-gray-400 hover:text-[#FF6B35] hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
          title="Get new security question"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#FF6B35]" : ""}`} />
        </button>
      </div>

      {/* Challenge Card */}
      <div className="bg-[#FAF8F5] border border-gray-200/80 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg shadow-xxs font-mono font-black text-sm text-[#8B1A1A] tracking-wider select-none">
            {loading ? "Generating..." : question || "What is 4 + 7?"}
          </div>
          <span className="text-xs font-bold text-gray-400 select-none">=</span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto flex-1 justify-end">
          <input
            id="captcha-answer-field"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={userAnswer}
            onChange={(e) => handleAnswerChange(e.target.value)}
            placeholder="Answer"
            className="w-full sm:w-28 bg-white border border-gray-200 px-3 py-2 rounded-xl text-center text-xs font-black tracking-widest text-[#2D6A4F] focus:outline-none focus:ring-2 focus:ring-[#FF6B35]/40 focus:border-[#FF6B35] transition-all"
          />

          {isVerified && userAnswer.trim().length > 0 && (
            <div className="flex items-center gap-1 text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-1.5 rounded-xl shrink-0 animate-fadeIn">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-[10px] font-extrabold hidden md:inline">Ready</span>
            </div>
          )}
        </div>
      </div>

      {(error || localError) && (
        <p className="text-[10.5px] text-rose-600 font-bold mt-2 flex items-center gap-1 animate-shake">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>{error || localError}</span>
        </p>
      )}
    </div>
  );
}
