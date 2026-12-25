import { afterEach, expect, it, vi } from "vite-plus/test";

import { hasCloudPublicConfig, resolveCloudPublicConfig } from "./publicConfig.ts";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("never offers Connect, even in a build that carries its keys", () => {
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "pk_test_self_hosted");
  vi.stubEnv("VITE_CLERK_JWT_TEMPLATE", "self-hosted");
  vi.stubEnv("VITE_OFFGRID_RELAY_URL", "https://self-hosted.example.test");
  vi.stubGlobal("window", { desktopBridge: {} });

  expect(resolveCloudPublicConfig().relayUrl).toBe("https://self-hosted.example.test");
  expect(hasCloudPublicConfig()).toBe(false);
});
