import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "./db.js";

const router = Router();
const SECRET = process.env.JWT_SECRET;
if (!SECRET) throw new Error("JWT_SECRET manquant dans .env");

const sign = (user) => jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: "30d" });
const publicUser = (u) => ({ id: u.id, email: u.email, phone: u.phone, display_name: u.display_name, role: u.role });

// Numéro camerounais : 9 chiffres commençant par 6 (+237 optionnel) -> "2376XXXXXXXX"
function normalizePhone(raw) {
  const d = String(raw ?? "").replace(/[\s.\-()+]/g, "");
  const m = d.match(/^(?:237)?(6\d{8})$/);
  return m ? `237${m[1]}` : null;
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireAuth(req, res, next) {
  const h = req.headers.authorization ?? "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Non connecté" });
  try {
    const p = jwt.verify(token, SECRET);
    req.user = { id: Number(p.sub), role: p.role };
    next();
  } catch {
    res.status(401).json({ error: "Session expirée" });
  }
}

router.post("/auth/register", async (req, res, next) => {
  try {
    const { email, phone, password, display_name } = req.body ?? {};
    const name = String(display_name ?? "").trim();
    const mail = email ? String(email).trim().toLowerCase() : null;
    const tel = phone ? normalizePhone(phone) : null;

    if (!name) return res.status(400).json({ error: "Nom requis" });
    if (!mail && !tel) return res.status(400).json({ error: "Email ou téléphone requis" });
    if (mail && !EMAIL_RE.test(mail)) return res.status(400).json({ error: "Email invalide" });
    if (phone && !tel) return res.status(400).json({ error: "Numéro camerounais invalide" });
    if (typeof password !== "string" || password.length < 8)
      return res.status(400).json({ error: "Mot de passe : 8 caractères minimum" });

    const hash = await bcrypt.hash(password, 10);
    try {
      const { rows } = await pool.query(
        `INSERT INTO users (email, phone, password_hash, display_name)
         VALUES ($1, $2, $3, $4) RETURNING id, email, phone, display_name, role`,
        [mail, tel, hash, name]
      );
      res.status(201).json({ token: sign(rows[0]), user: publicUser(rows[0]) });
    } catch (e) {
      if (e.code === "23505") return res.status(409).json({ error: "Compte déjà existant" });
      throw e;
    }
  } catch (e) {
    next(e);
  }
});

router.post("/auth/login", async (req, res, next) => {
  try {
    const { login, password } = req.body ?? {};
    const id = String(login ?? "").trim();
    const mail = id.includes("@") ? id.toLowerCase() : null;
    const tel = mail ? null : normalizePhone(id);
    if ((!mail && !tel) || typeof password !== "string")
      return res.status(400).json({ error: "Identifiants requis" });

    const { rows } = await pool.query(
      `SELECT id, email, phone, display_name, role, password_hash FROM users WHERE email = $1 OR phone = $2`,
      [mail, tel]
    );
    const u = rows[0];
    const ok = u?.password_hash && (await bcrypt.compare(password, u.password_hash));
    if (!ok) return res.status(401).json({ error: "Identifiants incorrects" });
    res.json({ token: sign(u), user: publicUser(u) });
  } catch (e) {
    next(e);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.phone, u.display_name, u.role, a.id AS artist_id
         FROM users u LEFT JOIN artists a ON a.user_id = u.id WHERE u.id = $1`,
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Utilisateur introuvable" });
    res.json(rows[0]);
  } catch (e) {
    next(e);
  }
});

// Devenir artiste : crée le profil et enregistre l'acceptation du contrat de diffusion.
router.post("/artists", requireAuth, async (req, res, next) => {
  try {
    const { name, bio, region, accept_contract } = req.body ?? {};
    if (accept_contract !== true)
      return res.status(400).json({ error: "Le contrat de diffusion doit être accepté" });
    const artistName = String(name ?? "").trim();
    if (!artistName) return res.status(400).json({ error: "Nom d'artiste requis" });

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query(
        `INSERT INTO artists (user_id, name, bio, region, contract_accepted_at)
         VALUES ($1, $2, $3, $4, now()) RETURNING id, name, bio, region, verified`,
        [req.user.id, artistName, bio ?? null, region ?? null]
      );
      await client.query(`UPDATE users SET role = 'artist' WHERE id = $1 AND role = 'listener'`, [req.user.id]);
      await client.query("COMMIT");
      res.status(201).json(rows[0]);
    } catch (e) {
      await client.query("ROLLBACK");
      if (e.code === "23505") return res.status(409).json({ error: "Profil artiste déjà existant" });
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    next(e);
  }
});

export default router;
