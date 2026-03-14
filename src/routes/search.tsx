import { createFileRoute } from '@tanstack/react-router'
import { Search, Sparkles, ExternalLink, Tag } from 'lucide-react'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { searchBookmarksSemantic, searchBookmarksText } from '../lib/db'
import { isModelLoaded } from '../lib/embedding'

export const Route = createFileRoute('/search')({
  component: SearchPage,
})

function SearchPage() {
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState<'semantic' | 'text'>('semantic')
  const [results, setResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [modelReady, setModelReady] = useState(isModelLoaded())

  const searchMutation = useMutation({
    mutationFn: async ({ q, type }: { q: string; type: 'semantic' | 'text' }) => {
      if (type === 'semantic') {
        return await searchBookmarksSemantic(q, 20)
      } else {
        return await searchBookmarksText(q)
      }
    },
    onSuccess: (data) => {
      setResults(data)
      setIsSearching(false)
    },
    onError: (error) => {
      console.error('Search failed:', error)
      setResults([])
      setIsSearching(false)
    },
  })

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return

    setIsSearching(true)
    setModelReady(isModelLoaded())
    searchMutation.mutate({ q: query, type: searchType })
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Search Bookmarks</h1>
          <p className="text-muted-foreground">
            Find bookmarks using AI-powered semantic search or keyword search
          </p>
        </div>

        {/* Search form */}
        <form onSubmit={handleSearch} className="mb-8">
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  searchType === 'semantic'
                    ? `Search by meaning (e.g., React hooks tutorial)...`
                    : 'Search by keywords...'
                }
                className="w-full pl-10 pr-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !query.trim()}
              className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
              {isSearching ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Searching...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Search
                </>
              )}
            </button>
          </div>

          {/* Search type toggle */}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={searchType === 'semantic'}
                onChange={() => setSearchType('semantic')}
                className="w-4 h-4"
              />
              <span className="flex items-center gap-1">
                <Sparkles className="w-4 h-4 text-primary" />
                Semantic (AI)
              </span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={searchType === 'text'}
                onChange={() => setSearchType('text')}
                className="w-4 h-4"
              />
              <span className="flex items-center gap-1">
                <Search className="w-4 h-4" />
                Keyword
              </span>
            </label>
            {!modelReady && searchType === 'semantic' && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                Loading AI model...
              </span>
            )}
          </div>
        </form>

        {/* Results */}
        {results.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {results.length} result{results.length !== 1 ? 's' : ''}
              </h2>
              {searchType === 'semantic' && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Ranked by semantic similarity
                </span>
              )}
            </div>

            <div className="space-y-3">
              {results.map((bookmark) => (
                <div
                  key={bookmark.id}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      {searchType === 'semantic' && (
                        <span className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                          {Math.round((bookmark.similarity || 0) * 100)}%
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <a
                          href={bookmark.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium hover:text-primary flex items-center gap-1 truncate"
                        >
                          {bookmark.title}
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        </a>
                        <p className="text-xs text-muted-foreground truncate">
                          {bookmark.url}
                        </p>
                      </div>
                    </div>
                  </div>

                  {bookmark.description && (
                    <p className="text-sm text-muted-foreground mb-2">
                      {bookmark.description}
                    </p>
                  )}

                  {bookmark.tags && (
                    <div className="flex flex-wrap gap-1">
                      {JSON.parse(bookmark.tags).map((tag: string) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-accent text-accent-foreground rounded text-xs"
                        >
                          <Tag className="w-3 h-3" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!isSearching && results.length === 0 && query && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🔍</div>
            <h2 className="text-xl font-semibold mb-2">No results found</h2>
            <p className="text-muted-foreground">
              Try a different search term or add more bookmarks
            </p>
          </div>
        )}

        {/* Initial state */}
        {!query && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">✨</div>
            <h2 className="text-xl font-semibold mb-2">
              AI-Powered Semantic Search
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Search your bookmarks by meaning, not just keywords.
              Try searching for concepts like "React state management" or "JavaScript async patterns"
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
