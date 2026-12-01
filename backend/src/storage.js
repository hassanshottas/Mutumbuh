import fs from "node:fs";
import path from "node:path";
import jwt from "jsonwebtoken";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Deux pilotes, même flux côté client (PUT du fichier vers upload_url) :
//  - "r2"    : Cloudflare R2 (compatible S3), URL pré-signée. Actif si R2_BUCKET est défini.
//  - "local" : développement, fichiers dans backend/uploads, servis sur /media.
export const driver = process.env.R2_BUCKET ? "r2" : "local";
export const MAX_BYTES = 30 * 1024 * 1024;
export const ALLOWED = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

export const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
const PUBLIC_BASE = (process.env.PUBLIC_URL ?? `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, "");

let s3;
function client() {
  s3 ??= new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
  });
  return s3;
}

export async function createUpload(key, contentType) {
  if (driver === "r2") {
    const url = await getSignedUrl(
      client(),
      new PutObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key, ContentType: contentType }),
      { expiresIn: 600 }
    );
    return { upload_url: url, method: "PUT", headers: { "Content-Type": contentType } };
  }
  const token = jwt.sign({ key, ct: contentType, up: 1 }, process.env.JWT_SECRET, { expiresIn: "10m" });
  return { upload_url: `${PUBLIC_BASE}/dev-upload/${token}`, method: "PUT", headers: { "Content-Type": contentType } };
}

export function publicUrl(key) {
  if (driver === "r2") return `${process.env.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
  return `${PUBLIC_BASE}/media/${key}`;
}

export function saveLocal(token, buffer) {
  const p = jwt.verify(token, process.env.JWT_SECRET);
  if (!p.up || !p.key) throw new Error("jeton invalide");
  const target = path.join(UPLOAD_DIR, p.key);
  if (!target.startsWith(UPLOAD_DIR + path.sep)) throw new Error("chemin invalide");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, buffer);
  return p.key;
}
