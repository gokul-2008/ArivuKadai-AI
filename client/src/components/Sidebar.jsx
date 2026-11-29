import { LayoutDashboard, Users, BookOpen, CalendarCheck2, Mic, Sparkles, Sun, Moon } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'ledger', label: 'Credit Ledger', icon: BookOpen },
  { id: 'summary', label: 'Daily Summary', icon: CalendarCheck2 },
];

export function Sidebar({ activePage, onNavigate, aiMode, theme, onToggleTheme }) {
  return (
    <aside className="sidebar" aria-label="Sidebar navigation">
      <div>
        <div className="brand">
          <div className="brand-mark">
            <Mic size={22} />
          </div>
          <div>
            <h1 className="brand-title">ArivuKadai AI</h1>
            <p className="brand-tagline">Speak · Record · Grow</p>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${activePage === item.id ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {theme === 'dark' ? <Sun size={15} color="#f59e0b" /> : <Moon size={15} color="#94a3b8" />}
            {theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--teal-400)', textTransform: 'uppercase' }}>
            {theme}
          </span>
        </button>

        <div className="sidebar-badge">
          <Sparkles size={14} />
          <span>{aiMode === 'gemini' ? 'Gemini AI Active' : 'Tamil NLP Ready'}</span>
        </div>
        <div style={{ lineHeight: 1.4 }}>
          Offline-first SQLite ledger with Tamil &amp; English voice recognition.
        </div>
      </div>
    </aside>
  );
}
