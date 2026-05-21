-- ============================================================
--   — MySQL Schema
--  Run this script once to set up the database
--  Uses: InnoDB, utf8mb4, prepared-statement-safe schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS aureum_portal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE aureum_portal;

-- ── Users Table (auth credentials only) ───────────────────
-- Profile details live in MongoDB (user_profiles collection)
CREATE TABLE IF NOT EXISTS users (
  id            INT           NOT NULL AUTO_INCREMENT,
  fullname      VARCHAR(120)  NOT NULL,
  email         VARCHAR(180)  NOT NULL,
  username      VARCHAR(60)   NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME                ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_email    (email),
  UNIQUE KEY uq_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Verify ────────────────────────────────────────────────
SHOW TABLES;
DESCRIBE users;
