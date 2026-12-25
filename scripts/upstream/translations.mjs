#!/usr/bin/env node
// Regenerates the translation catalogs after a merge: node scripts/upstream/translations.mjs [revision…]
// Catalog keys hash the English text, so the rename to Offgrid re-keys strings and `gt generate`
// restarts them in English. This finds each translation again by its English text: in HEAD, then
// in T3 Code's catalogs at the merged revision, then in each revision given (the last release).
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import * as NodeUtil from "node:util";
import { git } from "./git.mjs";
import { renameText } from "./rename.mjs";

const root = NodePath.resolve(NodePath.dirname(NodeURL.fileURLToPath(import.meta.url)), "../..");
const apps = ["web", "mobile", "desktop"];
const run = NodeUtil.promisify(NodeChildProcess.execFile);
const upstream = NodePath.resolve(
  process.env.OFFGRID_UPSTREAM ?? NodePath.join(root, "../upstream-t3code"),
);
const merged = NodeFS.readFileSync(new URL("base.txt", import.meta.url), "utf8").trim();
const read = (path) => JSON.parse(NodeFS.readFileSync(path, "utf8"));
const show = (cwd, revision, path) => {
  try {
    return git(cwd, ["show", `${revision}:${path}`], { stdio: "pipe" });
  } catch {
    return "{}";
  }
};
const sources = [
  (path) => JSON.parse(show(root, "HEAD", path)),
  (path) => JSON.parse(renameText(show(upstream, merged, path))),
  ...process.argv.slice(2).map((revision) => (path) => JSON.parse(show(root, revision, path))),
];

/** Keeps the committed key order, so a merge shows only real changes; new keys follow their neighbour. */
export function orderKeys(committed, generated) {
  const present = new Set(generated);
  const order = committed.filter((key) => present.has(key));
  const known = new Set(order);
  const followers = new Map();
  let anchor = null;
  for (const key of generated) {
    if (known.has(key)) anchor = key;
    else followers.set(anchor, [...(followers.get(anchor) ?? []), key]);
  }
  return [
    ...(followers.get(null) ?? []),
    ...order.flatMap((key) => [key, ...(followers.get(key) ?? [])]),
  ];
}

/** Maps English text to its translation, leaving out text that is translated two ways. */
export function translationsByText(english, translated) {
  const found = new Map();
  for (const [key, text] of Object.entries(english)) {
    const translation = translated[key];
    const source = JSON.stringify(text);
    if (translation === undefined || JSON.stringify(translation) === source) continue;
    const known = found.get(source);
    if (known === undefined) found.set(source, translation);
    else if (JSON.stringify(known) !== JSON.stringify(translation)) found.set(source, null);
  }
  return found;
}

async function carry(app) {
  const cwd = NodePath.join(root, "apps", app);
  const directory = `apps/${app}/src/i18n/translations`;
  await run(process.execPath, ["node_modules/gt/bin/main.js", "generate"], {
    cwd,
    maxBuffer: 1 << 28,
  });
  const english = read(NodePath.join(root, directory, "en.json"));
  const oldEnglish = sources.map((read) => read(`${directory}/en.json`));
  const order = orderKeys(Object.keys(oldEnglish[0]), Object.keys(english));
  const write = (name, catalog) =>
    NodeFS.writeFileSync(
      NodePath.join(root, directory, name),
      `${JSON.stringify(Object.fromEntries(order.map((key) => [key, catalog[key]])), null, 2)}\n`,
    );
  const untranslated = new Set();
  for (const name of NodeFS.readdirSync(NodePath.join(root, directory))) {
    if (name === "en.json" || !name.endsWith(".json")) continue;
    const old = sources.map((read) => read(`${directory}/${name}`));
    const byText = old.map((catalog, index) => translationsByText(oldEnglish[index], catalog));
    const catalog = {};
    for (const key of order) {
      const text = JSON.stringify(english[key]);
      const same = old.find((c) => c[key] !== undefined && JSON.stringify(c[key]) !== text);
      catalog[key] =
        same?.[key] ?? byText.map((map) => map.get(text)).find(Boolean) ?? english[key];
      if (JSON.stringify(catalog[key]) === text) untranslated.add(key);
    }
    write(name, catalog);
  }
  write("en.json", english);
  return `${app}: ${order.length} strings, ${untranslated.size} English in at least one language`;
}

if (process.argv[1] === NodeURL.fileURLToPath(import.meta.url)) {
  const results = await Promise.all(apps.map(carry));
  await run(
    process.execPath,
    [
      "node_modules/vite-plus/bin/vp",
      "fmt",
      ...apps.map((app) => `apps/${app}/src/i18n/translations`),
    ],
    { cwd: root },
  );
  console.log(results.join("\n"));
}
