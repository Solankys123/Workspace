CREATE TABLE resume_pdfs (
  id TEXT PRIMARY KEY,
  portfolio_id TEXT NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  byte_count INTEGER NOT NULL CHECK (byte_count BETWEEN 1 AND 1048576),
  body BLOB NOT NULL CHECK (length(body) = byte_count)
);
CREATE INDEX resume_pdfs_by_owner ON resume_pdfs(portfolio_id);
