// What makes Offgrid different from upstream, beyond the rename in rename.mjs. Both sides of a merge
// are built with these rules, so anything listed here can never conflict or come back.

/** Upstream files Offgrid does not have. Matched against renamed paths. */
export const REMOVED = [
  // Whole products and services Offgrid does not ship.
  /^\.repos\//,
  /^apps\/(marketing|docs|mobile-nitro)\//,
  /^patches\/nitro-ui-/,
  /^infra\//,
  /^\.github\/(readme\/|workflows\/(deploy-relay|relay-preview|relay-preview-cleanup|mobile-dev-client|mobile-nitro-cd|issue-vouch|pr-vouch|pr-limits)\.yml|VOUCHED\.td|TRIAGE_EXEMPTIONS\.td)/,
  /^assets\/(dev|nightly)\//,

  // Analytics, trace export, health reports and feedback uploads.
  /^apps\/server\/src\/(telemetry|feedback)\//,
  /^apps\/server\/src\/mcp\/toolkits\/feedback\//,
  /^apps\/server\/src\/resourceTelemetry\//,
  /^apps\/(web|mobile)\/src\/(features\/)?observability\//,
  /^apps\/desktop\/src\/telemetry\//,
  /(^|\/)(relayTracing|traceRelayRequest|otelEnvironment|telemetryId|telemetryScrub|mobileSourceMaps|telemetryFleet|browserTraceUpload|resourceTelemetryState|AnalyticsFixtures)[^/]*\.[cm]?tsx?$/,
  /(^|\/)(Otlp|BrowserTrace|HeapAttribution|TelemetryExport|TelemetrySettings|ResourceTelemetry|FeedbackRequest|TraceDiagnostics|ConnectionTraces|GitHubStarPrompt|clientErrorReporting|HealthTelemetry|ToolFailures)[^/]*\.[cm]?tsx?$/i,
  // Store listings and rating prompts: Offgrid is in no app store.
  /^apps\/mobile\/src\/features\/app-store\//,
  /^packages\/client-runtime\/src\/appStore\./,
  /OffgridStoreUpdateModule\.kt$/,
  /^docs\/internals\/08_product-analytics\.md$/,
];

/** Kept upstream files that Offgrid moved, because their folder or name was about telemetry. */
export const MOVED = [
  [
    "apps/server/src/resourceTelemetry/DesktopTelemetryReceiver.ts",
    "apps/server/src/desktopChannel/DesktopChannelReceiver.ts",
  ],
  [
    "apps/desktop/src/telemetry/DesktopTelemetryPublisher.ts",
    "apps/desktop/src/desktopChannel/DesktopChannelPublisher.ts",
  ],
  [
    /^apps\/server\/src\/resourceTelemetry\/(HostResources|windowsFixedDrives|fixedDrives)\./,
    "apps/server/src/host/$1.",
  ],
  [
    /^apps\/desktop\/src\/telemetry\/DesktopLowPowerMode\./,
    "apps/desktop/src/desktopChannel/DesktopLowPowerMode.",
  ],
  [/drawable\/t3_chats\.xml$/, "drawable/offgrid_threads.xml"],
  [/react-native-screens-(.*)-t3\.(\d+)\.tgz$/, "react-native-screens-$1-offgrid.$2.tgz"],
];

/** Names that go with MOVED, replaced in every code file. Longer names first. */
export const RENAMED_IN_CODE = [
  [
    "offgrid/resourceTelemetry/DesktopTelemetryReceiver",
    "offgrid/desktopChannel/DesktopChannelReceiver",
  ],
  [
    "@offgrid/desktop/telemetry/DesktopTelemetryPublisher",
    "@offgrid/desktop/desktopChannel/DesktopChannelPublisher",
  ],
  [
    "@offgrid/desktop/telemetry/DesktopLowPowerMode",
    "@offgrid/desktop/desktopChannel/DesktopLowPowerMode",
  ],
  ["resourceTelemetry/DesktopTelemetryReceiver.ts", "desktopChannel/DesktopChannelReceiver.ts"],
  ["telemetry/DesktopTelemetryPublisher.ts", "desktopChannel/DesktopChannelPublisher.ts"],
  ["telemetry/DesktopLowPowerMode.ts", "desktopChannel/DesktopLowPowerMode.ts"],
  ["offgrid/resourceTelemetry/HostResources", "offgrid/host/HostResources"],
  ["resourceTelemetry/HostResources.ts", "host/HostResources.ts"],
  ["resourceTelemetry/windowsFixedDrives.ts", "host/windowsFixedDrives.ts"],
  ["DesktopHostTelemetryMessage", "DesktopHostMessage"],
  ["DesktopHostTelemetrySnapshot", "DesktopHostSnapshot"],
  ["DesktopHostTelemetryHello", "DesktopHostHello"],
  ["DesktopTelemetryControlMessage", "DesktopChannelControlMessage"],
  ["DesktopTelemetryReceiver", "DesktopChannelReceiver"],
  ["DesktopTelemetryPublisher", "DesktopChannelPublisher"],
  ["DesktopTelemetry", "DesktopChannel"],
  ["resourceTelemetry/fixedDrives.raw.cjs", "host/fixedDrives.raw.cjs"],
  ["desktopTelemetryControlFd", "desktopChannelControlFd"],
  ["desktopTelemetryFd", "desktopChannelFd"],
  ['"desktopTelemetryHello"', '"desktopHostHello"'],
  ['"desktopTelemetry"', '"desktopHost"'],
];

/** Offgrid rewrote these; upstream's version is never merged in. Reported when upstream edits them. */
export const KEEP_OURS = [
  /^(README|SECURITY|TRADEMARK)\.md$/,
  /^docs\/user\/telemetry\.md$/,
  /^docs\/README\.md$/,
  // Connect stays switched off.
  /^docs\/internals\/06_offgrid-connect\.md$/,
  /^\.env\.example$/,
  // Rebuilt from the merged source by `translations.mjs`.
  /\/i18n\/translations\/[^/]+\.json$/,
  // Rebuilt by `pnpm install`.
  /^pnpm-lock\.yaml$/,
];

/** Imports of a module Offgrid splits: names matching `split` come from `to[0]`, the rest from `to[1]`. */
export const SPLIT_IMPORTS = [
  {
    from: "@offgrid/contracts/resourceTelemetry",
    split: /^(Desktop|ShellEnvironment)/,
    to: ["@offgrid/contracts/desktopChannel", "@offgrid/contracts/hostResources"],
  },
];

/** Upstream files whose content lives somewhere else in Offgrid; edits need porting by hand. */
export const PORTED = {
  "packages/contracts/src/resourceTelemetry.ts": [
    "packages/contracts/src/desktopChannel.ts",
    "packages/contracts/src/hostResources.ts",
  ],
};

/** New text that offers Connect. Its entry points belong behind `hasCloudPublicConfig`. */
export const CONNECT = /Offgrid Connect|offgrid connect\b/;

/** What telemetry looks like in source. Drives both the report before a merge and the check after. */
export const TELEMETRY = {
  analytics:
    /posthog|\banalytics\b|AnalyticsService|FeatureUsage|trackEvent|captureEvent|identifyUser|HealthTelemetry|telemetryFleet/i,
  "trace export":
    /\botlp|OTEL_|otelEnvironment|@opentelemetry|relayTracing|traceRelayRequest|connectionTraces|TraceDiagnostics/i,
  "crash reports":
    /@sentry\/|sentry\.io|crashReporter\b|sourceMapUpload|bugsnag|crashlytics|datadog|logrocket|fullstory/i,
  "feedback upload":
    /FeedbackService|FeedbackReport|FeedbackRequest|offgrid_feedback|agentFeedback/i,
  "T3 services": /\bt3\.(?:codes|chat|gg|tools)\b|t3coderelay\.com|t3tools\.com/i,
};
