# FAQ

## Is Offgrid a harness?

No. A harness turns an LLM into an agent (tools, execution loop, and results)—like Claude Code's Agent SDK or Codex App Server. Offgrid drives those harnesses through one fast interface; it does not work without at least one installed agent.

Bring your own: Claude Code, Codex, Grok Build, OpenCode, Google Antigravity, Kiro, Pi, Muse Code, fx, or any [ACP agent](./providers-acp.md). See [Provider setup](./install.md#providers). (Longer read: [What is a harness?](https://t3.gg/blog/post/what-is-a-harness))

## Why use Offgrid instead of Claude Code or the Codex app?

- **Bring your own subscription**: Use Claude, Codex, and every other agent you already have installed in one place.
- **Remote-first**: Run `offgrid up` on any box and drive it from anywhere.
- **Native mobile app**: Approve steps, review PRs, and steer threads from iOS and Android.
- **Open source (MIT)**: Fork the source code under your own branding if you ever want something different.

## Can I use Offgrid with my Claude Code subscription?

Yes.

## How much does Offgrid cost?

Nothing. There's no way to pay us to use Offgrid. You bring your own sub. The source code is free and open source (MIT). You still pay your provider like you already do. Offgrid runs no hosted service, so there is nothing else to pay for. Remote access works over your local network or Tailscale, or through an Offgrid Connect relay you deploy yourself. [Install](./install.md)

## Can I fork or redistribute Offgrid?

Yes. Offgrid's source code is MIT licensed, so you can fork, modify, and redistribute it. Keep the copyright notices in [LICENSE](../../LICENSE), and give your fork its own name and icons so people can tell the projects apart. See [TRADEMARK.md](../../TRADEMARK.md).

## Can I connect more than 3 machines with Offgrid Connect?

Each Offgrid Connect account links up to 3 machines by default. Whoever runs the relay can raise an account's limit in the relay database. Pairing over your local network or Tailscale has no limit.

## Why is my Claude 5-hour limit draining so fast?

Since v0.1.7, Claude in Offgrid drains your 5-hour limit at the same rate as Claude Code directly (an earlier Anthropic Agent SDK discrepancy has been resolved). If you still see it, [update Offgrid](./updating.md) on the machine running your agents.

## How do I use Offgrid remotely?

Your agents run wherever Offgrid runs: your desktop, a server, a VPS. You connect to it from anywhere. I do this constantly. Less than 5% of my prompts run on my laptop. Run `offgrid up` on that machine and you get really good remote support. Pair over your local network or Tailscale, and open the server's address in a browser to use the web client. Offgrid runs no hosted service, so Offgrid Connect needs a relay you deploy yourself. [Remote access](./remote-access.md)

## How do I use Offgrid on my phone?

Offgrid has no app in the App Store or Google Play yet. You can build the mobile app from `apps/mobile` and connect it to your computer with a pairing link. The phone is a remote. Your computer does the work and needs to stay on. [Mobile setup](./install.md#mobile-app) · [Remote access](./remote-access.md)

## Why does Offgrid Connect keep disconnecting?

Open **Settings → Environments**, select the machine, and choose **Details**—the first failed check identifies the cause. See [Offgrid Connect troubleshooting](./offgrid-connect-troubleshooting.md). Tailscale also works great as a direct fallback.

## Will I get banned for using my subscription?

No. Offgrid stays within the TOS of Claude Code, Codex, Google Antigravity, Grok Build, and official ACP bindings.

## Can I add a bunch of accounts for one provider?

Offgrid intentionally does not include an automatic multi-account switcher to avoid risking provider TOS bans. Adding a separate work/personal account is supported ([Codex](./providers-codex.md#use-multiple-accounts), [Claude](./providers-claude.md#multiple-accounts-and-presets)). For larger pools managed externally (e.g. via [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI)), Offgrid can display pooled limits under Usage ([Connect a hub](./usage.md#connect-a-cliproxyapi-hub)).

## Can I use an API key or OpenRouter instead of a subscription?

Yes. Add another provider instance in **Settings → Providers** with its own environment variables and endpoint (your subscription setup stays untouched). See [OpenRouter for Claude](./providers-claude.md#openrouter-and-local-routers) and [Providers](./install.md#providers).

## Does Offgrid support local models?

No. Offgrid focuses on frontier coding agents.

## Does my code go to Offgrid servers?

No. There are no Offgrid servers. Your code and prompts go from your machine to your provider (Anthropic, OpenAI, etc.). Offgrid sends no telemetry of any kind and contacts nothing run by T3 Code. [Data Offgrid sends](./telemetry.md)

## Worktrees are eating my disk. How do I clean them up?

Enable automatic cleanup or run **Delete now** in **Settings → Worktrees → Cleanup**. See [Storage cleanup](./project-settings.md#storage-cleanup).

## Is there voice input?

Yes—on-device speech on iOS, Android, and macOS 26+ desktop, or via a paired environment on web/desktop/mobile. See [Voice input](./voice-input.md).

## Does it work on Windows, Mac, and Linux?

Yes, all three (desktop app and CLI). Note: there is no standalone `offgrid` binary for Intel Macs (use the desktop app there), and Windows users can also run agents inside WSL. See [Install](./install.md).

## Why is my provider not showing up?

Usually the provider CLI is not installed, not signed in, or not on the `PATH` of the **server machine** (especially with version managers). Authenticate on the server machine first (e.g. `codex login` or `claude auth login`) and set **Binary path** in **Settings → Providers** if needed.
