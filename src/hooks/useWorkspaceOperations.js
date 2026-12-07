import { useState, useEffect, useCallback } from 'react';
import { getVsCodeApi, isVsCodeWebview } from '../vscode/vscodeApi';

export function useWorkspaceOperations({ enabled }) {
  const [operations, setOperations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [fileCount, setFileCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const loadOperations = useCallback(() => {
    if (!enabled) {
      return;
    }
    if (!isVsCodeWebview()) {
      setError(
        'Workspace workflow-functions.json mode requires the VS Code extension. Switch to Operations API server in settings, or open this editor in VS Code.'
      );
      setOperations([]);
      setCategories([]);
      return;
    }

    const vscode = getVsCodeApi();
    if (!vscode) {
      setError('VS Code API is not available.');
      return;
    }

    setLoading(true);
    setError(null);
    vscode.postMessage({ type: 'requestWorkspaceOperations' });
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const handleMessage = (event) => {
      const message = event.data;
      if (!message || typeof message !== 'object') {
        return;
      }

      if (message.type === 'workspaceOperations') {
        setOperations(message.operations || []);
        setCategories(message.categories || []);
        setFileCount(message.fileCount ?? 0);
        setLoading(false);
        setError(null);
      }

      if (message.type === 'workspaceOperationsError') {
        setLoading(false);
        setError(message.message || 'Failed to load workspace operations.');
        setOperations([]);
        setCategories([]);
      }
    };

    window.addEventListener('message', handleMessage);
    loadOperations();

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [enabled, loadOperations]);

  return {
    operations,
    categories,
    fileCount,
    loading,
    error,
    loadOperations,
  };
}