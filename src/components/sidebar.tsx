import { Folder, Search, Sun, Moon } from 'lucide-react'
import { useTheme } from '../lib/theme'

export function Sidebar({
  active,
  collections = [],
}: {
  active: 'bookmarks' | 'search' | 'collections'
  collections?: { id: string; name: string }[]
}) {
  const { theme, toggle } = useTheme()

  const navItems = [
    { href: '/', label: 'All Bookmarks', icon: Folder, key: 'bookmarks' as const },
    { href: '/search', label: 'Search', icon: Search, key: 'search' as const },
    { href: '/collections', label: 'Collections', icon: Folder, key: 'collections' as const },
  ]

  return (
    <aside className="w-56 border-r border-border flex flex-col" style={{ background: 'var(--sidebar-bg)' }}>
      <div className="px-4 py-3">
        <h1 className="text-[13px] font-semibold tracking-tight">Bookmark AI</h1>
      </div>

      <nav className="px-2 space-y-px flex-1">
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

      {collections.length > 0 && (
        <div className="px-2 border-t border-border pt-2">
          <h3 className="text-[11px] font-medium text-muted-foreground mb-1 px-2 uppercase tracking-wider">
            Collections
          </h3>
          <nav className="space-y-px">
            {collections.map((collection) => (
              <a
                key={collection.id}
                href={`/collections/${collection.id}`}
                className="flex items-center gap-2 px-2 py-1 rounded text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              >
                <Folder className="w-3.5 h-3.5" />
                {collection.name}
              </a>
            ))}
          </nav>
        </div>
      )}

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
