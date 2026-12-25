# Install Offgrid

Offgrid runs coding agents on your computer (or server) and lets you control them from the desktop app, web app, or mobile app. Install Offgrid on the machine where your agents will run first.

## Requirements

You need at least one installed, authenticated coding agent (provider) before starting a thread. You can launch Offgrid first and set up providers from the [Welcome page](./welcome-page.md) or **Settings → Providers**.

## Command line

Install the `offgrid` command to `~/.local/bin`:

```bash
curl -fsSL https://raw.githubusercontent.com/Pacsy1/offgrid/main/scripts/install.sh | sh
```

```powershell
irm https://raw.githubusercontent.com/Pacsy1/offgrid/main/scripts/install.ps1 | iex
```

Set `OFFGRID_CHANNEL=nightly` for nightly builds or `OFFGRID_VERSION=<ver>` to pin a version. To try once without installing, run `npx offgrid@latest` (requires Node.js; always runs the latest stable release).

| Task                                  | Command                                                                      |
| ------------------------------------- | ---------------------------------------------------------------------------- |
| Start the server and open the web app | `offgrid`                                                                    |
| Start the server without a browser    | `offgrid serve`                                                              |
| Use it from your other devices        | `offgrid up` ([details](./remote-access.md))                                 |
| Keep it running in the background     | `offgrid service install` ([details](./background-service.md))               |
| Move to the newest release            | `offgrid update`                                                             |
| Reclaim database space                | `offgrid doctor` ([details](./background-service.md#reclaim-database-space)) |
| Remove it again                       | `offgrid uninstall`                                                          |

Run `offgrid help` or `offgrid --help` for the full reference. To start in a new working
directory, use an explicit path such as `offgrid ./my-project`. A bare directory name
is accepted only if it already exists.

If `offgrid` or `offgrid start` reports an already running server, run the `offgrid pair`
command it names and open the pairing URL to connect to that server. Stop it
before starting a replacement, or use a different `--base-dir` for an
independent server.

Offgrid is not published to npm. The `offgrid` package on npm belongs to someone else, so do
not run `npx offgrid`; install the command with the script above.

### Intel Macs

There is no standalone `offgrid` binary for Intel Macs—use the desktop app, or build a server from source with `vp` ([development runbook](https://github.com/Pacsy1/offgrid/blob/main/docs/operations/00_development.md#first-checkout)):

```bash
git clone https://github.com/Pacsy1/offgrid
cd offgrid && vp i && vp run build:desktop
node apps/server/dist/bin.mjs
```

## Desktop app

Download a release from [GitHub Releases](https://github.com/Pacsy1/offgrid/releases),
or use a package manager:

| Platform           | Install                                                       |
| ------------------ | ------------------------------------------------------------- |
| Windows            | `winget install Offgrid.Offgrid`                              |
| Windows (Scoop)    | `scoop install extras/offgrid`                                |
| macOS              | `brew install --cask offgrid`                                 |
| Debian, Ubuntu     | `sudo apt install ./Offgrid-*.deb`                            |
| Arch Linux         | `yay -S offgrid-bin`                                          |
| Arch Linux nightly | `yay -S offgrid-nightly-bin`                                  |
| Nix                | `nix profile add github:NixOS/nixpkgs/nixos-unstable#offgrid` |

If you haven't added the Extras bucket, run `scoop bucket add extras` before installing with Scoop.

- **Ubuntu and Debian**: Install the `.deb` package. Offgrid asks for your password when it installs an update.
- **Linux AppImage**: Make the file executable and run it directly (`chmod +x ./Offgrid-*.AppImage && ./Offgrid-*.AppImage`). Extracted copies cannot update themselves. If you already extracted the app, point your shortcut to the original AppImage. On Ubuntu or Debian, you can also install the `.deb` and use its launcher.
- **Arch Linux**: Update AUR packages with your AUR helper (`yay -Syu`).
- **NixOS / Home Manager**: Add `pkgs.offgrid` to `environment.systemPackages` or `home.packages` (`offgrid-desktop` launches the app; `offgrid` is included). Update via Nix rather than the in-app updater.

### The `offgrid` command

The desktop app bundles `offgrid` and sets it up on first launch (manage anytime under **Settings → About → offgrid command**). Use **Add to PATH** if needed, then open a new terminal.

- **Open a folder in the running desktop app**: Run `offgrid app` (or `offgrid app ../my-project`) from a terminal, or drag folders from your file manager onto the desktop sidebar.

### Windows Subsystem for Linux

Select a WSL distro in **Settings → Sharing & access** to run agents and projects inside WSL (install provider CLIs inside that distro). Offgrid manages its own server runtime inside WSL automatically. With **WSL only** on, the `offgrid` command installs inside that distro, where it uses the same server and data as the app.

## Mobile app

Offgrid has no app in the App Store or Google Play. Build it from `apps/mobile` (see its
README); the phone connects to a server on another machine. Follow
[remote access](./remote-access.md) to pair it with a pairing URL.

If the app crashes during launch, open Settings → Diagnostics on the next launch
that succeeds. It lists startup crashes from the last 7 days with the error and
component stack that store crash reports leave out. Copy the report and paste it
into a GitHub issue. Error messages can quote values from the app, so read it over
before sharing.

## Providers

Open **Settings → Providers**, select the environment, and enable the providers you use. Installation and sign-in always happen on the **environment's machine**. The mobile app lists each account once for all your environments: tap one, then an environment, to turn it on, sign in, or change its settings and environment variables. **Add provider** adds another account or provider to the environments you choose. If Codex, Claude or Antigravity is missing on an environment, you can install it there as you sign in. The same page updates a provider that is behind, or shows the command to run when Offgrid can't update that installation.

| Provider           | Install and authenticate                                                                                                                | Guide                                     |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| **Codex**          | **Set up** on the Welcome page installs [Codex CLI](https://developers.openai.com/codex/cli) and signs in, or run `codex login`.        | [Codex](./providers-codex.md)             |
| **Claude**         | **Set up** on the Welcome page installs [Claude Code](https://claude.com/product/claude-code) and signs in, or run `claude auth login`. | [Claude](./providers-claude.md)           |
| **Grok Build**     | Enable Grok Build and sign in in Settings, or set `CURSOR_API_KEY`.                                                                     | [Grok Build](./providers-grok.md)         |
| **Antigravity**    | **Set up** on the Welcome page installs Google's CLI (or the managed runtime) and signs in with Google.                                 | [Antigravity](./providers-antigravity.md) |
| **OpenCode**       | Install [OpenCode](https://opencode.ai) and run `opencode auth login`.                                                                  | [OpenCode](./providers-opencode.md)       |
| **Kiro**           | Install [Kiro CLI](https://kiro.dev/docs/cli/) and run `kiro-cli login`.                                                                | [Kiro](./providers-kiro.md)               |
| **Pi**             | Install [Pi](./providers-pi.md) (Node.js 22.19+) and run `pi` → `/login`.                                                               | [Pi](./providers-pi.md)                   |
| **Muse Code**      | Install [Muse Code](https://dev.meta.ai/docs/muse-code) and run `muse login`.                                                           | [Muse Code](./providers-muse.md)          |
| **fx**             | Install [fx](https://fx.sh) and run `fx login`.                                                                                         | [fx](./providers-fx.md)                   |
| **GitHub Copilot** | Install the [Copilot CLI](./providers-copilot.md) (`npm install -g @github/copilot`), then sign in from the Welcome page or Settings.   | [GitHub Copilot](./providers-copilot.md)  |
| **ACP Registry**   | Add other agents in **Settings → Providers → Add provider → Show more**.                                                                | [ACP](./providers-acp.md)                 |

- **Binary path**: If a CLI isn't on the server's `PATH` (common with version managers), set **Binary path** in the provider's settings.
- **Updates**: Click **Update now** on outdated provider cards (supports Homebrew, mise `latest`, npm/pnpm/Yarn/Bun/Volta/Vite+, or the CLI's own updater; update Nix, Chocolatey, or pinned mise installs manually).
- **Multiple instances**: Add extra provider instances for separate accounts, API keys, or custom endpoints (mark secret env vars as sensitive).

### Provider check timeouts

If a working CLI times out during Offgrid's readiness check, increase its probe deadline (in milliseconds) in the server's environment (or systemd override / `service.env`) and restart:

```bash
OFFGRID_CODEX_PROBE_TIMEOUT_MS=60000 OFFGRID_CLAUDE_PROBE_TIMEOUT_MS=60000 offgrid serve
```

For a remote environment, set these on the machine running the Offgrid server.
Keep them in your launcher or service configuration to retain them across
updates, then restart the server. For systemd, add
`Environment=OFFGRID_CODEX_PROBE_TIMEOUT_MS=60000` under `[Service]` in a service
override, reload systemd, and restart the service. Provider instances can also
set their own overrides in Settings → Providers.

Each variable extends that provider's readiness-probe deadlines; a phase whose
default is already longer keeps its default. Providers with several phases can
take longer than one deadline in total. Values must be whole milliseconds no
greater than 2147483647; unset or invalid values keep the defaults.

| Provider            | Environment variable                    |
| ------------------- | --------------------------------------- |
| Codex               | `OFFGRID_CODEX_PROBE_TIMEOUT_MS`        |
| Claude              | `OFFGRID_CLAUDE_PROBE_TIMEOUT_MS`       |
| Cursor              | `OFFGRID_CURSOR_PROBE_TIMEOUT_MS`       |
| Antigravity         | `OFFGRID_ANTIGRAVITY_PROBE_TIMEOUT_MS`  |
| Grok                | `OFFGRID_GROK_PROBE_TIMEOUT_MS`         |
| Kiro                | `OFFGRID_KIRO_PROBE_TIMEOUT_MS`         |
| fx                  | `OFFGRID_FX_PROBE_TIMEOUT_MS`           |
| Pi                  | `OFFGRID_PI_PROBE_TIMEOUT_MS`           |
| Muse Code           | `OFFGRID_MUSE_PROBE_TIMEOUT_MS`         |
| OpenCode            | `OFFGRID_OPENCODE_PROBE_TIMEOUT_MS`     |
| ACP Registry agents | `OFFGRID_ACP_REGISTRY_PROBE_TIMEOUT_MS` |

Longer deadlines also take longer to report a stalled check. These overrides
cover readiness and discovery, including OpenCode server startup. Usage and
config enrichment retain their own shorter limits. Turn execution, package
installation, update checks, and shutdown limits keep their existing behavior.

## Next steps

- [User guide index](./README.md): overview of how Offgrid works.
- [Working with threads](./thread-sidebar.md): start tasks and organize parallel work.
- [Permission modes](./permission-modes.md): control when agents ask before acting.
- [Remote access](./remote-access.md): connect from another device.
- [Updating Offgrid](./updating.md): keep apps, servers, and providers up to date.
