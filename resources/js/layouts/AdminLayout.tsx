import { Link, router, usePage } from '@inertiajs/react';
import { type ReactNode, useEffect, useState } from 'react';

import { type ThemeMode } from './GuestLayout';

export interface SharedUser {
    id: number;
    name: string;
    initials?: string;
    username: string | null;
    firstname: string | null;
    lastname: string | null;
    email: string;
    avatar_url?: string | null;
    is_admin: boolean;
    has_two_factor: boolean;
}

interface AdminSharedProps {
    status?: string | null;
    errorBanner?: string | null;
    auth?: {
        user?: SharedUser | null;
    };
    [key: string]: unknown;
}

interface NavGroup {
    label: string;
    items: { href: string; label: string }[];
}

const NAV_GROUPS: NavGroup[] = [
    {
        label: 'Overview',
        items: [
            { href: '/admin', label: 'Studio Overview' },
            { href: '/admin/budget', label: 'Budget Dashboard' },
        ],
    },
    {
        label: 'Finance & Budget',
        items: [
            { href: '/admin/accounts', label: 'Accounts & Donations' },
            { href: '/admin/transactions', label: 'Transactions' },
            { href: '/admin/schedules', label: 'Recurring Schedules' },
            { href: '/admin/transaction-categories', label: 'Budget Categories' },
        ],
    },
    {
        label: 'Inventory',
        items: [
            { href: '/admin/items', label: 'RPG Items & Gear' },
            { href: '/admin/categories', label: 'Item Categories' },
            { href: '/admin/mtg-cards', label: 'MTG Cards' },
            { href: '/admin/yugioh-cards', label: 'Yu-Gi-Oh! Cards' },
            { href: '/admin/independencia-cards', label: 'Independencia Cards' },
            { href: '/admin/warframe', label: 'Warframe Profile' },
        ],
    },
    {
        label: 'Settings & Access',
        items: [
            { href: '/admin/home-phrases', label: 'Home Phrases' },
            { href: '/admin/translations', label: 'Translations' },
            { href: '/admin/locales', label: 'Locales' },
            { href: '/admin/users', label: 'Users' },
            { href: '/admin/roles', label: 'Roles' },
            { href: '/admin/profile', label: 'Profile & 2FA' },
        ],
    },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
    const page = usePage<AdminSharedProps>();
    const currentPath = page.url.split('?')[0];
    const user = page.props.auth?.user ?? null;
    const status = page.props.status ?? null;
    const errorBanner = page.props.errorBanner ?? null;

    const [theme, setTheme] = useState<ThemeMode>('system');
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }
        const saved = (window.localStorage.getItem('theme') as ThemeMode | null) ?? 'system';
        setTheme(saved);
    }, []);

    useEffect(() => {
        if (typeof document === 'undefined') {
            return;
        }
        const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
        const useLight = theme === 'light' || (theme === 'system' && prefersLight);
        document.documentElement.classList.toggle('light', useLight);
        document.documentElement.classList.toggle('dark', !useLight);
    }, [theme]);

    const cycleTheme = () => {
        const next: ThemeMode = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
        setTheme(next);
        window.localStorage.setItem('theme', next);
    };

    const handleLogout = () => {
        router.post('/admin/logout');
    };

    const renderNav = (onSelect?: () => void) => (
        <nav className="flex flex-col gap-5">
            {NAV_GROUPS.map((group) => (
                <div key={group.label} className="flex flex-col gap-1">
                    <span className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                        {group.label}
                    </span>
                    <div className="flex flex-col gap-0.5">
                        {group.items.map((item) => {
                            const active =
                                item.href === '/admin'
                                    ? currentPath === '/admin'
                                    : currentPath === item.href || currentPath.startsWith(`${item.href}/`);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onSelect}
                                    className={`focus-ring-signature rounded-md px-2.5 py-1.5 font-mono text-xs transition-colors ${
                                        active
                                            ? 'border border-[var(--primary)] bg-[var(--surface-raised)] font-semibold text-[var(--primary)]'
                                            : 'border border-transparent text-[var(--ink)] hover:bg-[var(--surface-raised)]'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            ))}
        </nav>
    );

    return (
        <div className="transition-theme flex min-h-screen bg-[var(--bg)] text-[var(--ink)]">
            {/* Desktop Sidebar */}
            <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] p-5 lg:flex">
                <div className="flex flex-col gap-6">
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                        <Link href="/admin" className="focus-ring-signature flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-[var(--primary)]">nk.</span>
                            <span className="font-mono text-sm font-medium tracking-wider text-[var(--muted)]">
                                studio
                            </span>
                        </Link>
                        <Link
                            href="/"
                            className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)] hover:border-[var(--primary)] hover:text-[var(--ink)]"
                        >
                            Site ↗
                        </Link>
                    </div>
                    {renderNav()}
                </div>

                <div className="mt-6 flex flex-col gap-3 border-t border-[var(--border)] pt-4">
                    {user && (
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                                {user.avatar_url && (
                                    <img
                                        src={user.avatar_url}
                                        alt={user.name}
                                        className="h-7 w-7 shrink-0 rounded-full border border-[var(--border)] object-cover"
                                    />
                                )}
                                <div className="flex min-w-0 flex-col">
                                    <span className="truncate text-xs font-semibold text-[var(--ink)]">
                                        {user.name}
                                    </span>
                                    <span className="truncate font-mono text-[10px] text-[var(--muted)]">
                                        {user.email}
                                    </span>
                                </div>
                            </div>
                            {user.has_two_factor && (
                                <span className="rounded border border-[var(--accent)] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[var(--accent)]">
                                    2FA
                                </span>
                            )}
                        </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={cycleTheme}
                            className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 font-mono text-[10px] uppercase text-[var(--muted)] hover:text-[var(--ink)]"
                        >
                            Theme: {theme}
                        </button>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 font-mono text-[10px] uppercase text-[var(--red)] hover:border-[var(--red)]"
                        >
                            Sign out
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex min-w-0 flex-1 flex-col">
                {/* Mobile Topbar */}
                <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden">
                    <Link href="/admin" className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-[var(--primary)]">nk.</span>
                        <span className="font-mono text-xs text-[var(--muted)]">studio</span>
                    </Link>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/"
                            className="rounded border border-[var(--border)] px-2 py-1 font-mono text-[10px] text-[var(--muted)]"
                        >
                            Site ↗
                        </Link>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(!mobileOpen)}
                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 font-mono text-xs text-[var(--ink)]"
                        >
                            {mobileOpen ? 'Close' : 'Menu'}
                        </button>
                    </div>
                </header>

                {mobileOpen && (
                    <div className="border-b border-[var(--border)] bg-[var(--surface)] p-4 lg:hidden">
                        {renderNav(() => setMobileOpen(false))}
                        <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                            <button
                                type="button"
                                onClick={cycleTheme}
                                className="rounded border border-[var(--border)] px-2.5 py-1 font-mono text-[10px] uppercase text-[var(--muted)]"
                            >
                                Theme: {theme}
                            </button>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="rounded border border-[var(--border)] px-2.5 py-1 font-mono text-[10px] uppercase text-[var(--red)]"
                            >
                                Sign out
                            </button>
                        </div>
                    </div>
                )}

                <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-6 lg:p-10">
                    {status && (
                        <div
                            role="status"
                            className="rounded-md border border-[var(--accent)] bg-[color-mix(in_oklch,var(--accent)_14%,transparent)] px-4 py-2.5 font-mono text-xs text-[var(--accent)]"
                        >
                            ✓ {status}
                        </div>
                    )}
                    {errorBanner && (
                        <div
                            role="alert"
                            className="rounded-md border border-[var(--red)] bg-[color-mix(in_oklch,var(--red)_14%,transparent)] px-4 py-2.5 font-mono text-xs text-[var(--red)]"
                        >
                            ⚠ {errorBanner}
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
