import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Monitor, 
  ChevronDown, 
  ChevronUp, 
  Download,
  Loader2,
  CheckCircle,
  FolderOpen
} from 'lucide-react';
import clsx from 'clsx';
import type { Peer } from '@envshare/shared';
import { usePullCollection } from '../hooks/usePeers';
import { ConflictModal } from './ConflictModal';

interface ConflictState {
  peerId: string;
  collectionId: string;
  remoteName: string;
  existingName: string;
}

interface PeerCardProps {
  peer: Peer;
}

export function PeerCard({ peer }: PeerCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [pulledCollections, setPulledCollections] = useState<Set<string>>(new Set());
  const [conflict, setConflict] = useState<ConflictState | null>(null);
  const [pullingId, setPullingId] = useState<string | null>(null);
  
  const pullCollection = usePullCollection();

  const handlePull = async (collectionId: string, collectionName: string, options?: { overwrite?: boolean; newName?: string }) => {
    setPullingId(collectionId);
    try {
      await pullCollection.mutateAsync({ 
        peerId: peer.id, 
        collectionId,
        ...options 
      });
      setPulledCollections(prev => new Set(prev).add(collectionId));
      setConflict(null);
    } catch (error: any) {
      if (error.message === 'conflict' && error.conflict) {
        setConflict({
          peerId: peer.id,
          collectionId,
          remoteName: error.conflict.remoteName || collectionName,
          existingName: error.conflict.existingName || collectionName,
        });
      }
    } finally {
      setPullingId(null);
    }
  };

  const handleOverwrite = async () => {
    if (!conflict) return;
    await handlePull(conflict.collectionId, conflict.remoteName, { overwrite: true });
  };

  const handleRename = async (newName: string) => {
    if (!conflict) return;
    await handlePull(conflict.collectionId, conflict.remoteName, { newName });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-xl overflow-hidden"
    >
      <div
        className="p-4 cursor-pointer hover:bg-surface-800/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-lg bg-surface-700 flex items-center justify-center">
                <Monitor className="w-5 h-5 text-surface-400" />
              </div>
              <div className={clsx(
                'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface-800',
                peer.isOnline ? 'bg-green-400' : 'bg-surface-500'
              )} />
            </div>
            <div>
              <h3 className="font-semibold text-surface-100">{peer.name}</h3>
              <p className="text-sm text-surface-400">
                {peer.host}:{peer.port}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 text-xs font-medium bg-surface-700 text-surface-300 rounded-full">
              {peer.collections.length} collection{peer.collections.length !== 1 ? 's' : ''}
            </span>
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-surface-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-surface-400" />
            )}
          </div>
        </div>
      </div>

      {isExpanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="border-t border-surface-700"
        >
          {peer.collections.length === 0 ? (
            <div className="p-8 text-center text-surface-500">
              No collections available from this peer
            </div>
          ) : (
            <div className="divide-y divide-surface-700/50">
              {peer.collections.map((collection) => {
                const isPulled = pulledCollections.has(collection.id);
                const isCurrentlyPulling = pullingId === collection.id;
                
                return (
                  <div
                    key={collection.id}
                    className="px-4 py-3 flex items-center justify-between hover:bg-surface-800/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center">
                        <FolderOpen className="w-4 h-4 text-brand-400" />
                      </div>
                      <div>
                        <p className="font-medium text-surface-200">{collection.name}</p>
                        <p className="text-sm text-surface-500">
                          {collection.variableCount} variable{collection.variableCount !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        handlePull(collection.id, collection.name);
                      }}
                      disabled={isPulled || isCurrentlyPulling}
                      className={clsx(
                        'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                        isPulled
                          ? 'bg-green-500/20 text-green-400 cursor-default'
                          : 'bg-brand-500/20 text-brand-400 hover:bg-brand-500/30'
                      )}
                    >
                      {isCurrentlyPulling ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Pulling...
                        </>
                      ) : isPulled ? (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Pulled
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          Pull
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      <ConflictModal
        isOpen={conflict !== null}
        remoteName={conflict?.remoteName || ''}
        existingName={conflict?.existingName || ''}
        onOverwrite={handleOverwrite}
        onRename={handleRename}
        onCancel={() => setConflict(null)}
      />
    </motion.div>
  );
}
