import { Folder, Search, Sun, Moon, MessageCircle, Plus } from 'lucide-react'
import { useTheme } from '../lib/theme'

export function Sidebar({
  active,
  collections = [],
  onAddCollection,
}: {
  active: 'bookmarks' | 'search' | 'collections' | 'chat'
  collections?: { id: string; name: string }[]
  onAddCollection?: () => void
}) {
  const { theme, toggle } = useTheme()

  const navItems = [
    { href: '/', label: 'All Bookmarks', icon: Folder, key: 'bookmarks' as const },
    { href: '/search', label: 'Search', icon: Search, key: 'search' as const },
    { href: '/chat', label: 'Ask AI', icon: MessageCircle, key: 'chat' as const },
  ]

  return (
    <aside className="w-56 border-r border-border flex flex-col" style={{ background: 'var(--sidebar-bg)' }}>
      <div className="px-4 py-3">
        <h1 className="text-[13px] font-semibold tracking-tight">Bookmark AI</h1>
      </div>

      <nav className="px-2 space-y-px">
        {navItems.map((item) => (
          <a
            key={item.key}
            href={item.href}
            className={`flex items-center gap-2 px-2 py-1 rounded text-[13px] transition-colors ${
              active === item.key
                ? 'font-medium bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <item.icon className="w-4 h-4 text-muted-foreground" />
            {item.label}
          </a>
        ))}
      </nav>

      {/* Collections section */}
      <div className="px-2 mt-3 border-t border-border pt-2 flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-between px-2 mb-1">
          <h3 className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Collections
          </h3>
          {onAddCollection ? (
            <button
              onClick={onAddCollection}
              className="p-0.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          ) : (
            <a
              href="/collections"
              className="p-0.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
            >
              <Plus className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
        <nav className="space-y-px flex-1 overflow-y-auto">
          {collections.map((collection) => (
            <a
              key={collection.id}
              href={`/collections/${collection.id}`}
              className="flex items-center gap-2 px-2 py-1 rounded text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              <Folder className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{collection.name}</span>
            </a>
          ))}
          {collections.length === 0 && (
            <a
              href="/collections"
              className="px-2 py-1 text-[12px] text-muted-foreground hover:text-foreground transition-colors"
            >
              No collections yet
            </a>
          )}
        </nav>
      </div>

      {/* Theme toggle */}
      <div className="px-2 py-2 border-t border-border">
        <button
          onClick={toggle}
          className="flex items-center gap-2 px-2 py-1 rounded text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground transition-colors w-full"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4" />
              Light mode
            </>
          ) : (
            <>
              <Moon className="w-4 h-4" />
              Dark mode
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
