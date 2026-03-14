import { createFileRoute } from '@tanstack/react-router'
import { Plus, ExternalLink, Trash2, Edit, Search } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getAllBookmarks, deleteBookmark, getCollections, createBookmark, updateBookmark, saveEmbedding } from '../lib/db'
import { generateEmbedding, summarizeUrl } from '../lib/ai'
import { fetchUrlContent } from '../lib/scraper'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Badge } from '../components/ui/badge'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../components/ui/sheet'
import { Label } from '../components/ui/label'
import { Textarea } from '../components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select'
import { Sidebar } from '../components/sidebar'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState('')
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editingBookmark, setEditingBookmark] = useState<any | null>(null)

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

  const createMutation = useMutation({
    mutationFn: async (data: { url: string; title: string; description: string; content: string; tags: string; collection_id?: string }) => {
      const id = crypto.randomUUID()

      await createBookmark({
        id,
        url: data.url,
        title: data.title,
        description: data.description,
        content: data.content,
        collection_id: data.collection_id || undefined,
        tags: data.tags.split(',').map((t) => t.trim()).filter(Boolean),
      })

      try {
        const embeddingText = `${data.title} ${data.description} ${data.content}`
        const vector = await generateEmbedding(embeddingText)
        await saveEmbedding(id, vector)
      } catch (err) {
        console.error('Failed to generate embedding:', err)
      }

      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      setIsSheetOpen(false)
      setEditingBookmark(null)
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; title: string; description: string; content: string; tags: string; collection_id?: string }) => {
      await updateBookmark(data.id, {
        title: data.title,
        description: data.description,
        content: data.content,
        collection_id: data.collection_id,
        tags: data.tags.split(',').map((t) => t.trim()).filter(Boolean),
      })

      try {
        const embeddingText = `${data.title} ${data.description} ${data.content}`
        const vector = await generateEmbedding(embeddingText)
        await saveEmbedding(data.id, vector)
      } catch (err) {
        console.error('Failed to generate embedding:', err)
      }

      return data.id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      setIsSheetOpen(false)
      setEditingBookmark(null)
    },
  })

  const filteredBookmarks = searchQuery
    ? bookmarks.filter(
        (b) =>
          b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          b.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : bookmarks

  const openEditSheet = async (bookmark: any) => {
    setEditingBookmark(bookmark)
    setIsSheetOpen(true)
  }

  const openNewSheet = () => {
    setEditingBookmark(null)
    setIsSheetOpen(true)
  }

  return (
    <div className="flex h-screen">
      <Sidebar active="bookmarks" collections={collections} />

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="border-b border-border px-4 py-2 sticky top-0 backdrop-blur-sm z-10" style={{ background: 'var(--header-bg)' }}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-medium">All Bookmarks</h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Filter..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-7 h-7 w-48 text-[12px]"
                />
              </div>
              <Button size="sm" onClick={openNewSheet}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add
              </Button>
              <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetContent className="w-[480px] sm:w-[540px] flex flex-col p-0">
                  <SheetHeader className="border-b px-6 py-4 flex-shrink-0">
                    <SheetTitle className="text-[14px] font-semibold">
                      {editingBookmark ? 'Edit Bookmark' : 'Add Bookmark'}
                    </SheetTitle>
                  </SheetHeader>
                  <div className="flex-1 overflow-y-auto px-6 py-4">
                    {editingBookmark ? (
                      <EditBookmarkForm
                        bookmark={editingBookmark}
                        collections={collections}
                        updateMutation={updateMutation}
                        onCancel={() => {
                          setIsSheetOpen(false)
                          setEditingBookmark(null)
                        }}
                      />
                    ) : (
                      <AddBookmarkForm
                        createMutation={createMutation}
                        collections={collections}
                        onCancel={() => setIsSheetOpen(false)}
                      />
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </header>

        {/* Bookmark list */}
        <div>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
            </div>
          ) : filteredBookmarks.length === 0 ? (
            <div className="text-center py-20 px-4">
              <p className="text-[13px] text-muted-foreground mb-3">No bookmarks yet</p>
              <Button onClick={openNewSheet} size="sm">
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Bookmark
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredBookmarks.map((bookmark) => (
                <BookmarkRow
                  key={bookmark.id}
                  bookmark={bookmark}
                  collections={collections}
                  onEdit={() => openEditSheet(bookmark)}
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

function AddBookmarkForm({
  createMutation,
  collections,
  onCancel,
}: {
  createMutation: any
  collections: any[]
  onCancel: () => void
}) {
  const [formData, setFormData] = useState({
    url: '',
    title: '',
    description: '',
    content: '',
    tags: '',
    collection_id: '',
  })
  const [error, setError] = useState('')
  const [isFetching, setIsFetching] = useState(false)

  const handleUrlBlur = async () => {
    const url = formData.url.trim()
    if (!url) return
    try {
      new URL(url)
    } catch {
      return
    }

    setIsFetching(true)
    setError('')
    try {
      const page = await fetchUrlContent(url)
      // Set title/description from page metadata as initial fallback
      setFormData((prev) => ({
        ...prev,
        title: prev.title || page.title,
        description: prev.description || page.description,
      }))

      try {
        const collectionNames = collections.map((c: any) => c.name)
        const ai = await summarizeUrl(url, page.content, collectionNames)
        setFormData((prev) => {
          const matched = ai.collection
            ? collections.find((c: any) => c.name.toLowerCase() === ai.collection.toLowerCase())
            : null
          return {
            ...prev,
            title: prev.title || ai.title || page.title,
            description: ai.description || prev.description,
            content: prev.content || ai.summary,
            tags: prev.tags || ai.tags.join(', '),
            collection_id: prev.collection_id || (matched ? matched.id : ''),
          }
        })
      } catch (err) {
        console.error('AI summarize failed:', err)
        // Fallback: use truncated raw content if AI fails
        setFormData((prev) => ({
          ...prev,
          content: prev.content || page.content.slice(0, 500),
        }))
      }
    } catch (err) {
      console.error('Fetch failed:', err)
      setError('Could not fetch page. You can fill in the fields manually.')
    } finally {
      setIsFetching(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.url || !formData.title) {
      setError('URL and title are required')
      return
    }

    try {
      new URL(formData.url)
    } catch {
      setError('Invalid URL format')
      return
    }

    createMutation.mutate({
      ...formData,
      collection_id: formData.collection_id === 'none' ? undefined : formData.collection_id,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-2 bg-destructive/10 border border-destructive/30 text-destructive rounded text-[12px]">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="url" className="text-[12px] font-medium">
            URL <span className="text-destructive">*</span>
          </Label>
          <Input
            id="url"
            type="url"
            value={formData.url}
            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
            onBlur={handleUrlBlur}
            placeholder="https://example.com/article"
            required
          />
          {isFetching && (
            <div className="flex items-center gap-1.5 mt-1">
              <div className="animate-spin rounded-full h-3 w-3 border border-primary border-t-transparent"></div>
              <span className="text-[11px] text-muted-foreground">Fetching page & generating AI summary...</span>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="title" className="text-[12px] font-medium">
            Title <span className="text-destructive">*</span>
          </Label>
          <Input
            id="title"
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Article title"
            required
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="collection" className="text-[12px] font-medium">
            Collection
          </Label>
          <Select
            value={formData.collection_id}
            onValueChange={(value) => value && setFormData({ ...formData, collection_id: value })}
          >
            <SelectTrigger className="h-7">
              <SelectValue placeholder="Select a collection" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No collection</SelectItem>
              {collections.map((collection) => (
                <SelectItem key={collection.id} value={collection.id}>
                  {collection.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="description" className="text-[12px] font-medium">
            Description
          </Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Brief description"
            rows={2}
            className="resize-none"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="content" className="text-[12px] font-medium">
            Content <span className="text-muted-foreground font-normal">(for AI search)</span>
          </Label>
          <Textarea
            id="content"
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Paste content for AI-powered search"
            rows={4}
            className="resize-none"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="tags" className="text-[12px] font-medium">
            Tags
          </Label>
          <Input
            id="tags"
            type="text"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="react, javascript, tutorial"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t">
        <Button type="submit" disabled={createMutation.isPending || isFetching} size="sm">
          {createMutation.isPending ? 'Saving...' : 'Save'}
        </Button>
        <Button variant="ghost" type="button" onClick={onCancel} size="sm">
          Cancel
        </Button>
      </div>
    </form>
  )
}

function EditBookmarkForm({
  bookmark,
  collections,
  updateMutation,
  onCancel,
}: {
  bookmark: any
  collections: any[]
  updateMutation: any
  onCancel: () => void
}) {
  const tags = bookmark.tags ? JSON.parse(bookmark.tags) : []
  const [formData, setFormData] = useState({
    url: bookmark.url,
    title: bookmark.title,
    description: bookmark.description || '',
    content: bookmark.content || '',
    tags: tags.join(', '),
    collection_id: bookmark.collection_id || '',
  })
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.url || !formData.title) {
      setError('URL and title are required')
      return
    }

    try {
      new URL(formData.url)
    } catch {
      setError('Invalid URL format')
      return
    }

    updateMutation.mutate({
      id: bookmark.id,
      ...formData,
      collection_id: formData.collection_id === 'none' ? undefined : formData.collection_id,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-2 bg-destructive/10 border border-destructive/30 text-destructive rounded text-[12px]">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="url" className="text-[12px] font-medium">
            URL <span className="text-destructive">*</span>
          </Label>
          <Input
            id="url"
            type="url"
            value={formData.url}
            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
            placeholder="https://example.com/article"
            required
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="title" className="text-[12px] font-medium">
            Title <span className="text-destructive">*</span>
          </Label>
          <Input
            id="title"
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Article title"
            required
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="collection" className="text-[12px] font-medium">
            Collection
          </Label>
          <Select
            value={formData.collection_id}
            onValueChange={(value) => value && setFormData({ ...formData, collection_id: value })}
          >
            <SelectTrigger className="h-7">
              <SelectValue placeholder="Select a collection" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No collection</SelectItem>
              {collections.map((collection) => (
                <SelectItem key={collection.id} value={collection.id}>
                  {collection.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="description" className="text-[12px] font-medium">
            Description
          </Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Brief description"
            rows={2}
            className="resize-none"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="content" className="text-[12px] font-medium">
            Content <span className="text-muted-foreground font-normal">(for AI search)</span>
          </Label>
          <Textarea
            id="content"
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Paste content for AI-powered search"
            rows={4}
            className="resize-none"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="tags" className="text-[12px] font-medium">
            Tags
          </Label>
          <Input
            id="tags"
            type="text"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="react, javascript, tutorial"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t">
        <Button type="submit" disabled={updateMutation.isPending} size="sm">
          {updateMutation.isPending ? 'Saving...' : 'Update'}
        </Button>
        <Button variant="ghost" type="button" onClick={onCancel} size="sm">
          Cancel
        </Button>
      </div>
    </form>
  )
}

function BookmarkRow({
  bookmark,
  collections,
  onEdit,
  onDelete,
}: {
  bookmark: any
  collections: any[]
  onEdit: () => void
  onDelete: () => void
}) {
  const tags = bookmark.tags ? JSON.parse(bookmark.tags) : []
  const collection = collections.find((c) => c.id === bookmark.collection_id)

  return (
    <div className="group flex items-center gap-3 px-4 py-2 hover:bg-[var(--row-hover)] transition-colors">
      {/* Title */}
      <a
        href={bookmark.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 min-w-0 flex items-center gap-2 text-[13px] font-medium hover:text-primary transition-colors truncate"
      >
        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
        <span className="truncate">{bookmark.title}</span>
      </a>

      {/* Collection */}
      {collection && (
        <Badge variant="secondary" className="flex-shrink-0">
          {collection.name}
        </Badge>
      )}

      {/* Tags */}
      {tags.length > 0 && (
        <div className="hidden lg:flex items-center gap-1 flex-shrink-0">
          {tags.slice(0, 2).map((tag: string) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
          {tags.length > 2 && (
            <span className="text-[11px] text-muted-foreground">+{tags.length - 2}</span>
          )}
        </div>
      )}

      {/* Date */}
      <span className="text-[11px] text-muted-foreground flex-shrink-0 w-20 text-right">
        {new Date((bookmark.created_at || 0) * 1000).toLocaleDateString()}
      </span>

      {/* Actions */}
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        <button onClick={onEdit} className="p-1 rounded hover:bg-accent transition-colors">
          <Edit className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        <button onClick={onDelete} className="p-1 rounded hover:bg-accent transition-colors">
          <Trash2 className="w-3.5 h-3.5 text-destructive" />
        </button>
      </div>
    </div>
  )
}
