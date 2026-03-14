# 📚 Bookmark AI

AI-powered bookmark manager with semantic search, built with **local-first** architecture.

## Features

- 🔖 **Save Bookmarks** - Store URLs with titles, descriptions, and tags
- 🧠 **AI Embeddings** - On-device embedding generation with EmbeddingGemma (308M params)
- 🔍 **Semantic Search** - Find bookmarks by meaning, not just keywords
- 📁 **Collections** - Organize bookmarks into folders
- 🔄 **Local-First Sync** - Works offline, syncs to Turso Cloud when online
- ⚡ **Fast** - Vector search powered by Turso's native vector support

## Tech Stack

| Component | Technology |
|-----------|------------|
| **Frontend** | React 19 + TypeScript |
| **Routing** | TanStack Router v1 |
| **Data Fetching** | TanStack Query v5 |
| **Database** | Turso (libsql-wasm) |
| **Embeddings** | EmbeddingGemma-300m (ONNX) |
| **Styling** | Tailwind CSS v4 |
| **Build** | Vite 8 |

## Getting Started

### Prerequisites

- Node.js 20+
- Modern browser with WebGPU support (Chrome 113+, Edge, Firefox Nightly)

### Installation

```bash
cd bookmark-ai
npm install
```

### Development

```bash
npm run dev
```

The app will open at `http://localhost:5173`

### Optional: Enable Cloud Sync

1. Create a Turso database at https://console.turso.tech
2. Get your database URL and auth token
3. Copy `.env.example` to `.env` and fill in the values:

```env
VITE_TURSO_SYNC_URL=libsql://your-db-org.turso.io
VITE_TURSO_AUTH_TOKEN=your-auth-token
```

## How It Works

### Local-First Architecture

```
┌─────────────────────────────────────┐
│         Browser (Local)             │
│  ┌───────────────────────────────┐  │
│  │  Turso Embedded (libsql-wasm) │  │
│  │  - Bookmarks table            │  │
│  │  - Embeddings table (vector)  │  │
│  └───────────────────────────────┘  │
│              ↕ Sync                  │
└─────────────────────────────────────┘
                ↕
┌─────────────────────────────────────┐
│      Turso Cloud (Remote)           │
│  - Primary database                 │
│  - Multi-device sync                │
└─────────────────────────────────────┘
```

### AI Embeddings

- **Model**: EmbeddingGemma-300m by Google
- **Size**: 308M parameters, <200MB RAM (quantized)
- **Dimensions**: 768 (truncatable to 512/256/128)
- **Languages**: 100+ supported
- **Runtime**: ONNX + WebGPU (browser-based)

When you save a bookmark:
1. Content is stored in local Turso DB
2. EmbeddingGemma generates a 768-dim vector
3. Vector is stored alongside the bookmark
4. Sync pushes to Turso Cloud (if configured)

### Semantic Search

Search works entirely offline:

```typescript
// User searches for "React state management"
const queryVector = await generateEmbedding("React state management");

// Vector similarity search in Turso
SELECT b.*, vector_distance_cos(e.vector, ?) as similarity
FROM bookmarks b
JOIN embeddings e ON b.id = e.bookmark_id
ORDER BY similarity DESC;
```

## Project Structure

```
bookmark-ai/
├── src/
│   ├── lib/
│   │   ├── db.ts           # Turso database + sync
│   │   ├── embedding.ts    # EmbeddingGemma integration
│   │   ├── schema.ts       # Zod schemas
│   │   └── utils.ts        # Utilities
│   ├── routes/
│   │   ├── index.tsx       # Home page (all bookmarks)
│   │   ├── bookmarks.tsx   # Add/edit bookmarks
│   │   ├── search.tsx      # Semantic search
│   │   └── collections.tsx # Collections management
│   ├── main.tsx            # Entry point
│   ├── router.tsx          # TanStack Router setup
│   └── index.css           # Tailwind styles
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Commands

```bash
# Development
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type check
npx tsc

# Lint
npm run lint
```

## Browser Support

| Browser | Version | Notes |
|---------|---------|-------|
| Chrome | 113+ | Full support |
| Edge | 113+ | Full support |
| Firefox | Nightly | Enable WebGPU |
| Safari | Tech Preview | Limited support |

## Performance

- **First load**: ~5-10s (downloads EmbeddingGemma model ~150MB)
- **Subsequent loads**: Cached in browser
- **Embedding generation**: 100-500ms per bookmark (WebGPU)
- **Vector search**: <50ms for 1000+ bookmarks

## Future Enhancements

- [ ] Web scraping API (Cloudflare Workers)
- [ ] Auto-tagging with AI
- [ ] Summarization (Gemini API)
- [ ] Browser extension
- [ ] Multi-user support
- [ ] Shared collections
- [ ] RSS feed subscriptions
- [ ] Full-text search + vector hybrid

## License

MIT

## Credits

- [EmbeddingGemma](https://huggingface.co/google/embeddinggemma-300m) by Google
- [Turso](https://turso.tech) for local-first SQLite
- [TanStack](https://tanstack.com) for router + query
