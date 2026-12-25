// Rebuilds an upstream commit as Offgrid would have it: renamed, formatted, without what Offgrid
// removed. Runs in memory in a few seconds.
import * as NodeFS from "node:fs";
import * as NodeModule from "node:module";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import { MOVED, REMOVED, RENAMED_IN_CODE, SPLIT_IMPORTS } from "./fork.mjs";
import { blobSha, listTree, readBlobs } from "./git.mjs";
import { renameContent, renamePath, renameText } from "./rename.mjs";

const FORMATTED = /\.(ts|tsx|js|jsx|mjs|cjs|mts|cts|json|jsonc|md|mdx|css|html|yml|yaml)$/;
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs|mts|cts)$/;

/** The formatter and settings this checkout commits with, so wrapped lines match on both sides. */
export async function loadFormatter(root) {
  const vitePlus = NodeFS.realpathSync(NodePath.join(root, "node_modules/vite-plus/package.json"));
  const entry = NodeModule.createRequire(vitePlus).resolve("oxfmt");
  if (!NodeFS.existsSync(entry)) throw new Error("oxfmt is missing; run `pnpm install` first");
  const { format } = await import(NodeURL.pathToFileURL(entry).href);
  const { default: config } = await import(
    NodeURL.pathToFileURL(NodePath.join(root, "vite.config.ts")).href
  );
  const { ignorePatterns, ...options } = config.fmt;
  const ignored = (path) =>
    ignorePatterns.some((pattern) =>
      pattern.includes("/")
        ? NodePath.matchesGlob(path, pattern)
        : path.split("/").some((part) => NodePath.matchesGlob(part, pattern)),
    );
  delete options.overrides;
  return async (path, text) => {
    if (!FORMATTED.test(path) || ignored(path)) return text;
    const result = await format(path, text, options);
    return result.errors.length > 0 ? text : result.code;
  };
}

const movedPath = (path) => {
  for (const [from, to] of MOVED) {
    if (typeof from === "string" ? path === from : from.test(path)) return path.replace(from, to);
  }
  return null;
};

/** Points each imported name at the module that holds it in Offgrid. */
export const splitImports = (text) => {
  let out = text;
  for (const { from, split, to } of SPLIT_IMPORTS) {
    if (!out.includes(`"${from}"`)) continue;
    const statement = new RegExp(`import (type )?\\{([^}]*)\\} from "${from}";`, "g");
    out = out.replace(statement, (_all, type = "", names) => {
      const parts = names
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean);
      const first = parts.filter((name) => split.test(name.replace(/^type /, "")));
      const rest = parts.filter((name) => !first.includes(name));
      return [
        [first, to[0]],
        [rest, to[1]],
      ]
        .filter(([part]) => part.length > 0)
        .map(([part, module]) => `import ${type}{ ${part.join(", ")} } from "${module}";`)
        .join("\n");
    });
    out = out.replaceAll(`"${from}"`, `"${to[1]}"`);
  }
  return out;
};

const renameMoved = (path, buffer) => {
  if (!CODE.test(path)) return buffer;
  const text = buffer.toString("utf8");
  if (!/Telemetry/.test(text)) return buffer;
  let out = splitImports(text);
  for (const [from, to] of RENAMED_IN_CODE) out = out.replaceAll(from, to);
  return out === text ? buffer : Buffer.from(out);
};

/** @returns the renamed files as `entries` + `blobs` (by sha), and the upstream files left out */
export async function buildSnapshot({ upstream, revision, format }) {
  const sources = new Map();
  const removed = [];
  for (const entry of listTree(upstream, revision, ["."])) {
    const renamed = renamePath(entry.path);
    const moved = movedPath(entry.path) ?? movedPath(renamed);
    if (!moved && REMOVED.some((pattern) => pattern.test(renamed))) {
      if (!renamed.startsWith(".repos/")) removed.push({ path: renamed, sha: entry.sha });
      continue;
    }
    const list = sources.get(entry.sha) ?? [];
    list.push({ ...entry, target: moved ?? renamed });
    sources.set(entry.sha, list);
  }
  const jobs = [];
  await readBlobs(upstream, [...sources.keys()], (sha, buffer) => {
    for (const { mode, path, target } of sources.get(sha)) {
      jobs.push(
        (async () => {
          // Windows checkouts cannot hold symlinks, so Offgrid stores their target as a plain file.
          if (mode === "120000") {
            return { mode: "100644", target, out: Buffer.from(renameText(buffer.toString())) };
          }
          let out = renameMoved(target, renameContent(path, buffer));
          if (out !== buffer) out = Buffer.from(await format(target, out.toString("utf8")));
          return { mode, target, out };
        })(),
      );
    }
  });
  const blobs = new Map();
  const entries = (await Promise.all(jobs)).map(({ mode, target, out }) => {
    const sha = blobSha(out);
    blobs.set(sha, out);
    return { mode, sha, path: target };
  });
  return { entries, blobs, removed };
}
