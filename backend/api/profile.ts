import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getPool } from '../db/pool';
import { applyCors, checkRateLimit, getUserIdFromRequest } from '../lib/auth';

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  education_level: z.enum(['SD', 'SMP', 'SMA/SMK', 'Mahasiswa']),
  grade: z.string().trim().max(40).nullable().optional(),
  age: z.number().int().min(5).max(100),
  avatar_type: z.enum(['preset', 'gallery']).default('preset'),
  avatar_uri: z.string().max(255).default('male_1'),
});

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;
  if (!checkRateLimit(req, 60)) {
    res.status(429).json({ error: 'Terlalu banyak permintaan.' });
    return;
  }

  // Isolasi data pengguna: user_id selalu diambil dari token JWT tervalidasi
  const userId = getUserIdFromRequest(req);
  if (!userId) {
    res.status(401).json({ error: 'Sesi tidak valid atau sudah berakhir.' });
    return;
  }

  const pool = getPool();

  if (req.method === 'GET') {
    try {
      const result = await pool.query(
        `SELECT id, email, name, education_level, age, avatar_type, avatar_uri, updated_at
         FROM users WHERE id = $1`,
        [userId]
      );
      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
        return;
      }
      res.status(200).json({ user: result.rows[0] });
    } catch (err) {
      console.error('[profile:GET] Error:', err);
      res.status(500).json({ error: 'Gagal memuat profil.' });
    }
    return;
  }

  if (req.method === 'PUT') {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data profil tidak valid.' });
      return;
    }
    const { name, education_level, age, avatar_type, avatar_uri } = parsed.data;
    try {
      const result = await pool.query(
        `UPDATE users
         SET name = $1, education_level = $2, age = $3, avatar_type = $4, avatar_uri = $5, updated_at = NOW()
         WHERE id = $6
         RETURNING id, email, name, education_level, age, avatar_type, avatar_uri, updated_at`,
        [name, education_level, age, avatar_type, avatar_uri, userId]
      );
      res.status(200).json({ user: result.rows[0] });
    } catch (err) {
      console.error('[profile:PUT] Error:', err);
      res.status(500).json({ error: 'Gagal memperbarui profil.' });
    }
    return;
  }

  res.status(405).json({ error: 'Metode tidak diizinkan.' });
}
