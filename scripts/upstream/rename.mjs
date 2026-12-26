// Turns upstream's text and paths into Offgrid's. Pure functions: the same input always gives the
// same output, so both sides of a merge can be rebuilt from an upstream commit alone.

const REPO = "https://github.com/Pacsy1/offgrid";
const RAW = "https://raw.githubusercontent.com/Pacsy1/offgrid";

// Links that have an Offgrid counterpart. Issue and pull request numbers are T3 Code's own.
const LINKS = [
  [/https:\/\/t3\.codes\/(install\.(?:sh|ps1))/g, `${RAW}/main/scripts/$1`],
  [/https:\/\/t3\.codes\/(?:download(?:\?channel=nightly)?|mobile)(?![\w/-])/g, `${REPO}/releases`],
  [/https:\/\/t3\.codes\/docs\/([a-z0-9-]+)/g, `${REPO}/blob/main/docs/user/$1.md`],
  [/https:\/\/t3\.codes(?![\w./-])/g, REPO],
  [/https:\/\/github\.com\/pingdotgg\/t3code(?![\w-])(?!\/(?:pull|issues|commit)\/\d)/g, REPO],
  [/(?<=")\/pingdotgg\/t3code(?=\/blob\/main\/docs\/)/g, "/Pacsy1/offgrid"],
  [/https:\/\/raw\.githubusercontent\.com\/pingdotgg\/t3code(?![\w-])/g, RAW],
];

// Text that must survive verbatim: outside services, user data locations, other products.
const PROTECT = [
  /\bt3\.(?:codes|chat|gg|tools)\b/gi,
  /github\.com[/:][A-Za-z0-9_-]+\/t3code\b/gi,
  /(?:pingdotgg|t3tools)\/t3code\b/gi,
  /t3dotgg/g,
  /[0-9]-t3.[0-9]+/g, // version tags baked into vendored tarballs
  /\bt3-20\d\d\.\d+\.\d+/g, // release tags of pingdotgg/audio.cpp, which the app downloads from
  /\bt3tools\.com\b/g,
  /\bt3coderelay\.com\b/g,
  /\b(?:apps\.apple\.com|play\.google\.com)\/[^\s"'`)<>]*/g,
  /t3[-_ ]?chat/gi, // T3 Chat is a separate product
  /\.t3(?![A-Za-z0-9_-])/g, // the ~/.t3 data folder stays
  /t3-merge-base/g, // git config key stored in users' repos
  /t3code-v2/g, // Electron profile folder holding saved connections
  /T3 Code \((?:Alpha|Dev)\)/g, // legacy Electron profile folders
  /\bd=(["'])[^"'\n]*\1/g, // SVG path data ("t3.5" is a path command)
  /\bd:\s*(["'])[^"'\n]*\1/g,
];

const RULES = [
  [/t3(?:\[[-_ ]+\]\??|_\?)code/gi, "offgrid"], // the name written as a pattern, such as t3[-_ ]?code
  [/T3\s{2,}Code/g, "Offgrid"],
  [/(?<=\\n)t3(?=[A-Z])/g, "offgrid"], // a name right after an escaped line break
  [/\b([Aa]) (?=T3(?:[ -]?[Cc]ode)?(?![A-Za-z0-9_]))/g, "$1n "],
  [/T3_?CODE/g, "OFFGRID"],
  [/T3[ -]?[Cc]ode/g, "Offgrid"],
  [/t3[-_ ]?[Cc]ode/g, "offgrid"],
  [/T3 ?Tools/g, "Offgrid"],
  [/[Tt]3tools/g, "offgrid"],
  [/(?<![A-Za-z0-9])T3_/g, "OFFGRID_"],
  [/(?<![A-Z0-9])T3(?=[A-Z])/g, "Offgrid"],
  [/(?<![A-Za-z0-9])T3(?![A-Za-z0-9])/g, "Offgrid"],
  [/(?<![A-Za-z0-9])t3(?![0-9])/g, "offgrid"],
];

const ENCODED = /[A-Za-z0-9+/=]/;

// True inside base64-like data, where "t3" is a coincidence. Long paths and identifiers are not.
function insideEncodedData(text, index) {
  let start = index;
  let end = index;
  while (start > 0 && ENCODED.test(text[start - 1])) start--;
  while (end < text.length && ENCODED.test(text[end])) end++;
  if (end - start < 64) return false;
  let from = index;
  let to = index;
  while (from > start && text[from - 1] !== "/") from--;
  while (to < end && text[to] !== "/") to++;
  return /[+0-9=]/.test(text.slice(from, to).replace(/^[Tt]3/, ""));
}

export function renameText(text) {
  if (!/[Tt]3/.test(text)) return text;
  const saved = [];
  let out = text;
  for (const [pattern, replacement] of LINKS) out = out.replace(pattern, replacement);
  for (const pattern of PROTECT) {
    out = out.replace(pattern, (match) => `\u0000${saved.push(match) - 1}\u0000`);
  }
  for (const [pattern, replacement] of RULES) {
    out = out.replace(pattern, (...args) => {
      const match = args[0];
      const [index, whole] = args.slice(-2);
      if (insideEncodedData(whole, index)) return match;
      return replacement.replace("$1", args[1]);
    });
  }
  // Undo innermost last: a protected match can itself contain an earlier placeholder.
  return out.replace(/\u0000(\d+)\u0000/g, (_, n) => saved[Number(n)]);
}

const isText = (buffer) => !buffer.subarray(0, 8000).includes(0);

// Folders the original rename left alone. Changing this list would make old and new trees disagree.
const SKIPPED_FOLDERS = new Set(
  "node_modules .git release release-mock dist dist-electron .turbo .output .t3 .expo build .vite coverage .plans".split(
    " ",
  ),
);
const inSkippedFolder = (path) =>
  path
    .split("/")
    .slice(0, -1)
    .some((part) => SKIPPED_FOLDERS.has(part));

const CODE_FILE = /\.(ts|tsx|js|mjs|cjs|mts|cts|astro|vue)$/;
const TAB_ESCAPE = /(?<!\\)((?:\\\\)*)\\t(?=\d)/g; // "\t3m10s" is a tab, not "t3"

/** @param {string} path upstream path @param {Buffer} buffer */
export function renameContent(path, buffer) {
  if (path === "LICENSE" || path.endsWith(".svg") || inSkippedFolder(path)) return buffer;
  if (buffer.length > 8e6 || !isText(buffer)) return buffer;
  const text = buffer.toString("utf8");
  if (!/[Tt]3/.test(text)) return buffer;
  let out;
  if (path.startsWith("patches/")) {
    if (path.includes("@cursor__sdk")) return buffer;
    // Context and removed lines must keep matching the published package.
    out = text
      .split("\n")
      .map((line) => (line.startsWith("+") && !line.startsWith("+++") ? renameText(line) : line))
      .join("\n");
  } else if (/\.(ndjson|json)$/.test(path) || CODE_FILE.test(path)) {
    out = renameText(text.replace(TAB_ESCAPE, "$1\u0001TAB\u0001")).replace(
      /\u0001TAB\u0001/g,
      "\\t",
    );
  } else {
    out = renameText(text);
  }
  // `.t3` as a property (settings.t3) is code; the ~/.t3 folder is not.
  if (CODE_FILE.test(path)) {
    out = out.replace(/(\.\.\.|[A-Za-z0-9_)\]?]\.)t3(?![A-Za-z0-9_.-])(?!\/)/g, "$1offgrid");
  }
  return out === text ? buffer : Buffer.from(out, "utf8");
}

export function renamePath(path) {
  if (path.startsWith("patches/")) return path;
  const parts = path.split("/");
  const stop = parts.slice(0, -1).findIndex((part) => SKIPPED_FOLDERS.has(part));
  return parts.map((part, i) => (stop >= 0 && i >= stop ? part : renameText(part))).join("/");
}
