import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, Key, Save } from 'lucide-react';
import type { Collection, EnvVariable } from '@envshare/shared';
import { useUpdateCollection } from '../hooks/useCollections';

interface EditModalProps {
  collection: Collection | null;
  onClose: () => void;
}

export function EditModal({ collection, onClose }: EditModalProps) {
  const [variables, setVariables] = useState<EnvVariable[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  
  const updateCollection = useUpdateCollection();

  useEffect(() => {
    if (collection) {
      setVariables([...collection.variables]);
      setName(collection.name);
      setDescription(collection.description || '');
    }
  }, [collection]);

  const handleAddVariable = () => {
    setVariables([...variables, { key: '', value: '', isSecret: false }]);
  };

  const handleRemoveVariable = (index: number) => {
    setVariables(variables.filter((_, i) => i !== index));
  };

  const handleVariableChange = (index: number, field: keyof EnvVariable, value: string | boolean) => {
    const newVariables = [...variables];
    newVariables[index] = { ...newVariables[index], [field]: value };
    setVariables(newVariables);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collection) return;

    const filteredVariables = variables.filter(variable => variable.key.trim() !== '');

    await updateCollection.mutateAsync({
      id: collection.id,
      data: {
        name,
        description: description || undefined,
        variables: filteredVariables,
      },
    });
    onClose();
  };

  if (!collection) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-2xl max-h-[90vh] overflow-auto"
        >
          <div className="glass rounded-2xl shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-surface-700">
              <h2 className="text-xl font-semibold">Edit Collection</h2>
              <button
                onClick={onClose}
                className="p-2 text-surface-400 hover:text-surface-200 hover:bg-surface-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Collection name */}
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-2">
                  Collection name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-2">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description"
                  className="w-full px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
                />
              </div>

              {/* Variables */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-surface-300">
                    Variables ({variables.length})
                  </label>
                  <button
                    type="button"
                    onClick={handleAddVariable}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-brand-400 hover:bg-brand-500/10 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add variable
                  </button>
                </div>

                <div className="space-y-2 max-h-[40vh] overflow-y-auto">
                  {variables.map((variable, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 p-3 bg-surface-900/50 rounded-lg"
                    >
                      <button
                        type="button"
                        onClick={() => handleVariableChange(index, 'isSecret', !variable.isSecret)}
                        className={`p-2 rounded transition-colors ${
                          variable.isSecret
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-surface-700 text-surface-400 hover:text-surface-200'
                        }`}
                        title={variable.isSecret ? 'Secret (click to toggle)' : 'Not secret (click to toggle)'}
                      >
                        <Key className="w-4 h-4" />
                      </button>
                      <input
                        type="text"
                        value={variable.key}
                        onChange={(e) => handleVariableChange(index, 'key', e.target.value)}
                        placeholder="KEY"
                        className="flex-1 px-3 py-2 bg-surface-800 border border-surface-700 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                      />
                      <span className="text-surface-500">=</span>
                      <input
                        type={variable.isSecret ? 'password' : 'text'}
                        value={variable.value}
                        onChange={(e) => handleVariableChange(index, 'value', e.target.value)}
                        placeholder="value"
                        className="flex-[2] px-3 py-2 bg-surface-800 border border-surface-700 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveVariable(index)}
                        className="p-2 text-surface-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  {variables.length === 0 && (
                    <div className="text-center py-8 text-surface-500">
                      No variables yet. Click "Add variable" to start.
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-surface-300 hover:text-surface-100 hover:bg-surface-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateCollection.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {updateCollection.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

