CREATE TABLE drafts (
	id TEXT PRIMARY KEY,
	slug TEXT NOT NULL,
	source TEXT NOT NULL,
	published_slug TEXT,
	base_commit TEXT,
	version INTEGER NOT NULL DEFAULT 1,
	updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX drafts_published_slug ON drafts (published_slug)
	WHERE published_slug IS NOT NULL;
