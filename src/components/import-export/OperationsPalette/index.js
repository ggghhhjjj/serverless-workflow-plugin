import React, { useState, useEffect, useMemo } from 'react';
import {
 Search,
 Filter,
 Loader,
 RefreshCw,
 Mail,
 Database,
 Zap,
 Globe,
 Settings,
 AlertTriangle,
 Plus,
 Tag,
 ChevronDown,
 ChevronRight,
} from 'lucide-react';
import { useApiConfig, OPERATIONS_SOURCES } from '../../../hooks/useApiConfig';
import { useWorkspaceOperations } from '../../../hooks/useWorkspaceOperations';
import './OperationsPalette.css';

// Icon mapping for operation categories/types
const iconMap = {
 mail: Mail,
 database: Database,
 zap: Zap,
 globe: Globe,
 settings: Settings,
 // Add more icons as needed
};

const OperationsPalette = ({ onDragStart, onAddNode }) => {
 const { buildUrl, config } = useApiConfig();
 const isWorkspaceSource = config.operationsSource === OPERATIONS_SOURCES.workspace;

 const workspace = useWorkspaceOperations({ enabled: isWorkspaceSource });

 const [operations, setOperations] = useState([]);
 const [categories, setCategories] = useState([]);
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState(null);
 const [searchTerm, setSearchTerm] = useState('');
 const [selectedCategory, setSelectedCategory] = useState('all');
 const [expandedCategories, setExpandedCategories] = useState(new Set(['all']));

 useEffect(() => {
  if (isWorkspaceSource) {
   setOperations(workspace.operations);
   setCategories(workspace.categories);
   setLoading(workspace.loading);
   setError(workspace.error);
  }
 }, [
  isWorkspaceSource,
  workspace.operations,
  workspace.categories,
  workspace.loading,
  workspace.error,
 ]);

 const fetchOperationsFromServer = async () => {
  setLoading(true);
  setError(null);

  try {
   const params = new URLSearchParams();
   if (selectedCategory !== 'all') {
    params.append('category', selectedCategory);
   }
   if (searchTerm) {
    params.append('search', searchTerm);
   }
   params.append('limit', '100');

   const url = buildUrl(`/api/v1/operations?${params}`);
   const response = await fetch(url);

   if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
   }

   const data = await response.json();
   setOperations(data.operations || []);
   setCategories(data.categories || []);
  } catch (err) {
   console.error('Error fetching operations:', err);
   setError('Failed to load operations. Please check your API configuration.');
   setOperations([]);
   setCategories([]);
  } finally {
   setLoading(false);
  }
 };

 useEffect(() => {
  if (isWorkspaceSource) {
   return undefined;
  }
  fetchOperationsFromServer();
 }, [isWorkspaceSource]);

 useEffect(() => {
  if (isWorkspaceSource) {
   return undefined;
  }
  const timeoutId = setTimeout(() => {
   fetchOperationsFromServer();
  }, 300);

  return () => clearTimeout(timeoutId);
 }, [searchTerm, selectedCategory, isWorkspaceSource]);

 const refreshOperations = () => {
  if (isWorkspaceSource) {
   workspace.loadOperations();
  } else {
   fetchOperationsFromServer();
  }
 };

 const filterOperation = (operation) => {
  const term = searchTerm.toLowerCase();
  const matchesSearch =
   !term ||
   operation.name.toLowerCase().includes(term) ||
   (operation.description || '').toLowerCase().includes(term) ||
   (operation.operation || '').toLowerCase().includes(term) ||
   (operation.tags || []).some((tag) => tag.toLowerCase().includes(term));

  const matchesCategory =
   selectedCategory === 'all' || operation.category === selectedCategory;

  return matchesSearch && matchesCategory;
 };

 const groupedOperations = useMemo(() => {
  const sourceOps = isWorkspaceSource ? workspace.operations : operations;
  const filtered = sourceOps.filter(filterOperation);

  const grouped = filtered.reduce((acc, operation) => {
   const category = operation.category || 'uncategorized';
   if (!acc[category]) {
    acc[category] = [];
   }
   acc[category].push(operation);
   return acc;
  }, {});

  return grouped;
 }, [
  operations,
  workspace.operations,
  isWorkspaceSource,
  searchTerm,
  selectedCategory,
 ]);

 const displayCategories = isWorkspaceSource ? workspace.categories : categories;

 const buildOperationPayload = (operation) => ({
  id: operation.id,
  name: operation.name,
  description: operation.description,
  category: operation.category,
  tags: operation.tags,
  template: operation.template,
  errorHandling: operation.errorHandling,
  metadata: operation.metadata,
  operation: operation.operation,
  workflowFunction: operation.workflowFunction,
 });

 const handleDragStart = (event, operation) => {
  onDragStart(event, 'operation', buildOperationPayload(operation));
 };

 const handleAddOperation = (operation) => {
  onAddNode(buildOperationPayload(operation));
 };

 const toggleCategory = (categoryId) => {
  const newExpanded = new Set(expandedCategories);
  if (newExpanded.has(categoryId)) {
   newExpanded.delete(categoryId);
  } else {
   newExpanded.add(categoryId);
  }
  setExpandedCategories(newExpanded);
 };

 const getOperationIcon = (operation) => {
  const iconName = operation.icon || 'settings';
  const IconComponent = iconMap[iconName] || Settings;
  return IconComponent;
 };

 const getCategoryInfo = (categoryId) => {
  return (
   displayCategories.find((cat) => cat.id === categoryId) || {
    id: categoryId,
    name: categoryId.charAt(0).toUpperCase() + categoryId.slice(1),
    description: '',
    count: 0,
   }
  );
 };

 const showLoading = isWorkspaceSource ? workspace.loading && workspace.operations.length === 0 : loading && operations.length === 0;
 const showError = isWorkspaceSource ? workspace.error : error;

 if (showLoading) {
  return (
   <div className="operations-palette">
    <div className="loading-state">
     <Loader className="animate-spin" size={24} />
     <p>Loading operations...</p>
    </div>
   </div>
  );
 }

 return (
  <div className="operations-palette">
   <div className="operations-header">
    <h3>Operations Library</h3>
    <button
     className="refresh-btn"
     onClick={refreshOperations}
     disabled={isWorkspaceSource ? workspace.loading : loading}
     title="Refresh operations"
    >
     <RefreshCw size={16} className={(isWorkspaceSource ? workspace.loading : loading) ? 'animate-spin' : ''} />
    </button>
   </div>

   {isWorkspaceSource && workspace.fileCount > 0 && (
    <p className="operations-workspace-hint">
     Loaded from {workspace.fileCount} workflow-functions.json file
     {workspace.fileCount !== 1 ? 's' : ''} in the workspace.
    </p>
   )}

   <div className="operations-filters">
    <div className="search-box">
     <Search size={16} />
     <input
      type="text"
      placeholder="Search operations..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
     />
    </div>

    <div className="category-filter">
     <Filter size={16} />
     <select
      value={selectedCategory}
      onChange={(e) => setSelectedCategory(e.target.value)}
     >
      <option value="all">All Categories</option>
      {displayCategories.map((category) => (
       <option key={category.id} value={category.id}>
        {category.name} ({category.count})
       </option>
      ))}
     </select>
    </div>
   </div>

   {showError && (
    <div className="error-state">
     <AlertTriangle size={20} />
     <p>{showError}</p>
     <button onClick={refreshOperations} className="retry-btn">
      Try Again
     </button>
    </div>
   )}

   <div className="operations-list">
    {Object.keys(groupedOperations).length === 0 && !showLoading && (
     <div className="empty-state">
      <p>No operations found.</p>
      {searchTerm && (
       <button onClick={() => setSearchTerm('')} className="clear-search-btn">
        Clear search
       </button>
      )}
     </div>
    )}

    {Object.entries(groupedOperations).map(([categoryId, categoryOperations]) => {
     const categoryInfo = getCategoryInfo(categoryId);
     const isExpanded = expandedCategories.has(categoryId);

     return (
      <div key={categoryId} className="operations-category">
       <div className="category-header" onClick={() => toggleCategory(categoryId)}>
        {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <span className="category-name">{categoryInfo.name}</span>
        <span className="category-count">({categoryOperations.length})</span>
       </div>

       {isExpanded && (
        <div className="category-operations">
         {categoryOperations.map((operation) => {
          const IconComponent = getOperationIcon(operation);
          const titleParts = [operation.description];
          if (operation.sourceFile) {
           titleParts.push(`Source: ${operation.sourceFile}`);
          }

          return (
           <div
            key={operation.id}
            className="operation-item"
            draggable
            onDragStart={(e) => handleDragStart(e, operation)}
            onClick={() => handleAddOperation(operation)}
            title={titleParts.filter(Boolean).join('\n')}
           >
            <div className="operation-header">
             <IconComponent size={16} />
             <span className="operation-name">{operation.name}</span>
             <Plus size={14} className="add-icon" />
            </div>

            <p className="operation-description">{operation.description}</p>

            {operation.operation && (
             <p className="operation-uri" title={operation.operation}>
              {operation.operation}
             </p>
            )}

            {operation.tags && operation.tags.length > 0 && (
             <div className="operation-tags">
              {operation.tags.slice(0, 3).map((tag) => (
               <span key={tag} className="operation-tag">
                <Tag size={10} />
                {tag}
               </span>
              ))}
              {operation.tags.length > 3 && (
               <span className="operation-tag more">+{operation.tags.length - 3}</span>
              )}
             </div>
            )}

            <div className="operation-meta">
             <span className="operation-version">v{operation.version}</span>
             {operation.template && operation.template.actions && (
              <span className="action-count">
               {operation.template.actions.length} action
               {operation.template.actions.length !== 1 ? 's' : ''}
              </span>
             )}
            </div>
           </div>
          );
         })}
        </div>
       )}
      </div>
     );
    })}
   </div>
  </div>
 );
};

export default OperationsPalette;