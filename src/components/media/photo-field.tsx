"use client";

import { ChangeEvent, useRef, useState } from "react";
import { PrivateR2Image } from "@/components/media/private-r2-image";
import { useLanguage } from "@/contexts/language-context";
import {
  compressToWebpDetailed,
  formatBytes,
  type WebpPreset,
} from "@/lib/image/webp-compress";

export function PhotoField({
  objectKey,
  pendingFile,
  onPick,
  label,
  pendingLabel,
  uploadLabel,
  changeLabel,
  clearLabel,
  onClear,
  preset = "document",
}: {
  objectKey: string | null | undefined;
  pendingFile: File | null;
  onPick: (file: File | null) => void;
  label: string;
  pendingLabel: string;
  uploadLabel: string;
  changeLabel: string;
  clearLabel?: string;
  onClear?: () => void;
  /** passport = card photos (<60KB); document = scans/receipts (<150KB). */
  preset?: WebpPreset;
}) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [meta, setMeta] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetPreview() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setMeta(null);
    setError(null);
  }

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    resetPreview();
    if (!file) {
      onPick(null);
      return;
    }

    setCompressing(true);
    try {
      const result = await compressToWebpDetailed(file, preset);
      const compressed = new File([result.blob], "photo.webp", {
        type: "image/webp",
        lastModified: Date.now(),
      });
      // Mark so uploadEntityImage can skip a second lossy pass.
      Object.defineProperty(compressed, "__sehryCompressed", {
        value: true,
        enumerable: false,
      });
      setPreview(URL.createObjectURL(result.blob));
      setMeta(
        t.common.photoCompressed
          .replace("{size}", formatBytes(result.bytes))
          .replace("{quality}", String(Math.round(result.quality * 100)))
          .replace("{w}", String(result.width))
          .replace("{h}", String(result.height)),
      );
      onPick(compressed);
    } catch {
      setError(t.common.photoCompressError);
      onPick(null);
      if (inputRef.current) inputRef.current.value = "";
    } finally {
      setCompressing(false);
    }
  }

  function handleClear() {
    resetPreview();
    if (inputRef.current) inputRef.current.value = "";
    onPick(null);
    onClear?.();
  }

  const canClear = Boolean(clearLabel && onClear && (objectKey || pendingFile || preview));

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="overflow-hidden rounded-xl border border-[var(--erp-border)] bg-slate-50">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-36 w-full object-cover" />
        ) : (
          <PrivateR2Image
            objectKey={objectKey}
            alt={label}
            className="h-36 w-full"
            fallback={
              <div className="flex h-36 items-center justify-center px-4 text-center text-sm text-slate-500">
                {pendingLabel}
              </div>
            }
          />
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => void handleChange(event)}
      />
      {compressing ? (
        <p className="text-xs text-slate-500">{t.common.photoCompressing}</p>
      ) : null}
      {meta && !compressing ? (
        <p className="text-xs tabular-nums text-emerald-700">{meta}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={compressing}
          onClick={() => inputRef.current?.click()}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--erp-border)] px-4 text-sm font-medium text-slate-700 disabled:opacity-60"
        >
          {objectKey || pendingFile ? changeLabel : uploadLabel}
        </button>
        {canClear ? (
          <button
            type="button"
            disabled={compressing}
            onClick={handleClear}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--erp-border)] px-4 text-sm font-medium text-slate-700 disabled:opacity-60"
          >
            {clearLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
