/*
  What kind of file is this REALLY? We look at its first bytes (its "magic
  number"), not at the type the browser claims. The claimed type comes from
  the request, so anyone could label any file "application/pdf".

    PDF   starts with  %PDF                     (25 50 44 46)
    PNG   starts with  89 50 4E 47 0D 0A 1A 0A
    JPEG  starts with  FF D8 FF
    WebP  starts with  RIFF, and has WEBP at byte 8
    HEIC  has "ftyp" at byte 4, then a brand like heic / mif1 (iPhone photos)
    DOCX  is a ZIP file (starts with PK 03 04) that contains word/document.xml

  Pure function on raw bytes: no Node or browser APIs, so it's easy to test.
*/

export const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export type DetectedType = "application/pdf" | "image/png" | "image/jpeg" | "image/webp" | "image/heic" | "image/heif" | typeof DOCX_TYPE;

/** Do the bytes at `offset` spell out `expected`? (expected = byte values or a plain text string) */
function hasAt(bytes: Uint8Array, offset: number, expected: number[] | string): boolean {
  const values = typeof expected === "string" ? [...expected].map((char) => char.charCodeAt(0)) : expected;
  if (bytes.length < offset + values.length) return false;
  return values.every((value, i) => bytes[offset + i] === value);
}

/** Does `text` appear anywhere in the first `limit` bytes? */
function contains(bytes: Uint8Array, text: string, limit = bytes.length): boolean {
  const needle = [...text].map((char) => char.charCodeAt(0));
  const end = Math.min(bytes.length, limit) - needle.length;
  for (let i = 0; i <= end; i++) {
    if (bytes[i] === needle[0] && hasAt(bytes, i, needle)) return true;
  }
  return false;
}

// HEIF "brands": the 4 letters after "ftyp" say which kind of HEIF file it is
const HEIC_BRANDS = ["heic", "heix", "hevc", "hevx"];
const HEIF_BRANDS = ["mif1", "msf1", "heim", "heis"];

/** The real type of an upload, or null if it's none of the types we accept. */
export function detectFileType(bytes: Uint8Array): DetectedType | null {
  // The PDF standard allows a little junk before %PDF, so look in the first 1 KB
  if (contains(bytes, "%PDF-", 1024)) return "application/pdf";
  if (hasAt(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (hasAt(bytes, 0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (hasAt(bytes, 0, "RIFF") && hasAt(bytes, 8, "WEBP")) return "image/webp";
  if (hasAt(bytes, 4, "ftyp")) {
    const brand = String.fromCharCode(...bytes.slice(8, 12));
    if (HEIC_BRANDS.includes(brand)) return "image/heic";
    if (HEIF_BRANDS.includes(brand)) return "image/heif";
  }
  // Word files are ZIP archives; other Office files (xlsx, pptx) are too, so also
  // check for the Word part's name, which ZIP stores as plain text
  if (hasAt(bytes, 0, [0x50, 0x4b, 0x03, 0x04]) && contains(bytes, "word/document.xml")) return DOCX_TYPE;
  return null;
}
