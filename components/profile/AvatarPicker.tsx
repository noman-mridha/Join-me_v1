"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { uploadAvatar, type FormState } from "@/lib/actions/profile";
import { AVATAR_SIZE } from "@/lib/constants";

/** Shrinks the photo to at most 512px in the browser, then uploads it. */
async function resize(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, AVATAR_SIZE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("resize failed"))), "image/jpeg", 0.85),
  );
}

export function AvatarPicker() {
  const [state, action] = useActionState(uploadAvatar, {} as FormState);
  const [pending, startTransition] = useTransition();
  const [localError, setLocalError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setLocalError(undefined);
    try {
      const blob = await resize(file);
      const fd = new FormData();
      fd.append("avatar", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
      startTransition(() => action(fd));
    } catch {
      setLocalError("We couldn't read that photo. Try a different one.");
    }
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <label className="inline-flex min-h-11 cursor-pointer items-center rounded-card border border-line bg-surface px-4 font-medium">
        {pending ? "Uploading…" : "Change photo"}
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={pending}
          onChange={(e) => void onPick(e.target.files?.[0])}
        />
      </label>
      {(localError ?? state.error) && (
        <p role="alert" className="mt-1 text-sm text-red-700 dark:text-red-300">
          {localError ?? state.error}
        </p>
      )}
    </div>
  );
}
