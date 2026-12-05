import { createClient } from "@/lib/supabase/client";

export type StorageBucket = "product-images" | "artisan-media" | "avatars";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const BUCKET_SIZE_LIMITS: Record<StorageBucket, number> = {
  "product-images": 5 * 1024 * 1024,
  "artisan-media": 5 * 1024 * 1024,
  avatars: 2 * 1024 * 1024,
};

export function validateImageFile(file: File, bucket: StorageBucket): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return "Only JPG, PNG, WebP, or AVIF images are allowed.";
  }
  const maxBytes = BUCKET_SIZE_LIMITS[bucket];
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `Image size must be under ${mb} MB.`;
  }
  return null;
}

export async function uploadImageToBucket(
  file: File,
  bucket: StorageBucket,
  userId: string,
  prefix = "asset"
): Promise<string> {
  const validationError = validateImageFile(file, bucket);
  if (validationError) {
    throw new Error(validationError);
  }

  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const safePrefix = prefix.toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = `${userId}/${safePrefix}-${uniqueName}`;

  const supabase = createClient();
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
