import { createFileRoute } from '@tanstack/react-router'
import { ExternalLink, Trash2, Edit } from 'lucide-react'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getCollection, getBookmarksByCollection, getCollections, deleteBookmark, updateBookmark, saveEmbedding } from '../lib/db'
import { generateEmbedding } from '../lib/ai'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { Label } from '../components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select'
import { Sidebar } from '../components/sidebar'

export const Route = createFileRoute('/collections/$collectionId')({
  component: CollectionDetailPage,
})

function CollectionDetailPage() {
  const { collectionId } = Route.useParams()
  const queryClient = useQueryClient()
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editingBookmark, setEditingBookmark] = useState<any | null>(null)

  const { data: collection } = useQuery({
    queryKey: ['collection', collectionId],
    queryFn: () => getCollection(collectionId),
  })

  const { data: bookmarks = [], isLoading } = useQuery({
    queryKey: ['bookmarks', 'collection', collectionId],
    queryFn: () => getBookmarksByCollection(collectionId),
  })

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: getCollections,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteBookmark,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks', 'collection', collectionId] })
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
      queryClient.invalidateQueries({ queryKey: ['bookmarks', 'collection', collectionId] })
      setIsSheetOpen(false)
      setEditingBookmark(null)
    },
  })

  return (
    <div className="flex h-screen">
      <Sidebar active="collections" collections={collections} />

      <main className="flex-1 overflow-auto">
        <header className="border-b border-border px-4 py-2 sticky top-0 backdrop-blur-sm z-10" style={{ background: 'var(--header-bg)' }}>
          <div className="flex items-center gap-3">
            <h2 className="text-[13px] font-medium">{collection?.name || 'Collection'}</h2>
            {collection?.description && (
              <span className="text-[12px] text-muted-foreground">{collection.description}</span>
            )}
          </div>
        </header>

        <div>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
            </div>
          ) : bookmarks.length === 0 ? (
            <div className="text-center py-20 px-4">
              <p className="text-[13px] text-muted-foreground">No bookmarks in this collection</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {bookmarks.map((bookmark: any) => {
                const tags = bookmark.tags ? JSON.parse(bookmark.tags) : []
                return (
                  <div
                    key={bookmark.id}
                    className="group flex items-center gap-3 px-4 py-2 hover:bg-[var(--row-hover)] transition-colors"
                  >
                    <a
                      href={bookmark.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-0 flex items-center gap-2 text-[13px] font-medium hover:text-primary transition-colors truncate"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      <span className="truncate">{bookmark.title}</span>
                    </a>

                    {tags.length > 0 && (
                      <div className="hidden lg:flex items-center gap-1 flex-shrink-0">
                        {tags.slice(0, 2).map((tag: string) => (
                          <Badge key={tag} variant="outline">{tag}</Badge>
                        ))}
                        {tags.length > 2 && (
                          <span className="text-[11px] text-muted-foreground">+{tags.length - 2}</span>
                        )}
                      </div>
                    )}

                    <span className="text-[11px] text-muted-foreground flex-shrink-0 w-20 text-right">
                      {new Date((bookmark.created_at || 0) * 1000).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button
                        onClick={() => {
                          setEditingBookmark(bookmark)
                          setIsSheetOpen(true)
                        }}
                        className="p-1 rounded hover:bg-accent transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                      <button
                        onClick={() => deleteMutation.mutate(bookmark.id)}
                        className="p-1 rounded hover:bg-accent transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetContent className="w-[480px] sm:w-[540px] flex flex-col p-0">
            <SheetHeader className="border-b px-6 py-4 flex-shrink-0">
              <SheetTitle className="text-[14px] font-semibold">Edit Bookmark</SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {editingBookmark && (
                <EditForm
                  bookmark={editingBookmark}
                  collections={collections}
                  updateMutation={updateMutation}
                  onCancel={() => {
                    setIsSheetOpen(false)
                    setEditingBookmark(null)
                  }}
                />
              )}
            </div>
          </SheetContent>
        </Sheet>
      </main>
    </div>
  )
}

function EditForm({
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
    title: bookmark.title,
    description: bookmark.description || '',
    content: bookmark.content || '',
    tags: tags.join(', '),
    collection_id: bookmark.collection_id || '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title) return
    updateMutation.mutate({
      id: bookmark.id,
      ...formData,
      collection_id: formData.collection_id === 'none' ? undefined : formData.collection_id,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-3">
        <div className="space-y-1">
          <Label className="text-[12px] font-medium">Title</Label>
          <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label className="text-[12px] font-medium">Collection</Label>
          <Select value={formData.collection_id} onValueChange={(v) => v && setFormData({ ...formData, collection_id: v })}>
            <SelectTrigger className="h-7"><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No collection</SelectItem>
              {collections.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-[12px] font-medium">Description</Label>
          <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} className="resize-none" />
        </div>
        <div className="space-y-1">
          <Label className="text-[12px] font-medium">Content</Label>
          <Textarea value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} rows={4} className="resize-none" />
        </div>
        <div className="space-y-1">
          <Label className="text-[12px] font-medium">Tags</Label>
          <Input value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })} placeholder="react, javascript" />
        </div>
      </div>
      <div className="flex items-center gap-2 pt-3 border-t">
        <Button type="submit" disabled={updateMutation.isPending} size="sm">
          {updateMutation.isPending ? 'Saving...' : 'Update'}
        </Button>
        <Button variant="ghost" type="button" onClick={onCancel} size="sm">Cancel</Button>
      </div>
    </form>
  )
}
