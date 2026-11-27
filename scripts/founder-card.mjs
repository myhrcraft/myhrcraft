// Builds the founder's photocards from the owner-supplied portrait.
//   node scripts/founder-card.mjs
// Outputs:
//   src/assets/photos/founder/emdadul-karim.jpg         portrait on forest green, 4:5, for the About page banner
//   src/assets/photos/founder/emdadul-karim-office.jpg  office portrait, 4:5, for the photocard
//   public/og/emdadul-karim.png                  1200x630 card for link previews (LinkedIn, Facebook, WhatsApp)
// The source photo has a near-black studio background. Lifting its blacks, channel by channel, to the site's
// forest (#0E2219) lets the portrait sit on the dark theme without a visible edge. Never use a source photo that shows
// another company's logo.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createElement as h } from "react";
import { ImageResponse } from "next/og.js";

const root = path.resolve(import.meta.dirname, "..");
const SOURCE = path.join(root, "src/assets/photos/emdadul-karim/3.jpeg");
const PORTRAIT = path.join(root, "src/assets/photos/founder/emdadul-karim.jpg");
const OG = path.join(root, "public/og/emdadul-karim.png");
const OFFICE_SOURCE = path.join(root, "src/assets/photos/emdadul-karim/4.jpeg");
const OFFICE = path.join(root, "src/assets/photos/founder/emdadul-karim-office.jpg");

async function office() {
  // He stands on the right of a square office photo; crop him to 4:5 with room above his head.
  await sharp(OFFICE_SOURCE)
    .extract({ left: 500, top: 120, width: 780, height: 975 })
    .resize(960, 1200)
    .jpeg({ quality: 84, mozjpeg: true, progressive: true })
    .toFile(OFFICE);
}
const FOREST = [14, 34, 25]; // #0E2219, the dark theme's background

async function portrait() {
  const meta = await sharp(SOURCE).metadata();
  const width = meta.width - 4; // the last columns carry a faint light edge
  const headroom = Math.round(meta.height * 0.1);
  const cropHeight = Math.round((width * 5) / 4);
  // The backdrop measures about 7. Per channel, map 7 to the forest value and 255 to 255: out = a*v + b.
  const backdrop = 7;
  const b = FOREST.map((target) => (target - backdrop) / (1 - backdrop / 255));
  const a = b.map((offset) => (255 - offset) / 255);
  // Separate pipelines, because sharp runs its operations in a fixed order, not the order written.
  const trimmed = await sharp(SOURCE).extract({ left: 0, top: 0, width, height: meta.height }).toBuffer();
  const toned = await sharp(trimmed).linear(a, b).toBuffer();
  const extended = await sharp(toned).extend({ top: headroom, background: { r: FOREST[0], g: FOREST[1], b: FOREST[2] } }).toBuffer();
  const lifted = await sharp(extended).extract({ left: 0, top: 0, width, height: cropHeight }).toBuffer();
  const fade = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1200">
      <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.6" stop-color="rgb(${FOREST.join(",")})" stop-opacity="0"/>
        <stop offset="1" stop-color="rgb(${FOREST.join(",")})" stop-opacity="1"/>
      </linearGradient></defs>
      <rect width="100%" height="100%" fill="url(#f)"/>
    </svg>`,
  );
  await mkdir(path.dirname(PORTRAIT), { recursive: true });
  const sized = await sharp(lifted).resize(960, 1200).toBuffer();
  await sharp(sized)
    .composite([{ input: fade }])
    .jpeg({ quality: 84, mozjpeg: true, progressive: true })
    .toFile(PORTRAIT);
}

async function ogCard() {
  const font = (weight) => readFile(path.join(root, `scripts/fonts/schibsted-grotesk-${weight}.ttf`));
  const photo = `data:image/jpeg;base64,${(await readFile(PORTRAIT)).toString("base64")}`;
  // The collar Y from src/components/logo.tsx.
  const collarY = (height) =>
    h(
      "svg",
      { width: (height * 80) / 100, height, viewBox: "0 0 80 100", style: { margin: "0 2px" } },
      h("path", { fill: "#14c76b", d: "M2 0H25L40 37L31 47L12 55Z" }),
      h("path", { fill: "#14c76b", d: "M78 0H55L40 37L49 47L68 55Z" }),
      h("path", { fill: "#eef4f0", d: "M31 50H49L46.5 61H33.5Z" }),
      h("path", { fill: "#eef4f0", d: "M32.5 64H47.5L53 87L40 100L27 87Z" }),
    );
  const stat = (value, label) =>
    h("div", { style: { display: "flex", flexDirection: "column" } },
      h("span", { style: { fontSize: 42, fontWeight: 600, letterSpacing: -1 } }, value),
      h("span", { style: { fontSize: 18, color: "#a3b3aa" } }, label));
  const tree = h(
    "div",
    { style: { width: 1200, height: 630, display: "flex", background: "#0e2219", color: "#eef4f0", fontFamily: "Brand" } },
    h(
      "div",
      { style: { flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 56px 52px 64px" } },
      h(
        "div",
        { style: { display: "flex", flexDirection: "column" } },
        h("div", { style: { display: "flex" } },
          h("div", { style: { fontSize: 19, fontWeight: 600, letterSpacing: 2, color: "#0d1a13", background: "#14c76b", padding: "8px 18px", borderRadius: 999 } }, "FOUNDER & CEO, MYHRCRAFT")),
        h("div", { style: { marginTop: 26, fontSize: 72, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2.5 } }, "Md. Emdadul Karim"),
        h(
          "div",
          { style: { marginTop: 26, fontSize: 26, lineHeight: 1.4, color: "#a3b3aa", maxWidth: 560 } },
          "HR & Organisational Development Consultant. KPI & Competency-Based PMS, Talent Management and Leadership Succession Planning Specialist.",
        ),
      ),
      h(
        "div",
        { style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between", borderTop: "1px solid #24392e", paddingTop: 24 } },
        h("div", { style: { display: "flex", gap: 44 } }, stat("20+", "years in HR"), stat("Dhaka", "Bangladesh")),
        h(
          "div",
          { style: { display: "flex", alignItems: "flex-end", fontSize: 30, fontWeight: 800, letterSpacing: -0.5, lineHeight: 1 } },
          h("span", {}, "M"),
          collarY(21.6),
          h("span", {}, "HRCRAFT"),
        ),
      ),
    ),
    h("img", { src: photo, width: 504, height: 630, style: { width: 504, height: 630, objectFit: "cover" } }),
  );
  const response = new ImageResponse(tree, {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Brand", data: await font(400), weight: 400, style: "normal" },
      { name: "Brand", data: await font(600), weight: 600, style: "normal" },
      { name: "Brand", data: await font(800), weight: 800, style: "normal" },
    ],
  });
  await mkdir(path.dirname(OG), { recursive: true });
  await writeFile(OG, Buffer.from(await response.arrayBuffer()));
}

await portrait();
await office();
await ogCard();
console.log("Wrote", [PORTRAIT, OFFICE, OG].map((file) => path.relative(root, file)).join(", "));
