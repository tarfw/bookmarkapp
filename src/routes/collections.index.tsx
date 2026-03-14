import { createFileRoute } from '@tanstack/react-router'
import { Plus, Folder, Edit, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getCollections, createCollection, updateCollection, deleteCollection } from '../lib/db'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../components/ui/sheet'
import { Label } from '../components/ui/label'
import { Sidebar } from '../components/sidebar'

export const Route = createFileRoute('/collections/')({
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
      <Sidebar active="collections" collections={collections} />

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <header className="border-b border-border px-4 py-2 sticky top-0 backdrop-blur-sm z-10" style={{ background: 'var(--header-bg)' }}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-medium">Collections</h2>
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger asChild>
                <Button size="sm" onClick={openNewSheet}>
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  New
                </Button>
              </SheetTrigger>
              <SheetContent className="w-[480px] sm:w-[540px] flex flex-col p-0">
                <SheetHeader className="border-b px-6 py-4 flex-shrink-0">
                  <SheetTitle className="text-[14px] font-semibold">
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
        </header>

        <div>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
            </div>
          ) : collections.length === 0 ? (
            <div className="text-center py-20 px-4">
              <p className="text-[13px] text-muted-foreground mb-3">No collections yet</p>
              <Button onClick={openNewSheet} size="sm">
                <Plus className="w-3.5 h-3.5 mr-1" />
                New Collection
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {collections.map((collection) => (
                <div
                  key={collection.id}
                  className="group flex items-center gap-3 px-4 py-2 hover:bg-[var(--row-hover)] transition-colors"
                >
                  <Folder className="w-4 h-4 text-primary flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[13px] font-medium">{collection.name}</span>
                    {collection.description && (
                      <span className="text-[12px] text-muted-foreground ml-2">{collection.description}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button onClick={() => openEditSheet(collection)} className="p-1 rounded hover:bg-accent transition-colors">
                      <Edit className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                    <button onClick={() => deleteMutation.mutate(collection.id)} className="p-1 rounded hover:bg-accent transition-colors">
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                  </div>
                </div>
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
        <div className="space-y-1">
          <Label htmlFor="name" className="text-[12px] font-medium">
            Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Collection"
            autoFocus
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="description" className="text-[12px] font-medium">
            Description
          </Label>
          <Input
            id="description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t">
        <Button type="submit" disabled={createMutation.isPending || !name.trim()} size="sm">
          {createMutation.isPending ? 'Creating...' : 'Create'}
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
        <div className="space-y-1">
          <Label htmlFor="name" className="text-[12px] font-medium">
            Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Collection"
            autoFocus
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="description" className="text-[12px] font-medium">
            Description
          </Label>
          <Input
            id="description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t">
        <Button type="submit" disabled={updateMutation.isPending || !name.trim()} size="sm">
          {updateMutation.isPending ? 'Saving...' : 'Update'}
        </Button>
        <Button variant="ghost" type="button" onClick={onCancel} size="sm">
          Cancel
        </Button>
      </div>
    </form>
  )
}
