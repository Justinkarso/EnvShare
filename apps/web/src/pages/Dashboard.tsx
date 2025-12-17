import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, FolderOpen, Upload } from 'lucide-react';
import { CollectionCard } from '../components/CollectionCard';
import { ImportModal } from '../components/ImportModal';
import { EditModal } from '../components/EditModal';
import { useCollections } from '../hooks/useCollections';
import type { Collection } from '@envshare/shared';

export function Dashboard() {
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const { data: collections, isLoading } = useCollections();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-100">Your Collections</h1>
          <p className="text-surface-400 mt-1">
            Manage and share your environment variables securely
          </p>
        </div>
        <button
          onClick={() => setShowImportModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-colors glow-sm"
        >
          <Upload className="w-4 h-4" />
          Import .env
        </button>
      </div>

      {/* Collections Grid */}
      {isLoading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 shimmer rounded-xl" />
          ))}
        </div>
      ) : collections?.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-16 px-8 glass rounded-2xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-surface-800 flex items-center justify-center mb-4">
            <FolderOpen className="w-8 h-8 text-surface-500" />
          </div>
          <h3 className="text-lg font-semibold text-surface-200 mb-2">
            No collections yet
          </h3>
          <p className="text-surface-400 text-center max-w-sm mb-6">
            Import your first .env file to start sharing environment variables with your team
          </p>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
            Import your first .env
          </button>
        </motion.div>
      ) : (
        <div className="grid gap-4">
          {collections?.map((collection, index) => (
            <motion.div
              key={collection.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <CollectionCard 
                collection={collection} 
                onEdit={(col) => setEditingCollection(col)}
              />
            </motion.div>
          ))}
        </div>
      )}

      {/* Import Modal */}
      <ImportModal 
        isOpen={showImportModal} 
        onClose={() => setShowImportModal(false)} 
      />

      {/* Edit Modal */}
      {editingCollection && (
        <EditModal
          collection={editingCollection}
          onClose={() => setEditingCollection(null)}
        />
      )}
    </div>
  );
}

