import { STORAGE_BUCKETS, supabase } from '../lib/supabase';
import { sanitizeErrorMessage, validateImageFile } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured. Check your .env file.');
}

export async function uploadImage(bucket, file, folder = '') {
  ensureClient();
  const allowSvg = bucket === STORAGE_BUCKETS.BRAND_LOGO;
  const fileError = validateImageFile(file, { allowSvg });
  if (fileError) throw new Error(fileError);

  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const uniqueId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const cleanFolder = folder ? `${folder.replace(/^\/+|\/+$/g, '')}/` : '';
  const path = `${cleanFolder}${uniqueId}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (error) {
    throw new Error(sanitizeErrorMessage(error, 'Failed to upload image to storage.'));
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return {
    path,
    publicUrl: data.publicUrl,
  };
}

export async function deleteImage(bucket, path) {
  ensureClient();
  if (!path) return;
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) {
    throw new Error(sanitizeErrorMessage(error, 'Failed to remove image from storage.'));
  }
}
