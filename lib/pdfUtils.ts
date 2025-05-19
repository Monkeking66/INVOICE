// src/lib/supabaseStorage.ts

import { supabase } from "@/lib/supabaseClient";

/**
 * Returns a valid signed URL (expires in 1h) for a PDF stored in Supabase.
 * If given a URL that already contains a token, returns it unchanged.
 *
 * @param pdfPath  The storage key (e.g. "pdfs/{userId}/file.pdf") or an existing signed URL
 * @returns        A signed URL string, or null on error
 */
export async function getValidPdfUrl(
  pdfPath: string | null
): Promise<string | null> {
  if (!pdfPath) return null;

  // If it's already a signed URL, return as-is
  if (/^https?:\/\/.*[?&]token=/.test(pdfPath)) {
    return pdfPath;
  }

  // Normalize path: remove leading slashes
  const normalized = pdfPath.replace(/^\/+/, "");

  // Ensure it lives under "pdfs/"
  const bucketPath = normalized.startsWith("pdfs/")
    ? normalized
    : `pdfs/${normalized}`;

  const { data, error } = await supabase.storage
    .from("invoices")
    .createSignedUrl(bucketPath, 3600);

  if (error) {
    console.error("[getValidPdfUrl] failed:", error.message);
    return null;
  }

  return data?.signedUrl ?? null;
}

/**
 * Given either a full Supabase signed URL or a raw storage path,
 * return the correct path string to pass to .remove().
 */
export function extractStoragePath(urlOrPath: string): string {
  // If it's an http URL, pull out everything after the bucket name:
  if (/^https?:\/\//.test(urlOrPath)) {
    try {
      const { pathname } = new URL(urlOrPath);
      // pathname might be "/storage/v1/object/public/invoices/pdfs/.../file.pdf"
      // split on "/invoices/" to get our key:
      const parts = pathname.split('/invoices/');
      return parts[1] || urlOrPath;
    } catch {
      // fallback to treating it as a raw path
    }
  }
  // Otherwise it's already a storage key
  return urlOrPath.replace(/^\/+/, '');
}

/**
 * Builds a consistent storage key for a user’s invoice PDF.
 * Strips any extra slashes and prefixes with "pdfs/{userId}/".
 *
 * @param userId    The authenticated user’s ID
 * @param fileName  The original filename (e.g. "invoice.pdf")
 * @returns         A safe storage path string
 */
export function createPdfStoragePath(
  userId: string,
  fileName: string
): string {
  // Remove leading/trailing slashes
  const safeName = fileName.replace(/^\/+|\/+$/g, "");
  // Optionally prefix with a timestamp to avoid collisions:
  // const timestamp = Date.now();
  // return `pdfs/${userId}/${timestamp}-${safeName}`;
  return `pdfs/${userId}/${safeName}`;
}
