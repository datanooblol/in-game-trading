"use client";

import { useEffect, useRef, useState } from "react";

interface ImageUploadProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function ImageUpload({ value, onChange }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.items ?? [])
        .find((item) => item.type.startsWith("image/"))
        ?.getAsFile();
      if (file) onChange(await fileToDataUrl(file));
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [onChange]);

  const handleFile = async (file: File | null | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    onChange(await fileToDataUrl(file));
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    await handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-slate-700">Image</label>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !value && inputRef.current?.click()}
        className={`relative rounded-lg border-2 border-dashed transition-colors flex items-center justify-center overflow-hidden
          ${value ? "border-slate-200 cursor-default" : "cursor-pointer hover:border-sky-400 hover:bg-sky-50"}
          ${dragging ? "border-sky-500 bg-sky-50" : "border-slate-300"}
          ${value ? "h-36" : "h-28"}`}
      >
        {value ? (
          <>
            <img src={value} alt="item" className="h-full w-full object-contain" />
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onChange(null); }}
              className="absolute top-1.5 right-1.5 bg-white rounded-full p-1 shadow text-slate-400 hover:text-red-500 transition-colors"
              aria-label="Remove image"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
              className="absolute bottom-1.5 right-1.5 bg-white rounded-full px-2 py-1 shadow text-xs text-slate-500 hover:text-sky-600 transition-colors"
            >
              Change
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1 text-slate-400 pointer-events-none select-none">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-xs text-center leading-tight">
              Paste <kbd className="font-mono bg-slate-100 px-1 rounded">Ctrl+V</kbd>, drag & drop,<br />or click to upload
            </span>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
