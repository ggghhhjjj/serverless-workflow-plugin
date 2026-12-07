import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

function uriForWebview(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
  relativePath: string
): string {
  const resourceUri = vscode.Uri.joinPath(extensionUri, 'media', relativePath);
  return webview.asWebviewUri(resourceUri).toString();
}

function rewriteAssetUrls(
  html: string,
  webview: vscode.Webview,
  extensionUri: vscode.Uri
): string {
  return html.replace(
    /(?:href|src)=["']([^"']+)["']/g,
    (match, assetPath: string) => {
      if (
        assetPath.startsWith('http://') ||
        assetPath.startsWith('https://') ||
        assetPath.startsWith('data:')
      ) {
        return match;
      }
      const normalized = assetPath.replace(/^\.\//, '').replace(/^\//, '');
      const webviewUri = uriForWebview(webview, extensionUri, normalized);
      const attr = match.startsWith('href') ? 'href' : 'src';
      return `${attr}="${webviewUri}"`;
    }
  );
}

export function getWebviewHtml(
  webview: vscode.Webview,
  extensionUri: vscode.Uri
): string {
  const mediaDir = path.join(extensionUri.fsPath, 'media');
  const indexPath = path.join(mediaDir, 'index.html');

  if (!fs.existsSync(indexPath)) {
    return `<!DOCTYPE html>
<html><body>
<p>Webview assets missing. Run <code>npm run build:vscode</code> from the repository root.</p>
</body></html>`;
  }

  let html = fs.readFileSync(indexPath, 'utf8');
  html = rewriteAssetUrls(html, webview, extensionUri);

  const mediaDirUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media')
  );
  const baseHref = mediaDirUri.toString().endsWith('/')
    ? mediaDirUri.toString()
    : `${mediaDirUri}/`;
  const baseTag = `<base href="${baseHref}">`;

  const csp = [
    "default-src 'none'",
    `img-src ${webview.cspSource} data:`,
    `font-src ${webview.cspSource}`,
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    `script-src ${webview.cspSource}`,
    // Allow operations API calls from the webview (user-configured base URL in API settings).
    `connect-src ${webview.cspSource} http: https:`,
  ].join('; ');

  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${csp}">`;

  if (html.includes('<head>')) {
    html = html.replace('<head>', `<head>\n    ${cspMeta}\n    ${baseTag}`);
  } else {
    html = `${cspMeta}\n${baseTag}\n${html}`;
  }

  return html;
}