#!/usr/bin/env node
// Brings a newer T3 Code into Offgrid. See README.md in this folder.
//
//   node scripts/upstream/sync.mjs check [revision]   report only, changes nothing
//   node scripts/upstream/sync.mjs merge [revision]   merge into the working tree
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import { CONNECT, KEEP_OURS, PORTED, TELEMETRY } from "./fork.mjs";
import { git, importCommit, listTree, readBlobs } from "./git.mjs";
import { mergeJson, resolveHunks } from "./resolve.mjs";
import { buildSnapshot, loadFormatter } from "./snapshot.mjs";

const here = NodePath.dirname(NodeURL.fileURLToPath(import.meta.url));
const root = NodePath.resolve(here, "../..");
const baseFile = NodePath.join(here, "base.txt");
const upstream = NodePath.resolve(
  process.env.OFFGRID_UPSTREAM ?? NodePath.join(root, "../upstream-t3code"),
);
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs|mts|cts|json|jsonc)$/;

const [command, wanted = "origin/main"] = process.argv.slice(2);
if (command !== "check" && command !== "merge") {
  console.error("usage: sync.mjs check|merge [upstream revision, default: newest]");
  process.exit(2);
}
if (command === "merge" && git(root, ["status", "--porcelain", "-uno"]).trim()) {
  console.error("Commit or stash your changes first; the merge rewrites the working tree.");
  process.exit(2);
}
if (!NodeFS.existsSync(upstream)) {
  console.log(`Cloning T3 Code into ${upstream} (once)…`);
  git(root, ["clone", "--no-checkout", "https://github.com/pingdotgg/t3code.git", upstream]);
}
git(upstream, ["fetch", "--quiet", "origin", "main"]);
const from = NodeFS.readFileSync(baseFile, "utf8").trim();
const to = git(upstream, ["rev-parse", `${wanted}^{commit}`]).trim();
const commits = git(upstream, ["rev-list", "--count", `${from}..${to}`]).trim();
console.log(`T3 Code ${from.slice(0, 8)} → ${to.slice(0, 8)}: ${commits} commits`);
if (from === to) process.exit(0);

const format = await loadFormatter(root);
const [base, theirs] = await Promise.all(
  [from, to].map((revision) => buildSnapshot({ upstream, revision, format })),
);

// A file Offgrid deleted stays deleted, however much upstream keeps editing it.
const ourPaths = new Map(listTree(root, "HEAD").map((entry) => [entry.path, entry]));
const deleted = new Set(base.entries.map((e) => e.path).filter((path) => !ourPaths.has(path)));
const [basePaths, theirPaths] = [base, theirs].map(
  (snapshot) => new Map(snapshot.entries.map((entry) => [entry.path, entry])),
);
const changedUpstream = (path) => basePaths.get(path)?.sha !== theirPaths.get(path)?.sha;
const matches = (patterns, path) => patterns.some((pattern) => pattern.test(path));

const commitSnapshot = (snapshot, message) =>
  importCommit(root, {
    blobs: snapshot.blobs.values(),
    entries: snapshot.entries.filter((entry) => !deleted.has(entry.path)),
    message,
  });
const baseCommit = await commitSnapshot(base, `T3 Code ${from}, as Offgrid`);
const theirCommit = await commitSnapshot(theirs, `T3 Code ${to}, as Offgrid`);

const report = [];
const section = (title, rows, note) => {
  console.log(`${String(rows.length).padStart(5)}  ${title}`);
  if (rows.length === 0) return;
  report.push(`## ${title} (${rows.length})`, note, ...rows.map((row) => `- ${row}`), "");
};

// Telemetry is looked for before merging, in what upstream added.
const wasRemoved = new Set(base.removed.map((entry) => entry.path));
section(
  "new upstream files left out by the REMOVED rules",
  theirs.removed.map((entry) => entry.path).filter((path) => !wasRemoved.has(path)),
  "These never reach Offgrid. Check that nothing useful is in here.",
);
const suspicious = [];
const connect = [];
let diffFile = "";
const diff = git(root, [
  "diff",
  "-U0",
  "--no-renames",
  baseCommit,
  theirCommit,
  "--",
  ".",
  ":!pnpm-lock.yaml",
  ":!**/translations/**",
]);
for (const line of diff.split("\n")) {
  if (line.startsWith("+++ b/")) diffFile = line.slice(6);
  else if (line.startsWith("+") && !line.startsWith("+++")) {
    const kind = Object.keys(TELEMETRY).find((name) => TELEMETRY[name].test(line));
    const added = line.slice(1).trim();
    if (kind) suspicious.push(`${kind}: ${diffFile}: ${added.slice(0, 160)}`);
    if (
      CONNECT.test(added) &&
      !/\.test\.|\/cloud\/|^infra\//.test(diffFile) &&
      !/^(\/\/|\*|\/\*)/.test(added)
    ) {
      connect.push(`${diffFile}: ${added.slice(0, 160)}`);
    }
  }
}
section(
  "added upstream lines that look like telemetry",
  suspicious,
  "These are in files Offgrid keeps. Remove each one that reports anything to anyone.",
);
section(
  "added upstream lines that mention Connect",
  connect,
  "Offgrid does not offer Connect. Put a new entry point behind `hasCloudPublicConfig`; reword docs.",
);

const mergeTree = [
  "-c",
  "merge.renameLimit=100000",
  "-c",
  "merge.conflictStyle=diff3",
  "merge-tree",
  "--write-tree",
  "-z",
  `--merge-base=${baseCommit}`,
  "HEAD",
  theirCommit,
];
let output;
try {
  output = git(root, mergeTree);
} catch (error) {
  if (error.status !== 1) throw error; // 1 means "merged, with conflicts"
  output = error.stdout;
}
const [tree, ...rest] = output.split("\0");
const conflicts = new Map();
for (const row of rest.slice(0, rest.indexOf(""))) {
  const [meta, path] = row.split("\t");
  const [mode, sha, stage] = meta.split(" ");
  conflicts.set(path, { ...conflicts.get(path), [stage]: { mode, sha } });
}

const merged = new Map(listTree(root, tree).map((entry) => [entry.path, entry]));
const updates = new Map();
const todo = [];
const settled = [];
const deletedAgain = [];
for (const [path, ours] of ourPaths) {
  if (matches(KEEP_OURS, path)) updates.set(path, ours);
}
updates.set("pnpm-lock.yaml", theirPaths.get("pnpm-lock.yaml"));

const both = [];
for (const [path, stages] of conflicts) {
  if (updates.has(path)) continue;
  if (stages[2] && stages[3]) {
    both.push(path);
    continue;
  }
  const kept = stages[2] ?? stages[3];
  updates.set(path, stages[1] ? null : kept);
  if (stages[1] && stages[2]) {
    todo.push(`${path}: upstream deleted it, Offgrid had changed it. Deleted here too.`);
  }
}
const texts = new Map();
await readBlobs(
  root,
  both.flatMap((path) => [
    merged.get(path).sha,
    ...(path.endsWith(".json") ? [1, 2, 3] : []).flatMap((n) => conflicts.get(path)[n]?.sha ?? []),
  ]),
  (sha, buffer) => texts.set(sha, buffer),
);
const written = [];
for (const path of both) {
  const { mode, sha } = merged.get(path);
  const buffer = texts.get(sha);
  if (buffer.subarray(0, 8000).includes(0)) {
    todo.push(`${path}: binary file changed on both sides. Offgrid's kept.`);
    updates.set(path, conflicts.get(path)[2]);
    continue;
  }
  if (path.endsWith(".json")) {
    const sides = [1, 2, 3].map((stage) => conflicts.get(path)[stage]);
    const json = mergeJson(...sides.map((side) => JSON.parse(side ? texts.get(side.sha) : "{}")));
    if (json) {
      settled.push(`${path}: by key`);
      written.push({ path, mode, text: await format(path, `${JSON.stringify(json, null, 2)}\n`) });
      continue;
    }
  }
  const result = resolveHunks(buffer.toString("utf8"), { code: CODE.test(path) });
  if (result.resolved > 0) settled.push(`${path}: ${result.resolved}`);
  for (const text of result.deletedAgain) {
    deletedAgain.push(`${path}\n\n${text.replace(/^/gm, "      ")}\n`);
  }
  for (const line of result.left) todo.push(`${path}:${line}`);
  const text = result.left.length === 0 ? await format(path, result.text) : result.text;
  written.push({ path, mode, text });
}
section(
  "conflicts to settle by hand",
  todo,
  "Marked in the files with <<<<<<<. Keep upstream's change and Offgrid's removal.",
);
section(
  "edits inside code Offgrid deleted, dropped",
  deletedAgain,
  "Upstream's new version of a block Offgrid removed. Read these: a real feature hidden in one is lost.",
);
section("files with conflicts settled automatically", settled, "Skim these diffs.");
section(
  "files to port by hand",
  Object.entries(PORTED)
    .filter(([path]) => {
      const [before, after] = [base, theirs].map((snapshot) =>
        [...snapshot.entries, ...snapshot.removed].find((entry) => entry.path === path),
      );
      return before?.sha !== after?.sha;
    })
    .map(([path, targets]) => `${path} → ${targets.join(", ")}`),
  "Offgrid split or rewrote these, so upstream's edit has to be repeated in the new place.",
);
section(
  "upstream edits to documents Offgrid keeps as its own",
  [...theirPaths.keys()].filter(
    (path) => path.endsWith(".md") && matches(KEEP_OURS, path) && changedUpstream(path),
  ),
  "Not merged. Read upstream's version if the topic matters to Offgrid's users.",
);

const gitDir = NodePath.resolve(root, git(root, ["rev-parse", "--git-dir"]).trim());
const reportFile = NodePath.join(gitDir, "offgrid-sync-report.md");
report.unshift(`# T3 Code ${from.slice(0, 8)} → ${to.slice(0, 8)}`, "");
report.push("Upstream's change to any file, with Offgrid's names:");
report.push(`  git diff ${baseCommit.slice(0, 12)} ${theirCommit.slice(0, 12)} -- <path>`);
NodeFS.writeFileSync(reportFile, report.join("\n") + "\n");
console.log(`\nDetails: ${reportFile}`);

const index = NodePath.join(gitDir, "offgrid-sync-index");
const env = { ...process.env, GIT_INDEX_FILE: index };
git(root, ["read-tree", tree], { env });
for (const { path, mode, text } of written) {
  const sha = git(root, ["hash-object", "-w", "--stdin"], { input: text }).trim();
  updates.set(path, { mode, sha });
}
const info = [...updates].map(([path, entry]) =>
  entry ? `${entry.mode} ${entry.sha}\t${path}` : `0 ${"0".repeat(40)}\t${path}`,
);
git(root, ["update-index", "-z", "--index-info"], { env, input: info.join("\0") + "\0" });
const finalTree = git(root, ["write-tree"], { env }).trim();
NodeFS.rmSync(index, { force: true });
if (command === "check") {
  console.log(
    `Trial result, nothing changed on disk: git diff --stat HEAD ${finalTree.slice(0, 12)}`,
  );
  process.exit(0);
}
git(root, ["read-tree", "-m", "-u", "HEAD", finalTree]);
NodeFS.writeFileSync(baseFile, `${to}\n`);
git(root, ["add", "--", baseFile]);
console.log("Merged into the working tree. Next: README.md, step 3.");
