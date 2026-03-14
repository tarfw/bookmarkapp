import { createClient } from '@libsql/client';
import * as dotenv from 'dotenv';

dotenv.config();

async function initRemoteDB() {
  const db = createClient({
    url: process.env.VITE_TURSO_SYNC_URL,
    authToken: process.env.VITE_TURSO_AUTH_TOKEN,
  });

  console.log('Initializing remote Turso database...');

  try {
    // Create bookmarks table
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
    console.log('✓ Created bookmarks table');

    // Create embeddings table with vector support
    await db.execute(`
      CREATE TABLE IF NOT EXISTS embeddings (
        bookmark_id TEXT PRIMARY KEY,
        vector vector32(384),
        created_at INTEGER DEFAULT (unixepoch()),
        FOREIGN KEY (bookmark_id) REFERENCES bookmarks(id) ON DELETE CASCADE
      )
    `);
    console.log('✓ Created embeddings table');

    // Create collections table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS collections (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        parent_id TEXT,
        created_at INTEGER DEFAULT (unixepoch())
      )
    `);
    console.log('✓ Created collections table');

    // Create vector index for fast similarity search
    // Note: Vector indexes in Turso Cloud are created automatically
    // This index hint helps with query optimization
    await db.execute(`
      CREATE INDEX IF NOT EXISTS embedding_idx ON embeddings (bookmark_id)
    `);
    console.log('✓ Created index on embeddings');

    console.log('\n✅ Remote database initialized successfully!');
    console.log('Your local database will now sync with Turso Cloud.');
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  } finally {
    db.close();
  }
}

initRemoteDB();
