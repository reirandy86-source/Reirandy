'use strict';
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs'), path = require('path');

function open(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
  PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS deals(
    id INTEGER PRIMARY KEY, dedupe_key TEXT UNIQUE, address TEXT, city TEXT, state TEXT, lane TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new', stage INTEGER DEFAULT 1, source TEXT, source_links TEXT DEFAULT '[]',
    contact_id INTEGER, inputs TEXT DEFAULT '{}', underwriting TEXT DEFAULT '{}', score REAL DEFAULT 0,
    expected_fee REAL DEFAULT 0, actual_fee REAL, keep_for_myself INTEGER DEFAULT 0, notes TEXT DEFAULT '',
    created_at TEXT, updated_at TEXT);
  CREATE TABLE IF NOT EXISTS contacts(
    id INTEGER PRIMARY KEY, kind TEXT NOT NULL, name TEXT, email_hash TEXT, phone_hash TEXT,
    phone_masked TEXT, email_masked TEXT, opted_in INTEGER DEFAULT 0, notes TEXT DEFAULT '',
    last_touch TEXT, next_followup TEXT, created_at TEXT);
  CREATE TABLE IF NOT EXISTS buyers(
    id INTEGER PRIMARY KEY, contact_id INTEGER, name TEXT, lanes TEXT DEFAULT '[]', states TEXT DEFAULT '[]',
    price_min REAL DEFAULT 0, price_max REAL DEFAULT 0, financing TEXT DEFAULT '[]', source TEXT, notes TEXT DEFAULT '');
  CREATE TABLE IF NOT EXISTS messages(
    id INTEGER PRIMARY KEY, channel TEXT NOT NULL, thread_id INTEGER, sender TEXT NOT NULL, body TEXT NOT NULL,
    mentions TEXT DEFAULT '[]', kind TEXT DEFAULT 'msg', topic TEXT, dup_count INTEGER DEFAULT 1,
    created_at TEXT, updated_at TEXT);
  CREATE TABLE IF NOT EXISTS receipts(message_id INTEGER, reader TEXT, kind TEXT, at TEXT, PRIMARY KEY(message_id, reader, kind));
  CREATE TABLE IF NOT EXISTS bot_status(bot TEXT PRIMARY KEY, line TEXT, last_seen TEXT);
  CREATE TABLE IF NOT EXISTS drafts(
    id INTEGER PRIMARY KEY, deal_id INTEGER, contact_id INTEGER, channel TEXT, kind TEXT, subject TEXT, body TEXT,
    author TEXT, state TEXT DEFAULT 'pending', edited_body TEXT, decided_at TEXT, created_at TEXT);
  CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at TEXT, actor TEXT, action TEXT, entity TEXT, entity_id INTEGER, detail TEXT);
  CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
  CREATE TABLE IF NOT EXISTS knowledge(
    id INTEGER PRIMARY KEY, title TEXT, source_tag TEXT, source_ref TEXT, source_date TEXT, is_current INTEGER DEFAULT 1,
    body TEXT, note TEXT DEFAULT '', created_at TEXT);
  CREATE TABLE IF NOT EXISTS lessons(id INTEGER PRIMARY KEY, deal_id INTEGER, lesson TEXT, author TEXT, at TEXT);
  CREATE TABLE IF NOT EXISTS seen_nonces(nonce TEXT PRIMARY KEY, at INTEGER);
  `);
  return db;
}
const now = () => new Date().toISOString();
module.exports = { open, now };
