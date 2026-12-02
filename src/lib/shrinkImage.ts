/*
  Big phone photos (5–12 MB) are slow to upload and slow for the AI to read.
  A syllabus or timetable is still perfectly readable at 2000 pixels, so we
  shrink large JPEG/PNG/WebP photos in the browser first (usually to < 1 MB).
  PDFs, Word files and HEIC photos (most browsers can't decode HEIC) are sent
  unchanged. If anything goes wrong, the original file is used.
*/
const MAX_SIDE = 2000;
const SHRINKABLE = ["image/jpeg", "image/png", "image/webp"];

export async function shrinkImage(file: File): Promise<File> {
  if (!SHRINKABLE.includes(file.type) || file.size < 1_500_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // toBlob uses a callback; wrap it in a Promise so we can await it
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    return file;
  }
}
