import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  FolderOpen, 
  ChevronDown, 
  ChevronUp,
  Eye,
  EyeOff,
  Copy,
  Download,
  Trash2,
  Edit2,
  Key
} from 'lucide-react';
import clsx from 'clsx';
import type { Collection, CollectionSummary } from '@envshare/shared';
import { useCollection, useDeleteCollection, useExportCollection } from '../hooks/useCollections';
import toast from 'react-hot-toast';

interface CollectionCardProps {
  collection: CollectionSummary;
  onEdit?: (collection: Collection) => void;
}

export function CollectionCard({ collection, onEdit }: CollectionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(new Set());
  
  const { data: fullCollection, isLoading } = useCollection(isExpanded ? collection.id : '');
  const deleteCollection = useDeleteCollection();
  const exportCollection = useExportCollection();

  const toggleReveal = (key: string) => {
    const newSet = new Set(revealedKeys);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }
    setRevealedKeys(newSet);
  };

  const copyValue = (value: string) => {
    navigator.clipboard.writeText(value);
    toast.success('Copied to clipboard!');
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) return `${diffDays}d ago`;
    if (diffHours > 0) return `${diffHours}h ago`;
    if (diffMins > 0) return `${diffMins}m ago`;
    return 'just now';
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div
        className="p-4 cursor-pointer hover:bg-surface-800/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-brand-500/20 flex items-center justify-center">
              <FolderOpen className="w-5 h-5 text-brand-400" />
            </div>
            <div>
              <h3 className="font-semibold text-surface-100">{collection.name}</h3>
              <p className="text-sm text-surface-400">
                {collection.variableCount} variable{collection.variableCount !== 1 ? 's' : ''}
                {' • '}
                Updated {formatTimeAgo(collection.updatedAt)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                exportCollection.mutate(collection.id);
              }}
              className="p-2 text-surface-400 hover:text-surface-200 hover:bg-surface-700 rounded-lg transition-colors"
              title="Export as .env"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (confirm('Are you sure you want to delete this collection?')) {
                  deleteCollection.mutate(collection.id);
                }
              }}
              className="p-2 text-surface-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-surface-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-surface-400" />
            )}
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="border-t border-surface-700"
        >
          {isLoading ? (
            <div className="p-4 space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 shimmer rounded-lg" />
              ))}
            </div>
          ) : fullCollection?.variables.length === 0 ? (
            <div className="p-8 text-center text-surface-500">
              No variables in this collection yet
            </div>
          ) : (
            <div className="divide-y divide-surface-700/50">
              {fullCollection?.variables.map((variable) => (
                <div
                  key={variable.key}
                  className="px-4 py-3 flex items-center justify-between hover:bg-surface-800/30 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={clsx(
                      'w-6 h-6 rounded flex items-center justify-center flex-shrink-0',
                      variable.isSecret 
                        ? 'bg-amber-500/20 text-amber-400' 
                        : 'bg-surface-700 text-surface-400'
                    )}>
                      <Key className="w-3 h-3" />
                    </div>
                    <code className="text-sm font-mono text-brand-300 truncate">
                      {variable.key}
                    </code>
                    <span className="text-surface-600">=</span>
                    <code className="text-sm font-mono text-surface-300 truncate flex-1">
                      {variable.isSecret && !revealedKeys.has(variable.key)
                        ? '••••••••••••••••'
                        : variable.value}
                    </code>
                  </div>
                  <div className="flex items-center gap-1 ml-4">
                    {variable.isSecret && (
                      <button
                        onClick={() => toggleReveal(variable.key)}
                        className="p-1.5 text-surface-400 hover:text-surface-200 rounded transition-colors"
                        title={revealedKeys.has(variable.key) ? 'Hide' : 'Reveal'}
                      >
                        {revealedKeys.has(variable.key) ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => copyValue(variable.value)}
                      className="p-1.5 text-surface-400 hover:text-surface-200 rounded transition-colors"
                      title="Copy value"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="p-4 bg-surface-900/50 flex items-center justify-between">
            <button
              onClick={() => fullCollection && onEdit?.(fullCollection)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-surface-300 hover:text-surface-100 hover:bg-surface-700 rounded-lg transition-colors"
            >
              <Edit2 className="w-4 h-4" />
              Edit variables
            </button>
            <span className="text-xs text-surface-500">
              Version {fullCollection?.version ?? 1}
            </span>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

