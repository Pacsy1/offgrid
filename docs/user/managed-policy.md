# Managed policy

A managed policy lets an administrator set defaults, lock settings, and restrict capabilities (such as maximum permission mode, allowed providers, or remote access) for every user on a machine. The Offgrid server enforces the policy for all connected clients (desktop, web, and mobile).

## Roll out a policy

1. Author a JSON policy (see [Write a policy](#write-a-policy)). Do **not** include secrets—all local users can read the policy.
2. Validate it: `offgrid policy check policy.json`.
3. Deploy via MDM/GPO or a file to [one supported location](#where-the-policy-goes).
4. Restart Offgrid on the machine (policies load at startup only).
5. Verify with `offgrid policy show`.

## Write a policy

```json
{
  "schemaVersion": 1,
  "organization": "Example Corp",
  "supportUrl": "https://it.example.com/offgrid",
  "settings": {
    "defaultRuntimeMode": { "value": "approval-required", "locked": false },
    "enableAgentBrowserAccess": { "value": false, "locked": true }
  },
  "limits": {
    "maxRuntimeMode": "auto-accept-edits",
    "clients": ["desktop", "local-browser"],
    "telemetry": false
  }
}
```

`schemaVersion` and `organization` are required. Locked controls display your organization name and optional `supportUrl` in Settings.

## Where the policy goes

Use **one** source per machine (having both a native policy and a policy file prevents Offgrid from starting):

| OS      | Native policy                                                                                         | Policy file                                        |
| ------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| macOS   | Configuration profile for `com.offgrid.offgrid`                                                       | `/Library/Application Support/Offgrid/policy.json` |
| Windows | Group Policy template, or a `Policy` JSON value (both under `HKLM\SOFTWARE\Policies\Offgrid\Offgrid`) | `C:\Program Files\Offgrid\policy.json`             |
| Linux   |                                                                                                       | `/etc/offgrid/policy.json`                         |

- **macOS profile**: Generate `macos/offgrid.mobileconfig` with `offgrid policy templates <dir> --policy policy.json` (or `plutil -convert xml1 -o com.offgrid.offgrid.plist policy.json`). Deploy as a single device profile (profiles cannot represent `null`; use a policy file if needed).
- **Windows GPO**: Generate `windows/offgrid.admx` and `windows/en-US/offgrid.adml` with `offgrid policy templates <dir>`, import into `PolicyDefinitions`/Intune under **Computer Configuration → Administrative Templates → Offgrid**, set **Organization**, run `gpupdate /target:computer /force`, and restart Offgrid.
- **Windows registry**: Set `Policy` (`REG_SZ`) to single-line JSON (do not mix with GPO template values).

## Check what the server loaded

Run `offgrid policy show` as the user running Offgrid to inspect the installed policy, fingerprint, and whether the running server has loaded it. After any policy change or removal, restart the desktop app or run `offgrid service restart`. Removing a policy restores the user's own saved settings.

> Note: Offgrid **refuses to start** if a policy is unreadable, invalid, uses unknown keys from a newer version, or conflicts with another policy source. Always validate with `offgrid policy check` and upgrade Offgrid before deploying newer keys.

## Settings

Run `offgrid policy settings` to list every manageable path from `settings.json` and its default.

- `"locked": false` sets a default (users can override).
- `"locked": true` enforces the value across Settings and project overrides.

Locking `linkedEnvironmentsEnabled` to `false` also disables existing links. Offgrid stops reading, waiting on, or interrupting threads through those links and stops checking whether linked machines are reachable. You can still unlink and revoke access. Saved links work again after removing the policy and restarting Offgrid if the links are still valid and linked environments are enabled.

Key constraints:

- Lock `worktreeCleanup` together with `storageCleanup` worktree rules.
- Manage `idleCompaction` (not legacy `compactIdleThreads`).
- Lock `providerInstances.<id>` as a whole, or pin per-driver fields under [`limits.providers.instances`](#providers).

## Limits

```json
{
  "schemaVersion": 1,
  "organization": "Example Corp",
  "limits": {
    "maxRuntimeMode": "auto-accept-edits",
    "clients": ["desktop"],
    "connect": false,
    "webhookTasks": false,
    "browserCookieImport": false,
    "previewTunnel": false,
    "worktreeLayoutCommands": false,
    "telemetry": false,
    "providers": {
      "allowedDrivers": ["claudeAgent", "codex"],
      "instances": {
        "claudeAgent": {
          "locked": true,
          "environment": [{ "name": "CLAUDE_CODE_USE_BEDROCK", "value": "1" }]
        }
      }
    },
    "updates": { "mode": "auto", "feedUrl": "https://updates.example.com/offgrid/" }
  }
}
```

### Permission modes

`maxRuntimeMode` caps all threads (`approval-required`, `auto-accept-edits`, `auto`, or `full-access`). Threads above the cap cannot run until lowered.

When `maxRuntimeMode` is set, users cannot modify provider launch settings (`binaryPath`, `launchArgs`, config home, or env vars)—pin required values (including absolute `binaryPath`s so user `PATH` entries can't shadow them) in `providers.instances`. Leave `acpRegistry` out of `allowedDrivers` if you don't want users adding arbitrary ACP Registry agents.

### Clients and Offgrid Connect

`clients` allows any subset of `desktop`, `local-browser`, and `remote` (keep `desktop` on desktop machines).

- `desktop`: as the desktop app's own server.
- `local-browser`: as a server only browsers on this machine reach, such as `offgrid serve`.
- `remote`: reachable from phones, other computers, and browsers over the network.

`remote` is the line that matters. A server reachable from the network also accepts browsers on
this machine, and the two local kinds differ only in how Offgrid was started. On machines with the
desktop app, keep `desktop` in the list, or the app cannot start.

Without `remote`, the server listens only on a loopback address, creates no pairing links, and
signs out devices that paired earlier. It does not start with a host other than a loopback
address or `localhost`. A [background service](./background-service.md) installed before
`OFFGRID_LAN` existed keeps private-network access, so without `remote` it refuses to start.
Run `offgrid up --no-lan` when its `service.env` sets no `OFFGRID_HOST`, or set
`OFFGRID_HOST=127.0.0.1` in `service.env`, then run `offgrid service restart`. The desktop app starts
with network access and Tailscale Serve off, whatever the user chose. That also turns off
Offgrid Connect. To keep other remote access but turn off Offgrid Connect alone, set `"connect": false`.

When it starts, the server also turns off each Tailscale Serve route, HTTPS or TCP, that forwards
to it, such as one `offgrid pair --tailscale` set up, and leaves other routes alone. It does not start
while such a route stays on, or while Tailscale's answer cannot be read; the error names the
command that turns the route off. A route whose target is a name, such as `localhost` or another
machine on the same port, also stops it, since a name can resolve to this server; change the route
or Offgrid's port. If Tailscale is installed but does not answer, as on a Mac where it was never set up, the
server does not start until Tailscale is set up or removed. It does start when Tailscale is not
installed, not running, or
logged out, since nothing forwards then; a route Tailscale kept returns when Tailscale runs again,
so restart Offgrid after that.

### Other capabilities

- `webhookTasks: false`: scheduled tasks cannot use webhook triggers. Existing webhook tasks stay
  but do not run, and cannot be turned back on. Users can still edit or delete them.
  Workflow webhooks are refused too.
- `browserCookieImport: false`: users cannot import cookies from another browser into Offgrid's
  browser.
- `previewTunnel: false`: other devices cannot load this machine's `localhost` pages themselves.
  Browser tabs stream from it instead, and port forwarding and **Open on this device** are
  unavailable. This wins over the user's
  [Preview tunnel setting](./remote-access.md#browser-on-a-remote-environment).
- `worktreeLayoutCommands: false`: Offgrid does not run the
  [worktree layout commands](./multi-repo-projects.md#lay-the-folder-out-yourself) a project's
  `offgrid.json` declares, whether or not a user approved them. Such a project gets no new worktree
  threads; existing thread folders are restored as plain checkouts and removed without the
  project's `remove` command.
- `telemetry`: accepted so older policy files still load, and has no effect. Offgrid
  [sends no telemetry](./telemetry.md).

### Providers

- `providers.allowedDrivers`: Whitelist of driver IDs (`codex`, `claudeAgent`, `cursor` (Grok Build), `opencode`, `antigravity`, `fx`, `kiro`, `pi`, `muse`, `acpRegistry`).
- `providers.instances`: Sets or locks (`"locked": true`) fields across all instances of a driver (e.g., Bedrock/gateway env vars, `binaryPath`, `launchArgs`). Locking `codex` (or using `maxRuntimeMode`) disables ChatGPT-managed Codex; locking `opencode` disables external `serverUrl`.

### Updates

- `mode`: `"auto"` or `"off"` (when updates are managed externally).
- `feedUrl`: Custom update mirror matching GitHub Release layout (`latest*.yml` and installers at root; `offgrid-*` archives and `SHA256SUMS` under `v<version>/`).
- `allowNightly: false`: Disables the nightly channel.

## What a policy does not cover

- **Provider CLIs**: Restrict underlying CLIs with their own managed settings (e.g., Claude Code managed settings).
- **WSL**: Managed Windows desktop disables its WSL environment; a server started manually inside WSL reads `/etc/offgrid/policy.json` in that distro.
- **Local admins / port forwarding**: Administrators can modify policies or Offgrid binaries, and users can still port-forward loopback sockets with external tools. Use OS/MDM controls for binary integrity and network isolation.
