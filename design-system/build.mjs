// Turns the code (tokens.css, components/ds) into the files of the Claude design system.
// Usage: TOOLS=<dir with node_modules> node design-system/build.mjs <outDir>
// TOOLS needs esbuild, tailwindcss, @tailwindcss/cli, lucide-react, @fontsource/poppins, @fontsource/roboto-mono.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import previews from "./components/previews.mjs";

const root = path.resolve(import.meta.dirname, "..");
const tools = path.resolve(process.env.TOOLS ?? root);
const out = path.resolve(process.argv[2] ?? "design-system/dist", "project");
const require = createRequire(path.join(tools, "package.json"));
const write = (file, text) => { fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true }); fs.writeFileSync(path.join(out, file), text); };

// ---- tokens
const css = fs.readFileSync(path.join(root, "src/styles/tokens.css"), "utf8");
const vars = Object.fromEntries([...css.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const pick = (prefix) => Object.entries(vars).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), v]);
const usage = {
  "brand-500": "Logo blue. Progress fills and focus rings.", "brand-600": "Feeds action.", "brand-700": "Feeds link and action-hover.",
  page: "Page background.", card: "Cards, controls, menus.", sunken: "Tab tracks, disabled fields, progress tracks.",
  line: "Card and control borders.", "line-soft": "Dividers inside a card.", "line-strong": "Control border on hover.",
  fg: "Main text on page or card.", "fg-secondary": "Labels and secondary text on page, card or sunken.", "fg-muted": "Metadata on page or card. Not on sunken.",
  action: "Primary button fill.", "action-hover": "Primary button hover.", "action-fg": "Text on action and solid fills.",
  link: "Brand coloured text on page or card.", focus: "Focus ring.",
  "ok-bg": "Success background.", "ok-fg": "Success text on ok-bg or card.", "ok-solid": "Approve button fill, under action-fg.",
  "warn-bg": "Waiting or caution background.", "warn-fg": "Caution text on warn-bg or card.", "warn-solid": "Solid caution fill, under action-fg.",
  "warn-accent": "Amber for dots and bars only. Never text.",
  "bad-bg": "Error background.", "bad-fg": "Error text on bad-bg or card.", "bad-solid": "Reject button fill and invalid borders.",
};
const colors = pick("color-").map(([name, v]) => ({
  name,
  value: v.startsWith("var(") ? `{${v.slice(12, -1)}}` : v,
  usage: usage[name] ?? `${name.startsWith("brand") ? "Brand blue" : "Cool neutral"} step ${name.split("-")[1]}. Palette value; components use semantic tokens.`,
}));
const styles = [["display", 700, "Figures in Stat tiles."], ["title", 700, "Page titles."], ["heading", 600, "Card titles."], ["body", 400, "Default text and tables."], ["label", 600, "Field labels, tabs, small buttons."], ["caption", 400, "Hints, badges, table headings."]]
  .map(([name, fontWeight, u]) => ({ name, fontSize: vars[`text-${name}`], lineHeight: vars[`text-${name}--line-height`], fontWeight, usage: u }));
const faces = [["poppins", "Poppins", 400], ["poppins", "Poppins", 600], ["poppins", "Poppins", 700], ["roboto-mono", "Roboto Mono", 400], ["roboto-mono", "Roboto Mono", 600]];
const fonts = faces.map(([pkg, family, weight]) => {
  const file = `${pkg}-${weight}.woff2`;
  fs.mkdirSync(path.join(out, "fonts"), { recursive: true });
  fs.copyFileSync(path.join(tools, `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff2`), path.join(out, "fonts", file));
  return { family, file: `fonts/${file}`, weight: String(weight), style: "normal" };
});
const list = (rows) => ({ tokens: rows.map(([name, value, u]) => ({ name, value, usage: u })) });
write("tokens.json", JSON.stringify({
  name: "Zekindo LIMS", version: 1,
  color: { themes: [{ id: "light", name: "Light" }], tokens: colors },
  type: {
    fonts,
    families: { sans: '"Poppins", system-ui, sans-serif', mono: '"Roboto Mono", ui-monospace, monospace' },
    groups: [
      { name: "Interface", family: "sans", styles },
      { name: "Data", family: "mono", styles: [{ name: "code", fontSize: "0.8125rem", lineHeight: "1.25rem", fontWeight: 600, sample: "ZK-2612-0042  7.34 pH", usage: "Sample codes, lot numbers, measured values." }] },
    ],
  },
  spacing: list([["space-1", "4px", "Icon to text in badges."], ["space-2", "8px", "Between buttons."], ["space-3", "12px", "Between list items."], ["space-4", "16px", "Between cards. Phone page padding."], ["space-5", "20px", "Card padding."], ["space-6", "24px", "Between page sections."], ["space-8", "32px", "Desktop page padding."], ["space-12", "48px", "Large breathing room."]]),
  radius: list([["radius-control", vars["radius-control"], "Buttons, inputs, alerts, tab tracks."], ["radius-card", vars["radius-card"], "Cards and dialogs."], ["radius-full", "9999px", "Badges, progress, avatars."]]),
  shadow: list([["shadow-raise", vars["shadow-raise"], "Cards."], ["shadow-float", vars["shadow-float"], "Menus and dialogs."]]),
  size: list([["control-sm", "32px", "Buttons in table rows and card headers."], ["control-md", "40px", "Default buttons and inputs."], ["control-lg", "48px", "Primary action on phones."], ["sidebar-width", "256px", "Desktop sidebar."]]),
}, null, 1));

// ---- component bundle
const ds = path.join(root, "src/components/ds");
const names = Object.keys(previews);
const entry = fs.readdirSync(ds).filter((f) => f.endsWith(".tsx")).map((f) => {
  const src = fs.readFileSync(path.join(ds, f), "utf8");
  const def = src.match(/export default function (\w+)/)?.[1];
  const from = JSON.stringify(path.join(ds, f));
  return `export * from ${from};` + (def ? `export { default as ${def} } from ${from};` : "");
}).join("\n") + `\nexport { Inbox as InboxIcon } from "lucide-react";`;
const reactGlobal = { name: "react-global", setup(b) {
  b.onResolve({ filter: /^react$/ }, () => ({ path: "react", namespace: "g" }));
  b.onLoad({ filter: /.*/, namespace: "g" }, () => ({ contents: "module.exports = window.React", loader: "js" }));
} };
const esbuild = require("esbuild");
const result = await esbuild.build({ stdin: { contents: entry, resolveDir: tools, loader: "js" }, bundle: true, format: "iife", globalName: "ZekindoDS", minify: true, jsx: "transform", tsconfigRaw: "{}", nodePaths: [path.join(tools, "node_modules")], plugins: [reactGlobal], write: false, charset: "utf8" });
const header = `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: "ZekindoDS", components: names.map((name) => ({ name })) })} */\n`;
write("components/bundle.js", header + result.outputFiles[0].text + "window.ZekindoDS=ZekindoDS;\n");

// ---- stylesheet: the same Tailwind classes the app compiles, colours and shapes bound to the tokens
const bind = [...colors.map((c) => `--color-${c.name}: var(--${c.name});`), ...["radius-control", "radius-card", "shadow-raise", "shadow-float"].map((n) => `--${n}: var(--${n});`)];
const input = path.join(tools, ".ds-input.css");
fs.writeFileSync(input, `@import "tailwindcss" source(none);
@import "${path.join(root, "src/styles/tokens.css")}";
@theme inline reference { ${bind.join(" ")} }
@theme { --font-sans: "Poppins", system-ui, sans-serif; --font-mono: "Roboto Mono", monospace; }
@source "${ds}";
@source "${path.join(root, "design-system/components/previews.mjs")}";
body { background: var(--page); color: var(--fg); font-family: var(--font-sans); padding: 16px; -webkit-font-smoothing: antialiased; }`);
execFileSync(path.join(tools, "node_modules/.bin/tailwindcss"), ["-i", input, "-o", path.join(out, "components/bundle.css"), "--minify"], { cwd: tools, stdio: "pipe" });
fs.rmSync(input);

// ---- guidelines and previews
for (const [name, c] of Object.entries(previews)) {
  write(`components/${name}/README.md`, `# ${name}\n\n${c.doc}\n\nSource: \`src/components/ds/\`.\n`);
  write(`components/${name}/preview.html`, `<!-- @dsCard group="${c.group}" height=${c.height} -->\n<div id="root"></div>\n<script>\nconst h = React.createElement, DS = window.ZekindoDS; ${c.alias ?? ""}\nfunction Demo() {\n${c.body}\n}\nReactDOM.createRoot(document.getElementById("root")).render(h(Demo));\n</script>\n`);
}
write("components/Cover/preview.html", fs.readFileSync(path.join(root, "design-system/components/Cover.html"), "utf8"));
for (const f of fs.readdirSync(path.join(root, "design-system/docs"))) write(f, fs.readFileSync(path.join(root, "design-system/docs", f), "utf8"));
console.log(`${colors.length} colours, ${styles.length + 1} type styles, ${names.length} components -> ${out}`);
