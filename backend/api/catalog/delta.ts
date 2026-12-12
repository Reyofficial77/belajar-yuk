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
    const catalogPath = path.resolve(process.cwd(), 'data', 'catalog.json');
    const raw = fs.readFileSync(catalogPath, 'utf8');
    if (raw.includes('"_audit"')) {
      res.status(500).json({ error: 'Data publik gagal melewati validasi kebersihan.' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).json(JSON.parse(raw));
  } catch (err) {
    console.error('[catalog/delta] Error:', err);
    res.status(500).json({ error: 'Paket katalog tidak tersedia.' });
  }
}
