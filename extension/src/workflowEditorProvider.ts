import * as vscode from 'vscode';
import {
  ExtensionToWebviewMessage,
  isWebviewMessage,
  VIEW_TYPE,
} from './messages';
import { getWebviewHtml } from './webviewHtml';
import { WorkflowDocument } from './workflowDocument';
import {
  createWorkspaceFunctionsWatcher,
  loadWorkspaceOperations,
} from './workspaceOperations';

type ResolveContext = { webviewPanel: vscode.WebviewPanel };

export class WorkflowEditorProvider implements vscode.CustomEditorProvider<WorkflowDocument> {
  private readonly _onDidChangeCustomDocument = new vscode.EventEmitter<
    vscode.CustomDocumentEditEvent<WorkflowDocument>
  >();
  readonly onDidChangeCustomDocument = this._onDidChangeCustomDocument.event;
  private readonly _webviews = new Map<string, vscode.Webview>();

  constructor(private readonly extensionUri: vscode.Uri) {}

  async openCustomDocument(
    uri: vscode.Uri,
    _openContext: vscode.CustomDocumentOpenContext,
    _token: vscode.CancellationToken
  ): Promise<WorkflowDocument> {
    return WorkflowDocument.create(uri);
  }

  async resolveCustomEditor(
    document: WorkflowDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    const webview = webviewPanel.webview;
    const documentKey = document.uri.toString();
    this._webviews.set(documentKey, webview);

    webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'media')],
    };

    webview.html = getWebviewHtml(webview, this.extensionUri);

    const fileName = vscode.workspace.asRelativePath(document.uri);

    const postToWebview = (message: ExtensionToWebviewMessage) => {
      void webview.postMessage(message);
    };

    const sendInit = () => {
      postToWebview({
        type: 'init',
        text: document.getContent(),
        fileName,
      });
    };

    let initialized = false;

    const disposable = webview.onDidReceiveMessage((raw: unknown) => {
      if (!isWebviewMessage(raw)) {
        return;
      }

      if (raw.type === 'ready') {
        sendInit();
        initialized = true;
        return;
      }

      if (raw.type === 'requestWorkspaceOperations') {
        void this.sendWorkspaceOperations(webview);
        return;
      }

      if (raw.type === 'edit') {
        const previous = document.getContent();
        if (raw.text === previous) {
          return;
        }
        document.updateContent(raw.text);
        this._onDidChangeCustomDocument.fire({
          document,
          undo: async () => {
            document.updateContent(previous);
            if (initialized) {
              postToWebview({ type: 'revert', text: previous });
            }
          },
          redo: async () => {
            document.updateContent(raw.text);
            if (initialized) {
              postToWebview({ type: 'revert', text: raw.text });
            }
          },
        });
      }
    });

    webviewPanel.onDidDispose(() => {
      disposable.dispose();
      this._webviews.delete(documentKey);
    });
  }

  async saveCustomDocument(
    document: WorkflowDocument,
    _cancellation: vscode.CancellationToken
  ): Promise<void> {
    await this.writeDocument(document);
  }

  async saveCustomDocumentAs(
    document: WorkflowDocument,
    destination: vscode.Uri,
    _cancellation: vscode.CancellationToken
  ): Promise<void> {
    const bytes = Buffer.from(document.getContent(), 'utf8');
    await vscode.workspace.fs.writeFile(destination, bytes);
  }

  async backupCustomDocument(
    document: WorkflowDocument,
    context: vscode.CustomDocumentBackupContext,
    _cancellation: vscode.CancellationToken
  ): Promise<vscode.CustomDocumentBackup> {
    const bytes = Buffer.from(document.getContent(), 'utf8');
    await vscode.workspace.fs.writeFile(context.destination, bytes);
    return {
      id: document.uri.toString(),
      delete: async () => {
        try {
          await vscode.workspace.fs.delete(context.destination);
        } catch {
          // Backup file may already be removed
        }
      },
    };
  }

  async revertCustomDocument(
    document: WorkflowDocument,
    _cancellation: vscode.CancellationToken
  ): Promise<void> {
    const reloaded = await WorkflowDocument.create(document.uri);
    const text = reloaded.getContent();
    document.updateContent(text);
    const webview = this._webviews.get(document.uri.toString());
    if (webview) {
      void webview.postMessage({ type: 'revert', text });
    }
  }

  private async writeDocument(document: WorkflowDocument): Promise<void> {
    const bytes = Buffer.from(document.getContent(), 'utf8');
    await vscode.workspace.fs.writeFile(document.uri, bytes);
  }

  private async sendWorkspaceOperations(webview: vscode.Webview): Promise<void> {
    try {
      const payload = await loadWorkspaceOperations();
      await webview.postMessage({
        type: 'workspaceOperations',
        operations: payload.operations,
        categories: payload.categories,
        fileCount: payload.fileCount,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load workspace operations';
      await webview.postMessage({ type: 'workspaceOperationsError', message });
    }
  }

  private async broadcastWorkspaceOperations(): Promise<void> {
    const payload = await loadWorkspaceOperations();
    const message = {
      type: 'workspaceOperations' as const,
      operations: payload.operations,
      categories: payload.categories,
      fileCount: payload.fileCount,
    };
    for (const webview of this._webviews.values()) {
      void webview.postMessage(message);
    }
  }

  static register(context: vscode.ExtensionContext): vscode.Disposable {
    const provider = new WorkflowEditorProvider(context.extensionUri);
    const watcher = createWorkspaceFunctionsWatcher(() => {
      void provider.broadcastWorkspaceOperations();
    });
    const editorRegistration = vscode.window.registerCustomEditorProvider(
      VIEW_TYPE,
      provider,
      {
        webviewOptions: {
          retainContextWhenHidden: true,
        },
        supportsMultipleEditorsPerDocument: false,
      }
    );
    return vscode.Disposable.from(editorRegistration, watcher);
  }
}