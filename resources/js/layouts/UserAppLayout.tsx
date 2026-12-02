import { Link, router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';

import { type ThemeMode } from './GuestLayout';

export interface UserTeamSummary {
    id: number;
    name: string;
    slug: string;
    is_personal: boolean;
    role: string;
    role_label: string;
    is_current: boolean;
    can_update: boolean;
    can_leave: boolean;
}

export interface SharedAuthAccount {
    id: number;
    name: string;
    initials: string;
    username: string | null;
    firstname: string | null;
    lastname: string | null;
    email: string;
    avatar_url: string | null;
    is_admin: boolean;
    email_verified: boolean;
    has_two_factor: boolean;
    current_team_id: number | null;
}

interface CurrentTeamBrief {
    id: number;
    name: string;
    slug: string;
    is_personal: boolean;
}

interface UserAppSharedProps {
    status?: string | null;
    errorBanner?: string | null;
    auth?: {
        user?: SharedAuthAccount | null;
        currentTeam?: CurrentTeamBrief | null;
        teams?: UserTeamSummary[];
    };
    [key: string]: unknown;
}

export default function UserAppLayout({ children }: { children: ReactNode }) {
    const page = usePage<UserAppSharedProps>();
    const currentPath = page.url.split('?')[0];
    const user = page.props.auth?.user ?? null;
    const currentTeam = page.props.auth?.currentTeam ?? null;
    const teams = page.props.auth?.teams ?? [];
    const status = page.props.status ?? null;
    const errorBanner = page.props.errorBanner ?? null;

    const [theme, setTheme] = useState<ThemeMode>('system');
    const [mobileOpen, setMobileOpen] = useState(false);
    const [switcherOpen, setSwitcherOpen] = useState(false);
    const [createTeamOpen, setCreateTeamOpen] = useState(false);

    const createTeamForm = useForm({
        name: '',
    });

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
    }, [theme]);

    const cycleTheme = () => {
        const next: ThemeMode = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
        setTheme(next);
        window.localStorage.setItem('theme', next);
    };

    const dashboardHref = currentTeam ? `/team/${currentTeam.slug}/dashboard` : '/dashboard';

    const handleSwitchTeam = (slug: string) => {
        setSwitcherOpen(false);
        setMobileOpen(false);
        router.post('/teams/switch', { slug });
    };

    const submitCreateTeam = (e: FormEvent) => {
        e.preventDefault();
        createTeamForm.post('/teams', {
            onSuccess: () => {
                createTeamForm.reset();
                setCreateTeamOpen(false);
                setSwitcherOpen(false);
            },
        });
    };

    const handleLogout = () => {
        router.post('/logout');
    };

    const isDashboardActive = currentPath.startsWith('/team/') && currentPath.endsWith('/dashboard');
    const isSettingsActive = currentPath.startsWith('/settings');

    const renderTeamSwitcher = () => (
        <div className="relative">
            <button
                type="button"
                onClick={() => setSwitcherOpen((prev) => !prev)}
                className="focus-ring-signature flex w-full items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-left transition-colors hover:border-[var(--primary)]"
            >
                <div className="flex min-w-0 flex-col">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">Team</span>
                    <span className="truncate text-xs font-semibold text-[var(--ink)]">
                        {currentTeam?.name ?? 'Select Team'}
                    </span>
                </div>
                <span className="font-mono text-xs text-[var(--muted)]">▾</span>
            </button>

            {switcherOpen && (
                <div className="absolute left-0 right-0 z-30 mt-1.5 flex flex-col gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg">
                    <span className="px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-[var(--muted)]">
                        Switch team
                    </span>
                    {teams.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => handleSwitchTeam(t.slug)}
                            className={`flex items-center justify-between gap-2 rounded px-2 py-1.5 text-left font-mono text-xs transition-colors ${
                                t.is_current
                                    ? 'bg-[var(--surface-raised)] font-semibold text-[var(--primary)]'
                                    : 'text-[var(--ink)] hover:bg-[var(--surface-raised)]'
                            }`}
                        >
                            <span className="truncate">{t.name}</span>
                            {t.is_current && <span>✓</span>}
                        </button>
                    ))}
                    <div className="my-1 border-t border-[var(--border)]" />
                    <button
                        type="button"
                        onClick={() => {
                            setSwitcherOpen(false);
                            setCreateTeamOpen(true);
                        }}
                        className="rounded px-2 py-1.5 text-left font-mono text-xs text-[var(--primary)] hover:bg-[var(--surface-raised)]"
                    >
                        + New team
                    </button>
                </div>
            )}
        </div>
    );

    const renderNav = (onSelect?: () => void) => (
        <nav className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
                <span className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                    Platform
                </span>
                <div className="flex flex-col gap-0.5">
                    <Link
                        href={dashboardHref}
                        onClick={onSelect}
                        className={`focus-ring-signature rounded-md px-2.5 py-1.5 font-mono text-xs transition-colors ${
                            isDashboardActive
                                ? 'border border-[var(--primary)] bg-[var(--surface-raised)] font-semibold text-[var(--primary)]'
                                : 'border border-transparent text-[var(--ink)] hover:bg-[var(--surface-raised)]'
                        }`}
                    >
                        Dashboard
                    </Link>
                    <Link
                        href="/settings/profile"
                        onClick={onSelect}
                        className={`focus-ring-signature rounded-md px-2.5 py-1.5 font-mono text-xs transition-colors ${
                            isSettingsActive
                                ? 'border border-[var(--primary)] bg-[var(--surface-raised)] font-semibold text-[var(--primary)]'
                                : 'border border-transparent text-[var(--ink)] hover:bg-[var(--surface-raised)]'
                        }`}
                    >
                        Settings
                    </Link>
                    {user?.is_admin && (
                        <Link
                            href="/admin"
                            onClick={onSelect}
                            className="focus-ring-signature rounded-md border border-transparent px-2.5 py-1.5 font-mono text-xs text-[var(--muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--ink)]"
                        >
                            nk. studio ↗
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );

    return (
        <div className="transition-theme flex min-h-screen bg-[var(--bg)] text-[var(--ink)]">
            {/* Desktop Sidebar */}
            <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] p-5 lg:flex">
                <div className="flex flex-col gap-5">
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                        <Link href={dashboardHref} className="focus-ring-signature flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-[var(--primary)]">nk.</span>
                            <span className="font-mono text-xs tracking-wider text-[var(--muted)]">workspace</span>
                        </Link>
                        <Link
                            href="/"
                            className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)] hover:border-[var(--primary)] hover:text-[var(--ink)]"
                        >
                            Site ↗
                        </Link>
                    </div>

                    {renderTeamSwitcher()}
                    {renderNav()}
                </div>

                <div className="mt-6 flex flex-col gap-3 border-t border-[var(--border)] pt-4">
                    {user && (
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] font-mono text-xs font-semibold text-[var(--primary)]">
                                {user.initials}
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col">
                                <span className="truncate text-xs font-semibold text-[var(--ink)]">{user.name}</span>
                                <span className="truncate font-mono text-[10px] text-[var(--muted)]">
                                    {currentTeam?.name ?? user.email}
                                </span>
                            </div>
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
                            data-test="logout-button"
                            className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 font-mono text-[10px] uppercase text-[var(--red)] hover:border-[var(--red)]"
                        >
                            Log out
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden">
                    <Link href={dashboardHref} className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-[var(--primary)]">nk.</span>
                        <span className="font-mono text-xs text-[var(--muted)]">
                            {currentTeam?.name ?? 'workspace'}
                        </span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 font-mono text-xs text-[var(--ink)]"
                    >
                        {mobileOpen ? 'Close' : 'Menu'}
                    </button>
                </header>

                {mobileOpen && (
                    <div className="flex flex-col gap-4 border-b border-[var(--border)] bg-[var(--surface)] p-4 lg:hidden">
                        {renderTeamSwitcher()}
                        {renderNav(() => setMobileOpen(false))}
                        <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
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
                                Log out
                            </button>
                        </div>
                    </div>
                )}

                <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-6 lg:p-10">
                    {status && status !== 'verification-link-sent' && (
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

            {/* Create Team Modal */}
            {createTeamOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-base font-semibold text-[var(--ink)]">Create a new team</h2>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Create a workspace team to collaborate with other members.
                            </p>
                        </div>
                        <form onSubmit={submitCreateTeam} className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="modal-team-name"
                                    className="font-mono text-xs uppercase text-[var(--muted)]"
                                >
                                    Team name
                                </label>
                                <input
                                    id="modal-team-name"
                                    type="text"
                                    required
                                    autoFocus
                                    value={createTeamForm.data.name}
                                    onChange={(e) => createTeamForm.setData('name', e.target.value)}
                                    placeholder="Acme Studio"
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                                />
                                {createTeamForm.errors.name && (
                                    <span className="font-mono text-xs text-[var(--red)]">
                                        {createTeamForm.errors.name}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCreateTeamOpen(false)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={createTeamForm.processing}
                                    className="rounded-md bg-[var(--primary)] px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] disabled:opacity-50"
                                >
                                    {createTeamForm.processing ? 'Creating...' : 'Create team'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
