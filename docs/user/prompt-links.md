# Prompt links

A prompt link opens Offgrid with a prefilled draft—useful for sharing prompts or adding one-click fixes in pull request comments.

Links **never** auto-send or change your permission mode, branch, or worktree. They only open a draft for you to review and send.

## Create a link

- **From the composer**: Open the command palette and choose **Copy prompt link** (or **Copy prompt link with repo and model** in a project with a recognized source control host).
- **From a sent message**: Click **Copy prompt link**.
- **By hand** (URL-encode the prompt, e.g. with `encodeURIComponent`):

You can also write a link by hand:

```
offgrid://new?prompt=Rate%20my%20swearing
offgrid://new?prompt=Fix%20the%20build&repo=owner/name&provider=codex&model=gpt-5.5
offgrid://new?pr=owner/name/123&prompt=Fix%20the%20failing%20check
```

| Parameter  | Description                                                       |
| ---------- | ----------------------------------------------------------------- |
| `prompt`   | Draft text (up to 8,000 characters). Required unless `pr` is set. |
| `repo`     | Repository: `owner/name` on GitHub, or a repository URL.          |
| `provider` | Provider ID (e.g. `codex`, `claude`).                             |
| `model`    | Model ID or name for that provider.                               |
| `pr`       | Pull request: `owner/name/123` on GitHub, or a pull request URL.  |

## How links open

An `offgrid://` link opens the installed desktop app. If you run your own hosted web app (`OFFGRID_HOSTED_APP_URL`), its links first ask whether to use the desktop/mobile app or the current browser.

- **No `repo`**: Opens a no-project draft on your last-used machine.
- **`repo`**: Opens in your most recent project for that repo (or offers **Clone** / **Use without project**).
- **`provider` / `model`**: Applied if configured; otherwise falls back to your default with a notice.
- **`pr`**: Opens the thread linked to that PR, or prepares a new worktree draft on the PR branch after you confirm checkout.
- **Thread prompt link** (`https://<your hosted app>/<environment>/<thread>?prompt=…`): Prefills that thread's composer (asks before overwriting an existing draft).

`repo` and `pr` URLs work on any source control host Offgrid supports, such as GitLab or Bitbucket Cloud. Links to other hosts are refused, and a repository off GitHub is always shown with its host.

A thread link with a prompt, such as `offgrid://threads/<environment>/<thread>?prompt=…`,
puts the prompt in that thread's composer. If you already typed a draft there, Offgrid asks
before it replaces it.

Offgrid removes characters you cannot see, such as zero-width and hidden tag characters, because
they can hide instructions for the agent. When a prompt had them, Offgrid warns you that it may be
malicious.

## Share a thread

**Copy thread** copies a link such as `offgrid://threads/<environment>/<thread>`. Paste
it anywhere, such as Slack, a GitHub comment, or your notes. Opening it on a computer with Offgrid
installed opens the thread in the app. Only someone connected to the machine that runs the thread can see it. In Offgrid,
a thread link in a message opens the thread in the app.
