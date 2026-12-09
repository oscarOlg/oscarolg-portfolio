"use client";
import { deletePhotoAction } from "../actions";

export function DeletePhotoButton({ photoId }: { photoId: string }) {
  return (
    <form
      action={deletePhotoAction}
      onSubmit={(e) => {
        if (!confirm("¿Borrar esta foto? También se borra de Cloudinary.")) e.preventDefault();
      }}
      className="flex flex-1"
    >
      <input type="hidden" name="photoId" value={photoId} />
      <button type="submit" aria-label="Borrar foto" className="min-h-11 flex-1 text-sm text-red-700">
        Borrar
      </button>
    </form>
  );
}
