import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { X, Upload, FileText, AlertCircle } from 'lucide-react';
import { useImportCollection } from '../hooks/useCollections';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ImportModal({ isOpen, onClose }: ImportModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  
  const importCollection = useImportCollection();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setFileName(file.name);
    setError('');

    const baseName = file.name.replace(/\.env.*$/, '').replace(/[^a-zA-Z0-9]/g, '-');
    if (!name) {
      setName(baseName || 'imported');
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setContent(text);
    };
    reader.onerror = () => {
      setError('Failed to read file');
    };
    reader.readAsText(file);
  }, [name]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.env', '.env.*', '.txt'],
    },
    maxFiles: 1,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter a collection name');
      return;
    }

    if (!content.trim()) {
      setError('Please upload or paste your .env content');
      return;
    }

    try {
      await importCollection.mutateAsync({
        name: name.trim(),
        content: content.trim(),
        description: description.trim() || undefined,
      });
      onClose();
      resetForm();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setContent('');
    setFileName('');
    setError('');
  };

  const handleClose = () => {
    onClose();
    resetForm();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative w-full max-w-lg max-h-[90vh] overflow-auto"
          >
            <div className="glass rounded-2xl shadow-2xl">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-surface-700">
                <h2 className="text-xl font-semibold">Import Environment</h2>
                <button
                  onClick={handleClose}
                  className="p-2 text-surface-400 hover:text-surface-200 hover:bg-surface-700 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Dropzone */}
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
                    ${isDragActive 
                      ? 'border-brand-400 bg-brand-500/10' 
                      : 'border-surface-600 hover:border-surface-500 hover:bg-surface-800/50'
                    }
                    ${content ? 'border-green-500/50 bg-green-500/5' : ''}
                  `}
                >
                  <input {...getInputProps()} />
                  {content ? (
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="w-10 h-10 text-green-400" />
                      <p className="text-green-400 font-medium">{fileName}</p>
                      <p className="text-sm text-surface-400">
                        {content.split('\n').filter(l => l.trim() && !l.startsWith('#')).length} variables detected
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="w-10 h-10 text-surface-400" />
                      <p className="text-surface-300">
                        {isDragActive ? 'Drop your .env file here' : 'Drag & drop your .env file'}
                      </p>
                      <p className="text-sm text-surface-500">or click to browse</p>
                    </div>
                  )}
                </div>

                {/* Or paste */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-surface-700" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="px-3 bg-surface-800 text-sm text-surface-500">or paste content</span>
                  </div>
                </div>

                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="DATABASE_URL=postgres://...&#10;API_KEY=sk_live_..."
                  className="w-full h-32 px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
                />

                {/* Collection name */}
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-2">
                    Collection name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., staging, production"
                    className="w-full px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-2">
                    Description (optional)
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g., Staging environment variables"
                    className="w-full px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
                  />
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 text-surface-300 hover:text-surface-100 hover:bg-surface-700 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={importCollection.isPending}
                    className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {importCollection.isPending ? 'Importing...' : 'Import Collection'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

