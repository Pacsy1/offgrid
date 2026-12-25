# Data Offgrid sends

Offgrid has no telemetry. The server, desktop app, web app and mobile app send no product usage
events, crash reports, traces, metrics or logs to Offgrid or anyone else, and there is nothing to
turn off. Offgrid also contacts nothing run by T3 Code or T3 Tools Inc., except the read-aloud
download described below, which happens only if you use read aloud.

## What leaves your machine

Every connection Offgrid makes on its own is listed here:

- **Your provider.** Prompts, files and tool output go from your machine to the provider you run
  (Anthropic, OpenAI and so on), under that provider's terms. The agent's own CLI makes these
  requests.
- **The model list.** About once an hour the server downloads `model-manifest.json` from this
  project's repository on GitHub (`raw.githubusercontent.com/Pacsy1/offgrid`), so new models show
  up without an app update. It sends nothing but the request.
- **Model prices.** To estimate usage costs, the server downloads the public LiteLLM price list
  from GitHub, at most once a day.
- **Updates.** The desktop app checks this project's GitHub releases for new versions. Preview
  builds have no feed and never check.
- **Managed Codex.** If you let Offgrid install and manage Codex for you, the server checks npm
  for a newer Codex about once an hour and downloads it from OpenAI's GitHub releases. A Codex
  you installed yourself is left alone.

Everything else happens only when you use it: signing in to GitHub or another forge, cloning a
repository, installing an agent, or opening a link.

- **Read aloud.** The first time you use an on-device voice, Offgrid downloads the speech engine
  from the audio.cpp project's GitHub releases (`github.com/pingdotgg/audio.cpp`, published by T3
  Code's developers) and the voice model from Hugging Face. These are plain file downloads: nothing
  about you, your threads or the text being read is sent.

Logs, crash records and heap snapshots stay on the machine that wrote them, in
`~/.t3/userdata/logs`. Share one only if you choose to, for example in a GitHub issue.

## No hosted service

Offgrid runs no hosted web app, sign-in service or relay, so there is no account to sign in to.
T3 Code's Connect, guest links and phone push notifications depend on such a service and are not
part of Offgrid. Your devices talk straight to your own machine over your local network or
Tailscale. Copied thread and prompt links use `offgrid://` links, which open the installed app,
unless whoever runs your server sets a web address of their own.

## Correction in 1.0.0

Versions up to 0.1.12 removed the analytics but still pointed at T3 Code's hosted services. The
model list was downloaded from T3 Code's repository, copied links went to `app.t3.codes`, update
and install links pointed at T3 Code's releases, and the mobile app was set up to sign in through
`clerk.t3.codes` and check T3 Code's Expo update server. None of that sent telemetry, but it
contradicted "nothing sent home." Version 1.0.0 removes all of it.
