# Connect is switched off

T3 Code's Connect needs a sign-in service and a relay that someone has to host. Offgrid runs
neither, so it does not offer Connect, or what depends on it: guest links, push notifications,
public webhook addresses and the setup wizard for cloud assistants. The relay itself
(`infra/relay`) is not in this repository.

One switch per app, `hasCloudPublicConfig`, always answers no:
[web and desktop](../../apps/web/src/cloud/publicConfig.ts),
[mobile](../../apps/mobile/src/features/cloud/publicConfig.ts) and
[server](../../apps/server/src/cloud/hasCloudPublicConfig.ts). The client and server code behind it
stays because it runs through connection, access and settings code that T3 Code changes daily;
deleting it would turn most upstream merges into conflicts.

When merging, put any new Connect entry point behind the same switch.
