import { Link, router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';

import {
    Bars2Icon,
    BookOpenIcon,
    CheckIcon,
    ChevronDownIcon,
    ChevronsUpDownIcon,
    CogIcon,
    FLUX_FILLED_BTN_CLASS,
    FLUX_INPUT_CLASS,
    FLUX_PRIMARY_BTN_CLASS,
    FluxModal,
    FolderGitIcon,
    HomeIcon,
    LogoutIcon,
    PlusIcon,
    XMarkIcon,
    applyThemePreference,
    readStoredTheme,
} from '../components/FluxPrimitives';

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

    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [switcherOpen, setSwitcherOpen] = useState(false);
    const [desktopUserOpen, setDesktopUserOpen] = useState(false);
    const [mobileUserOpen, setMobileUserOpen] = useState(false);
    const [createTeamOpen, setCreateTeamOpen] = useState(false);

    const createTeamForm = useForm({
        name: '',
    });

    useEffect(() => {
        applyThemePreference(readStoredTheme());
    }, []);

    const dashboardHref = currentTeam ? `/team/${currentTeam.slug}/dashboard` : '/dashboard';
    const isDashboardActive = currentPath.startsWith('/team/') && currentPath.endsWith('/dashboard');

    const handleSwitchTeam = (slug: string) => {
        setSwitcherOpen(false);
        setMobileDrawerOpen(false);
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
        setDesktopUserOpen(false);
        setMobileUserOpen(false);
        router.post('/logout');
    };

    const renderUserAvatar = (sizeClass = 'size-8') => {
        if (user?.avatar_url) {
            return (
                <img
                    src={user.avatar_url}
                    alt={user.name}
                    className={`${sizeClass} shrink-0 rounded-lg object-cover`}
                />
            );
        }
        return (
            <div
                className={`${sizeClass} flex shrink-0 items-center justify-center rounded-lg bg-black/[7%] text-xs font-medium text-[var(--ink)] dark:bg-white/10`}
            >
                {user?.initials ?? 'U'}
            </div>
        );
    };

    const renderSidebarInner = (onNavigate?: () => void) => (
        <div className="flex h-full flex-col gap-4">
            {/* Brand Header */}
            <div className="flex items-center justify-between">
                <Link
                    href={dashboardHref}
                    onClick={onNavigate}
                    className="focus-ring-signature flex items-center gap-2.5 rounded-lg px-1 py-0.5"
                >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-transparent">
                        <img src="/logo-circle.png" alt="Logo" className="size-8 rounded-full object-contain" />
                    </span>
                    <span className="truncate text-sm font-medium text-[var(--ink)]">notakrista.com</span>
                </Link>
                {onNavigate && (
                    <button
                        type="button"
                        aria-label="Close sidebar"
                        onClick={onNavigate}
                        className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10 lg:hidden"
                    >
                        <XMarkIcon className="size-4" />
                    </button>
                )}
            </div>

            {/* Team Switcher */}
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setSwitcherOpen((prev) => !prev)}
                    className="focus-ring-signature flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-[var(--ink)] transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                >
                    <span className="truncate font-semibold">{currentTeam?.name ?? 'Select team'}</span>
                    <ChevronsUpDownIcon className="ms-auto size-4 shrink-0 text-[var(--muted)]" />
                </button>

                {switcherOpen && (
                    <div className="absolute left-0 right-0 z-30 mt-1 min-w-56 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1 shadow-lg dark:bg-[var(--surface)]">
                        <div className="px-2.5 py-1.5 text-xs font-medium text-[var(--muted)]">Teams</div>
                        {teams.map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => handleSwitchTeam(t.slug)}
                                className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-[var(--ink)] transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                            >
                                <span className="truncate">{t.name}</span>
                                {t.is_current && <CheckIcon className="size-4 shrink-0 text-[var(--ink)]" />}
                            </button>
                        ))}
                        <div className="my-1 border-t border-[var(--border)]" />
                        <button
                            type="button"
                            onClick={() => {
                                setSwitcherOpen(false);
                                setCreateTeamOpen(true);
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-[var(--ink)] transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                        >
                            <PlusIcon className="size-4 text-[var(--muted)]" />
                            <span>New team</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Platform Nav */}
            <div className="grid gap-0.5">
                <div className="px-3 py-2 text-xs font-medium leading-none text-[var(--muted)]">Platform</div>
                <Link
                    href={dashboardHref}
                    onClick={onNavigate}
                    className={`focus-ring-signature flex h-8 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                        isDashboardActive
                            ? 'border border-[var(--border)] bg-white text-[var(--primary)] dark:border-transparent dark:bg-white/[7%]'
                            : 'text-[var(--ink)]/80 hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/[7%]'
                    }`}
                >
                    <HomeIcon className="size-4 shrink-0" />
                    <span>Dashboard</span>
                </Link>
            </div>

            <div className="flex-1" />

            {/* External Starter-Kit Links */}
            <div className="grid gap-0.5">
                <a
                    href="https://github.com/laravel/livewire-starter-kit"
                    target="_blank"
                    rel="noreferrer"
                    className="focus-ring-signature flex h-8 items-center gap-3 rounded-lg px-3 text-sm font-medium text-[var(--ink)]/80 transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/[7%]"
                >
                    <FolderGitIcon className="size-4 shrink-0 text-[var(--muted)]" />
                    <span>Repository</span>
                </a>
                <a
                    href="https://laravel.com/docs/starter-kits#livewire"
                    target="_blank"
                    rel="noreferrer"
                    className="focus-ring-signature flex h-8 items-center gap-3 rounded-lg px-3 text-sm font-medium text-[var(--ink)]/80 transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/[7%]"
                >
                    <BookOpenIcon className="size-4 shrink-0 text-[var(--muted)]" />
                    <span>Documentation</span>
                </a>
            </div>

            {/* Desktop User Dropdown */}
            {user && (
                <div className="relative hidden lg:block">
                    <button
                        type="button"
                        onClick={() => setDesktopUserOpen((prev) => !prev)}
                        className="focus-ring-signature flex w-full items-center gap-2.5 rounded-lg p-1 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                    >
                        {renderUserAvatar('size-8')}
                        <div className="grid flex-1 leading-tight">
                            <span className="truncate text-sm font-medium text-[var(--ink)]">{user.name}</span>
                            <span className="truncate text-xs text-[var(--muted)]">
                                {currentTeam?.name ?? user.email}
                            </span>
                        </div>
                        <ChevronsUpDownIcon className="size-4 shrink-0 text-[var(--muted)]" />
                    </button>

                    {desktopUserOpen && (
                        <div className="absolute bottom-full left-0 right-0 z-30 mb-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1 shadow-lg dark:bg-[var(--surface)]">
                            <div className="flex items-center gap-2 px-2 py-1.5 text-sm">
                                {renderUserAvatar('size-8')}
                                <div className="grid flex-1 leading-tight">
                                    <span className="truncate font-semibold text-[var(--ink)]">{user.name}</span>
                                    <span className="truncate text-xs text-[var(--muted)]">{user.email}</span>
                                </div>
                            </div>
                            <div className="my-1 border-t border-[var(--border)]" />
                            <Link
                                href="/settings/profile"
                                onClick={() => setDesktopUserOpen(false)}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-[var(--ink)] transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                            >
                                <CogIcon className="size-4 text-[var(--muted)]" />
                                <span>Settings</span>
                            </Link>
                            <div className="my-1 border-t border-[var(--border)]" />
                            <button
                                type="button"
                                data-test="logout-button"
                                onClick={handleLogout}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-[var(--ink)] transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                            >
                                <LogoutIcon className="size-4 text-[var(--muted)]" />
                                <span>Log out</span>
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );

    return (
        <div className="flex min-h-screen flex-col bg-[var(--bg)] font-sans text-[var(--ink)] antialiased lg:flex-row">
            {/* Desktop Sidebar */}
            <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-e border-[var(--border)] bg-[var(--bg)] p-4 dark:bg-[var(--surface)] lg:flex">
                {renderSidebarInner()}
            </aside>

            {/* Mobile Slide-Over Drawer */}
            {mobileDrawerOpen && (
                <div className="fixed inset-0 z-40 flex lg:hidden">
                    <div className="fixed inset-0 bg-black/50" onClick={() => setMobileDrawerOpen(false)} />
                    <aside className="relative z-10 flex h-full w-64 flex-col overflow-y-auto border-e border-[var(--border)] bg-[var(--bg)] p-4 dark:bg-[var(--surface)]">
                        {renderSidebarInner(() => setMobileDrawerOpen(false))}
                    </aside>
                </div>
            )}

            {/* Right Column: Mobile Header + Full-Bleed Main */}
            <div className="flex min-h-screen min-w-0 flex-1 flex-col">
                {/* Mobile Header */}
                <header className="flex h-14 items-center px-4 lg:hidden">
                    <button
                        type="button"
                        aria-label="Open navigation"
                        onClick={() => setMobileDrawerOpen(true)}
                        className="-ms-1.5 rounded-lg p-2 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
                    >
                        <Bars2Icon className="size-5" />
                    </button>

                    <div className="flex-1" />

                    {user && (
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setMobileUserOpen((prev) => !prev)}
                                className="flex items-center gap-1.5 rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
                            >
                                {renderUserAvatar('size-7')}
                                <ChevronDownIcon className="size-3.5 text-[var(--muted)]" />
                            </button>

                            {mobileUserOpen && (
                                <div className="absolute right-0 z-30 mt-1.5 min-w-56 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1 shadow-lg dark:bg-[var(--surface)]">
                                    <div className="flex items-center gap-2 px-2 py-1.5 text-sm">
                                        {renderUserAvatar('size-8')}
                                        <div className="grid flex-1 leading-tight">
                                            <span className="truncate font-semibold text-[var(--ink)]">
                                                {user.name}
                                            </span>
                                            <span className="truncate text-xs text-[var(--muted)]">{user.email}</span>
                                        </div>
                                    </div>
                                    <div className="my-1 border-t border-[var(--border)]" />
                                    <Link
                                        href="/settings/profile"
                                        onClick={() => setMobileUserOpen(false)}
                                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-[var(--ink)] hover:bg-black/5 dark:hover:bg-white/10"
                                    >
                                        <CogIcon className="size-4 text-[var(--muted)]" />
                                        <span>Settings</span>
                                    </Link>
                                    <div className="my-1 border-t border-[var(--border)]" />
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-[var(--ink)] hover:bg-black/5 dark:hover:bg-white/10"
                                    >
                                        <LogoutIcon className="size-4 text-[var(--muted)]" />
                                        <span>Log out</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </header>

                <main className="flex flex-1 flex-col p-6 lg:p-8">
                    {status && status !== 'verification-link-sent' && (
                        <div
                            role="status"
                            className="mb-4 rounded-lg border border-[var(--accent)]/40 bg-[color-mix(in_oklch,var(--accent)_12%,transparent)] px-4 py-2.5 text-sm text-[var(--accent)]"
                        >
                            {status}
                        </div>
                    )}
                    {errorBanner && (
                        <div
                            role="alert"
                            className="mb-4 rounded-lg border border-[var(--red)]/40 bg-[color-mix(in_oklch,var(--red)_12%,transparent)] px-4 py-2.5 text-sm text-[var(--red)]"
                        >
                            {errorBanner}
                        </div>
                    )}
                    {children}
                </main>
            </div>

            {/* Create Team Modal */}
            <FluxModal open={createTeamOpen} onClose={() => setCreateTeamOpen(false)} maxWidthClass="max-w-lg">
                <form onSubmit={submitCreateTeam} className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">Create a new team</h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">Give your team a name to get started.</p>
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="modal-team-name" className="block text-sm font-medium text-[var(--ink)]">
                            Team name
                        </label>
                        <input
                            id="modal-team-name"
                            type="text"
                            required
                            autoFocus
                            value={createTeamForm.data.name}
                            onChange={(e) => createTeamForm.setData('name', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {createTeamForm.errors.name && (
                            <p className="text-sm text-[var(--red)]">{createTeamForm.errors.name}</p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setCreateTeamOpen(false)}
                            className={FLUX_FILLED_BTN_CLASS}
                        >
                            Cancel
                        </button>
                        <button type="submit" disabled={createTeamForm.processing} className={FLUX_PRIMARY_BTN_CLASS}>
                            Create team
                        </button>
                    </div>
                </form>
            </FluxModal>
        </div>
    );
}
