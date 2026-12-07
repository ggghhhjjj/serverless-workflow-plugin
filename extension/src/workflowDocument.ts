import * as vscode from 'vscode';

export class WorkflowDocument implements vscode.CustomDocument {
  private _content: string;

  static async create(uri: vscode.Uri): Promise<WorkflowDocument> {
    const bytes = await vscode.workspace.fs.readFile(uri);
    const text = Buffer.from(bytes).toString('utf8');
    return new WorkflowDocument(uri, text);
  }

  constructor(
    readonly uri: vscode.Uri,
    content: string
  ) {
    this._content = content;
  }

  getContent(): string {
    return this._content;
  }

  updateContent(text: string): void {
    this._content = text;
  }

  dispose(): void {
    // No resources to release
  }
}