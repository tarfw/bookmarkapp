import { createFileRoute } from '@tanstack/react-router'
import { Search, Sparkles, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { searchBookmarksSemantic, searchBookmarksText } from '../lib/db'
import { isModelLoaded } from '../lib/embedding'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Badge } from '../components/ui/badge'
import { Card, CardContent } from '../components/ui/card'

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
        <div className="mb-8">
          <h1 className="text-lg font-semibold mb-1">Search Bookmarks</h1>
          <p className="text-sm text-muted-foreground">
            Find bookmarks using AI-powered semantic search or keyword search
          </p>
        </div>

        <form onSubmit={handleSearch} className="mb-8">
          <div className="flex gap-2 mb-3">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  searchType === 'semantic'
                    ? `Search by meaning (e.g., React hooks tutorial)...`
                    : 'Search by keywords...'
                }
                className="pl-9 h-9"
                autoFocus
              />
            </div>
            <Button
              type="submit"
              disabled={isSearching || !query.trim()}
              size="sm"
            >
              {isSearching ? (
                <>
                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent mr-2"></div>
                  Searching...
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5 mr-1.5" />
                  Search
                </>
              )}
            </Button>
          </div>

          <div className="flex items-center gap-4">
            <label className={`flex items-center gap-1.5 text-xs cursor-pointer px-2.5 py-1 rounded-md transition-colors ${searchType === 'semantic' ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-white/[0.05]'}`}>
              <input
                type="radio"
                checked={searchType === 'semantic'}
                onChange={() => setSearchType('semantic')}
                className="w-3.5 h-3.5 accent-[oklch(0.65_0.25_270)]"
              />
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Semantic (AI)
              </span>
            </label>
            <label className={`flex items-center gap-1.5 text-xs cursor-pointer px-2.5 py-1 rounded-md transition-colors ${searchType === 'text' ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-white/[0.05]'}`}>
              <input
                type="radio"
                checked={searchType === 'text'}
                onChange={() => setSearchType('text')}
                className="w-3.5 h-3.5 accent-[oklch(0.65_0.25_270)]"
              />
              <span className="flex items-center gap-1">
                <Search className="w-3.5 h-3.5" />
                Keyword
              </span>
            </label>
            {!modelReady && searchType === 'semantic' && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <div className="animate-spin rounded-full h-2.5 w-2.5 border-2 border-primary border-t-transparent"></div>
                Loading AI model...
              </span>
            )}
          </div>
        </form>

        {results.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">
                {results.length} result{results.length !== 1 ? 's' : ''}
              </h2>
              {searchType === 'semantic' && (
                <Badge variant="secondary" className="gap-1 text-xs">
                  <Sparkles className="w-2.5 h-2.5" />
                  Ranked by semantic similarity
                </Badge>
              )}
            </div>

            <div className="space-y-2">
              {results.map((bookmark) => (
                <Card key={bookmark.id} className="hover:border-primary/30 hover:shadow-[0_0_16px_oklch(0.65_0.25_270_/_8%)] transition-all duration-200">
                  <CardContent className="pt-3 pb-3">
                    <div className="flex items-start gap-2.5">
                      {searchType === 'semantic' && (
                        <Badge variant="default" className="flex-shrink-0 text-[10px] h-5">
                          {Math.round((bookmark.similarity || 0) * 100)}%
                        </Badge>
                      )}
                      <div className="flex-1 min-w-0">
                        <a
                          href={bookmark.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-sm hover:text-primary flex items-center gap-1.5 transition-colors"
                        >
                          <span className="truncate">{bookmark.title}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-50" />
                        </a>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {bookmark.url}
                        </p>
                        {bookmark.description && (
                          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                            {bookmark.description}
                          </p>
                        )}
                        {bookmark.tags && (
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {JSON.parse(bookmark.tags).map((tag: string) => (
                              <Badge key={tag} variant="secondary" className="text-[10px] h-4.5 px-1.5">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {!isSearching && results.length === 0 && query && (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7 text-muted-foreground" />
            </div>
            <h2 className="text-sm font-semibold mb-1">No results found</h2>
            <p className="text-muted-foreground text-sm">
              Try a different search term or add more bookmarks
            </p>
          </div>
        )}

        {!query && (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 animate-glow-pulse">
              <Sparkles className="w-7 h-7 text-primary" />
            </div>
            <h2 className="text-sm font-semibold mb-1">
              AI-Powered Semantic Search
            </h2>
            <p className="text-muted-foreground text-sm max-w-md mx-auto">
              Search your bookmarks by meaning, not just keywords.
              Try searching for concepts like "React state management" or "JavaScript async patterns"
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
