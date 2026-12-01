-- Mutumbuh : schéma initial
CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  email         TEXT UNIQUE,
  phone         TEXT UNIQUE,
  password_hash TEXT,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'listener' CHECK (role IN ('listener','artist','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS genres (
  id    SERIAL PRIMARY KEY,
  slug  TEXT NOT NULL UNIQUE,
  name  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS artists (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,
  bio        TEXT,
  region     TEXT,
  photo_url  TEXT,
  verified   BOOLEAN NOT NULL DEFAULT false,
  contract_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS albums (
  id           BIGSERIAL PRIMARY KEY,
  artist_id    BIGINT NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  cover_url    TEXT,
  release_date DATE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tracks (
  id           BIGSERIAL PRIMARY KEY,
  artist_id    BIGINT NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  album_id     BIGINT REFERENCES albums(id) ON DELETE SET NULL,
  genre_id     INT NOT NULL REFERENCES genres(id),
  title        TEXT NOT NULL,
  duration_sec INT,
  audio_key    TEXT NOT NULL,           -- clé de l'objet en stockage (R2)
  language     TEXT,                    -- ewondo, duala, français, anglais...
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','removed')),
  play_count   BIGINT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tracks_genre_idx  ON tracks(genre_id) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS tracks_artist_idx ON tracks(artist_id);

CREATE TABLE IF NOT EXISTS playlists (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT REFERENCES users(id) ON DELETE CASCADE,  -- NULL = playlist éditoriale
  name       TEXT NOT NULL,
  is_public  BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS playlist_tracks (
  playlist_id BIGINT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  track_id    BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  position    INT NOT NULL,
  PRIMARY KEY (playlist_id, track_id)
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id  BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  track_id BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, track_id)
);

CREATE TABLE IF NOT EXISTS plays (
  id        BIGSERIAL PRIMARY KEY,
  user_id   BIGINT REFERENCES users(id) ON DELETE SET NULL,
  track_id  BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  played_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plays_track_idx ON plays(track_id, played_at);

CREATE TABLE IF NOT EXISTS subscriptions (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider   TEXT NOT NULL CHECK (provider IN ('mtn_momo','orange_money')),
  amount_xaf INT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','expired','failed')),
  starts_at  TIMESTAMPTZ,
  ends_at    TIMESTAMPTZ,
  provider_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO genres (slug, name) VALUES
  ('makossa','Makossa'),('bikutsi','Bikutsi'),('assiko','Assiko'),
  ('bend-skin','Bend Skin'),('afrobeat','Afrobeat'),('afropop','Afropop'),
  ('rap','Rap / Hip-hop'),('gospel','Gospel'),('ndombolo','Ndombolo'),
  ('mapouka','Mapouka'),('traditionnel','Traditionnel')
ON CONFLICT (slug) DO NOTHING;
