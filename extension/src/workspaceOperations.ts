import * as vscode from 'vscode';
import {
  workflowFunctionsToOperations,
  type WorkflowFunction,
} from './workflowFunctionsToOperations';

const FIND_PATTERN = '**/workflow-functions.json';
const EXCLUDE = '{**/node_modules/**,**/.git/**}';

export type WorkspaceOperationsPayload = ReturnType<typeof workflowFunctionsToOperations>;

export async function loadWorkspaceOperations(): Promise<WorkspaceOperationsPayload> {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    return { operations: [], categories: [], fileCount: 0 };
  }

  const uris = await vscode.workspace.findFiles(FIND_PATTERN, EXCLUDE);
  const fileEntries: Array<{ relativePath: string; functions: WorkflowFunction[] }> = [];

  for (const uri of uris) {
    try {
      const bytes = await vscode.workspace.fs.readFile(uri);
      const text = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(text) as { functions?: WorkflowFunction[] };
      const relativePath = vscode.workspace.asRelativePath(uri);
      fileEntries.push({
        relativePath,
        functions: Array.isArray(parsed.functions) ? parsed.functions : [],
      });
    } catch (err) {
      console.warn(`Failed to read workflow-functions.json at ${uri.fsPath}:`, err);
    }
  }

  return workflowFunctionsToOperations(fileEntries);
}

export function createWorkspaceFunctionsWatcher(
  onChange: () => void
): vscode.FileSystemWatcher {
  const watcher = vscode.workspace.createFileSystemWatcher(FIND_PATTERN);
  const notify = () => {
    void onChange();
  };
  watcher.onDidCreate(notify);
  watcher.onDidChange(notify);
  watcher.onDidDelete(notify);
  return watcher;
}