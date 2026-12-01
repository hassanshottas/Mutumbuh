import express from "express";
import cors from "cors";
import { pool } from "./db.js";
import authRouter from "./auth.js";
import tracksRouter from "./tracks.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use(authRouter);
app.use(tracksRouter);

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.get("/genres", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT id, slug, name FROM genres ORDER BY name");
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Erreur serveur" });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API sur http://localhost:${port}`));
