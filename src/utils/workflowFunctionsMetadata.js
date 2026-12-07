/**
 * Upsert a Serverless Workflow function definition into workflowMetadata.functions by operation URI.
 */
export function upsertWorkflowFunction(workflowMetadata, workflowFunction) {
  if (!workflowFunction?.operation) {
    return workflowMetadata;
  }

  const existing = workflowMetadata?.functions || [];
  const index = existing.findIndex((fn) => fn.operation === workflowFunction.operation);
  const entry = {
    name: workflowFunction.name,
    type: workflowFunction.type || 'custom',
    operation: workflowFunction.operation,
    ...(workflowFunction.metadata ? { metadata: workflowFunction.metadata } : {}),
  };

  let functions;
  if (index >= 0) {
    functions = existing.map((fn, i) => (i === index ? { ...fn, ...entry } : fn));
  } else {
    functions = [...existing, entry];
  }

  return {
    ...(workflowMetadata || {}),
    functions,
  };
}

export function mergeWorkflowMetadata(base, patch) {
  if (!patch) {
    return base;
  }
  return {
    ...(base || {}),
    ...patch,
    functions: patch.functions ?? base?.functions,
    retryPolicies: patch.retryPolicies ?? base?.retryPolicies,
  };
}