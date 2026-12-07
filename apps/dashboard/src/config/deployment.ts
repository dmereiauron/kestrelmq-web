/**
 * Dashboard deployment config. Single source of truth lives in `@kestrelmq/api-client` so the API
 * layer and the UI always agree on the mode; this module is the app-facing entry point.
 */
export {
  cloudApiUrl,
  coreApiUrl,
  deploymentMode,
  isCloudMode,
  isCloudAvailable,
  turnstileSiteKey,
  type DeploymentMode,
} from "@kestrelmq/api-client";
