import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, RefreshCw, FilePlus } from 'lucide-react';

interface ConflictModalProps {
  isOpen: boolean;
  remoteName: string;
  existingName: string;
  onOverwrite: () => void;
  onRename: (newName: string) => void;
  onCancel: () => void;
}

export function ConflictModal({ 
  isOpen, 
  remoteName, 
  existingName, 
  onOverwrite, 
  onRename, 
  onCancel 
}: ConflictModalProps) {
  const [newName, setNewName] = useState(`${remoteName}-copy`);
  const [showRenameInput, setShowRenameInput] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNewName(`${remoteName}-copy`);
      setShowRenameInput(false);
    }
  }, [isOpen, remoteName]);

  const handleRename = () => {
    if (newName.trim()) {
      onRename(newName.trim());
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-md z-10"
        >
          <div className="bg-surface-800 border border-surface-700 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-center mb-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-amber-400" />
              </div>
            </div>

            <h2 className="text-xl font-semibold text-center text-surface-100 mb-2">
              Collection Already Exists
            </h2>
            
            <p className="text-surface-400 text-center mb-6">
              A collection named <strong className="text-surface-200">"{existingName}"</strong> already exists. 
              What would you like to do?
            </p>

            {!showRenameInput ? (
              <div className="space-y-3">
                <button
                  onClick={onOverwrite}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-xl transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Overwrite Existing
                </button>
                
                <button
                  onClick={() => setShowRenameInput(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-colors"
                >
                  <FilePlus className="w-4 h-4" />
                  Save with Different Name
                </button>
                
                <button
                  onClick={onCancel}
                  className="w-full px-4 py-3 text-surface-300 hover:text-surface-100 hover:bg-surface-700 font-medium rounded-xl transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-2">
                    New collection name
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
                    autoFocus
                  />
                </div>
                
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowRenameInput(false)}
                    className="flex-1 px-4 py-3 text-surface-300 hover:text-surface-100 hover:bg-surface-700 font-medium rounded-xl transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleRename}
                    disabled={!newName.trim()}
                    className="flex-1 px-4 py-3 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
}
