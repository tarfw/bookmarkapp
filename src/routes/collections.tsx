import { createFileRoute } from '@tanstack/react-router'
import { Plus, Folder, Search, Edit, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getCollections, createCollection, updateCollection, deleteCollection } from '../lib/db'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Card, CardContent } from '../components/ui/card'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../components/ui/sheet'
import { Label } from '../components/ui/label'

export const Route = createFileRoute('/collections')({
  component: CollectionsPage,
})

function CollectionsPage() {
  const queryClient = useQueryClient()
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editingCollection, setEditingCollection] = useState<any | null>(null)

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: getCollections,
  })

  const createMutation = useMutation({
    mutationFn: async (name: string) => {
      const collection = {
        id: crypto.randomUUID(),
        name,
      }
      await createCollection(collection)
      return collection
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      setIsSheetOpen(false)
      setEditingCollection(null)
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; description: string }) => {
      await updateCollection(data.id, {
        name: data.name,
        description: data.description,
      })
      return data.id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      setIsSheetOpen(false)
      setEditingCollection(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCollection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
    },
  })

  const openEditSheet = (collection: any) => {
    setEditingCollection(collection)
    setIsSheetOpen(true)
  }

  const openNewSheet = () => {
    setEditingCollection(null)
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
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-white/[0.05] hover:text-foreground transition-colors"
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
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium bg-primary/15 text-primary shadow-[0_0_8px_oklch(0.65_0.25_270_/_10%)]"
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
        <div className="max-w-4xl mx-auto p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-lg font-semibold">Collections</h1>
              <p className="text-sm text-muted-foreground">
                Organize your bookmarks into collections
              </p>
            </div>
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger>
                <Button size="sm" onClick={openNewSheet}>
                  <Plus className="w-3.5 h-3.5 mr-2" />
                  New Collection
                </Button>
              </SheetTrigger>
              <SheetContent className="w-[480px] sm:w-[540px] flex flex-col p-0">
                <SheetHeader className="border-b px-6 py-4 flex-shrink-0">
                  <SheetTitle className="text-base font-semibold">
                    {editingCollection ? 'Edit Collection' : 'New Collection'}
                  </SheetTitle>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-6 py-4">
                  {editingCollection ? (
                    <EditCollectionForm
                      collection={editingCollection}
                      updateMutation={updateMutation}
                      onCancel={() => {
                        setIsSheetOpen(false)
                        setEditingCollection(null)
                      }}
                    />
                  ) : (
                    <CreateCollectionForm
                      createMutation={createMutation}
                      onCancel={() => setIsSheetOpen(false)}
                    />
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary border-t-transparent"></div>
            </div>
          ) : collections.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 animate-glow-pulse">
                <Folder className="w-7 h-7 text-primary" />
              </div>
              <h2 className="text-sm font-semibold mb-1">No collections yet</h2>
              <p className="text-muted-foreground text-sm mb-4">
                Create your first collection to organize bookmarks
              </p>
              <Button onClick={openNewSheet} size="sm">
                <Plus className="w-3.5 h-3.5 mr-2" />
                New Collection
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {collections.map((collection) => (
                <CollectionCard
                  key={collection.id}
                  collection={collection}
                  onEdit={() => openEditSheet(collection)}
                  onDelete={() => deleteMutation.mutate(collection.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function CreateCollectionForm({
  createMutation,
  onCancel,
}: {
  createMutation: any
  onCancel: () => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    createMutation.mutate(name)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-xs font-medium text-foreground">
            Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Collection"
            className="h-9"
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description" className="text-xs font-medium text-foreground">
            Description
          </Label>
          <Input
            id="description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            className="h-9"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-4 border-t mt-4">
        <Button
          type="submit"
          disabled={createMutation.isPending || !name.trim()}
          size="sm"
          className="min-w-[100px]"
        >
          {createMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent mr-2" />
              Creating...
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5 mr-2" />
              Create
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

function EditCollectionForm({
  collection,
  updateMutation,
  onCancel,
}: {
  collection: any
  updateMutation: any
  onCancel: () => void
}) {
  const [name, setName] = useState(collection.name || '')
  const [description, setDescription] = useState(collection.description || '')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    updateMutation.mutate({ id: collection.id, name, description })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-xs font-medium text-foreground">
            Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Collection"
            className="h-9"
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description" className="text-xs font-medium text-foreground">
            Description
          </Label>
          <Input
            id="description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            className="h-9"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-4 border-t mt-4">
        <Button
          type="submit"
          disabled={updateMutation.isPending || !name.trim()}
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

function CollectionCard({
  collection,
  onEdit,
  onDelete,
}: {
  collection: any
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <Card className="group hover:border-primary/30 hover:shadow-[0_0_16px_oklch(0.65_0.25_270_/_8%)] transition-all duration-200 animate-scale-in">
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="w-9 h-9 rounded-md bg-primary/15 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_oklch(0.65_0.25_270_/_12%)]">
              <Folder className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-medium truncate">{collection.name}</h3>
              <p className="text-xs text-muted-foreground">
                {collection.description || 'No description'}
              </p>
            </div>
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
      </CardContent>
    </Card>
  )
}
