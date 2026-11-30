import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "progress-photos";
const SIGNED_URL_SECONDS = 60 * 60;

/**
 * `progress_photos.photo_url` guarda el path dentro del bucket. Las filas
 * anteriores a migration_v44 pueden tener la URL pública completa: se acepta
 * ambas y se devuelve siempre el path.
 */
export function photoStoragePath(photoUrl: string): string {
  if (!/^https?:\/\//.test(photoUrl)) return photoUrl;
  try {
    const { pathname } = new URL(photoUrl);
    const marker = `/${BUCKET}/`;
    const idx = pathname.indexOf(marker);
    return idx === -1 ? "" : decodeURIComponent(pathname.slice(idx + marker.length));
  } catch {
    return "";
  }
}

/**
 * Reemplaza `photo_url` por una URL firmada temporal. Usar con el cliente de la
 * sesión (no admin): Storage valida que quien pide sea el dueño o su entrenador.
 * Funciona con el bucket público y con el privado.
 */
export async function withSignedPhotoUrls<T extends { photo_url: string }>(
  supabase: SupabaseClient,
  photos: T[] | null
): Promise<T[]> {
  if (!photos || photos.length === 0) return [];

  const paths = photos.map(p => photoStoragePath(p.photo_url));
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, SIGNED_URL_SECONDS);

  if (error || !data) {
    console.error("[progressPhotos] No se pudieron firmar las URLs:", error?.message);
    return [];
  }
  return photos.flatMap((photo, i) => {
    const signedUrl = data[i]?.signedUrl;
    return signedUrl ? [{ ...photo, photo_url: signedUrl }] : [];
  });
}
