import { ReactNode } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Settings as SettingsIcon,
  Shield,
  Wifi
} from 'lucide-react';
import clsx from 'clsx';
import { usePeers } from '../hooks/usePeers';
import { useSettings } from '../hooks/useSettings';

type Page = 'dashboard' | 'peers' | 'settings';

interface LayoutProps {
  children: ReactNode;
  currentPage: Page;
  onPageChange: (page: Page) => void;
}

const navItems = [
  { id: 'dashboard' as const, label: 'Collections', icon: LayoutDashboard },
  { id: 'peers' as const, label: 'Peers', icon: Users },
  { id: 'settings' as const, label: 'Settings', icon: SettingsIcon },
];

export function Layout({ children, currentPage, onPageChange }: LayoutProps) {
  const { data: peers } = usePeers();
  const { data: settings } = useSettings();
  
  const onlinePeers = peers?.filter(p => p.isOnline).length ?? 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="glass border-b border-surface-700/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold gradient-text">EnvShare</span>
            </div>

            {/* Nav */}
            <nav className="flex items-center gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onPageChange(item.id)}
                  className={clsx(
                    'flex items-center gap-2 px-4 py-2 rounded-lg transition-all',
                    currentPage === item.id
                      ? 'bg-brand-500/20 text-brand-400'
                      : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800'
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  <span className="font-medium">{item.label}</span>
                  {item.id === 'peers' && onlinePeers > 0 && (
                    <span className="px-1.5 py-0.5 text-xs font-medium bg-green-500/20 text-green-400 rounded-full">
                      {onlinePeers}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            {/* Status */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm">
                <Wifi className={clsx(
                  'w-4 h-4',
                  settings?.sharingEnabled ? 'text-green-400' : 'text-surface-500'
                )} />
                <span className={clsx(
                  settings?.sharingEnabled ? 'text-green-400' : 'text-surface-500'
                )}>
                  {settings?.sharingEnabled ? 'Sharing' : 'Not sharing'}
                </span>
              </div>
              {settings?.team && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-800 rounded-lg border border-surface-700">
                  <div className="w-2 h-2 rounded-full bg-brand-400" />
                  <span className="text-sm text-surface-300">{settings.team.name}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-800 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between text-sm text-surface-500">
            <span>EnvShare v1.0.0</span>
            <span>Device: {settings?.deviceName ?? 'Unknown'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

