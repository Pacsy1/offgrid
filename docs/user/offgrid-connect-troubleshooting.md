# Offgrid Connect troubleshooting

An Offgrid Connect connection passes through four stages:

1. **This device** reaches Offgrid Connect over the internet.
2. **Offgrid Connect** verifies your sign-in and host link.
3. **The host's tunnel** (`cloudflared`) forwards the request to the host.
4. **Offgrid on the host** answers.

When a connection fails, open **Settings → Environments**, select the environment, and choose **Details**—the first failed stage identifies the cause below. On the host itself, run `offgrid connect status` or check **Settings → Sharing & access**.

## The host's tunnel is offline

Offgrid Connect could not reach the host's tunnel (host is asleep/offline, Offgrid isn't running, or outbound port 7844 is blocked).

1. Confirm the host is awake and running Offgrid.
2. Run `offgrid connect status` on the host.
3. If the host was offline for 7+ days on an older version, start and update Offgrid on the host to recreate its tunnel.

## Port 7844 is blocked on the host

`cloudflared` connects outbound to Cloudflare on **TCP and UDP port 7844** (normal web traffic still works when 7844 is blocked).

- **Tailscale exit node**: Run `tailscale set --exit-node=` on the host or allow outbound 7844 on the exit node.
- **Work VPN / firewall**: Allow outbound TCP/UDP 7844, or bypass Offgrid Connect by adding a direct Tailscale route ([Reach one machine several ways](./remote-access.md#reach-one-machine-several-ways)).

## The tunnel works, but Offgrid does not answer

The tunnel is up, but Offgrid didn't respond on `127.0.0.1` (crashed, starting up, port changed, or `OFFGRID_HOST` bound only a non-loopback IP).

Restart Offgrid on the host (`offgrid service restart` for a background service) and run `offgrid connect status`.

## The Offgrid Connect address does not resolve or answer

The host's Offgrid Connect address failed DNS, TLS, connection, or timed out.

1. Confirm the host is online and run `offgrid connect status`.
2. If only the host fails, check DNS/VPN/proxy (stale DNS caches clear in ~30 minutes).
3. If the address no longer points to this host, re-link it: toggle **Offgrid Connect** off and on in **Settings → Sharing & access**, or run `offgrid connect link` and restart the server.

## This device can't reach Offgrid Connect

The issue is on the client device's network:

1. Check for captive portals or dead Wi-Fi.
2. Temporarily disable VPNs, firewalls, ad blockers, or DNS filters (on iPhone, test turning off Wi-Fi **Connectivity Assist**).
3. Try another network or add a direct Tailscale route ([Reach one machine several ways](./remote-access.md#reach-one-machine-several-ways)).

## Sign-in, account, or link problems

This device's Offgrid Connect sign-in is not ready yet, or Offgrid Connect does not have
an active link between your account and the host.

- **The host is linked to a different account.** Sign in to the same Offgrid Connect
  account on this device and on the host. On the host, run `offgrid connect logout`,
  then `offgrid connect`.
- **Offgrid Connect is off on the host, or the host only publishes agent activity.**
  On the host, open **Settings > Sharing & access** and turn **Offgrid Connect** on, or
  run `offgrid connect`.
- **The host was linked, but the server did not apply the link yet.** Restart
  the server on the host: quit and reopen the Offgrid desktop app, run
  `offgrid service restart`, or stop `offgrid serve` and run it again.
- **This device's sign-in expired, or the host no longer accepts this
  device.** Sign out of Offgrid Connect and sign in again.
- **This device is still loading its Offgrid Connect sign-in.** Wait a moment;
  Offgrid retries on its own. If it keeps waiting, reload or restart Offgrid on
  this device.
- **The host is waiting for you to approve this device.** The host requires
  approval for new devices. Approve the code this device shows from a device
  that is already connected, or run `offgrid auth connect-device approve <code>` on
  the host. See [Approve new devices](./remote-access.md#approve-new-devices).
- **Your account reached its tunnel limit.** Remove an environment you do not
  use from your Offgrid account's Offgrid Connect page, then restart Offgrid on the
  host.

## The clock is off

Offgrid Connect uses short-lived signed proofs. Enable automatic date and time on both the host and client device, then retry.

## The host runs an older Offgrid

Update Offgrid on the host machine ([Updating Offgrid](./updating.md)).

## Offgrid Connect returned an error

| Error                                                     | Fix                                                                                                                                                                                                  |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `environment_link_limit_exceeded` or managed tunnel limit | Remove an unused environment, then restart Offgrid on the host.                                                                                                                                      |
| `auth_invalid` or `invalid_bearer`                        | Run `offgrid connect login`. If credentials were revoked, run `offgrid connect logout`, then `offgrid connect` again. Restart the server after signing in.                                           |
| Expired or invalid link proof                             | Check the host's date and time, update Offgrid, then restart it.                                                                                                                                     |
| HTTP 403 without a recognized error                       | If the host requires approval for new devices, update Offgrid on this device and approve it. Otherwise check relay access, proxies, and firewall rules. Keep any Cloudflare Ray ID for a bug report. |
| HTTP 408, 429, or 5xx                                     | Wait a few minutes. Offgrid retries temporary failures on its own.                                                                                                                                   |

After fixing a permanent error, restart the host (`offgrid service restart` or restart `offgrid serve`). If Offgrid stops when SSH disconnects, see [background-service troubleshooting](./background-service.md#troubleshooting).

## Report a problem

If none of this helps, open an issue on
[GitHub](https://github.com/Pacsy1/offgrid/issues). Include:

- **Copy diagnostics** from the environment's **Details**
- Output of `offgrid connect status` on the host
- Trace ID (if shown)
- `~/.t3/userdata/logs/relay-client.ndjson` (tunnel tokens are already stripped)
