# Merging T3 Code into Offgrid

Offgrid is a renamed fork, so a plain `git merge` marks almost every line that both sides touched as
a conflict. This tool rebuilds T3 Code's old and new version the way Offgrid would have them
(renamed, formatted, without the removed parts) and merges those. What is left are real
disagreements. It never touches the network except to fetch T3 Code.

Merge often: T3 Code adds hundreds of commits a day, and a small merge has few conflicts.

1. **Look first.** `node scripts/upstream/sync.mjs check` changes nothing. It says how much is new,
   and lists added lines that look like telemetry or offer Connect. Give a revision to stop
   earlier than the newest commit.
2. **Merge.** Commit your own work, then `node scripts/upstream/sync.mjs merge`. The full report is
   `.git/offgrid-sync-report.md`.
3. **Settle the rest by hand.**
   - Conflicts marked `<<<<<<<`: keep T3 Code's change and Offgrid's removal.
   - _Edits inside code Offgrid deleted_: usually telemetry. Read them, a real feature can hide there.
   - _Lines that look like telemetry_: remove anything that reports to anyone. Delete whole modules
     and add them to `REMOVED` in `fork.mjs`, so they never come back.
   - _Lines that mention Connect_: put new entry points behind `hasCloudPublicConfig`
     ([why](../../docs/internals/06_offgrid-connect.md)).
   - _Files to port_: repeat the edit in the file it moved to.
   - Names T3 Code spells two ways (`t3-code`, `t3_code`) become one name here. New code that relies on
     both, such as a second name for the same tool, needs only one of them.
4. **Rebuild.** `pnpm install --no-frozen-lockfile`, then
   `node scripts/upstream/translations.mjs v1.1.0` with the last release's tag.
5. **Check.** `pnpm run check`, `node scripts/knip-check.ts`, `node scripts/i18n-check.ts`
   and the tests. Compare failures with the last release: some tests only pass on Linux.
6. **Commit** through the normal hook.

`fork.mjs` holds everything that makes Offgrid different: files it removes, moves, splits or keeps
as its own. When a merge shows the same conflict twice, the fix is usually a rule there.
`base.txt` is the T3 Code commit Offgrid contains; `merge` updates it.

T3 Code is cloned once to `../upstream-t3code`. Set `OFFGRID_UPSTREAM` to use another clone.
