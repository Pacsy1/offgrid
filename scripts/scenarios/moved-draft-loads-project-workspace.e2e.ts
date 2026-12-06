import { expect } from "e2e";

import { test, WEB } from "./offgrid.ts";

test(
  "A moved draft loads the workspace default of a project it has never opened",
  WEB,
  async ({ offgrid, app, browser, screen }) => {
    await offgrid.project("checkout-project", {
      "offgrid.json": JSON.stringify({ defaultThreadEnvMode: "local" }),
    });
    await offgrid.open();
    const picker = browser.locator("[data-draft-project-trigger]");
    const workspace = browser.locator('[data-composer-shortcut="composer.workspace"]');
    await picker.filter({ hasText: "checkout-project" }).waitFor();
    await screen.getByRole("textbox").fill("Plan the implementation");

    await offgrid.project("worktree-project", {
      "offgrid.json": JSON.stringify({ defaultThreadEnvMode: "worktree" }),
    });
    await picker.tap();
    await screen.getByRole("option", "worktree-project", { exact: true }).tap();
    await picker.filter({ hasText: "worktree-project" }).waitFor();
    await app.screenshot("workspace-after-moving-draft");
    await expect(workspace).toContainText("New worktree");
  },
);
