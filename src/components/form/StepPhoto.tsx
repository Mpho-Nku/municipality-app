"use client";
import { useRef, useState } from "react";
import type { FormState } from "@/types";

interface Props {
  form: FormState;
  setForm: (f: Partial<FormState>) => void;
  onNext: () => void;
  onBack: () => void;
}

const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.82;

async function resizeImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const { width, height } = img;
      const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Canvas toBlob failed"))),
        "image/jpeg",
        JPEG_QUALITY
      );
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function StepPhoto({ form, setForm, onNext, onBack }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  async function handleFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPG, PNG, WebP).");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("File is too large. Maximum 20 MB.");
      return;
    }
    setProcessing(true);
    try {
      const resized = await resizeImage(file);
      const resizedFile = new File([resized], file.name, { type: "image/jpeg" });
      const dataUrl = URL.createObjectURL(resized);
      setPreview(dataUrl);
      setForm({ photoFile: resizedFile, photoUrl: null });
    } catch {
      setError("Could not process the image. Please try another file.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function clear() {
    setPreview(null);
    setForm({ photoFile: null, photoUrl: null });
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Add a photo (optional)</h2>
      <p className="text-gray-500 mb-4">
        A photo helps our team assess the issue faster. Images are compressed before upload. Maximum 20 MB.
      </p>

      {preview ? (
        <div className="mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Preview of uploaded photo" className="w-full max-h-64 object-cover rounded-xl border border-gray-200" />
          <button
            onClick={clear}
            className="mt-2 text-sm text-red-600 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 rounded"
          >
            Remove photo
          </button>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 transition-colors mb-4"
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
          aria-label="Click or drag to upload a photo"
        >
          <span className="text-4xl" aria-hidden="true">📷</span>
          <p className="mt-2 text-gray-600 font-medium">
            {processing ? "Processing…" : "Click or drag a photo here"}
          </p>
          <p className="text-sm text-gray-400 mt-1">JPG, PNG or WebP • Max 20 MB</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Upload photo"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />

      {error && (
        <p role="alert" className="text-red-600 text-sm mb-3">{error}</p>
      )}

      <div className="flex gap-3 mt-4">
        <button onClick={onBack} className="flex-1 py-2.5 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400">
          Back
        </button>
        <button
          onClick={onNext}
          disabled={processing}
          className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {form.photoFile ? "Next" : "Skip & continue"}
        </button>
      </div>
    </div>
  );
}
