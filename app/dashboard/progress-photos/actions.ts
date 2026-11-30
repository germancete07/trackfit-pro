"use server";
import { createClient } from "@/lib/supabase/server";
import { photoStoragePath } from "@/lib/progressPhotos";
import { revalidatePath } from "next/cache";

const PHOTO_TYPES = ["front", "side", "back"];

/** @param storagePath path dentro del bucket progress-photos ("<userId>/<archivo>") */
export async function savePhotoAction(storagePath: string, photoType: string, takenAt: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  if (!storagePath.startsWith(`${user.id}/`) || !PHOTO_TYPES.includes(photoType)) {
    return { error: "Foto inválida" };
  }

  const { data: profile } = await supabase
    .from("profiles").select("trainer_id").eq("id", user.id).single();

  const { error } = await supabase.from("progress_photos").insert({
    student_id: user.id,
    trainer_id: profile?.trainer_id ?? null,
    photo_url: storagePath,
    photo_type: photoType,
    taken_at: takenAt,
  });

  if (error) return { error: "No se pudo guardar la foto. Intentá de nuevo." };
  revalidatePath("/dashboard/progress-photos");
  return { success: true };
}

export async function deletePhotoAction(photoId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  // Delete DB record first — if this fails, nothing is removed from Storage.
  // El path sale de la fila borrada, no de lo que mande el cliente.
  const { data: deleted, error: dbErr } = await supabase
    .from("progress_photos")
    .delete()
    .eq("id", photoId)
    .eq("student_id", user.id)
    .select("photo_url")
    .maybeSingle();

  if (dbErr || !deleted) return { error: "Error al eliminar la foto" };

  const path = photoStoragePath(deleted.photo_url);
  if (path) {
    const { error } = await supabase.storage.from("progress-photos").remove([path]);
    if (error) console.warn("[deletePhotoAction] Storage removal failed:", error.message);
  }

  revalidatePath("/dashboard/progress-photos");
  return { success: true };
}
