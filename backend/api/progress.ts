import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getPool } from '../db/pool';
import { applyCors, checkRateLimit, getUserIdFromRequest } from '../lib/auth';

const progressItemSchema = z.object({
  topic_id: z.string().min(1).max(120),
  is_completed: z.boolean(),
  is_bookmarked: z.boolean(),
  last_read_at: z.string().nullable().optional(),
  quiz_best_score: z.number().int().min(0).max(100),
});

const syncPayloadSchema = z.object({
  items: z.array(progressItemSchema).max(500),
});

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;
  if (!checkRateLimit(req, 60)) {
    res.status(429).json({ error: 'Terlalu banyak permintaan.' });
    return;
  }

  const userId = getUserIdFromRequest(req);
  if (!userId) {
    res.status(401).json({ error: 'Sesi tidak valid atau sudah berakhir.' });
    return;
  }

  const pool = getPool();

  if (req.method === 'GET') {
    try {
      const result = await pool.query(
        `SELECT topic_id, is_completed, is_bookmarked, last_read_at, quiz_best_score, updated_at
         FROM user_progress WHERE user_id = $1`,
        [userId]
      );
      res.status(200).json({ items: result.rows });
    } catch (err) {
      console.error('[progress:GET] Error:', err);
      res.status(500).json({ error: 'Gagal mengambil progres belajar.' });
    }
    return;
  }

  if (req.method === 'POST') {
    const parsed = syncPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Format payload progres tidak valid.' });
      return;
    }

    try {
      for (const item of parsed.data.items) {
        await pool.query(
          `INSERT INTO user_progress (user_id, topic_id, is_completed, is_bookmarked, last_read_at, quiz_best_score, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, NOW())
           ON CONFLICT (user_id, topic_id)
           DO UPDATE SET
             is_completed = user_progress.is_completed OR EXCLUDED.is_completed,
             is_bookmarked = EXCLUDED.is_bookmarked,
             last_read_at = COALESCE(GREATEST(user_progress.last_read_at, EXCLUDED.last_read_at), EXCLUDED.last_read_at, user_progress.last_read_at),
             quiz_best_score = GREATEST(user_progress.quiz_best_score, EXCLUDED.quiz_best_score),
             updated_at = NOW()`,
          [
            userId,
            item.topic_id,
            item.is_completed,
            item.is_bookmarked,
            item.last_read_at || null,
            item.quiz_best_score,
          ]
        );
      }

      const merged = await pool.query(
        `SELECT topic_id, is_completed, is_bookmarked, last_read_at, quiz_best_score, updated_at
         FROM user_progress WHERE user_id = $1`,
        [userId]
      );
      res.status(200).json({ items: merged.rows, synced_at: new Date().toISOString() });
    } catch (err) {
      console.error('[progress:POST] Error:', err);
      res.status(500).json({ error: 'Gagal menyinkronkan progres.' });
    }
    return;
  }

  res.status(405).json({ error: 'Metode tidak diizinkan.' });
}
