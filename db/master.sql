-- Nama Database: perpustakaan

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL
);

CREATE TABLE sessions (
  id_session VARCHAR(64) PRIMARY KEY,
  id_user INTEGER NOT NULL REFERENCES users(id),
  expires BIGINT NOT NULL
);