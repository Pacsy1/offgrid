# Running Offgrid in the background

Run Offgrid as a background user service on Linux, macOS, or Windows so your host stays reachable without keeping a terminal open.

## Manage the service

Install the `offgrid` CLI first ([Command line](./install.md#command-line)), then run these commands on the host machine:

| Task                                  | Command                     |
| ------------------------------------- | --------------------------- |
| Set up access from your other devices | `offgrid up`                |
| See how your other devices reach it   | `offgrid status`            |
| Install and start                     | `offgrid service install`   |
| Inspect status and log location       | `offgrid service status`    |
| Move to a newer release               | `offgrid update`            |
| Restart                               | `offgrid service restart`   |
| Stop and remove from startup          | `offgrid service uninstall` |

- Pairing codes are never written to logs; run `offgrid pair` or `offgrid up` on the host to connect a device.
- `offgrid update` asks before restarting (pass `--yes` in scripts). Pin a version with `offgrid update 0.0.42`, switch tracks with `--channel nightly`, or downgrade with `--allow-downgrade`.

## Local network access

A new service answers only on this machine. Other devices reach it through
Offgrid Connect, or directly once you choose the local network in `offgrid up` (or run
`offgrid up --lan`, which sets `OFFGRID_LAN=true` in `service.env`). It then listens on
your local network and Tailscale addresses, so the desktop and mobile apps on
the same network connect directly instead of through Offgrid Connect. It still does
not answer on public addresses. Anyone on the same network can reach the port,
so a pairing code is all that keeps them out. A hosted web app
stays on Offgrid Connect, because browsers block plain HTTP from an HTTPS page.

A service installed before `OFFGRID_LAN` existed keeps listening on the local
network. `offgrid status` says so, and `offgrid up --no-lan` turns it off. Any
`OFFGRID_HOST` value replaces this setting.

## Configure the service environment

Add `KEY=VALUE` entries to `service.env` in your Offgrid home directory (`~/.t3/service.env` by default). Values are literal (quote spaces or `#`; no shell expansion) and survive installs and updates.

```dotenv
OFFGRID_PORT=3773
OFFGRID_HOST=127.0.0.1
```

- `PATH`, `OFFGRID_HOME`, `OFFGRID_BOOT_SERVICE_UNIT`, and `OFFGRID_SERVICE_LAUNCHER_CONTEXT` cannot be overridden here.
- Run `offgrid service restart` after editing (and `chmod 600 ~/.t3/service.env` if it holds secrets).

## Platform support

- **Linux**: Requires systemd user services with lingering enabled so Offgrid starts at boot and survives logout.
- **macOS**: Starts at login, stops at logout. Keep the Mac logged in and awake for unattended access. If agents can't read Desktop/Documents/Downloads, grant Full Disk Access to the `offgrid` path in `~/Library/LaunchAgents/com.offgrid.offgrid.service.plist`.
- **Windows**: Runs windowless via Task Scheduler (`offgrid-<domain>-<user>`) while signed in and auto-restarts on exit. Lock the screen instead of signing out for unattended access.

> Note: Signing out of Offgrid Connect does not stop or uninstall the background service.

## Keep the server responsive under memory pressure (Linux)

On Linux, agents run at lower priority than the server, but heavy memory use can still trigger the OOM killer. Run as your normal user:

```sh
offgrid service protect
```

It previews system changes, asks for confirmation and `sudo`, and optionally protects Tailscale and SSH too. Run `offgrid service restart` for OOM-killer protection to take effect, or `offgrid service protect --undo` to remove it.

When the host is in trouble, the sidebar (or a pill at the bottom of the thread
list on mobile) says so: **Low on memory** (this can happen before
memory runs out), **Almost out of disk space** (where Offgrid keeps its data and
worktrees), or **Machine overloaded** (work waiting for a CPU or for the disk).
A machine that is merely busy shows nothing. With several machines in trouble,
one notice covers them all. On Linux the warning names the agents using the most
memory or CPU, and you can force stop one there to free the machine for the
rest. Their threads also show a warning icon in the thread list.

You can hide the notice until the problem clears, for an hour, or until tomorrow
(on mobile, swipe the pill away to hide it until the problem clears). Hiding
lasts only on that device, and a different problem always shows. A notice hidden
until the problem clears also shows again if the problem comes back later, or if
no device was connected to that machine for a while. The thread warning icons
stay. A machine running an older Offgrid
Code can't tell when a problem clears, so there only the timed choices are
offered and a swipe hides the pill for an hour.

## Troubleshooting

Run `offgrid service status` on the host to see the log path and health checks:

| Status                                 | Fix                                                                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `linger-disabled`                      | Run `sudo loginctl enable-linger "$(id -un)"` (or `ssh -t your-server '...'`), then retry setup as your normal user. Never run Offgrid as root. |
| `linger-unavailable`                   | Check `loginctl show-user "$(id -un)" --property=Linger` and verify `systemd-logind`.                                                           |
| `user-manager-unavailable`             | Run `systemctl --user status` in a login session to verify systemd user support.                                                                |
| `service-disabled` / `service-stopped` | Check the log and `systemctl --user status offgrid.service`, then run `offgrid service install`.                                                |
| `restart-pending`                      | Run `offgrid service restart` to switch to the newly installed version.                                                                         |

```sh
sudo loginctl enable-linger "$(id -un)"
```

Over SSH, allow sudo to prompt:

```sh
ssh -t your-server 'sudo loginctl enable-linger "$(id -un)"'
```

Then retry service setup as your normal user. Run only the `loginctl` command
with sudo; running Offgrid as root creates a separate installation and Connect
identity. Without administrator access, run `offgrid serve` in a terminal and keep
that session open.

| Status problem                          | Next step                                                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `linger-unavailable`                    | Run `loginctl show-user "$(id -un)" --property=Linger` and check that systemd-logind is available.                             |
| `user-manager-unavailable`              | Run `systemctl --user status` in a login session for the service user; check your distribution's systemd user-session support. |
| `service-disabled` or `service-stopped` | Read the log and, on Linux, `systemctl --user status offgrid.service`, then use the repair command printed by Offgrid.         |
| `restart-pending`                       | A newer version is installed but the service still runs the previous one. Run `offgrid service restart`.                       |

On macOS, check **System Settings → General → Login Items** if the service no
longer starts at login. If agent work cannot access Desktop, Documents, or
Downloads, it may need Full Disk Access for the `offgrid` executable listed in
`ProgramArguments` in
`~/Library/LaunchAgents/com.offgrid.offgrid.service.plist`.

For failures after signing in to Offgrid Connect, see
[connection troubleshooting](./offgrid-connect-troubleshooting.md).

## Reclaim database space

Offgrid automatically prunes old internal history while keeping conversations. Older databases that still hold freed space show a **Reclaim** button in **Settings → Maintenance** when at least 1 GiB is reclaimable (pauses the server/agents during repair).

For manually started servers (or CLI use), stop any hand-started server or desktop app and run:

```sh
offgrid doctor          # Interactive repair (auto-stops/restarts a background service)
offgrid doctor --dry-run
offgrid doctor --fix    # Non-interactive recommended repairs
```

- Needs free disk space of ~2× active data size (in `TMPDIR`/`/var/tmp` and beside the database). Large databases can take over an hour.
- `offgrid doctor` optionally offers to remove the legacy pre-0.1.0 `state.sqlite` backup only when all active projects and threads exist in the current database (`--fix` never deletes it automatically).
