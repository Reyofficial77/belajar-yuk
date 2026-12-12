import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getPool } from '../../db/pool';
import { applyCors, checkRateLimit, hashPassword, signToken } from '../../lib/auth';

const registerSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
  name: z.string().trim().min(1, 'Nama wajib diisi').max(80),
  education_level: z.enum(['SD', 'SMP', 'SMA/SMK', 'Mahasiswa']).default('SMP'),
  age: z.number().int().min(5).max(100).default(14),
  avatar_type: z.enum(['preset', 'gallery']).default('preset'),
  avatar_uri: z.string().max(255).default('male_1'),
});

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }
  if (!checkRateLimit(req, 30)) {
    res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' });
    return;
  }

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Input tidak valid.' });
    return;
  }

  const { email, password, name, education_level, age, avatar_type, avatar_uri } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  try {
    const pool = getPool();
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk dengan akun Anda.' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, name, education_level, age, avatar_type, avatar_uri)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, name, education_level, age, avatar_type, avatar_uri, updated_at`,
      [normalizedEmail, passwordHash, name, education_level, age, avatar_type, avatar_uri]
    );

    const user = result.rows[0];
    const token = signToken({ sub: user.id, email: user.email });
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('[register] Error:', err);
    res.status(500).json({ error: 'Gagal mendaftarkan akun di server.' });
  }
}
