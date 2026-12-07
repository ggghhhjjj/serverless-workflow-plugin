/**
 * Convert aggregated workflow-functions.json entries into Operations API list shape.
 */

function parseTags(tags) {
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

function shortHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

/**
 * @param {Array<{ relativePath: string, functions: object[] }>} fileEntries
 * @returns {{ operations: object[], categories: object[], fileCount: number }}
 */
export function workflowFunctionsToOperations(fileEntries) {
  const operations = [];
  const idCounts = new Map();

  for (const entry of fileEntries) {
    const { relativePath, functions } = entry;
    if (!Array.isArray(functions)) {
      continue;
    }

    for (const fn of functions) {
      if (!fn || !fn.operation) {
        continue;
      }

      let id = fn.operation;
      const seen = idCounts.get(id) || 0;
      if (seen > 0) {
        id = `${fn.operation}@${shortHash(relativePath)}`;
      }
      idCounts.set(fn.operation, seen + 1);

      const metadata = fn.metadata || {};
      const category = metadata.category || 'uncategorized';
      const name = fn.name || 'unnamed';

      operations.push({
        id,
        name,
        description: metadata.description || '',
        category,
        tags: parseTags(metadata.tags),
        icon: 'settings',
        version: metadata.version || '1.0.0',
        operation: fn.operation,
        sourceFile: relativePath,
        workflowFunction: {
          name: fn.name,
          type: fn.type || 'custom',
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

  const categoryCounts = operations.reduce((acc, op) => {
    const cat = op.category || 'uncategorized';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  const categories = Object.entries(categoryCounts).map(([id, count]) => ({
    id,
    name: id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, ' '),
    description: '',
    count,
  }));

  return {
    operations,
    categories,
    fileCount: fileEntries.length,
  };
}