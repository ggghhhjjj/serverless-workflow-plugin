import { v4 as uuidv4 } from 'uuid';
import { validateAndProcessWorkflow } from '../components/import-export/JsonImporter/utils/workflowValidator';
import { convertWorkflowToReactFlow } from '../components/import-export/JsonImporter/utils/workflowConverter';
import {
  defaultInitialEdges,
  defaultInitialNodes,
} from '../lib/src';

export const DEFAULT_WORKFLOW_INFO = {
  id: 'my-workflow',
  version: '1.0',
  name: 'My Workflow',
  description: 'Generated serverless workflow',
};

/**
 * Parse on-disk JSON into editor state (nodes, edges, metadata, workflowInfo).
 */
export function parseWorkflowDocument(jsonString) {
  const trimmed = (jsonString || '').trim();
  if (!trimmed) {
    return {
      nodes: defaultInitialNodes,
      edges: defaultInitialEdges,
      workflowMetadata: null,
      workflowInfo: { ...DEFAULT_WORKFLOW_INFO },
    };
  }

  const result = validateAndProcessWorkflow(trimmed);

  if (result.type === 'react-flow') {
    return {
      nodes: result.nodes,
      edges: result.edges,
      workflowMetadata: result.workflowMetadata,
      workflowInfo: workflowInfoFromReactFlowExport(trimmed),
    };
  }

  const { workflowData } = result;
  const retryPolicyNameToId = {};
  const retryPolicies = (workflowData.retries || workflowData.retryPolicies || []).map(
    (policy) => {
      const id = uuidv4();
      retryPolicyNameToId[policy.name] = id;
      return { ...policy, id };
    }
  );

  const { nodes, edges } = convertWorkflowToReactFlow(workflowData, retryPolicyNameToId);
  const workflowFunctions = Array.isArray(workflowData.functions) ? workflowData.functions : [];
  let workflowMetadata = null;
  if (retryPolicies.length > 0 || workflowFunctions.length > 0) {
    workflowMetadata = {};
    if (retryPolicies.length > 0) {
      workflowMetadata.retryPolicies = retryPolicies;
    }
    if (workflowFunctions.length > 0) {
      workflowMetadata.functions = workflowFunctions;
    }
  }

  return {
    nodes,
    edges,
    workflowMetadata,
    workflowInfo: {
      id: workflowData.id || DEFAULT_WORKFLOW_INFO.id,
      version: workflowData.version || DEFAULT_WORKFLOW_INFO.version,
      name: workflowData.name || DEFAULT_WORKFLOW_INFO.name,
      description: workflowData.description || DEFAULT_WORKFLOW_INFO.description,
    },
  };
}

function workflowInfoFromReactFlowExport(jsonString) {
  try {
    const data = JSON.parse(jsonString);
    const meta = data.metadata || {};
    return {
      id: data.id || DEFAULT_WORKFLOW_INFO.id,
      version: data.version || DEFAULT_WORKFLOW_INFO.version,
      name: meta.name || DEFAULT_WORKFLOW_INFO.name,
      description: meta.description || DEFAULT_WORKFLOW_INFO.description,
    };
  } catch {
    return { ...DEFAULT_WORKFLOW_INFO };
  }
}