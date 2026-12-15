export const CREATE_MESSAGES_TABLE = `
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  source_package TEXT NOT NULL,
  source_app_name TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  conversation_title TEXT,
  message_text_encrypted TEXT,
  message_type TEXT NOT NULL DEFAULT 'text',
  received_at INTEGER NOT NULL,
  captured_at INTEGER NOT NULL,
  deletion_status TEXT NOT NULL DEFAULT 'active',
  is_group_conversation INTEGER NOT NULL DEFAULT 0,
  capture_completeness TEXT NOT NULL DEFAULT 'full',
  is_favorite INTEGER NOT NULL DEFAULT 0,
  backup_status TEXT NOT NULL DEFAULT 'pending',
  attachment_uri TEXT,
  attachment_mime_type TEXT,
  attachment_name TEXT,
  attachment_size INTEGER,
  thumbnail_uri TEXT,
  media_hint TEXT,
  sender_avatar_uri TEXT,
  deleted_target_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

export const CREATE_MEDIA_TABLE = `
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  message_id TEXT,
  original_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  media_category TEXT NOT NULL,
  checksum_sha256 TEXT,
  cloud_asset_id TEXT,
  backup_status TEXT NOT NULL DEFAULT 'pending',
  sender_name TEXT NOT NULL DEFAULT '',
  source_app_name TEXT NOT NULL DEFAULT '',
  thumbnail_path TEXT,
  conversation_title TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

export const CREATE_SYNC_QUEUE_TABLE = `
CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL,
  record_type TEXT NOT NULL,
  payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL
);
`;

/** Columns added after the first release; applied with ALTER TABLE on existing installs. */
export const COLUMN_MIGRATIONS: { table: string; column: string; type: string }[] = [
  { table: 'messages', column: 'attachment_name', type: 'TEXT' },
  { table: 'messages', column: 'attachment_size', type: 'INTEGER' },
  { table: 'messages', column: 'thumbnail_uri', type: 'TEXT' },
  { table: 'messages', column: 'media_hint', type: 'TEXT' },
  { table: 'messages', column: 'sender_avatar_uri', type: 'TEXT' },
  { table: 'messages', column: 'deleted_target_id', type: 'TEXT' },
  { table: 'media', column: 'thumbnail_path', type: 'TEXT' },
  { table: 'media', column: 'conversation_title', type: 'TEXT' },
];

export const CREATE_INDEXES = `
CREATE INDEX IF NOT EXISTS idx_media_message ON media(message_id);
CREATE INDEX IF NOT EXISTS idx_messages_received_at ON messages(received_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_pkg ON messages(source_package, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_name, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_backup ON messages(backup_status);
CREATE INDEX IF NOT EXISTS idx_media_category ON media(media_category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_backup ON media(backup_status);
CREATE INDEX IF NOT EXISTS idx_queue_status ON sync_queue(status, created_at ASC);
`;
