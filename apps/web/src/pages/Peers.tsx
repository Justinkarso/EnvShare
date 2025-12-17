import { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Wifi, WifiOff, Plus, Loader2, Search } from 'lucide-react';
import { PeerCard } from '../components/PeerCard';
import { usePeers, useConnectPeer } from '../hooks/usePeers';
import { useSettings } from '../hooks/useSettings';

export function Peers() {
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [host, setHost] = useState('');
  const [port, setPort] = useState('3847');
  
  const { data: peers, isLoading } = usePeers();
  const { data: settings } = useSettings();
  const connectPeer = useConnectPeer();

  const onlinePeers = peers?.filter(p => p.isOnline) ?? [];
  const offlinePeers = peers?.filter(p => !p.isOnline) ?? [];

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!host.trim()) return;

    try {
      await connectPeer.mutateAsync({ 
        host: host.trim(), 
        port: parseInt(port, 10) || 3847 
      });
      setHost('');
      setPort('3847');
      setShowConnectForm(false);
    } catch (error) {
      // Error handled by mutation
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-100">Network Peers</h1>
          <p className="text-surface-400 mt-1">
            Discover and connect with teammates on your network
          </p>
        </div>
        <button
          onClick={() => setShowConnectForm(!showConnectForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-surface-800 hover:bg-surface-700 border border-surface-600 text-surface-200 font-medium rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" />
          Connect Manually
        </button>
      </div>

      {/* Network Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <Wifi className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-100">{onlinePeers.length}</p>
              <p className="text-sm text-surface-400">Online peers</p>
            </div>
          </div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-surface-700 flex items-center justify-center">
              <Users className="w-5 h-5 text-surface-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-100">
                {onlinePeers.reduce((acc, p) => acc + p.collections.length, 0)}
              </p>
              <p className="text-sm text-surface-400">Available collections</p>
            </div>
          </div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${settings?.sharingEnabled ? 'bg-brand-500/20' : 'bg-surface-700'} flex items-center justify-center`}>
              {settings?.sharingEnabled ? (
                <Wifi className="w-5 h-5 text-brand-400" />
              ) : (
                <WifiOff className="w-5 h-5 text-surface-500" />
              )}
            </div>
            <div>
              <p className="text-lg font-semibold text-surface-100">
                {settings?.sharingEnabled ? 'Discoverable' : 'Hidden'}
              </p>
              <p className="text-sm text-surface-400">Your status</p>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Connect Form */}
      {showConnectForm && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="glass rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold text-surface-100 mb-4">
            Connect to Remote Peer
          </h3>
          <form onSubmit={handleConnect} className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm text-surface-400 mb-1">Host / IP Address</label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="192.168.1.100 or hostname.local"
                className="w-full px-4 py-2.5 bg-surface-900 border border-surface-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
              />
            </div>
            <div className="w-32">
              <label className="block text-sm text-surface-400 mb-1">Port</label>
              <input
                type="text"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="3847"
                className="w-full px-4 py-2.5 bg-surface-900 border border-surface-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={connectPeer.isPending || !host.trim()}
                className="px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {connectPeer.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  'Connect'
                )}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Peers List */}
      {isLoading ? (
        <div className="grid gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-20 shimmer rounded-xl" />
          ))}
        </div>
      ) : peers?.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-16 px-8 glass rounded-2xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-surface-800 flex items-center justify-center mb-4">
            <Search className="w-8 h-8 text-surface-500" />
          </div>
          <h3 className="text-lg font-semibold text-surface-200 mb-2">
            No peers discovered
          </h3>
          <p className="text-surface-400 text-center max-w-sm mb-2">
            Make sure other team members are running EnvShare on the same network
          </p>
          <p className="text-sm text-surface-500 text-center">
            Peers are discovered automatically via mDNS
          </p>
        </motion.div>
      ) : (
        <div className="space-y-6">
          {/* Online Peers */}
          {onlinePeers.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-surface-400 uppercase tracking-wider mb-3">
                Online ({onlinePeers.length})
              </h2>
              <div className="grid gap-4">
                {onlinePeers.map((peer, index) => (
                  <motion.div
                    key={peer.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <PeerCard peer={peer} />
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Offline Peers */}
          {offlinePeers.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-surface-400 uppercase tracking-wider mb-3">
                Recently Seen ({offlinePeers.length})
              </h2>
              <div className="grid gap-4 opacity-60">
                {offlinePeers.map((peer) => (
                  <PeerCard key={peer.id} peer={peer} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

