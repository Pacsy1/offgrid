import * as NodeChildProcess from "node:child_process";
import * as NodeCrypto from "node:crypto";

const MAX = 1 << 30;
export const git = (cwd, args, options = {}) =>
  NodeChildProcess.execFileSync("git", args, { cwd, maxBuffer: MAX, encoding: "utf8", ...options });

export const blobSha = (buffer) =>
  NodeCrypto.createHash("sha1").update(`blob ${buffer.length}\0`).update(buffer).digest("hex");

/** @returns {{mode: string, sha: string, path: string}[]} */
export const listTree = (cwd, revision, paths = []) =>
  git(cwd, ["ls-tree", "-r", "-z", revision, "--", ...paths])
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const [meta, path] = line.split("\t");
      const [mode, , sha] = meta.split(" ");
      return { mode, sha, path };
    });

/** Streams blobs in one process; spawning git per file takes minutes on Windows. */
export async function readBlobs(cwd, shas, onBlob) {
  if (shas.length === 0) return;
  const child = NodeChildProcess.spawn("git", ["cat-file", "--batch"], {
    cwd,
    stdio: ["pipe", "pipe", "inherit"],
  });
  child.stdin.end(shas.join("\n") + "\n");
  let chunks = [];
  let size = 0;
  let need = 0;
  let header = null;
  for await (const chunk of child.stdout) {
    chunks.push(chunk);
    size += chunk.length;
    if (size < need) continue;
    let data = Buffer.concat(chunks);
    for (;;) {
      if (!header) {
        const newline = data.indexOf(10);
        if (newline < 0) break;
        const [sha, type, length] = data.toString("utf8", 0, newline).split(" ");
        if (type !== "blob") throw new Error(`${sha}: expected a blob, got ${type}`);
        header = { sha, length: Number(length) };
        data = data.subarray(newline + 1);
      }
      if (data.length < header.length + 1) break;
      await onBlob(header.sha, Buffer.from(data.subarray(0, header.length)));
      data = data.subarray(header.length + 1);
      header = null;
    }
    need = header ? header.length + 1 : 0;
    chunks = [data];
    size = data.length;
  }
}

/** Writes new blobs plus a commit holding exactly `entries`; returns the commit id. */
export async function importCommit(cwd, { blobs, entries, message, parents = [] }) {
  const child = NodeChildProcess.spawn(
    "git",
    ["fast-import", "--quiet", "--force", "--cat-blob-fd=1"],
    {
      cwd,
      stdio: ["pipe", "pipe", "inherit"],
    },
  );
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  const closed = new Promise((resolve, reject) =>
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`fast-import exited with ${code}`)),
    ),
  );
  const write = (data) =>
    child.stdin.write(data) ? null : new Promise((resolve) => child.stdin.once("drain", resolve));
  for (const buffer of blobs) {
    await write(`blob\ndata ${buffer.length}\n`);
    await write(buffer);
    await write("\n");
  }
  const text = Buffer.from(message);
  await write(
    `commit refs/offgrid/import\nmark :1\ncommitter Offgrid <offgrid@localhost> 0 +0000\ndata ${text.length}\n`,
  );
  await write(text);
  await write("\n");
  parents.forEach((parent, i) => write(`${i === 0 ? "from" : "merge"} ${parent}\n`));
  await write("deleteall\n");
  for (const { mode, sha, path } of entries) {
    await write(`M ${mode} ${sha} ${JSON.stringify(path)}\n`);
  }
  await write("\nget-mark :1\ndone\n");
  child.stdin.end();
  await closed;
  git(cwd, ["update-ref", "-d", "refs/offgrid/import"]);
  return output.trim().split("\n").at(-1);
}
