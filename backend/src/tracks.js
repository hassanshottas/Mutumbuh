import { Router } from "express";
import express from "express";
import { randomUUID } from "node:crypto";
import { pool } from "./db.js";
import { requireAuth } from "./auth.js";
import { ALLOWED, MAX_BYTES, UPLOAD_DIR, createUpload, driver, publicUrl, saveLocal } from "./storage.js";

const router = Router();

async function artistOf(req, res, next) {
  try {
    const { rows } = await pool.query("SELECT id FROM artists WHERE user_id = $1", [req.user.id]);
    if (!rows[0]) return res.status(403).json({ error: "Profil artiste requis" });
    req.artistId = rows[0].id;
    next();
  } catch (e) {
    next(e);
  }
}

// Le rôle est relu en base (et non dans le JWT) : une promotion ou une révocation s'applique tout de suite.
async function requireAdmin(req, res, next) {
  try {
    const { rows } = await pool.query("SELECT role FROM users WHERE id = $1", [req.user.id]);
    if (rows[0]?.role !== "admin") return res.status(403).json({ error: "Réservé aux admins" });
    next();
  } catch (e) {
    next(e);
  }
}

// 1) L'artiste demande une URL d'upload
router.post("/tracks/upload-url", requireAuth, artistOf, async (req, res, next) => {
  try {
    const { content_type, size } = req.body ?? {};
    const ext = ALLOWED[content_type];
    if (!ext) return res.status(400).json({ error: "Format audio non supporté (mp3, m4a, aac, wav)" });
    if (!Number.isFinite(size) || size <= 0 || size > MAX_BYTES)
      return res.status(400).json({ error: `Fichier trop gros (max ${MAX_BYTES / 1024 / 1024} Mo)` });
    const key = `tracks/${req.artistId}/${randomUUID()}.${ext}`;
    res.json({ audio_key: key, ...(await createUpload(key, content_type)) });
  } catch (e) {
    next(e);
  }
});

// 2) Après l'upload, l'artiste crée le titre (statut "pending" jusqu'à modération)
router.post("/tracks", requireAuth, artistOf, async (req, res, next) => {
  try {
    const { title, genre, audio_key, duration_sec, language, album_id } = req.body ?? {};
    const t = String(title ?? "").trim();
    if (!t) return res.status(400).json({ error: "Titre requis" });
    if (typeof audio_key !== "string" || !audio_key.startsWith(`tracks/${req.artistId}/`))
      return res.status(400).json({ error: "audio_key invalide" });
    const g = await pool.query("SELECT id FROM genres WHERE slug = $1", [genre]);
    if (!g.rows[0]) return res.status(400).json({ error: "Genre inconnu" });

    const { rows } = await pool.query(
      `INSERT INTO tracks (artist_id, album_id, genre_id, title, duration_sec, audio_key, language)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, title, status`,
      [req.artistId, album_id ?? null, g.rows[0].id, t,
       Number.isInteger(duration_sec) ? duration_sec : null, audio_key, language ?? null]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    next(e);
  }
});

router.get("/me/tracks", requireAuth, artistOf, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, title, status, play_count, created_at FROM tracks WHERE artist_id = $1 ORDER BY created_at DESC`,
      [req.artistId]
    );
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

// Catalogue public : titres publiés, filtrables par genre
router.get("/tracks", async (req, res, next) => {
  try {
    const genre = typeof req.query.genre === "string" ? req.query.genre : null;
    const { rows } = await pool.query(
      `SELECT t.id, t.title, t.duration_sec, t.language, t.audio_key, a.name AS artist, g.slug AS genre
         FROM tracks t
         JOIN artists a ON a.id = t.artist_id
         JOIN genres g ON g.id = t.genre_id
        WHERE t.status = 'published' AND ($1::text IS NULL OR g.slug = $1)
        ORDER BY t.play_count DESC, t.created_at DESC
        LIMIT 50`,
      [genre]
    );
    res.json(rows.map(({ audio_key, ...t }) => ({ ...t, id: Number(t.id), audio_url: publicUrl(audio_key) })));
  } catch (e) {
    next(e);
  }
});

// Modération
router.get("/admin/tracks", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const status = ["pending", "published", "removed"].includes(req.query.status) ? req.query.status : "pending";
    const { rows } = await pool.query(
      `SELECT t.id, t.title, t.status, t.audio_key, a.name AS artist
         FROM tracks t JOIN artists a ON a.id = t.artist_id WHERE t.status = $1 ORDER BY t.created_at`,
      [status]
    );
    res.json(rows.map(({ audio_key, ...t }) => ({ ...t, audio_url: publicUrl(audio_key) })));
  } catch (e) {
    next(e);
  }
});

for (const [action, status] of [["publish", "published"], ["remove", "removed"]]) {
  router.post(`/admin/tracks/:id/${action}`, requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const { rowCount } = await pool.query("UPDATE tracks SET status = $1 WHERE id = $2", [status, req.params.id]);
      if (!rowCount) return res.status(404).json({ error: "Titre introuvable" });
      res.json({ id: req.params.id, status });
    } catch (e) {
      next(e);
    }
  });
}

// Pilote local (développement uniquement)
if (driver === "local") {
  router.put("/dev-upload/:token", express.raw({ type: "*/*", limit: MAX_BYTES }), (req, res) => {
    try {
      saveLocal(req.params.token, req.body);
      res.status(200).end();
    } catch {
      res.status(403).json({ error: "Upload refusé" });
    }
  });
  router.use("/media", express.static(UPLOAD_DIR));
}

export default router;
