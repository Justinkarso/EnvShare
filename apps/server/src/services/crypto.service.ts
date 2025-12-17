import nacl from 'tweetnacl';
import tweetnaclUtil from 'tweetnacl-util';
import { nanoid } from 'nanoid';

const { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } = tweetnaclUtil;

export interface TeamKey {
  id: string;
  secret: string;
  fullKey: string;
}

export interface ParsedTeamKey {
  id: string;
  secret: string;
}

export class CryptoService {
  private static instance: CryptoService;

  private constructor() {}

  static getInstance(): CryptoService {
    if (!CryptoService.instance) {
      CryptoService.instance = new CryptoService();
    }
    return CryptoService.instance;
  }

  generateTeamKey(): TeamKey {
    const id = nanoid(12);
    const secretKey = nacl.randomBytes(32);
    const secret = encodeBase64(secretKey);
    const fullKey = `envshare_${id}_${secret}`;

    return { id, secret, fullKey };
  }

  parseTeamKey(teamKey: string): ParsedTeamKey | null {
    try {
      const parts = teamKey.split('_');
      if (parts.length !== 3 || parts[0] !== 'envshare') {
        return null;
      }
      return {
        id: parts[1],
        secret: parts[2],
      };
    } catch {
      return null;
    }
  }

  encrypt(data: string, secretBase64: string): string {
    const secretKey = decodeBase64(secretBase64);
    const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
    const messageUint8 = decodeUTF8(data);
    const encrypted = nacl.secretbox(messageUint8, nonce, secretKey);

    const fullMessage = new Uint8Array(nonce.length + encrypted.length);
    fullMessage.set(nonce);
    fullMessage.set(encrypted, nonce.length);

    return encodeBase64(fullMessage);
  }

  decrypt(encryptedData: string, secretBase64: string): string | null {
    try {
      const secretKey = decodeBase64(secretBase64);
      const fullMessage = decodeBase64(encryptedData);

      const nonce = fullMessage.slice(0, nacl.secretbox.nonceLength);
      const message = fullMessage.slice(nacl.secretbox.nonceLength);

      const decrypted = nacl.secretbox.open(message, nonce, secretKey);
      if (!decrypted) {
        return null;
      }

      return encodeUTF8(decrypted);
    } catch {
      return null;
    }
  }

  generateNonce(): string {
    return encodeBase64(nacl.randomBytes(16));
  }

  hash(data: string): string {
    const messageUint8 = decodeUTF8(data);
    const hashUint8 = nacl.hash(messageUint8);
    return encodeBase64(hashUint8);
  }
}

