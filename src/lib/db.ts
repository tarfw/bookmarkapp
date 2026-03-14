import { createClient } from '@libsql/client/web';

// Turso local-first database
// Uses libsql-wasm for browser-based SQLite with vector support
// In browser, we use sync-only mode with Turso Cloud as the primary
export const db = createClient({
  url: import.meta.env.VITE_TURSO_SYNC_URL || 'libsql://local.db',
  authToken: import.meta.env.VITE_TURSO_AUTH_TOKEN || '',
  syncUrl: import.meta.env.VITE_TURSO_SYNC_URL ? undefined : undefined, // No sync if no URL
});

// Initialize database schema
export async function initDB() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS bookmarks (
      id TEXT PRIMARY KEY,
      url TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      content TEXT,
      collection_id TEXT,
      tags TEXT,
      favicon_url TEXT,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )
  `);

  // Drop old 384-dim embeddings table and recreate with 768 dims
  try {
    const tableInfo = await db.execute("SELECT sql FROM sqlite_master WHERE name = 'embeddings'");
    if (tableInfo.rows.length > 0 && String(tableInfo.rows[0].sql).includes('384')) {
      await db.execute('DROP TABLE IF EXISTS embeddings');
    }
  } catch { /* table may not exist yet */ }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS embeddings (
      bookmark_id TEXT PRIMARY KEY,
      vector vector32(768),
      created_at INTEGER DEFAULT (unixepoch()),
      FOREIGN KEY (bookmark_id) REFERENCES bookmarks(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      parent_id TEXT,
      created_at INTEGER DEFAULT (unixepoch())
    )
  `);

  // Create regular index (vector index created automatically by Turso)
  await db.execute(`
    CREATE INDEX IF NOT EXISTS embedding_idx ON embeddings (bookmark_id)
  `);

  console.log('Database initialized');
}

// Bookmark operations
export async function createBookmark(bookmark: {
  id: string;
  url: string;
  title: string;
  description?: string;
  content?: string;
  collection_id?: string;
  tags?: string[];
  favicon_url?: string;
}) {
  await db.execute({
    sql: `
      INSERT INTO bookmarks (id, url, title, description, content, collection_id, tags, favicon_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      bookmark.id,
      bookmark.url,
      bookmark.title,
      bookmark.description || null,
      bookmark.content || null,
      bookmark.collection_id || null,
      bookmark.tags ? JSON.stringify(bookmark.tags) : null,
      bookmark.favicon_url || null,
    ],
  });
  return bookmark;
}

export async function updateBookmark(
  id: string,
  updates: Partial<{
    title: string;
    description: string;
    content: string;
    collection_id: string;
    tags: string[];
  }>
) {
  const fields: string[] = [];
  const args: any[] = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    args.push(updates.title);
  }
  if (updates.description !== undefined) {
    fields.push('description = ?');
    args.push(updates.description);
  }
  if (updates.content !== undefined) {
    fields.push('content = ?');
    args.push(updates.content);
  }
  if (updates.collection_id !== undefined) {
    fields.push('collection_id = ?');
    args.push(updates.collection_id);
  }
  if (updates.tags !== undefined) {
    fields.push('tags = ?');
    args.push(JSON.stringify(updates.tags));
  }

  fields.push('updated_at = (unixepoch())');
  args.push(id);

  await db.execute({
    sql: `UPDATE bookmarks SET ${fields.join(', ')} WHERE id = ?`,
    args,
  });
}

export async function deleteBookmark(id: string) {
  await db.execute({
    sql: 'DELETE FROM bookmarks WHERE id = ?',
    args: [id],
  });
}

export async function getBookmark(id: string) {
  const result = await db.execute({
    sql: 'SELECT * FROM bookmarks WHERE id = ?',
    args: [id],
  });
  return result.rows[0] as any;
}

export async function getAllBookmarks() {
  const result = await db.execute({
    sql: 'SELECT * FROM bookmarks ORDER BY created_at DESC',
    args: [],
  });
  return result.rows as any[];
}

// Vector search - semantic similarity
export async function searchBookmarksSemantic(query: string, limit = 10) {
  // Generate embedding for the query
  const { generateEmbedding } = await import('./ai');
  const queryVector = await generateEmbedding(query);

  const result = await db.execute({
    sql: `
      SELECT b.*, vector_distance_cos(e.vector, ?) as similarity
      FROM bookmarks b
      JOIN embeddings e ON b.id = e.bookmark_id
      WHERE e.vector IS NOT NULL
      ORDER BY similarity DESC
      LIMIT ?
    `,
    args: [JSON.stringify(queryVector), limit],
  });

  return result.rows as any[];
}

// Text search - keyword based
export async function searchBookmarksText(query: string) {
  const result = await db.execute({
    sql: `
      SELECT * FROM bookmarks 
      WHERE title LIKE ? OR description LIKE ? OR content LIKE ? OR tags LIKE ?
      ORDER BY created_at DESC
    `,
    args: [`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`],
  });
  return result.rows as any[];
}

// Save embedding for a bookmark
export async function saveEmbedding(bookmarkId: string, vector: number[]) {
  await db.execute({
    sql: `
      INSERT OR REPLACE INTO embeddings (bookmark_id, vector, created_at)
      VALUES (?, ?, (unixepoch()))
    `,
    args: [bookmarkId, JSON.stringify(vector)],
  });
}

// Collection operations
export async function createCollection(collection: {
  id: string;
  name: string;
  description?: string;
  parent_id?: string;
}) {
  await db.execute({
    sql: `
      INSERT INTO collections (id, name, description, parent_id)
      VALUES (?, ?, ?, ?)
    `,
    args: [
      collection.id,
      collection.name,
      collection.description || null,
      collection.parent_id || null,
    ],
  });
  return collection;
}

export async function getCollections() {
  const result = await db.execute({
    sql: 'SELECT * FROM collections ORDER BY name',
    args: [],
  });
  return result.rows as any[];
}

export async function updateCollection(
  id: string,
  updates: Partial<{
    name: string;
    description: string;
  }>
) {
  const fields: string[] = [];
  const args: any[] = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    args.push(updates.name);
  }
  if (updates.description !== undefined) {
    fields.push('description = ?');
    args.push(updates.description);
  }

  args.push(id);

  await db.execute({
    sql: `UPDATE collections SET ${fields.join(', ')} WHERE id = ?`,
    args,
  });
}

export async function deleteCollection(id: string) {
  await db.execute({
    sql: 'DELETE FROM collections WHERE id = ?',
    args: [id],
  });
}

export async function getCollection(id: string) {
  const result = await db.execute({
    sql: 'SELECT * FROM collections WHERE id = ?',
    args: [id],
  });
  return result.rows[0] as any;
}

export async function getBookmarksByCollection(collectionId: string) {
  const result = await db.execute({
    sql: `
      SELECT * FROM bookmarks 
      WHERE collection_id = ? 
      ORDER BY created_at DESC
    `,
    args: [collectionId],
  });
  return result.rows as any[];
}

// Sync functions (not supported in HTTP mode, but kept for compatibility)
// All operations go directly to Turso Cloud
export async function syncPull() {
  console.log('Sync pull not needed in HTTP mode - using direct connection');
  return true;
}

export async function syncPush() {
  console.log('Sync push not needed in HTTP mode - using direct connection');
  return true;
}

// Background sync disabled for HTTP mode
// Operations are immediately persisted to Turso Cloud
export function startBackgroundSync() {
  console.log('Background sync disabled - using direct Turso Cloud connection');
  return () => {};
}
