import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors } from '../lib/auth';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  if (applyCors(req, res)) return;
  res.status(200).json({
    ok: true,
    service: 'belajar-yuk-api',
    timestamp: new Date().toISOString(),
  });
}
