import { createFileRoute } from '@tanstack/react-router'
import { Plus, Search, Folder, Tag, ExternalLink, Trash2, Edit } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getAllBookmarks, deleteBookmark, getCollections } from '../lib/db'
import { cn } from '../lib/utils'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState('')

  const { data: bookmarks = [], isLoading } = useQuery({
    queryKey: ['bookmarks'],
    queryFn: getAllBookmarks,
  })

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: getCollections,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteBookmark,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
    },
  })

  const filteredBookmarks = searchQuery
    ? bookmarks.filter(
        (b) =>
          b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          b.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : bookmarks

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-muted/30 p-4">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-primary">🔖 Bookmark AI</h1>
          <p className="text-xs text-muted-foreground mt-1">
            AI-powered bookmark manager
          </p>
        </div>

        <nav className="space-y-2">
          <a
            href="/"
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium',
              'bg-primary text-primary-foreground'
            )}
          >
            <Folder className="w-4 h-4" />
            All Bookmarks
          </a>
          <a
            href="/search"
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium',
              'hover:bg-accent hover:text-accent-foreground'
            )}
          >
            <Search className="w-4 h-4" />
            Search
          </a>
          <a
            href="/collections"
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium',
              'hover:bg-accent hover:text-accent-foreground'
            )}
          >
            <Folder className="w-4 h-4" />
            Collections
          </a>
        </nav>

        {collections.length > 0 && (
          <div className="mt-6">
            <h3 className="text-xs font-semibold text-muted-foreground mb-2">
              COLLECTIONS
            </h3>
            <nav className="space-y-1">
              {collections.map((collection) => (
                <a
                  key={collection.id}
                  href={`/collections/${collection.id}`}
                  className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground"
                >
                  <Folder className="w-3 h-3" />
                  {collection.name}
                </a>
              ))}
            </nav>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="border-b p-4 sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Filter bookmarks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <a
              href="/bookmarks"
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" />
              Add Bookmark
            </a>
          </div>
        </header>

        {/* Bookmarks grid */}
        <div className="p-6">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredBookmarks.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">📚</div>
              <h2 className="text-xl font-semibold mb-2">No bookmarks yet</h2>
              <p className="text-muted-foreground mb-4">
                Start by adding your first bookmark
              </p>
              <a
                href="/bookmarks"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90"
              >
                <Plus className="w-4 h-4" />
                Add Bookmark
              </a>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredBookmarks.map((bookmark) => (
                <BookmarkCard
                  key={bookmark.id}
                  bookmark={bookmark}
                  onDelete={() => deleteMutation.mutate(bookmark.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function BookmarkCard({
  bookmark,
  onDelete,
}: {
  bookmark: any
  onDelete: () => void
}) {
  const tags = bookmark.tags ? JSON.parse(bookmark.tags) : []

  return (
    <div className="border rounded-lg p-4 bg-card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {bookmark.favicon_url && (
            <img
              src={bookmark.favicon_url}
              alt=""
              className="w-4 h-4 flex-shrink-0"
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />
          )}
          <a
            href={bookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-sm truncate hover:text-primary flex items-center gap-1"
          >
            {bookmark.title}
            <ExternalLink className="w-3 h-3 flex-shrink-0" />
          </a>
        </div>
        <div className="flex items-center gap-1">
          <a
            href={`/bookmarks/${bookmark.id}/edit`}
            className="p-1 hover:bg-accent rounded"
          >
            <Edit className="w-4 h-4 text-muted-foreground" />
          </a>
          <button
            onClick={onDelete}
            className="p-1 hover:bg-destructive/10 rounded"
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </button>
        </div>
      </div>

      {bookmark.description && (
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {bookmark.description}
        </p>
      )}

      <div className="flex items-center justify-between">
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {tags.slice(0, 3).map((tag: string) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-accent text-accent-foreground rounded text-xs"
              >
                <Tag className="w-3 h-3" />
                {tag}
              </span>
            ))}
            {tags.length > 3 && (
              <span className="text-xs text-muted-foreground">
                +{tags.length - 3}
              </span>
            )}
          </div>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          {new Date((bookmark.created_at || 0) * 1000).toLocaleDateString()}
        </span>
      </div>
    </div>
  )
}
