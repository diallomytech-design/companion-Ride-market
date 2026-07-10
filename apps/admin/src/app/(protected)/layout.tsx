'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import Image from 'next/image';
import {
  LayoutDashboard,
  TrendingUp,
  FileText,
  Map,
  Car,
  Users,
  Route,
  Handshake,
  CreditCard,
  Wallet,
  Star,
  Headphones,
  Megaphone,
  Bell,
  MessageSquare,
  Settings,
  Shield,
  Search,
  Moon,
  Sun,
  LogOut,
} from 'lucide-react';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/analytics', label: 'Analytics', icon: TrendingUp },
      { href: '/reports', label: 'Reports', icon: FileText },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/rides', label: 'Rides', icon: Map },
      { href: '/drivers', label: 'Drivers', icon: Car },
      { href: '/passengers', label: 'Passengers', icon: Users },
      { href: '/trips', label: 'Trips', icon: Route },
      { href: '/offers', label: 'Offers', icon: Handshake },
      { href: '/payments', label: 'Payments', icon: CreditCard },
      { href: '/payouts', label: 'Payouts', icon: Wallet },
    ],
  },
  {
    label: 'Engagement',
    items: [
      { href: '/reviews', label: 'Reviews', icon: Star },
      { href: '/support', label: 'Support', icon: Headphones },
      { href: '/promotions', label: 'Promotions', icon: Megaphone },
      { href: '/notifications', label: 'Notifications', icon: Bell },
      { href: '/messages', label: 'Messages', icon: MessageSquare },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/settings', label: 'Settings', icon: Settings },
      { href: '/admin', label: 'Admins', icon: Shield },
    ],
  },
];

const allNavItems = navGroups.flatMap((g) => g.items);

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [isAuthed, setIsAuthed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createBrowserSupabase();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      // UX-only gate — mirrors the "Users can check their own admin row" RLS
      // policy. The real authorization boundary is requireAdmin() on every
      // API route handler; this just keeps non-admin authenticated users
      // (e.g. a driver/passenger account) from seeing the admin shell.
      const { data: adminRow } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!adminRow) {
        await supabase.auth.signOut();
        router.push('/login');
        return;
      }

      setEmail(user.email || '');
      setIsAuthed(true);
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    router.push('/login');
  };

  const searchMatches = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return allNavItems.filter((item) => item.label.toLowerCase().includes(q)).slice(0, 6);
  }, [search]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl mx-auto">
            <Image src="/logo.png" alt="Companion" width={48} height={48} className="h-full w-full object-cover" />
          </div>
          <div className="text-lg font-semibold text-foreground">Companion Admin</div>
          <div className="mt-2 text-sm text-muted-foreground">Loading...</div>
        </div>
      </div>
    );
  }

  if (!isAuthed) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-4 py-6">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl">
            <Image src="/logo.png" alt="Companion" width={36} height={36} className="h-full w-full object-cover" />
          </div>
          <div>
            <div className="text-base font-bold leading-tight text-foreground">Companion</div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Admin Panel
            </div>
          </div>
        </Link>

        <nav className="flex-1 space-y-6 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link key={item.href} href={item.href}>
                      <div
                        className={cn(
                          'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                            : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
                        )}
                      >
                        {isActive && (
                          <div className="gradient-primary absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full" />
                        )}
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 border-t border-sidebar-border pt-4">
          <div className="mb-3 flex items-center gap-3 px-2">
            <div className="gradient-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white">
              {email.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-foreground">{email}</div>
              <div className="text-xs text-muted-foreground">Admin</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-16 shrink-0 items-center gap-4 border-b border-border bg-card px-6">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
              placeholder="Search anything..."
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
            {searchFocused && searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-lg border border-border bg-card shadow-md">
                {searchMatches.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      onMouseDown={() => {
                        router.push(item.href);
                        setSearch('');
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-foreground hover:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-3">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/notifications"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <div className="gradient-primary flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white">
              {email.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-auto p-6">
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </div>
      </div>
    </div>
  );
}
