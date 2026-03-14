import { createFileRoute } from '@tanstack/react-router'
import { Plus, Search, Folder, ExternalLink, Trash2, Edit } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getAllBookmarks, deleteBookmark, getCollections, createBookmark, updateBookmark, saveEmbedding } from '../lib/db'
import { generateEmbedding } from '../lib/embedding'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Card, CardContent } from '../components/ui/card'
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
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/[0.06] bg-[oklch(0.09_0.005_270)] p-4 flex flex-col">
        <div className="mb-6">
          <h1 className="text-lg font-semibold tracking-tight">📚 Library</h1>
        </div>

        <nav className="space-y-0.5 flex-1">
          <a
            href="/"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium bg-primary/15 text-primary shadow-[0_0_8px_oklch(0.65_0.25_270_/_10%)]"
          >
            <Folder className="w-4 h-4" />
            All Bookmarks
          </a>
          <a
            href="/search"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-white/[0.05] hover:text-foreground transition-colors"
          >
            <Search className="w-4 h-4" />
            Search
          </a>
          <a
            href="/collections"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-white/[0.05] hover:text-foreground transition-colors"
          >
            <Folder className="w-4 h-4" />
            Collections
          </a>
        </nav>

        {collections.length > 0 && (
          <div className="mt-6 pt-4 border-t border-white/[0.06]">
            <h3 className="text-xs font-medium text-muted-foreground mb-2 px-2.5">
              COLLECTIONS
            </h3>
            <nav className="space-y-0.5">
              {collections.map((collection) => (
                <a
                  key={collection.id}
                  href={`/collections/${collection.id}`}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-white/[0.05] hover:text-foreground transition-colors"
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
      <main className="flex-1 overflow-auto bg-background">
        {/* Header */}
        <header className="border-b border-white/[0.06] px-6 py-3 sticky top-0 bg-[oklch(0.11_0.005_270_/_80%)] backdrop-blur-xl z-10">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Filter bookmarks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-8"
              />
            </div>
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger>
                <Button size="sm" onClick={openNewSheet}>
                  <Plus className="w-3.5 h-3.5 mr-2" />
                  Add Bookmark
                </Button>
              </SheetTrigger>
              <SheetContent className="w-[480px] sm:w-[540px] flex flex-col p-0">
                <SheetHeader className="border-b px-6 py-4 flex-shrink-0">
                  <SheetTitle className="text-base font-semibold">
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
        </header>

        {/* Bookmarks grid */}
        <div className="p-6">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary border-t-transparent"></div>
            </div>
          ) : filteredBookmarks.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 animate-glow-pulse">
                <Folder className="w-7 h-7 text-primary" />
              </div>
              <h2 className="text-lg font-semibold mb-1">No bookmarks yet</h2>
              <p className="text-muted-foreground mb-4 text-sm">
                Start by adding your first bookmark
              </p>
              <Button onClick={openNewSheet} size="sm">
                <Plus className="w-3.5 h-3.5 mr-2" />
                Add Bookmark
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredBookmarks.map((bookmark) => (
                <BookmarkCard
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
        <div className="p-2.5 bg-destructive/10 border border-destructive text-destructive rounded-md text-xs">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="url" className="text-xs font-medium text-foreground">
            URL <span className="text-destructive">*</span>
          </Label>
          <Input
            id="url"
            type="url"
            value={formData.url}
            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
            placeholder="https://example.com/article"
            className="h-9"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="title" className="text-xs font-medium text-foreground">
            Title <span className="text-destructive">*</span>
          </Label>
          <Input
            id="title"
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Article title"
            className="h-9"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="collection" className="text-xs font-medium text-foreground">
            Collection
          </Label>
          <Select
            value={formData.collection_id}
            onValueChange={(value) => value && setFormData({ ...formData, collection_id: value })}
          >
            <SelectTrigger className="h-9">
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

        <div className="space-y-1.5">
          <Label htmlFor="description" className="text-xs font-medium text-foreground">
            Description
          </Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Brief description of the content"
            rows={3}
            className="resize-none"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="content" className="text-xs font-medium text-foreground">
            Content <span className="text-muted-foreground font-normal">(for AI search)</span>
          </Label>
          <Textarea
            id="content"
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Paste the full article content here for better AI-powered search"
            rows={6}
            className="resize-none"
          />
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            This content will be used to generate AI embeddings for semantic search
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tags" className="text-xs font-medium text-foreground">
            Tags
          </Label>
          <Input
            id="tags"
            type="text"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="react, javascript, tutorial"
            className="h-9"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-4 border-t mt-4">
        <Button
          type="submit"
          disabled={createMutation.isPending}
          size="sm"
          className="min-w-[100px]"
        >
          {createMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent mr-2" />
              Saving...
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5 mr-2" />
              Save
            </>
          )}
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
        <div className="p-2.5 bg-destructive/10 border border-destructive text-destructive rounded-md text-xs">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="url" className="text-xs font-medium text-foreground">
            URL <span className="text-destructive">*</span>
          </Label>
          <Input
            id="url"
            type="url"
            value={formData.url}
            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
            placeholder="https://example.com/article"
            className="h-9"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="title" className="text-xs font-medium text-foreground">
            Title <span className="text-destructive">*</span>
          </Label>
          <Input
            id="title"
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Article title"
            className="h-9"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="collection" className="text-xs font-medium text-foreground">
            Collection
          </Label>
          <Select
            value={formData.collection_id}
            onValueChange={(value) => value && setFormData({ ...formData, collection_id: value })}
          >
            <SelectTrigger className="h-9">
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

        <div className="space-y-1.5">
          <Label htmlFor="description" className="text-xs font-medium text-foreground">
            Description
          </Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Brief description of the content"
            rows={3}
            className="resize-none"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="content" className="text-xs font-medium text-foreground">
            Content <span className="text-muted-foreground font-normal">(for AI search)</span>
          </Label>
          <Textarea
            id="content"
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Paste the full article content here for better AI-powered search"
            rows={6}
            className="resize-none"
          />
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            This content will be used to generate AI embeddings for semantic search
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tags" className="text-xs font-medium text-foreground">
            Tags
          </Label>
          <Input
            id="tags"
            type="text"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="react, javascript, tutorial"
            className="h-9"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-4 border-t mt-4">
        <Button
          type="submit"
          disabled={updateMutation.isPending}
          size="sm"
          className="min-w-[100px]"
        >
          {updateMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent mr-2" />
              Saving...
            </>
          ) : (
            <>
              <Edit className="w-3.5 h-3.5 mr-2" />
              Update
            </>
          )}
        </Button>
        <Button variant="ghost" type="button" onClick={onCancel} size="sm">
          Cancel
        </Button>
      </div>
    </form>
  )
}

function BookmarkCard({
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
    <Card className="group hover:border-primary/30 hover:shadow-[0_0_16px_oklch(0.65_0.25_270_/_8%)] transition-all duration-200 animate-scale-in">
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {bookmark.favicon_url && (
              <img
                src={bookmark.favicon_url}
                alt=""
                className="w-4 h-4 flex-shrink-0 opacity-70"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            )}
            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sm truncate hover:text-primary flex items-center gap-1.5 transition-colors"
            >
              <span className="truncate">{bookmark.title}</span>
              <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-50 group-hover:opacity-100 transition-opacity" />
            </a>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onEdit}>
              <Edit className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onDelete}>
              <Trash2 className="w-3.5 h-3.5 text-destructive" />
            </Button>
          </div>
        </div>

        {collection && (
          <div className="mt-2">
            <Badge variant="secondary" className="text-[10px] h-4.5 gap-1">
              <Folder className="w-2.5 h-2.5" />
              {collection.name}
            </Badge>
          </div>
        )}

        {bookmark.description && (
          <p className="text-xs text-muted-foreground mt-2 mb-3 line-clamp-2 leading-relaxed">
            {bookmark.description}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 mt-3">
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
              {tags.slice(0, 3).map((tag: string) => (
                <Badge key={tag} variant="secondary" className="text-[10px] h-4.5 px-1.5">
                  {tag}
                </Badge>
              ))}
              {tags.length > 3 && (
                <span className="text-[10px] text-muted-foreground">
                  +{tags.length - 3}
                </span>
              )}
            </div>
          )}
          <span className="text-[10px] text-muted-foreground flex-shrink-0">
            {new Date((bookmark.created_at || 0) * 1000).toLocaleDateString()}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
