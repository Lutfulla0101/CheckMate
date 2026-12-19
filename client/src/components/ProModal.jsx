import React, { useState } from 'react';
import {
  X,
  Crown,
  CheckCircle2,
  Lock,
  Copy,
  Check,
  Upload,
  Sparkles,
  AlertCircle,
  CreditCard,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const RECIPIENT_CARD = '4916 9903 6263 6968';
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ProModal() {
  const {
    proModalState,
    closeProModal,
    isPro,
    proDaysLeft,
    activateProSubscription,
    t,
  } = useApp();

  const [copied, setCopied] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!proModalState?.open) return null;

  const { reason } = proModalState;

  const reasonText =
    reason === 'chess3d'
      ? t.billing.limitChess3d
      : reason === 'puzzles'
      ? t.billing.limitPuzzles
      : reason === 'analysis'
      ? t.billing.limitAnalysis
      : null;

  const handleCopyCard = () => {
    navigator.clipboard?.writeText(RECIPIENT_CARD.replace(/\s+/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setMimeType(file.type || 'image/jpeg');

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setPreviewUrl(result);
      const base64Part = result.includes(',') ? result.split(',')[1] : result;
      setImageBase64(base64Part);
    };
    reader.readAsDataURL(file);
  };

  const handleVerifyWithAI = async () => {
    setError('');
    if (!imageBase64) {
      setError(t.billing.needScreenshot);
      return;
    }

    setVerifying(true);
    try {
      const resp = await fetch(`${API_BASE}/api/verify-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          expectedAmount: 10000,
          cardLast4: '6968',
        }),
      });
      const data = await resp.json();

      if (!resp.ok || !data.verified) {
        setError(data.reason || data.error || 'AI chekni tasdiqlay olmadi.');
      } else {
        setSuccessMsg(t.billing.verifiedSuccess);
        setTimeout(() => {
          setSuccessMsg('');
          setPreviewUrl('');
          setImageBase64('');
          activateProSubscription();
        }, 900);
      }
    } catch {
      setError(
        "Serverga ulanib bo'lmadi. AI tekshiruvi uchun serverni (npm run server) va server/.env dagi AI API kalitini ishga tushiring."
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl bg-[#111822] border border-[#F59E0B]/35 shadow-2xl p-6 relative space-y-4 my-auto">
        <button
          onClick={closeProModal}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/5"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Limit Reached Banner */}
        {reasonText && (
          <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#EF4444] uppercase">
              <Lock className="w-4 h-4 shrink-0" /> {t.billing.limitReachedTitle}
            </div>
            <p className="text-xs text-[#E5E7EB] leading-relaxed">{reasonText}</p>
          </div>
        )}

        {/* PRO Header & Benefits */}
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[11px] font-bold text-[#F59E0B]">
            <Crown className="w-3.5 h-3.5" /> PRO PODPISKA
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xl font-extrabold text-white">{t.billing.proTitle}</h2>
            <span className="text-lg font-extrabold font-mono text-[#F59E0B] shrink-0">
              {t.billing.proPrice}
            </span>
          </div>
          <ul className="space-y-1.5">
            {t.billing.proFeatures.map((feat, idx) => (
              <li key={idx} className="flex items-center gap-2 text-xs text-[#E5E7EB]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        {isPro ? (
          <div className="w-full py-3 rounded-xl bg-[#10B981]/15 border border-[#10B981] text-[#10B981] font-extrabold text-sm text-center">
            ✓ {t.billing.proActive} ({proDaysLeft} kun)
          </div>
        ) : (
          <div className="space-y-3.5 pt-2 border-t border-white/10">
            {/* Step 1: Card Number */}
            <div>
              <div className="text-xs font-bold text-[#9CA3AF] mb-1.5">
                {t.billing.cardTransferTitle}
              </div>
              <div className="p-3 rounded-xl bg-[#0B0F14] border border-[#F59E0B]/30 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CreditCard className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <span className="font-mono text-sm sm:text-base font-extrabold text-white tracking-wider">
                    {RECIPIENT_CARD}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCard}
                  className="px-2.5 py-1.5 rounded-lg bg-[#111822] border border-white/10 hover:border-[#10B981] text-[11px] font-bold text-[#10B981] inline-flex items-center gap-1 shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? t.billing.copied : t.billing.copyCard}
                </button>
              </div>
            </div>

            {/* Step 2: Receipt Screenshot Upload */}
            <div>
              <div className="text-xs font-bold text-[#9CA3AF] mb-1.5">
                {t.billing.uploadTitle}
              </div>
              <label className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[#0B0F14] border border-dashed border-white/20 hover:border-[#10B981] cursor-pointer transition-colors">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Receipt preview"
                    className="max-h-32 rounded-lg object-contain border border-white/10"
                  />
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-[#10B981]" />
                    <span className="text-xs text-[#9CA3AF]">{t.billing.uploadHint}</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {error && (
              <div className="flex items-start gap-2 text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2 text-xs text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/30 rounded-lg px-3 py-2 font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleVerifyWithAI}
              disabled={verifying}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#d97706] hover:opacity-95 disabled:opacity-60 text-[#0B0F14] font-extrabold text-sm flex items-center justify-center gap-2 shadow-goldGlow transition-all"
            >
              <Sparkles className="w-4 h-4" />
              {verifying ? t.billing.verifying : t.billing.verifyBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
