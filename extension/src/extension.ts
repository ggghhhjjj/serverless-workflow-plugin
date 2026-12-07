import * as vscode from 'vscode';
import { WorkflowEditorProvider } from './workflowEditorProvider';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(WorkflowEditorProvider.register(context));
}

export function deactivate(): void {}