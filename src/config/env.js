/**
 * Runtime configuration for CraftTree.
 * Strictly free of credentials or private endpoints.
 */
export const APP_CONFIG = Object.freeze({
  appName: 'CraftTree',
  version: '1.0.0',
  environment: 'production',
  dbName: 'CraftTreeDB',
  dbVersion: 1,
  storageFallbackKey: 'crafttree_workspace_v1',
  maxImportBytes: 5 * 1024 * 1024,
  maxQuantity: 1_000_000,
  maxTreeDepth: 20,
});
