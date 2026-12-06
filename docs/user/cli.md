# CLI reference (`offgrid`)

The `offgrid` command runs and manages Offgrid servers, background services, remote access, threads, workflows, and diagnostics. Run `offgrid --help` or `offgrid <command> --help` for full flags.

See [Install Offgrid](./install.md#command-line) for installation (`curl -fsSL https://raw.githubusercontent.com/Pacsy1/offgrid/main/scripts/install.sh | sh` or `irm https://raw.githubusercontent.com/Pacsy1/offgrid/main/scripts/install.ps1 | iex`).

## Running and connecting

| Command                            | Description                                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `offgrid [path]` / `offgrid start` | Start a foreground server and open the web app (optionally in a project directory).                                                   |
| `offgrid serve`                    | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                          |
| `offgrid app [path]`               | Open a directory as a project/thread in the running desktop app.                                                                      |
| `offgrid up`                       | Interactive setup for remote access (Offgrid Connect and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `offgrid connect`                  | Manage Offgrid Connect (`offgrid connect`, `--for <email>`, `request`, `status`, `login`, `logout`, `link`, `unlink`).                |
| `offgrid status`                   | Show how other devices can reach this host (`--json`).                                                                                |
| `offgrid pair`                     | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                         |

## Background service and updates

| Command                                 | Description                                                                                                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `offgrid service`                       | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `offgrid update [version]`              | Update `offgrid` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                               |
| `offgrid install` / `offgrid uninstall` | Install or remove the `offgrid` launcher and background service (keeps `~/.t3/userdata`).                                                           |

## Threads, projects, and workflows

| Command            | Description                                                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `offgrid thread`   | Script threads on the host (`start`, `send`, `show`, `list`; supports `--wait`, `--json`, `--worktree`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-offgrid-thread). |
| `offgrid project`  | Manage projects on the host (e.g. `offgrid project add <path> --track <folder>`).                                                                                                                                  |
| `offgrid workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                             |

## Environments, auth, themes, and policy

| Command               | Description                                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `offgrid environment` | Name this environment on every device (`offgrid environment name "Big Box"`, `--reset`), or link peer environments (`link <addr> --pairing-code <code> --access <mode>`, `--from <file>`). |
| `offgrid auth`        | Manage pairing codes, sessions, and Offgrid Connect device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`).                                |
| `offgrid theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                                                        |
| `offgrid policy`      | Validate, inspect, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`).                                                  |

## Diagnostics and maintenance

| Command                 | Description                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `offgrid doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`).                                     |
| `offgrid browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser. |
| `offgrid triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the Offgrid triage playbook.             |
