import { normalizeSecureRelayUrl } from "@offgrid/shared/relayUrl";

declare const __OFFGRID_BUILD_RELAY_URL__: string | undefined;
declare const __OFFGRID_BUILD_CLERK_PUBLISHABLE_KEY__: string | undefined;
declare const __OFFGRID_BUILD_CLERK_CLI_OAUTH_CLIENT_ID__: string | undefined;

export function readBuildTimeValue(value: string | undefined): string {
  return typeof value === "undefined" ? "" : value.trim();
}

export const buildTimeRelayUrl =
  typeof __OFFGRID_BUILD_RELAY_URL__ === "undefined"
    ? ""
    : (normalizeSecureRelayUrl(__OFFGRID_BUILD_RELAY_URL__) ?? "");

export const buildTimeClerkPublishableKey = readBuildTimeValue(
  typeof __OFFGRID_BUILD_CLERK_PUBLISHABLE_KEY__ === "undefined"
    ? undefined
    : __OFFGRID_BUILD_CLERK_PUBLISHABLE_KEY__,
);

export const buildTimeClerkCliOAuthClientId = readBuildTimeValue(
  typeof __OFFGRID_BUILD_CLERK_CLI_OAUTH_CLIENT_ID__ === "undefined"
    ? undefined
    : __OFFGRID_BUILD_CLERK_CLI_OAUTH_CLIENT_ID__,
);

/** Offgrid ships without Connect; see the web app's `cloud/publicConfig.ts`. */
export const hasCloudPublicConfig: boolean = false;
