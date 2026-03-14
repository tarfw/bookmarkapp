# 🚀 Quick Start Guide

## What's Built

Your **AI-powered bookmark manager** is ready! Here's what you have:

### ✅ Core Features
- **Save Bookmarks** - Add URLs with titles, descriptions, tags, and content
- **Local-First Database** - Turso (libsql-wasm) with offline support
- **AI Embeddings** - EmbeddingGemma-300m running entirely in your browser
- **Semantic Search** - Find bookmarks by meaning, not just keywords
- **Collections** - Organize bookmarks into folders
- **Auto-Sync** - Background sync to Turso Cloud (optional)

### 📁 Project Structure
```
bookmark-ai/
├── src/
│   ├── lib/
│   │   ├── db.ts           # Turso database + vector search
│   │   ├── embedding.ts    # EmbeddingGemma integration
│   │   ├── schema.ts       # Zod validation schemas
│   │   ├── utils.ts        # CN utility for Tailwind
│   │   └── queryClient.ts  # TanStack Query setup
│   ├── routes/
│   │   ├── __root.tsx      # Root layout
│   │   ├── index.tsx       # Home page (all bookmarks)
│   │   ├── bookmarks.tsx   # Add new bookmark form
│   │   ├── search.tsx      # Semantic + keyword search
│   │   └── collections.tsx # Collections management
│   ├── main.tsx            # App entry point
│   ├── router.tsx          # TanStack Router config
│   └── index.css           # Tailwind CSS v4
├── index.html
├── package.json
└── vite.config.ts
```

## 🎯 How to Use

### 1. Start Development Server
```bash
cd bookmark-ai
npm run dev
```

Open **http://localhost:5173** in your browser.

### 2. Add Your First Bookmark
1. Click **"Add Bookmark"** button
2. Fill in:
   - **URL** (required)
   - **Title** (required)
   - **Description** (optional)
   - **Content** (paste article text for better AI search)
   - **Tags** (comma-separated)
3. Click **Save**
4. AI embedding is generated automatically!

### 3. Try Semantic Search
1. Go to **Search** page
2. Select **"Semantic (AI)"** option
3. Search for concepts like:
   - "React state management"
   - "JavaScript async patterns"
   - "CSS grid layout"
4. Results ranked by meaning, not keywords!

## 🔧 Configuration

### Optional: Enable Cloud Sync

To sync across devices:

1. Create account at https://console.turso.tech
2. Create a new database
3. Get your credentials:
   ```bash
   turso db show your-db --url
   turso db tokens create your-db
   ```
4. Edit `.env` file:
   ```env
   VITE_TURSO_SYNC_URL=libsql://your-db-org.turso.io
   VITE_TURSO_AUTH_TOKEN=your-auth-token
   ```

### First Load Performance

- **First visit**: 5-10 seconds (downloads EmbeddingGemma model ~150MB)
- **Subsequent visits**: Cached in browser, much faster
- **Embedding generation**: 100-500ms per bookmark

## 🧪 Testing

### Test Semantic Search
1. Add 3-5 bookmarks with different topics
2. Go to Search page
3. Try searches that don't match exact words:
   - Bookmark: "React Hooks Tutorial"
   - Search: "state management in functional components"
   - Should match! ✨

### Test Offline Mode
1. Add bookmarks while online
2. Go offline (disable WiFi)
3. Add more bookmarks
4. Go back online
5. Changes sync automatically

## 📊 Tech Stack Summary

| Component | Technology |
|-----------|------------|
| Frontend | React 19 + TypeScript |
| Router | TanStack Router v1 |
| Data | TanStack Query v5 |
| Database | Turso (libsql-wasm) |
| Vectors | Native vector32 in Turso |
| Embeddings | EmbeddingGemma-300m (ONNX) |
| UI | Tailwind CSS v4 |
| Build | Vite 7 |

## 🎨 UI Features

- **Clean, modern design** inspired by Raindrop.io
- **Dark/Light mode** ready (Tailwind CSS v4)
- **Responsive** - works on desktop and mobile
- **Fast** - local-first, no network needed for core features

## 🚀 Next Steps

### Phase 2 Enhancements (Optional)

Add Cloudflare Workers for:
1. **Web Scraping** - Auto-fetch page content
   ```typescript
   // GET /api/scrape?url=...
   // Returns: { title, description, content, favicon }
   ```

2. **AI Summaries** - Use Gemini API for summaries
   ```typescript
   // POST /api/summarize
   // Returns: { summary, tags }
   ```

3. **Browser Extension** - Save bookmarks from anywhere

4. **Multi-user Support** - Auth + shared collections

## 🐛 Troubleshooting

### "Failed to load embedding model"
- Check browser console for errors
- Ensure WebGPU is enabled (Chrome 113+)
- Clear browser cache and reload

### "Database initialization failed"
- Check browser DevTools → Application → IndexedDB
- Delete `local-bookmarks.db` and reload

### Search not working
- Make sure you've added content to bookmarks
- Embeddings are generated when saving
- Check browser console for errors

## 📝 Commands

```bash
# Development
npm run dev          # Start dev server

# Production
npm run build        # Build for production
npm run preview      # Preview production build

# Code quality
npm run typecheck    # TypeScript check
npm run lint         # ESLint
```

## 🎉 You're Ready!

Your AI-powered bookmark manager is live at **http://localhost:5173**

Start saving bookmarks and experience the power of semantic search! 🚀
