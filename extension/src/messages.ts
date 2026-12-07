export const VIEW_TYPE = 'serverlessWorkflow.visualEditor';

export type WebviewToExtensionMessage =
  | { type: 'ready' }
  | { type: 'edit'; text: string };

export type ExtensionToWebviewMessage =
  | { type: 'init'; text: string; fileName: string }
  | { type: 'revert'; text: string }
  | { type: 'saved' };

export function isWebviewMessage(value: unknown): value is WebviewToExtensionMessage {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const msg = value as { type?: string };
  return msg.type === 'ready' || msg.type === 'edit';
}