/**
 * Runtime configuration for CraftTree.
 * Strictly free of credentials or private endpoints.
 */
export const APP_CONFIG = Object.freeze({
  appName: 'CraftTree',
  version: '2.0.0',
  environment: 'production',
  dbName: 'CraftTreeDB',
  dbVersion: 2,
  storageFallbackKey: 'crafttree_workspace_v2',
  maxImportBytes: 5 * 1024 * 1024,
  maxQuantity: 1_000_000,
  maxTreeDepth: 20,
  defaultGameId: 'minecraft',
});
