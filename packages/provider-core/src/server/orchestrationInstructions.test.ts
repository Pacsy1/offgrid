import { assert, describe, it } from "@effect/vitest";

import {
  OFFGRID_DEVICE_TOOL_INSTRUCTIONS,
  OFFGRID_ORCHESTRATION_INSTRUCTIONS,
  offgridAcpPromptWithInstructions,
  offgridOrchestrationPrompt,
  offgridOrchestrationSystemPrompt,
} from "./orchestrationInstructions.ts";

describe("Offgrid device instructions", () => {
  it("reach OpenCode and Cursor only when the session holds device access", () => {
    assert.include(offgridOrchestrationSystemPrompt(true, true), OFFGRID_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(offgridOrchestrationSystemPrompt(true, false), "## Offgrid devices");
    assert.isUndefined(offgridOrchestrationSystemPrompt(false, true));

    const firstRun = (hasDeviceTools: boolean) =>
      offgridOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasOffgridMcp: true,
        hasDeviceTools,
        orchestrationDelivered: false,
        deviceInstructionsDelivered: false,
      });
    assert.include(firstRun(true), OFFGRID_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(firstRun(false), "## Offgrid devices");

    const laterRun = (deviceInstructionsDelivered: boolean) =>
      offgridOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasOffgridMcp: true,
        hasDeviceTools: true,
        orchestrationDelivered: true,
        deviceInstructionsDelivered,
      });
    assert.include(laterRun(false), OFFGRID_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(laterRun(false), OFFGRID_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(laterRun(true), "Check the login screen.");

    // A provider's own guidance reaches a conversation that already had the rest.
    const providerRun = (providerInstructionsDelivered: boolean) =>
      offgridOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasOffgridMcp: true,
        hasDeviceTools: false,
        orchestrationDelivered: true,
        deviceInstructionsDelivered: false,
        providerInstructions: "Mark awaited shells.",
        providerInstructionsDelivered,
      });
    assert.include(providerRun(false), "Mark awaited shells.");
    assert.notInclude(providerRun(false), OFFGRID_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(providerRun(true), "Check the login screen.");
  });

  it("reach ACP agents again when device access changes mid-thread", () => {
    const state = {
      interactionMode: "default",
      hasOffgridMcp: true,
      hasDeviceTools: false,
    } as const;
    const withDevices = offgridAcpPromptWithInstructions({
      prompt: "Check the login screen.",
      state: { ...state, hasDeviceTools: true },
      previousState: state,
    });
    assert.include(withDevices, OFFGRID_DEVICE_TOOL_INSTRUCTIONS);
    assert.equal(
      offgridAcpPromptWithInstructions({ prompt: "Again.", state, previousState: state }),
      "Again.",
    );
    assert.notInclude(
      offgridAcpPromptWithInstructions({ prompt: "Hi.", state }),
      "## Offgrid devices",
    );
    const withProxy = offgridAcpPromptWithInstructions({
      prompt: "Render a chart.",
      state: { ...state, toolExposure: "deferred-proxy" },
    });
    assert.include(withProxy, "including `delegate_task`");
    assert.include(withProxy, "tool_call({ name, arguments })");
    assert.notInclude(offgridAcpPromptWithInstructions({ prompt: "Hi.", state }), "tool_call(");
  });
});
