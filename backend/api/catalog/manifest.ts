import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'fs';
import path from 'path';
import { applyCors } from '../../lib/auth';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  if (applyCors(req, res)) return;
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }

  try {
    const manifestPath = path.resolve(process.cwd(), 'data', 'manifest.json');
    const raw = fs.readFileSync(manifestPath, 'utf8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).json(JSON.parse(raw));
  } catch (err) {
    console.error('[catalog/manifest] Error:', err);
    res.status(500).json({ error: 'Manifest katalog tidak tersedia.' });
  }
}
