export const VIEW_TYPE = 'serverlessWorkflow.visualEditor';

export type WebviewToExtensionMessage =
  | { type: 'ready' }
  | { type: 'edit'; text: string }
  | { type: 'requestWorkspaceOperations' };

export type WorkspaceOperationsMessage = {
  type: 'workspaceOperations';
  operations: unknown[];
  categories: unknown[];
  fileCount: number;
};

export type ExtensionToWebviewMessage =
  | { type: 'init'; text: string; fileName: string }
  | { type: 'revert'; text: string }
  | { type: 'saved' }
  | WorkspaceOperationsMessage
  | { type: 'workspaceOperationsError'; message: string };

export function isWebviewMessage(value: unknown): value is WebviewToExtensionMessage {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const msg = value as { type?: string };
  return (
    msg.type === 'ready' ||
    msg.type === 'edit' ||
    msg.type === 'requestWorkspaceOperations'
  );
}