/** Mirror of src/utils/workflowFunctionsToOperations.js for the extension host. */

export type WorkflowFunction = {
  name?: string;
  type?: string;
  operation?: string;
  metadata?: {
    description?: string;
    category?: string;
    version?: string;
    tags?: string | string[];
  };
};

function parseTags(tags: string | string[] | undefined): string[] {
  if (!tags) {
    return [];
  }
  if (Array.isArray(tags)) {
    return tags.map(String);
  }
  return String(tags)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

function shortHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export function workflowFunctionsToOperations(
  fileEntries: Array<{ relativePath: string; functions: WorkflowFunction[] }>
) {
  const operations: Record<string, unknown>[] = [];
  const idCounts = new Map<string, number>();

  for (const entry of fileEntries) {
    const { relativePath, functions } = entry;
    if (!Array.isArray(functions)) {
      continue;
    }

    for (const fn of functions) {
      if (!fn?.operation) {
        continue;
      }

      let id = fn.operation;
      const seen = idCounts.get(id) ?? 0;
      if (seen > 0) {
        id = `${fn.operation}@${shortHash(relativePath)}`;
      }
      idCounts.set(fn.operation, seen + 1);

      const metadata = fn.metadata ?? {};
      const category = metadata.category ?? 'uncategorized';
      const name = fn.name ?? 'unnamed';

      operations.push({
        id,
        name,
        description: metadata.description ?? '',
        category,
        tags: parseTags(metadata.tags),
        icon: 'settings',
        version: metadata.version ?? '1.0.0',
        operation: fn.operation,
        sourceFile: relativePath,
        workflowFunction: {
          name: fn.name,
          type: fn.type ?? 'custom',
          operation: fn.operation,
          ...(fn.metadata ? { metadata: fn.metadata } : {}),
        },
        template: {
          actions: [
            {
              name: `${name}Action`,
              functionRef: {
                refName: name,
                arguments: {},
              },
            },
          ],
        },
      });
    }
  }

  const categoryCounts: Record<string, number> = {};
  for (const op of operations) {
    const cat = (op.category as string) || 'uncategorized';
    categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1;
  }

  const categories = Object.entries(categoryCounts).map(([catId, count]) => ({
    id: catId,
    name: catId.charAt(0).toUpperCase() + catId.slice(1).replace(/-/g, ' '),
    description: '',
    count,
  }));

  return {
    operations,
    categories,
    fileCount: fileEntries.length,
  };
}