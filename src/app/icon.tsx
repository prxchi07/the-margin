import { ImageResponse } from "next/og";

/*
  The app icon, drawn in code and turned into PNG images by Next.js
  (served at /icon/192 and /icon/512). A cream page with the red margin line,
  a ruled line and a serif "M". Fixed colours are fine here: an icon is a
  picture, it doesn't follow the theme.
*/

export function generateImageMetadata() {
  return [
    { id: "192", size: { width: 192, height: 192 }, contentType: "image/png" },
    { id: "512", size: { width: 512, height: 512 }, contentType: "image/png" },
  ];
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const size = Number(await id);
  const unit = size / 192; // draw everything relative to the size
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fbf8f0", position: "relative" }}>
        {/* red margin line */}
        <div style={{ position: "absolute", left: 44 * unit, top: 0, bottom: 0, width: 4 * unit, background: "#e6a3a3" }} />
        {/* one blue ruled line */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 150 * unit, height: 3 * unit, background: "#cddbee" }} />
        <div
          style={{
            position: "absolute",
            left: 56 * unit,
            top: 18 * unit,
            fontSize: 140 * unit,
            fontFamily: "serif",
            color: "#2b2a27",
            lineHeight: 1,
          }}
        >
          M
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
