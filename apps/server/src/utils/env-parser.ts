import type { EnvVariable } from '@envshare/shared';

const SECRET_PATTERNS = [
  /password/i,
  /secret/i,
  /key/i,
  /token/i,
  /auth/i,
  /credential/i,
  /private/i,
  /api_key/i,
  /apikey/i,
  /access_token/i,
  /jwt/i,
  /bearer/i,
];

function isSecretKey(key: string): boolean {
  return SECRET_PATTERNS.some((pattern) => pattern.test(key));
}

export function parseEnvContent(content: string): EnvVariable[] {
  const variables: EnvVariable[] = [];
  const lines = content.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) {
      continue;
    }

    const key = trimmed.substring(0, eqIndex).trim();
    let value = trimmed.substring(eqIndex + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || 
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (!key) {
      continue;
    }

    variables.push({
      key,
      value,
      isSecret: isSecretKey(key),
    });
  }

  return variables;
}

export function stringifyEnv(variables: EnvVariable[]): string {
  const lines: string[] = [];

  for (const envVar of variables) {
    let value = envVar.value;

    if (value.includes(' ') || value.includes('=') || value.includes('#') || 
        value.includes('\n') || value.includes('"') || value.includes("'")) {
      value = `"${value.replace(/"/g, '\\"')}"`;
    }

    lines.push(`${envVar.key}=${value}`);
  }

  return lines.join('\n');
}

export function validateEnvContent(content: string): { valid: boolean; error?: string } {
  if (!content || typeof content !== 'string') {
    return { valid: false, error: 'Content is empty or invalid' };
  }

  const lines = content.split('\n').filter((line) => {
    const trimmed = line.trim();
    return trimmed && !trimmed.startsWith('#');
  });

  if (lines.length === 0) {
    return { valid: false, error: 'No valid environment variables found' };
  }

  for (const line of lines) {
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) {
      return { valid: false, error: `Invalid line (no = sign): ${line.substring(0, 50)}...` };
    }

    const key = line.substring(0, eqIndex).trim();
    if (!key) {
      return { valid: false, error: `Invalid line (empty key): ${line.substring(0, 50)}...` };
    }

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) {
      return { valid: false, error: `Invalid key format: ${key}` };
    }
  }

  return { valid: true };
}
