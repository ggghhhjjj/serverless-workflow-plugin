import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createServerlessWorkflow } from '../lib/src';
import { getVsCodeApi, isVsCodeWebview } from './vscodeApi';
import { DEFAULT_WORKFLOW_INFO, parseWorkflowDocument } from './parseWorkflowDocument';

const EDIT_DEBOUNCE_MS = 400;

export function useIsVsCodeWebview() {
  return isVsCodeWebview();
}

/**
 * Bidirectional sync between the visual editor and the VS Code custom document.
 */
export function useVsCodeWorkflowDocument({
  nodes,
  edges,
  workflowMetadata,
  workflowInfo,
  setNodes,
  setEdges,
  setWorkflowMetadata,
  setWorkflowInfo,
  resetHistory,
}) {
  const vscodeApi = useMemo(() => getVsCodeApi(), []);
  const [fileName, setFileName] = useState('');
  const [hostReady, setHostReady] = useState(false);
  const applyingHostUpdate = useRef(false);
  const debounceTimer = useRef(null);
  const lastPostedText = useRef(null);

  const applyDocumentText = useCallback(
    (text) => {
      applyingHostUpdate.current = true;
      try {
        const parsed = parseWorkflowDocument(text);
        setNodes(parsed.nodes);
        setEdges(parsed.edges);
        setWorkflowMetadata(parsed.workflowMetadata);
        setWorkflowInfo(parsed.workflowInfo);
        resetHistory({
          nodes: parsed.nodes,
          edges: parsed.edges,
          workflowMetadata: parsed.workflowMetadata,
        });
        const canonical = JSON.stringify(
          createServerlessWorkflow(
            parsed.nodes,
            parsed.edges,
            parsed.workflowMetadata,
            parsed.workflowInfo
          ),
          null,
          2
        );
        lastPostedText.current = canonical;
      } catch (err) {
        console.error('Failed to parse workflow document:', err);
      } finally {
        applyingHostUpdate.current = false;
      }
    },
    [setNodes, setEdges, setWorkflowMetadata, setWorkflowInfo, resetHistory]
  );

  useEffect(() => {
    if (!vscodeApi) {
      return undefined;
    }

    const onMessage = (event) => {
      const message = event.data;
      if (!message || typeof message !== 'object') {
        return;
      }

      if (message.type === 'init' || message.type === 'revert') {
        if (message.fileName) {
          setFileName(message.fileName);
        }
        applyDocumentText(message.text ?? '');
        setHostReady(true);
      }

      if (message.type === 'saved') {
        // Reserved for future UI feedback
      }
    };

    window.addEventListener('message', onMessage);
    vscodeApi.postMessage({ type: 'ready' });

    return () => {
      window.removeEventListener('message', onMessage);
    };
  }, [vscodeApi, applyDocumentText]);

  useEffect(() => {
    if (!vscodeApi || !hostReady || applyingHostUpdate.current) {
      return undefined;
    }

    const info = workflowInfo || DEFAULT_WORKFLOW_INFO;
    const workflow = createServerlessWorkflow(nodes, edges, workflowMetadata, info);
    const text = JSON.stringify(workflow, null, 2);

    if (text === lastPostedText.current) {
      return undefined;
    }

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      lastPostedText.current = text;
      vscodeApi.postMessage({ type: 'edit', text });
    }, EDIT_DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [vscodeApi, hostReady, nodes, edges, workflowMetadata, workflowInfo]);

  return { isVsCode: Boolean(vscodeApi), fileName };
}