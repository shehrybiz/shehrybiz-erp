"use client";

import { useLanguage } from "@/contexts/language-context";
import { whatsAppUrl } from "./calc";

export function WhatsAppDigestModal({
  open,
  text,
  onClose,
  onCopied,
}: {
  open: boolean;
  text: string;
  onClose: () => void;
  onCopied: () => void;
}) {
  const { t } = useLanguage();
  if (!open) return null;

  const phone = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP ?? "";
  const href = whatsAppUrl(text, phone);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      onCopied();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/15 bg-[#0F2136] shadow-2xl">
        <div className="flex items-center justify-between bg-gradient-to-r from-[#059669] to-[#10B981] px-5 py-4 text-white">
          <span className="text-sm font-bold">{t.dashboard.whatsappDigest}</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 hover:bg-white/20"
            aria-label={t.dashboard.digestClose}
          >
            ✕
          </button>
        </div>
        <div className="space-y-4 p-5">
          <pre className="whitespace-pre-wrap rounded-xl border border-slate-200/10 bg-[#0A1624] p-4 font-sans text-xs leading-relaxed text-slate-200">
            {text}
          </pre>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => void copy()}
              className="rounded-xl border border-slate-200/15 bg-[#162D47] px-4 py-2 text-xs font-semibold text-slate-200"
            >
              {t.dashboard.digestCopy}
            </button>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#10B981] px-4 py-2 text-xs font-bold text-white"
            >
              {t.dashboard.digestOpen}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
