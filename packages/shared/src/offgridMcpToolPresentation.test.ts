import { describe, expect, it } from "vite-plus/test";

import {
  OFFGRID_MCP_TOOL_NAMES,
  resolveOffgridMcpSummaryAction,
  resolveOffgridMcpToolPresentation,
} from "./offgridMcpToolPresentation.ts";

describe("resolveOffgridMcpToolPresentation", () => {
  it("recognizes every Offgrid tool across provider prefixes and completion suffixes", () => {
    for (const tool of OFFGRID_MCP_TOOL_NAMES) {
      const presentation = resolveOffgridMcpToolPresentation(tool);
      for (const prefix of [
        "mcp__offgrid__",
        "mcp__offgrid__",
        "mcp__offgrid__",
        "Offgrid.",
        "offgrid.",
        "offgrid-direct.",
        "mcp__offgrid_direct__",
        "offgrid/",
        "offgrid:",
        "mcp_offgrid_",
        "Offgrid ",
        "offgrid · ",
      ]) {
        expect(resolveOffgridMcpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolveOffgridMcpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });
});

describe("resolveOffgridMcpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(resolveOffgridMcpSummaryAction("mcp__offgrid__offgrid_queue", { action: "list" })).toBe(
      "queue-list",
    );
    expect(resolveOffgridMcpSummaryAction("offgrid_queue", { action: "edit" })).toBe("queue-edit");
    expect(resolveOffgridMcpSummaryAction("offgrid_thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolveOffgridMcpSummaryAction("offgrid_thread_configure", {})).toBe(
      "thread-configuration",
    );
    expect(
      resolveOffgridMcpSummaryAction("offgrid_thread_configure", {
        toolName: "offgrid_thread_configure",
        args: { modelSelection: { provider: "codex", model: "gpt-5" } },
      }),
    ).toBe("thread-configure");
    expect(resolveOffgridMcpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolveOffgridMcpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});
