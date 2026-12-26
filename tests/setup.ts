import '@testing-library/jest-dom';
import { webcrypto } from 'node:crypto';

process.env.LOG_LEVEL = 'silent';

// jsdom does not provide crypto.randomUUID.
if (!globalThis.crypto?.randomUUID) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
}
