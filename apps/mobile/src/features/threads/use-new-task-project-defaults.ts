import { resolveFilesystemReadAccess } from "@offgrid/client-runtime/state/filesystem";
import { isScratchProject } from "@offgrid/client-runtime/state/projects";
import type { EnvironmentProject } from "@offgrid/client-runtime/state/shell";
import type { ProjectReadFileResult } from "@offgrid/contracts/project";
import { DEFAULT_SERVER_SETTINGS } from "@offgrid/contracts/settings";
import { OFFGRID_PROJECT_FILE_NAME } from "@offgrid/contracts/offgridProjectFile";
import { resolveNewThreadEnvMode, resolveProjectSettings } from "@offgrid/shared/projectSettings";
import { parseOffgridProjectFile } from "@offgrid/shared/offgridProjectFile";

import { useMessages } from "gt-react-native";

import { useEnvironmentServerConfig } from "../../state/entities";
import { useEnvironmentConnection } from "../../state/presentation";
import { useProjectHasThreads } from "../../state/project-has-threads";
import { projectEnvironment } from "../../state/projects";
import { useEnvironmentQuery } from "../../state/query";
import { environmentSession } from "../../state/session";

/**
 * A project's new-task defaults: server settings merged with its offgrid.json. The
 * new-task flow and the home pending-drafts list both read the default
 * workspace mode here, so a draft that never picked one shows what it sends.
 * Every read is a shared per-environment or per-project atom.
 */
export function useNewTaskProjectDefaults(project: EnvironmentProject | null) {
  const m = useMessages();
  const serverConfig = useEnvironmentServerConfig(project?.environmentId ?? null);
  const isScratch =
    project !== null && isScratchProject(project, serverConfig?.scratchWorkspaceRoot);
  const hasWorkspace = project !== null && project.workspaceRoot !== "";
  const fileAccessSession = useEnvironmentQuery(
    hasWorkspace ? environmentSession.sessionStateAtom(project.environmentId) : null,
  );
  const fileEnvironment = useEnvironmentConnection(project?.environmentId ?? null);
  const fileAccess = resolveFilesystemReadAccess(
    {
      isCatalogReady: fileEnvironment.isReady,
      connection: fileEnvironment.connection,
      session: fileAccessSession.data,
      sessionError: fileAccessSession.error,
    },
    m,
  );
  const fileAccessPending = hasWorkspace && fileAccess.isPending;
  const offgridProjectFileQuery = useEnvironmentQuery(
    fileAccess.canReadFiles && hasWorkspace
      ? projectEnvironment.readFile({
          environmentId: project.environmentId,
          input: {
            cwd: project.workspaceRoot,
            relativePath: OFFGRID_PROJECT_FILE_NAME,
            allowMissing: true,
          },
        })
      : null,
  );
  const offgridProjectFileData = offgridProjectFileQuery.data as ProjectReadFileResult | null;
  const offgridProjectFile =
    offgridProjectFileData === null ||
    offgridProjectFileData.exists === false ||
    offgridProjectFileData.truncated
      ? null
      : parseOffgridProjectFile(offgridProjectFileData.contents);
  const projectSettings = resolveProjectSettings(
    serverConfig?.settings ?? DEFAULT_SERVER_SETTINGS,
    project?.id ?? null,
    project,
    offgridProjectFile,
  );
  const projectHasThreads = useProjectHasThreads(project);
  const defaultWorkspaceMode = isScratch
    ? "local"
    : resolveNewThreadEnvMode({
        projectSettings,
        workspaceRoot: project?.workspaceRoot ?? null,
        newProjectsRoot: serverConfig?.newProjectsRoot,
        projectHasThreads,
      });
  // While offgrid.json loads, the environment default is provisional; offgrid.json may replace it.
  const defaultWorkspaceModeSettled =
    projectSettings.sources.defaultThreadEnvMode !== "environment" ||
    (!offgridProjectFileQuery.isPending && !fileAccessPending);
  const retryFailedProjectFile = () => {
    if (offgridProjectFileQuery.error !== null && !offgridProjectFileQuery.isPending) {
      offgridProjectFileQuery.refresh();
    }
  };
  return {
    serverConfig,
    isScratch,
    projectSettings,
    defaultWorkspaceMode,
    defaultWorkspaceModeSettled,
    retryFailedProjectFile,
  };
}
