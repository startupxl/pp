import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as fontkit from "fontkit";

const client = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// Icons saved inside older documents, which the source may no longer mention.
const STORED =
  "account_balance account_balance_wallet account_circle account_tree assignment attachment auto_awesome auto_stories balance bar_chart bolt campaign cancel chat_bubble check_circle checklist close content_copy contextual_token delete_sweep diamond diversity_3 download explore favorite flag folder_open forum grid_view group groups home hub lightbulb low_priority mail map menu_book military_tech monitoring neurology palette payments person_search picture_as_pdf play_arrow priority_high psychology radio_button_unchecked report_problem rocket_launch security settings_input_component settings_suggest shield star_rate stop sync touch_app track_changes travel_explore trending_down trending_up verified video_library widgets workspaces".split(" ");

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) return ["node_modules", "test", "fixtures", "data"].includes(f.name) ? [] : files(p);
    return /\.jsx?$/.test(f.name) && !/\.test\./.test(f.name) ? [p] : [];
  });
}

let full = null;
/** Does the full font have a picture for this name? Asked of the font, because the package's list of names leaves out renamed icons such as auto_awesome. */
function isIcon(name) {
  full ||= fontkit.create(fs.readFileSync(path.join(client, "node_modules/material-symbols/material-symbols-outlined.woff2")));
  return name.length > 1 && full.layout(name, ["liga"]).glyphs.length === 1;
}

/** Every Material Symbols name the app could show: any quoted word in the source that is one. */
export function usedIcons() {
  const words = [...files(path.join(client, "src")), ...files(path.join(client, "../server"))].flatMap((f) => fs.readFileSync(f, "utf8").match(/(?<=["'`>])[a-z0-9_]+(?=["'`<])/g) || []);
  return [...new Set([...STORED, ...words])].filter(isIcon).sort();
}
