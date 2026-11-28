ALTER TABLE assets ADD COLUMN kind TEXT NOT NULL DEFAULT 'image'
  CHECK (kind = 'image' OR (kind = 'logo' AND byte_count <= 32768 AND max(width, height) <= 256));
