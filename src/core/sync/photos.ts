import type { SupabaseClient } from '@supabase/supabase-js';
import { db, newId, type BlobRow, type TikoDB } from '../db';

/**
 * Compresses an image File so its longest side is at most maxLongSide (default 1280px)
 * in WebP format. Falls back to the original file if canvas/ImageBitmap is unavailable.
 */
export async function compressImageToWebp(file: File, maxLongSide = 1280): Promise<Blob> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxLongSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const compressed = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/webp', 0.82);
    });
    return compressed ?? file;
  } catch {
    return file;
  }
}

export async function savePhotoBlob(
  params: { entryId: string; fieldId: string; blob: Blob },
  database: TikoDB = db,
): Promise<BlobRow> {
  const row: BlobRow = {
    id: newId(),
    entry_id: params.entryId,
    field_id: params.fieldId,
    blob: params.blob,
    mime_type: params.blob.type || 'image/webp',
    created_at: new Date().toISOString(),
    uploaded: false,
  };
  await database.blobs.put(row);
  return row;
}

export async function uploadPendingPhotos(
  database: TikoDB,
  supabase: SupabaseClient,
  userId: string,
): Promise<number> {
  const pending = await database.blobs.filter((b) => !b.uploaded).toArray();
  let uploadedCount = 0;

  for (const item of pending) {
    const path = `${userId}/${item.id}.webp`;
    const { error } = await supabase.storage.from('photos').upload(path, item.blob, {
      contentType: item.mime_type,
      upsert: true,
    });
    if (!error) {
      await database.blobs.update(item.id, { uploaded: true });
      uploadedCount += 1;
    }
  }

  return uploadedCount;
}
