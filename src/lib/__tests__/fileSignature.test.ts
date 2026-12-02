import { describe, expect, it } from "vitest";
import { DOCX_TYPE, detectFileType } from "@/lib/fileSignature";

// Build a byte array from a mix of numbers and text, padded to a realistic size
function bytes(...parts: (number[] | string)[]): Uint8Array {
  const values = parts.flatMap((part) => (typeof part === "string" ? [...part].map((c) => c.charCodeAt(0)) : part));
  return new Uint8Array([...values, ...new Array(64).fill(0)]);
}

describe("detectFileType (magic bytes)", () => {
  it("recognises each accepted type by its first bytes", () => {
    expect(detectFileType(bytes("%PDF-1.7\n"))).toBe("application/pdf");
    expect(detectFileType(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(detectFileType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectFileType(bytes("RIFF", [0, 0, 0, 0], "WEBPVP8 "))).toBe("image/webp");
    expect(detectFileType(bytes([0, 0, 0, 24], "ftypheic"))).toBe("image/heic");
    expect(detectFileType(bytes([0, 0, 0, 24], "ftypmif1"))).toBe("image/heif");
    expect(detectFileType(bytes([0x50, 0x4b, 0x03, 0x04], "....word/document.xml"))).toBe(DOCX_TYPE);
  });

  it("accepts a PDF with a little junk before %PDF (allowed by the standard)", () => {
    expect(detectFileType(bytes("\n\n  %PDF-1.4"))).toBe("application/pdf");
  });

  it("rejects files that only CLAIM to be something", () => {
    expect(detectFileType(bytes("<html><script>alert(1)</script>"))).toBeNull(); // HTML renamed to .pdf
    expect(detectFileType(bytes("MZ", [0x90, 0x00]))).toBeNull(); // a Windows program
    expect(detectFileType(bytes([0x50, 0x4b, 0x03, 0x04], "xl/workbook.xml"))).toBeNull(); // an Excel file (also a ZIP)
    expect(detectFileType(bytes([0, 0, 0, 24], "ftypmp42"))).toBeNull(); // an MP4 video (also "ftyp")
    expect(detectFileType(new Uint8Array([]))).toBeNull();
    expect(detectFileType(new Uint8Array([0x25, 0x50]))).toBeNull(); // too short to be anything
  });
});
