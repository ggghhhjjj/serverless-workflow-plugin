/* global acquireVsCodeApi */

/** @type {ReturnType<typeof acquireVsCodeApi> | null | undefined} */
let cachedVsCodeApi;

/**
 * VS Code webview API when running inside a Custom Editor webview.
 */
export function isVsCodeWebview() {
  return typeof acquireVsCodeApi === 'function';
}

export function getVsCodeApi() {
  if (!isVsCodeWebview()) {
    return null;
  }
  if (cachedVsCodeApi === undefined) {
    cachedVsCodeApi = acquireVsCodeApi();
  }
  return cachedVsCodeApi;
}