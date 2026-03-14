import { createFileRoute } from '@tanstack/react-router'
import { Search, Sparkles, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { searchBookmarksSemantic, searchBookmarksText, getCollections } from '../lib/db'
import { isModelLoaded } from '../lib/embedding'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Badge } from '../components/ui/badge'
import { Sidebar } from '../components/sidebar'

export const Route = createFileRoute('/search')({
  component: SearchPage,
})

function SearchPage() {
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState<'semantic' | 'text'>('semantic')
  const [results, setResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [modelReady, setModelReady] = useState(isModelLoaded())

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: getCollections,
  })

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
    <div className="flex h-screen">
      <Sidebar active="search" collections={collections} />

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <header className="border-b border-border px-4 py-2 sticky top-0 backdrop-blur-sm z-10" style={{ background: 'var(--header-bg)' }}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-medium">Search</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSearchType('semantic')}
                className={`text-[12px] px-2 py-0.5 rounded transition-colors ${searchType === 'semantic' ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Semantic
                </span>
              </button>
              <button
                onClick={() => setSearchType('text')}
                className={`text-[12px] px-2 py-0.5 rounded transition-colors ${searchType === 'text' ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Keyword
              </button>
              {!modelReady && searchType === 'semantic' && (
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <div className="animate-spin rounded-full h-2.5 w-2.5 border border-primary border-t-transparent"></div>
                  Loading model...
                </span>
              )}
            </div>
          </div>
        </header>

        <div className="px-4 py-3">
          <form onSubmit={handleSearch} className="flex gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchType === 'semantic' ? 'Search by meaning...' : 'Search by keywords...'}
                className="pl-7 h-7 text-[12px]"
                autoFocus
              />
            </div>
            <Button type="submit" disabled={isSearching || !query.trim()} size="sm">
              {isSearching ? 'Searching...' : 'Search'}
            </Button>
          </form>

          {results.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12px] text-muted-foreground">
                  {results.length} result{results.length !== 1 ? 's' : ''}
                </span>
                {searchType === 'semantic' && (
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Ranked by similarity
                  </span>
                )}
              </div>
              <div className="divide-y divide-border">
                {results.map((bookmark) => (
                  <div key={bookmark.id} className="flex items-center gap-3 py-2 hover:bg-[var(--row-hover)] transition-colors -mx-4 px-4">
                    {searchType === 'semantic' && (
                      <Badge variant="default" className="flex-shrink-0 tabular-nums">
                        {Math.round((bookmark.similarity || 0) * 100)}%
                      </Badge>
                    )}
                    <a
                      href={bookmark.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-0 flex items-center gap-2 text-[13px] font-medium hover:text-primary transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      <span className="truncate">{bookmark.title}</span>
                    </a>
                    {bookmark.tags && (
                      <div className="hidden lg:flex items-center gap-1 flex-shrink-0">
                        {JSON.parse(bookmark.tags).slice(0, 2).map((tag: string) => (
                          <Badge key={tag} variant="outline">{tag}</Badge>
                        ))}
                      </div>
                    )}
                    <span className="text-[11px] text-muted-foreground truncate max-w-32 flex-shrink-0">
                      {new URL(bookmark.url).hostname}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isSearching && results.length === 0 && query && (
            <p className="text-center text-[13px] text-muted-foreground py-12">
              No results found
            </p>
          )}

          {!query && (
            <p className="text-center text-[13px] text-muted-foreground py-12">
              Search your bookmarks by {searchType === 'semantic' ? 'meaning' : 'keywords'}
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
