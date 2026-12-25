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

## Use the desktop app on the same computer

Only one server can use an Offgrid home at a time. If the service is already running when you open the desktop app, choose **Turn off and open**. This turns off **Settings → Environments → Local environment** and leaves the service running.

If your projects don't appear, run `offgrid pair` and add the link in **Settings → Environments**. To go back to the app's own server, run `offgrid service uninstall`, then turn **Local environment** back on.

## Local network access

To pair devices over your LAN or tailnet, run `offgrid up --lan` (sets `OFFGRID_LAN=true` in `service.env`), or `offgrid up --no-lan` to stop. `OFFGRID_HOST` overrides `OFFGRID_LAN`.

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
- **macOS**: Starts at login, stops at logout. Keep the Mac logged in and awake for unattended access. If agents can't read Desktop/Documents/Downloads, grant Full Disk Access to the `offgrid` path in `~/Library/LaunchAgents/com.offgrid.offgrid.service.plist`. That path stays the same across updates, so the grant carries over; a service installed by an older version moves to it on its next update and needs the grant once more.
- **Windows**: Runs windowless via Task Scheduler (`offgrid-<domain>-<user>`) while signed in and auto-restarts on exit. Lock the screen instead of signing out for unattended access.

## Keep the server responsive under memory pressure (Linux)

On Linux, agents run at lower priority than the server, but heavy memory use can still trigger the OOM killer. Run as your normal user:

```sh
offgrid service protect
```

It previews system changes, asks for confirmation and `sudo`, and optionally protects Tailscale and SSH too. Run `offgrid service restart` for OOM-killer protection to take effect, or `offgrid service protect --undo` to remove it.

When the host is in trouble, the sidebar (or a pill at the bottom of the thread
list on mobile) says so: **Low on memory** (this can happen before
memory runs out), **Almost out of disk space** (where Offgrid keeps its data and
worktrees), **Machine overloaded** (work waiting for a CPU), or **Disk I/O waits**
(some tasks are waiting for disk reads or writes).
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

## Reclaim database space

Offgrid automatically prunes old internal history while keeping conversations. To keep large databases small, turn on **Settings → Labs → Delete old tool calls** on each machine. Once its database passes 1 GiB, Offgrid then permanently deletes tool calls, their output and reasoning that nobody has needed for a while:

- **Subagents:** after 2 days without activity. The parent thread keeps the prompt and the answer.
- **Other threads:** after 30 days without activity.
- **Compacted threads:** 2 days after a compaction, long tool input and output from before it goes. The calls stay with the start and end of a long input, and commands keep the last 2,000 characters of their output.

Messages, answers, plans, failed steps, checkpoints, rendered pages, side chats and anything a live fork still shows stay. Turning it off stops the deletion but does not bring anything back. The provider's own session files are separate and are not changed.

With or without it, very long tool input and output is shortened when it is saved.

Offgrid returns freed space to the disk in the background while you keep working. With 1 GiB or more to return, that takes minutes to a few hours. To get it back at once, use **Reclaim** in **Settings → Maintenance** on any client. Offgrid on that machine goes offline for a few minutes, and running agents stop. Databases from older versions never shrink on their own until you do this once.

For manually started servers (or CLI use), stop any hand-started server or desktop app and run:

```sh
offgrid doctor          # Interactive repair (auto-stops/restarts a background service)
offgrid doctor --dry-run
offgrid doctor --fix    # Non-interactive recommended repairs
```

- Needs free disk space of ~2× active data size (in `TMPDIR`/`/var/tmp` and beside the database). Large databases can take over an hour.
- `offgrid doctor` optionally offers to remove the legacy pre-0.1.0 `state.sqlite` backup only when all active projects and threads exist in the current database (`--fix` never deletes it automatically).
