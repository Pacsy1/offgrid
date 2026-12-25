// Settles diff3 conflict hunks that have only one sensible answer, and leaves the rest marked.

const TOKEN =
  /(\s*)(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|[A-Za-z0-9_$]+|[^\sA-Za-z0-9_$])/gy;
const MAX_TOKENS = 8000;

const tokenize = (text) => {
  const tokens = [];
  TOKEN.lastIndex = 0;
  for (let match; (match = TOKEN.exec(text));) tokens.push({ space: match[1], text: match[2] });
  return tokens;
};

const lines = (text) =>
  text === ""
    ? []
    : text.split("\n").map((line, i) => ({ space: i === 0 ? "" : "\n", text: line }));

const same = (a, b) => a.length === b.length && a.every((token, i) => token.text === b[i].text);

/** For each base index, the matching index in `side` along a longest common subsequence, or -1. */
function align(base, side) {
  const map = new Int32Array(base.length).fill(-1);
  let start = 0;
  while (start < base.length && start < side.length && base[start].text === side[start].text) {
    map[start] = start++;
  }
  let endB = base.length;
  let endS = side.length;
  while (endB > start && endS > start && base[endB - 1].text === side[endS - 1].text) {
    map[--endB] = --endS;
  }
  const width = endS - start + 1;
  const table = new Uint16Array((endB - start + 1) * width);
  for (let i = endB - start - 1; i >= 0; i--) {
    for (let j = width - 2; j >= 0; j--) {
      table[i * width + j] =
        base[start + i].text === side[start + j].text
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  for (let i = 0, j = 0; i < endB - start && j < width - 1;) {
    if (base[start + i].text === side[start + j].text) map[start + i++] = start + j++;
    else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) i++;
    else j++;
  }
  return map;
}

const IMPORT =
  /^import\s(?:[^;"']*?\sfrom\s+)?["']([^"'\n]+)["'](?:\s+with\s+\{[^}]*\})?;[ \t]*$/gm;

/**
 * Both sides edited the same imports: upstream's list, plus what Offgrid imports from modules it
 * brought in itself. A name nobody uses any more is an unused import, which lint reports.
 */
function mergeImports(base, ours, theirs) {
  const parse = (text) => {
    const found = new Map();
    const rest = text.replace(IMPORT, (statement, module) => {
      found.set(module, [...(found.get(module) ?? []), statement]);
      return "";
    });
    return rest.trim() === "" ? found : null;
  };
  const [b, o, t] = [base, ours, theirs].map(parse);
  if (!b || !o || !t || t.size === 0) return null;
  const mine = [...o].filter(([module]) => !b.has(module) && !t.has(module));
  return [theirs, ...mine.flatMap(([, statements]) => statements)].join("\n");
}

/** If `side` is `base` with whole runs deleted, applies the same deletions to `other`. */
function applyDeletions(base, side, other) {
  const map = align(base, side);
  if (map.filter((index) => index >= 0).length !== side.length) return null;
  const runs = [];
  for (let i = 0; i < base.length; i++) {
    if (map[i] >= 0) continue;
    if (i > 0 && map[i - 1] < 0) runs.at(-1).push(base[i]);
    else runs.push([base[i]]);
  }
  let out = other;
  for (const run of runs) {
    const hits = [];
    for (let i = 0; i + run.length <= out.length && hits.length < 2; i++) {
      if (same(out.slice(i, i + run.length), run)) hits.push(i);
    }
    // Gone from the other side, or there twice: a person has to look.
    if (hits.length !== 1) return null;
    out = [...out.slice(0, hits[0]), ...out.slice(hits[0] + run.length)];
  }
  return out;
}

/**
 * Offgrid deleted this whole region and upstream edited inside it: it stays deleted. What upstream
 * added before or after the region is something new, so it is kept.
 */
function keepDeleted(base, ours, theirs) {
  if (ours.length > 0 || base.length < 2) return null;
  const map = align(base, theirs);
  const kept = map.filter((index) => index >= 0);
  if (map[0] < 0 || map.at(-1) < 0 || kept.length < base.length / 2) return null;
  return [...theirs.slice(0, map[0]), ...theirs.slice(map.at(-1) + 1)];
}

function mergeRegion(base, ours, theirs, onKeptDeleted) {
  if (same(ours, base)) return theirs;
  if (same(theirs, base) || same(ours, theirs)) return ours;
  const merged = applyDeletions(base, ours, theirs) ?? applyDeletions(base, theirs, ours);
  if (merged) return merged;
  const rest = keepDeleted(base, ours, theirs);
  if (rest) onKeptDeleted(theirs);
  return rest;
}

function merge3(base, ours, theirs, onKeptDeleted) {
  if (Math.max(base.length, ours.length, theirs.length) > MAX_TOKENS) return null;
  const toOurs = align(base, ours);
  const toTheirs = align(base, theirs);
  const out = [];
  let [b, o, t] = [0, 0, 0];
  for (let i = 0; i <= base.length; i++) {
    const atEnd = i === base.length;
    if (!atEnd && (toOurs[i] < 0 || toTheirs[i] < 0)) continue;
    const nextOurs = atEnd ? ours.length : toOurs[i];
    const nextTheirs = atEnd ? theirs.length : toTheirs[i];
    const region = mergeRegion(
      base.slice(b, i),
      ours.slice(o, nextOurs),
      theirs.slice(t, nextTheirs),
      onKeptDeleted,
    );
    if (!region) return null;
    out.push(...region);
    if (!atEnd) out.push(theirs[nextTheirs]);
    [b, o, t] = [i + 1, nextOurs + 1, nextTheirs + 1];
  }
  return out;
}

const join = (tokens) => {
  let text = "";
  let afterComment = false;
  for (const token of tokens) {
    // A token that lost its line break would otherwise disappear into the comment before it.
    text += (afterComment && !token.space.includes("\n") ? "\n" : token.space) + token.text;
    afterComment = token.text.startsWith("//");
  }
  return text;
};

/**
 * @param {string} text file with `<<<<<<<`, `|||||||`, `=======`, `>>>>>>>` hunks
 * @param {{code: boolean}} options `code` also merges inside lines; layout is left to the formatter
 */
export function resolveHunks(text, { code }) {
  const input = text.split("\n");
  const out = [];
  let resolved = 0;
  const left = [];
  const deletedAgain = [];
  for (let i = 0; i < input.length; i++) {
    if (!input[i].startsWith("<<<<<<< ")) {
      out.push(input[i]);
      continue;
    }
    const first = i;
    const sides = [[], [], []];
    let side = 0;
    for (i++; !input[i].startsWith(">>>>>>> "); i++) {
      if (input[i].startsWith("||||||| ")) side = 1;
      else if (input[i] === "=======" && side === 1) side = 2;
      else sides[side].push(input[i]);
    }
    const [ours, base, theirs] = sides.map((part) => part.join("\n"));
    let dropped = [];
    const attempt = (split) => {
      dropped = [];
      return merge3(split(base), split(ours), split(theirs), (tokens) =>
        dropped.push(join(tokens).trim()),
      );
    };
    const merged = attempt(lines) ?? (code ? attempt(tokenize) : null);
    const imports = !merged && code ? mergeImports(base, ours, theirs) : null;
    if (imports) {
      resolved++;
      out.push(imports);
    } else if (merged) {
      deletedAgain.push(...dropped);
      resolved++;
      const result = join(merged);
      if (result.trim() !== "") out.push(result.replace(/^\n/, ""));
    } else {
      left.push(out.length + 1);
      out.push(...input.slice(first, i + 1));
    }
  }
  return { text: out.join("\n"), resolved, left, deletedAgain };
}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Merges JSON by key, in upstream's order. Returns null when both sides changed the same value. */
export function mergeJson(base, ours, theirs) {
  const out = {};
  for (const key of new Set([...Object.keys(theirs), ...Object.keys(ours)])) {
    const [b, o, t] = [base?.[key], ours[key], theirs[key]];
    if (equal(o, t) || equal(t, b)) {
      if (o !== undefined) out[key] = o;
    } else if (equal(o, b)) {
      if (t !== undefined) out[key] = t;
    } else if (o === undefined) {
      // Offgrid deleted the key; upstream's later edit does not bring it back.
    } else if (isObject(o) && isObject(t)) {
      const merged = mergeJson(isObject(b) ? b : {}, o, t);
      if (!merged) return null;
      out[key] = merged;
    } else return null;
  }
  return out;
}
