"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeCoverAction, uploadCoverAction } from "@/controllers/write";
import { coverColor } from "@/services/reading/cover";

const width = 400;
const height = 600;

// Crops to 2:3 and shrinks the picture, so a phone photo stays well under the size limit.
async function shrink(file: File): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const drawn = { width: bitmap.width * scale, height: bitmap.height * scale };
  context.drawImage(bitmap, (width - drawn.width) / 2, (height - drawn.height) / 2, drawn.width, drawn.height);
  bitmap.close();
  return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
}

export function CoverEditor({
  novelId,
  slug,
  title,
  coverAt,
}: {
  novelId: number;
  slug: string;
  title: string;
  coverAt: number | null;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();

  async function choose(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Use a JPEG, PNG or WebP image.");
      return;
    }
    try {
      const blob = await shrink(file);
      if (!blob) throw new Error("no canvas");
      if (picked) URL.revokeObjectURL(picked.url);
      setPicked({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setError("That image could not be read.");
    }
  }

  function save() {
    if (!picked) return;
    const formData = new FormData();
    formData.set("id", String(novelId));
    formData.set("cover", new File([picked.blob], "cover.jpg", { type: "image/jpeg" }));
    startTransition(async () => {
      const result = await uploadCoverAction(formData);
      if (result?.error) {
        setError(result.error);
        return;
      }
      URL.revokeObjectURL(picked.url);
      setPicked(null);
      router.refresh();
    });
  }

  function remove() {
    const formData = new FormData();
    formData.set("id", String(novelId));
    startTransition(async () => {
      const result = await removeCoverAction(formData);
      if (result?.error) setError(result.error);
      else router.refresh();
    });
  }

  const shown = picked?.url ?? (coverAt ? `/api/covers/${encodeURIComponent(slug)}?v=${coverAt}` : null);

  return (
    <section className="panel" aria-labelledby="cover">
      <h2 id="cover">Cover image</h2>
      <div className="cover-editor">
        <div className={shown ? "cover-editor-preview has-image" : "cover-editor-preview"} style={{ background: coverColor(slug) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shown ? <img src={shown} alt="Cover preview" /> : title}
        </div>
        <div className="cover-editor-body">
          <p className="hint">
            Readers see this on the library and novel pages. Use a portrait picture; it is cropped to 2:3. JPEG, PNG or WebP.
            {!picked && !coverAt ? " Without one, the library shows a coloured cover with the title." : ""}
          </p>
          <input
            ref={input}
            className="cover-editor-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Choose a cover image"
            onChange={(event) => {
              void choose(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <div className="cover-editor-actions">
            <button className="btn2" type="button" disabled={busy} onClick={() => input.current?.click()}>
              {shown ? "Choose another" : "Choose image"}
            </button>
            {picked ? (
              <>
                <button className="btn" type="button" disabled={busy} onClick={save}>
                  {busy ? "Saving…" : "Save cover"}
                </button>
                <button
                  className="btn2"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    URL.revokeObjectURL(picked.url);
                    setPicked(null);
                  }}
                >
                  Cancel
                </button>
              </>
            ) : coverAt ? (
              <button className="btn2 danger" type="button" disabled={busy} onClick={remove}>
                Remove cover
              </button>
            ) : null}
          </div>
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
