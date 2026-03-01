import { Client } from '@upstash/qstash';

let _qstash: Client | null = null;

export const getQstash = () => {
  if (!_qstash) {
    _qstash = new Client({
      token: process.env.QSTASH_TOKEN || 'dummy-token-for-build',
    });
  }
  return _qstash;
};
