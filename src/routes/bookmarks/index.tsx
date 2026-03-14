import { createFileRoute } from '@tanstack/react-router'
import { X, Save, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createBookmark, saveEmbedding } from '../../lib/db'
import { generateEmbedding } from '../../lib/embedding'

export const Route = createFileRoute('/bookmarks/')({
  component: NewBookmarkPage,
})

function NewBookmarkPage() {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState({
    url: '',
    title: '',
    description: '',
    content: '',
    tags: '',
  })
  const [error, setError] = useState('')
  const [isGeneratingEmbedding, setIsGeneratingEmbedding] = useState(false)

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const id = crypto.randomUUID()

      // Create bookmark
      await createBookmark({
        id,
        url: data.url,
        title: data.title,
        description: data.description,
        content: data.content,
        tags: data.tags.split(',').map((t) => t.trim()).filter(Boolean),
      })

      // Generate and save embedding
      setIsGeneratingEmbedding(true)
      try {
        const embeddingText = `${data.title} ${data.description} ${data.content}`
        const vector = await generateEmbedding(embeddingText)
        await saveEmbedding(id, vector)
      } finally {
        setIsGeneratingEmbedding(false)
      }

      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      window.location.href = '/'
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Failed to save bookmark')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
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

    createMutation.mutate(formData)
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Add Bookmark</h1>
          <a
            href="/"
            className="p-2 hover:bg-accent rounded-full"
          >
            <X className="w-5 h-5" />
          </a>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive text-destructive rounded-md text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">
              URL <span className="text-destructive">*</span>
            </label>
            <input
              type="url"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              placeholder="https://example.com/article"
              className="w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Title <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Article title"
              className="w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brief description of the content"
              rows={3}
              className="w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Content (for AI search)
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              placeholder="Paste the full article content here for better AI-powered search"
              rows={8}
              className="w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <p className="text-xs text-muted-foreground mt-1">
              This content will be used to generate AI embeddings for semantic search
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Tags
            </label>
            <input
              type="text"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="react, javascript, tutorial (comma separated)"
              className="w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-3 pt-4">
            <button
              type="submit"
              disabled={createMutation.isPending || isGeneratingEmbedding}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {createMutation.isPending || isGeneratingEmbedding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isGeneratingEmbedding ? 'Generating AI embedding...' : 'Saving...'}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Bookmark
                </>
              )}
            </button>
            <a
              href="/"
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Cancel
            </a>
          </div>

          {isGeneratingEmbedding && (
            <div className="p-3 bg-accent/50 rounded-md text-sm">
              <p className="text-muted-foreground">
                Generating AI embedding for semantic search... This may take a few seconds on first load.
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
