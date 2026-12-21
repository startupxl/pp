// Run `npm run icons` after using a new icon. Cuts the full Material Symbols font (4 MB) down
// to the icons the app uses, in src/assets. src/iconFont.test.js fails if one is missing.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as fontkit from "fontkit";
import subsetFont from "subset-font";
import { usedIcons } from "./icon-names.mjs";

const client = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(path.join(client, "node_modules/material-symbols/material-symbols-outlined.woff2"));
const font = fontkit.create(source);
const names = usedIcons();

// An icon is drawn by typing its name: the font swaps the letters for the picture. Keep the
// letters, the pictures we use, and only the swaps between those.
const pictures = names.map((name) => {
  const { glyphs } = font.layout(name, ["liga"]);
  const code = glyphs.length === 1 && font.stringsForGlyph(glyphs[0].id).find((s) => s.codePointAt(0) > 0x7f);
  if (!code) throw new Error(`No single picture for "${name}"`);
  return code;
});
const subset = await subsetFont(source, `abcdefghijklmnopqrstuvwxyz0123456789_${pictures.join("")}`, {
  targetFormat: "woff2",
  noLayoutClosure: true,
  variationAxes: { wght: 400, GRAD: 0, opsz: 20 }, // only FILL varies; 20 is the design for small sizes
});
fs.writeFileSync(path.join(client, "src/assets/icons.woff2"), subset);
console.log(`${names.length} icons, ${Math.round(subset.length / 1024)} KB`);
