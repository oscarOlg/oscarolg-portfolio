"use client";
// iPad upload: pick photos → shrink each in the browser → upload straight to Cloudinary with a
// one-time signature from our server → record it in the gallery. Three at a time.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { resizeForUpload } from "@/lib/admin/resize";
import { orderUploadedPhotos, savePhoto, signPhotoUpload } from "../actions";

type Status = "waiting" | "preparing" | "uploading" | "saving" | "done" | "error";
type Item = { key: string; file: File; status: Status; progress: number; error?: string; publicId?: string };

const PARALLEL = 3;
const LABELS: Record<Status, string> = {
  waiting: "En espera",
  preparing: "Preparando",
  uploading: "Subiendo",
  saving: "Guardando",
  done: "Listo",
  error: "Error",
};

/** XMLHttpRequest instead of fetch: it's the only way to get upload progress in the browser. */
function postWithProgress(url: string, body: FormData, onProgress: (pct: number) => void): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText) as { error?: { message?: string } };
        if (xhr.status >= 200 && xhr.status < 300) resolve(json);
        else reject(new Error(json.error?.message ?? `Cloudinary respondió ${xhr.status}`));
      } catch {
        reject(new Error(`Respuesta inesperada (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Sin conexión"));
    xhr.send(body);
  });
}

export function Uploader({ galleryId }: { galleryId: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = items.some((i) => !["done", "error"].includes(i.status));

  // Warn before leaving the page in the middle of an upload.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  const update = (key: string, patch: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  async function uploadOne(item: Item) {
    try {
      update(item.key, { status: "preparing", progress: 0, error: undefined });
      const { blob, width, height } = await resizeForUpload(item.file);
      const signed = await signPhotoUpload(galleryId, item.file.name);
      if (!signed.ok) throw new Error(signed.error);

      update(item.key, { status: "uploading" });
      const body = new FormData();
      for (const [k, v] of Object.entries(signed.fields)) body.append(k, v);
      body.append("file", blob, item.file.name.replace(/\.\w+$/, ".jpg"));
      const res = (await postWithProgress(signed.url, body, (progress) => update(item.key, { progress }))) as {
        public_id: string;
        width?: number;
        height?: number;
      };

      update(item.key, { status: "saving", progress: 100 });
      const saved = await savePhoto(galleryId, {
        publicId: res.public_id,
        width: res.width ?? width,
        height: res.height ?? height,
      });
      if (!saved.ok) throw new Error("No se pudo guardar en la galería");
      item.publicId = res.public_id;
      update(item.key, { status: "done", publicId: res.public_id });
    } catch (error) {
      update(item.key, { status: "error", error: (error as Error).message });
    }
  }

  async function run(queue: Item[]) {
    let next = 0;
    const worker = async () => {
      while (next < queue.length) await uploadOne(queue[next++]!);
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, worker));
    // Uploads finish in random order; put this batch in file-name order (as exported).
    const uploaded = queue.filter((i) => i.publicId).map((i) => i.publicId!);
    if (uploaded.length > 1) await orderUploadedPhotos(galleryId, uploaded);
    router.refresh(); // show the new photos
  }

  function onPick(files: FileList | null) {
    if (!files?.length) return;
    const sorted = Array.from(files).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const added = sorted.map((file, n) => ({
      key: `${Date.now()}-${n}-${file.name}`,
      file,
      status: "waiting" as const,
      progress: 0,
    }));
    setItems((list) => [...list.filter((i) => i.status !== "done"), ...added]);
    if (inputRef.current) inputRef.current.value = "";
    void run(added);
  }

  const done = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "error");

  return (
    <div className="rounded-lg border-2 border-dashed border-neutral-300 bg-white p-4">
      <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg bg-ink px-5 font-medium text-paper">
        Agregar fotos
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => onPick(e.target.files)}
        />
      </label>
      <p className="mt-2 text-center text-xs text-neutral-600">
        Exporta desde Lightroom en JPG (sRGB). Se reducen a 2560 px y se les quita la ubicación antes de subir.
      </p>

      {items.length > 0 && (
        <div className="mt-4" aria-live="polite">
          <p className="mb-2 text-sm font-medium">
            {done} de {items.length} listas
            {failed.length > 0 && ` · ${failed.length} con error`}
          </p>
          <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto text-sm">
            {items.map((i) => (
              <li key={i.key} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate">{i.file.name}</span>
                {i.status === "uploading" ? (
                  <progress value={i.progress} max={100} className="w-24" aria-label={`Subiendo ${i.file.name}`} />
                ) : (
                  <span className={i.status === "error" ? "text-red-700" : "text-neutral-600"} title={i.error}>
                    {i.status === "error" ? i.error : LABELS[i.status]}
                  </span>
                )}
                {i.status === "error" && (
                  <button type="button" onClick={() => void run([i])} className="min-h-9 rounded bg-neutral-100 px-2">
                    Reintentar
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
