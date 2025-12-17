import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  Users, 
  Key, 
  ArrowRight, 
  Copy,
  CheckCircle,
  Loader2
} from 'lucide-react';
import { useCreateTeam, useJoinTeam } from '../hooks/useSettings';
import toast from 'react-hot-toast';

interface OnboardingProps {
  onComplete: () => void;
}

type Step = 'welcome' | 'choice' | 'create' | 'join' | 'complete';

export function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState<Step>('welcome');
  const [teamName, setTeamName] = useState('');
  const [teamKey, setTeamKey] = useState('');
  const [generatedKey, setGeneratedKey] = useState('');
  const [copied, setCopied] = useState(false);

  const createTeam = useCreateTeam();
  const joinTeam = useJoinTeam();

  const handleCreateTeam = async () => {
    if (!teamName.trim()) {
      toast.error('Please enter a team name');
      return;
    }

    try {
      const result = await createTeam.mutateAsync(teamName.trim());
      setGeneratedKey(result.teamKey);
      setStep('complete');
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleJoinTeam = async () => {
    if (!teamKey.trim()) {
      toast.error('Please enter the team key');
      return;
    }

    try {
      await joinTeam.mutateAsync({ teamKey: teamKey.trim() });
      onComplete();
    } catch (error) {
      // Error handled by mutation
    }
  };

  const copyKey = () => {
    navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    toast.success('Team key copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSkip = () => {
    onComplete();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <AnimatePresence mode="wait">
          {/* Welcome Step */}
          {step === 'welcome' && (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center"
            >
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
                className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shadow-lg glow"
              >
                <Shield className="w-10 h-10 text-white" />
              </motion.div>
              
              <h1 className="text-3xl font-bold text-surface-100 mb-3">
                Welcome to EnvShare
              </h1>
              <p className="text-surface-400 mb-8 max-w-sm mx-auto">
                Securely share environment variables with your team. No more secrets in Slack!
              </p>

              <div className="space-y-3">
                <button
                  onClick={() => setStep('choice')}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-colors"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={handleSkip}
                  className="w-full px-6 py-3 text-surface-400 hover:text-surface-200 font-medium rounded-xl transition-colors"
                >
                  Skip for now
                </button>
              </div>
            </motion.div>
          )}

          {/* Choice Step */}
          {step === 'choice' && (
            <motion.div
              key="choice"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h2 className="text-2xl font-bold text-surface-100 mb-2 text-center">
                Set Up Your Team
              </h2>
              <p className="text-surface-400 mb-8 text-center">
                Teams enable encrypted sharing between members
              </p>

              <div className="grid gap-4">
                <button
                  onClick={() => setStep('create')}
                  className="glass p-6 rounded-xl text-left hover:bg-surface-800/50 transition-colors group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-brand-500/20 flex items-center justify-center group-hover:bg-brand-500/30 transition-colors">
                      <Users className="w-6 h-6 text-brand-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-surface-100 mb-1">
                        Create a new team
                      </h3>
                      <p className="text-sm text-surface-400">
                        Start fresh and invite your teammates with a shareable key
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-surface-500 group-hover:text-brand-400 transition-colors mt-1" />
                  </div>
                </button>

                <button
                  onClick={() => setStep('join')}
                  className="glass p-6 rounded-xl text-left hover:bg-surface-800/50 transition-colors group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center group-hover:bg-green-500/30 transition-colors">
                      <Key className="w-6 h-6 text-green-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-surface-100 mb-1">
                        Join existing team
                      </h3>
                      <p className="text-sm text-surface-400">
                        Enter a team key shared by your teammate
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-surface-500 group-hover:text-green-400 transition-colors mt-1" />
                  </div>
                </button>
              </div>

              <button
                onClick={handleSkip}
                className="w-full mt-6 px-6 py-3 text-surface-400 hover:text-surface-200 font-medium rounded-xl transition-colors"
              >
                Skip for now
              </button>
            </motion.div>
          )}

          {/* Create Team Step */}
          {step === 'create' && (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="glass rounded-2xl p-8"
            >
              <h2 className="text-2xl font-bold text-surface-100 mb-2">
                Create Your Team
              </h2>
              <p className="text-surface-400 mb-6">
                Choose a name for your team
              </p>

              <div className="mb-6">
                <label className="block text-sm font-medium text-surface-300 mb-2">
                  Team Name
                </label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g., Acme Engineering"
                  className="w-full px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep('choice')}
                  className="flex-1 px-4 py-3 text-surface-300 hover:text-surface-100 hover:bg-surface-700 font-medium rounded-xl transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleCreateTeam}
                  disabled={createTeam.isPending || !teamName.trim()}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50"
                >
                  {createTeam.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Team'
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* Join Team Step */}
          {step === 'join' && (
            <motion.div
              key="join"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="glass rounded-2xl p-8"
            >
              <h2 className="text-2xl font-bold text-surface-100 mb-2">
                Join a Team
              </h2>
              <p className="text-surface-400 mb-6">
                Enter the team key shared by your teammate
              </p>

              <div className="mb-6">
                <label className="block text-sm font-medium text-surface-300 mb-2">
                  Team Key
                </label>
                <input
                  type="text"
                  value={teamKey}
                  onChange={(e) => setTeamKey(e.target.value)}
                  placeholder="envshare_xxxx_xxxxxxxx..."
                  className="w-full px-4 py-3 bg-surface-900 border border-surface-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep('choice')}
                  className="flex-1 px-4 py-3 text-surface-300 hover:text-surface-100 hover:bg-surface-700 font-medium rounded-xl transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleJoinTeam}
                  disabled={joinTeam.isPending || !teamKey.trim()}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-500 hover:bg-green-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50"
                >
                  {joinTeam.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Joining...
                    </>
                  ) : (
                    'Join Team'
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* Complete Step */}
          {step === 'complete' && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="glass rounded-2xl p-8 text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
                className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center"
              >
                <CheckCircle className="w-8 h-8 text-green-400" />
              </motion.div>

              <h2 className="text-2xl font-bold text-surface-100 mb-2">
                Team Created!
              </h2>
              <p className="text-surface-400 mb-6">
                Share this key with your teammates (one time only!)
              </p>

              <div className="relative mb-6">
                <div className="p-4 bg-surface-900 border border-surface-700 rounded-xl font-mono text-sm text-brand-300 break-all">
                  {generatedKey}
                </div>
                <button
                  onClick={copyKey}
                  className="absolute top-2 right-2 p-2 text-surface-400 hover:text-surface-200 hover:bg-surface-700 rounded-lg transition-colors"
                >
                  {copied ? (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  ) : (
                    <Copy className="w-5 h-5" />
                  )}
                </button>
              </div>

              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg text-left mb-6">
                <p className="text-sm text-amber-200">
                  ⚠️ <strong>Important:</strong> Save this key somewhere safe. It's only shown once 
                  and is needed for teammates to join.
                </p>
              </div>

              <button
                onClick={onComplete}
                className="w-full px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-colors"
              >
                Continue to Dashboard
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

