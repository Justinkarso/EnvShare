import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Wifi, 
  WifiOff, 
  Shield, 
  LogOut,
  Save,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { useSettings, useUpdateSettings, useLeaveTeam } from '../hooks/useSettings';

export function Settings() {
  const { data: settings, isLoading } = useSettings();
  const updateSettings = useUpdateSettings();
  const leaveTeam = useLeaveTeam();
  
  const [deviceName, setDeviceName] = useState(settings?.deviceName ?? '');
  const [sharingEnabled, setSharingEnabled] = useState(settings?.sharingEnabled ?? true);
  const [hasChanges, setHasChanges] = useState(false);

  useState(() => {
    if (settings) {
      setDeviceName(settings.deviceName);
      setSharingEnabled(settings.sharingEnabled);
    }
  });

  const handleSave = async () => {
    await updateSettings.mutateAsync({
      deviceName,
      sharingEnabled,
    });
    setHasChanges(false);
  };

  const handleChange = (setter: (v: any) => void, value: any) => {
    setter(value);
    setHasChanges(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-surface-100">Settings</h1>
        <p className="text-surface-400 mt-1">
          Configure your EnvShare preferences
        </p>
      </div>

      {/* Device Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-xl p-6 space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-brand-500/20 flex items-center justify-center">
            <User className="w-5 h-5 text-brand-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-surface-100">Device</h2>
            <p className="text-sm text-surface-400">How you appear to other peers</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-surface-300 mb-2">
            Device Name
          </label>
          <input
            type="text"
            value={deviceName}
            onChange={(e) => handleChange(setDeviceName, e.target.value)}
            className="w-full px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
          />
          <p className="text-sm text-surface-500 mt-2">
            This name is shown to other peers when they discover you
          </p>
        </div>
      </motion.div>

      {/* Sharing Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass rounded-xl p-6 space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg ${sharingEnabled ? 'bg-green-500/20' : 'bg-surface-700'} flex items-center justify-center`}>
            {sharingEnabled ? (
              <Wifi className="w-5 h-5 text-green-400" />
            ) : (
              <WifiOff className="w-5 h-5 text-surface-500" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-surface-100">Sharing</h2>
            <p className="text-sm text-surface-400">Control your network visibility</p>
          </div>
        </div>

        <div className="flex items-center justify-between p-4 bg-surface-900/50 rounded-xl">
          <div>
            <p className="font-medium text-surface-200">Enable Discovery</p>
            <p className="text-sm text-surface-400">
              Allow other peers to discover and connect to you
            </p>
          </div>
          <button
            onClick={() => handleChange(setSharingEnabled, !sharingEnabled)}
            className={`relative w-14 h-8 rounded-full transition-colors ${
              sharingEnabled ? 'bg-brand-500' : 'bg-surface-600'
            }`}
          >
            <motion.div
              className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md"
              animate={{ left: sharingEnabled ? '28px' : '4px' }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          </button>
        </div>
      </motion.div>

      {/* Team Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass rounded-xl p-6 space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-surface-100">Team</h2>
            <p className="text-sm text-surface-400">Encrypted sharing with your team</p>
          </div>
        </div>

        {settings?.team ? (
          <div className="space-y-4">
            <div className="p-4 bg-surface-900/50 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-surface-400">Team Name</p>
                  <p className="font-medium text-surface-200">{settings.team.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-surface-400">Team ID</p>
                  <p className="font-mono text-sm text-surface-300">{settings.team.id}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
              <p className="text-sm text-amber-200">
                Leaving the team will prevent you from sharing encrypted collections
              </p>
            </div>

            <button
              onClick={() => {
                if (confirm('Are you sure you want to leave this team?')) {
                  leaveTeam.mutate();
                }
              }}
              disabled={leaveTeam.isPending}
              className="flex items-center gap-2 px-4 py-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              {leaveTeam.isPending ? 'Leaving...' : 'Leave Team'}
            </button>
          </div>
        ) : (
          <div className="p-8 text-center">
            <p className="text-surface-400 mb-2">No team configured</p>
            <p className="text-sm text-surface-500">
              Create or join a team during onboarding to enable encrypted sharing
            </p>
          </div>
        )}
      </motion.div>

      {/* Save Button */}
      {hasChanges && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="sticky bottom-8"
        >
          <button
            onClick={handleSave}
            disabled={updateSettings.isPending}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50"
          >
            {updateSettings.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </motion.div>
      )}
    </div>
  );
}

