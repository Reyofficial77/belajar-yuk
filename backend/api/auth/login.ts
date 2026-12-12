import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getPool } from '../../db/pool';
import { applyCors, checkRateLimit, signToken, verifyPassword } from '../../lib/auth';

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }
  if (!checkRateLimit(req, 30)) {
    res.status(429).json({ error: 'Terlalu banyak percobaan masuk. Coba lagi sebentar lagi.' });
    return;
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Input tidak valid.' });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase();

  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT id, email, password_hash, name, education_level, age, avatar_type, avatar_uri, updated_at
       FROM users WHERE email = $1`,
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const row = result.rows[0];
    const valid = await verifyPassword(parsed.data.password, row.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const token = signToken({ sub: row.id, email: row.email });
    const { password_hash: _ignored, ...user } = row;
    res.status(200).json({ token, user });
  } catch (err) {
    console.error('[login] Error:', err);
    res.status(500).json({ error: 'Gagal memproses login di server.' });
  }
}
