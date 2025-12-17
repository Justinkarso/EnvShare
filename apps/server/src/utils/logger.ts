import chalk from 'chalk';

type LogLevel = 'info' | 'success' | 'warn' | 'error' | 'debug';

const levelColors: Record<LogLevel, (text: string) => string> = {
  info: chalk.blue,
  success: chalk.green,
  warn: chalk.yellow,
  error: chalk.red,
  debug: chalk.gray,
};

const levelIcons: Record<LogLevel, string> = {
  info: 'ℹ',
  success: '✓',
  warn: '⚠',
  error: '✗',
  debug: '•',
};

export function log(level: LogLevel, message: string, ...args: unknown[]): void {
  const color = levelColors[level];
  const icon = levelIcons[level];
  const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
  
  console.log(
    chalk.dim(`[${timestamp}]`),
    color(`${icon} ${message}`),
    ...args
  );
}

export const logger = {
  info: (message: string, ...args: unknown[]) => log('info', message, ...args),
  success: (message: string, ...args: unknown[]) => log('success', message, ...args),
  warn: (message: string, ...args: unknown[]) => log('warn', message, ...args),
  error: (message: string, ...args: unknown[]) => log('error', message, ...args),
  debug: (message: string, ...args: unknown[]) => log('debug', message, ...args),
};

export default logger;

