import type { Prisma } from "@/prisma/generated/client";

export const MAX_TRAINING_DOCUMENT_SIZE_BYTES = 50 * 1024 * 1024;
export const MAX_TRAINING_DOCUMENT_SIZE_LABEL = "50 Mo";

const INLINE_MIME_TYPES = new Set([
  "application/pdf",
  "application/json",
  "application/xml",
  "text/plain",
  "text/csv",
]);

const INLINE_MIME_PREFIXES = ["image/"];
const BLOCKED_INLINE_MIME_TYPES = new Set(["image/svg+xml", "text/html"]);

export const sessionSupportDocumentMetadataSelect = {
  id: true,
  session_id: true,
  file_name: true,
  mime_type: true,
  file_size: true,
  uploaded_at: true,
} satisfies Prisma.SessionSupportDocumentSelect;

export const formationAttestationDocumentMetadataSelect = {
  id: true,
  formation_assignee_id: true,
  file_name: true,
  mime_type: true,
  file_size: true,
  uploaded_at: true,
} satisfies Prisma.FormationAttestationDocumentSelect;

export function canPreviewTrainingDocument(mimeType?: string | null) {
  if (!mimeType) {
    return false;
  }

  const normalizedMimeType = mimeType.toLowerCase();

  if (BLOCKED_INLINE_MIME_TYPES.has(normalizedMimeType)) {
    return false;
  }

  if (INLINE_MIME_TYPES.has(normalizedMimeType)) {
    return true;
  }

  return INLINE_MIME_PREFIXES.some((prefix) => normalizedMimeType.startsWith(prefix));
}

export function formatTrainingDocumentSize(bytes?: number | null) {
  if (!bytes || Number.isNaN(bytes)) {
    return "0 o";
  }

  if (bytes < 1024) {
    return `${bytes} o`;
  }

  const units = ["Ko", "Mo", "Go"];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

export function sanitizeDocumentFileName(fileName: string) {
  return fileName.replace(/[\r\n"]/g, "_");
}
