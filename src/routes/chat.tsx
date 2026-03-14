import { createFileRoute } from '@tanstack/react-router'
import { Send, ExternalLink, Bot, User } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchBookmarksSemantic, getCollections } from '../lib/db'
import { chatCompletion } from '../lib/ai'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Badge } from '../components/ui/badge'
import { Sidebar } from '../components/sidebar'

export const Route = createFileRoute('/chat')({
  component: ChatPage,
})

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: any[]
}

function ChatPage() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: getCollections,
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = input.trim()
    if (!q || isLoading) return

    setInput('')
    const userMsg: Message = { role: 'user', content: q }
    setMessages((prev) => [...prev, userMsg])
    setIsLoading(true)

    try {
      const results = await searchBookmarksSemantic(q, 5)

      const context = results
        .map(
          (b: any, i: number) =>
            `[${i + 1}] "${b.title}" (${b.url})\n${b.description || ''}\n${(b.content || '').slice(0, 500)}`
        )
        .join('\n\n')

      const systemPrompt = `You are a helpful assistant that answers questions based on the user's bookmarks. Use the bookmark context below to answer. If the context doesn't contain relevant info, say so. Reference bookmarks by their number [1], [2], etc.

Bookmarks context:
${context || 'No bookmarks found.'}`

      const chatMessages = [
        { role: 'system' as const, content: systemPrompt },
        ...messages.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
        { role: 'user' as const, content: q },
      ]

      const answer = await chatCompletion(chatMessages)

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: answer, sources: results },
      ])
    } catch (err) {
      console.error('Chat failed:', err)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex h-screen">
      <Sidebar active="chat" collections={collections} />

      <main className="flex-1 flex flex-col overflow-hidden">
        <header
          className="border-b border-border px-4 py-2 flex-shrink-0"
          style={{ background: 'var(--header-bg)' }}
        >
          <h2 className="text-[13px] font-medium">Ask Your Bookmarks</h2>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-20">
              <Bot className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-[13px] text-muted-foreground">
                Ask a question about your bookmarks
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                AI will search your bookmarks and answer based on their content
              </p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex-shrink-0 mt-0.5">
                {msg.role === 'user' ? (
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-3.5 h-3.5 text-primary" />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center">
                    <Bot className="w-3.5 h-3.5 text-foreground" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 space-y-1">
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
                      Sources
                    </span>
                    {msg.sources.map((s: any, j: number) => (
                      <a
                        key={j}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 py-1 px-2 rounded hover:bg-accent transition-colors group"
                      >
                        <Badge variant="outline" className="flex-shrink-0 text-[10px]">
                          {j + 1}
                        </Badge>
                        <ExternalLink className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                        <span className="text-[12px] truncate group-hover:text-primary transition-colors">
                          {s.title}
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
                <Bot className="w-3.5 h-3.5 text-foreground" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="animate-spin rounded-full h-3 w-3 border border-primary border-t-transparent"></div>
                <span className="text-[12px] text-muted-foreground">Thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="border-t border-border px-4 py-3 flex-shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your bookmarks..."
              className="h-8 text-[13px]"
              disabled={isLoading}
              autoFocus
            />
            <Button type="submit" size="sm" disabled={isLoading || !input.trim()}>
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
