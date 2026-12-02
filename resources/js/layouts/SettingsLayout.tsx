import { Link, usePage } from '@inertiajs/react';
import { type ReactNode } from 'react';

interface SettingsLayoutProps {
    children: ReactNode;
    heading: string;
    subheading: string;
}

const SETTINGS_NAV = [
    { href: '/settings/profile', label: 'Profile' },
    { href: '/settings/security', label: 'Security' },
    { href: '/settings/teams', label: 'Teams' },
    { href: '/settings/appearance', label: 'Appearance' },
];

export default function SettingsLayout({ children, heading, subheading }: SettingsLayoutProps) {
    const page = usePage();
    const currentPath = page.url.split('?')[0];

    return (
        <div className="flex flex-col gap-6">
            <div className="border-b border-[var(--border)] pb-4">
                <h1 className="text-xl font-bold tracking-tight text-[var(--ink)]">Settings</h1>
                <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                    Manage your profile, security, teams, and appearance preferences.
                </p>
            </div>

            <div className="flex flex-col gap-8 md:flex-row">
                <nav className="flex shrink-0 flex-row flex-wrap gap-1 md:w-52 md:flex-col">
                    {SETTINGS_NAV.map((item) => {
                        const active =
                            item.href === '/settings/teams'
                                ? currentPath === '/settings/teams' || currentPath.startsWith('/settings/teams/')
                                : currentPath === item.href;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`focus-ring-signature rounded-md px-3 py-2 font-mono text-xs transition-colors ${
                                    active
                                        ? 'border border-[var(--primary)] bg-[var(--surface)] font-semibold text-[var(--primary)]'
                                        : 'border border-transparent text-[var(--ink)] hover:bg-[var(--surface)]'
                                }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex min-w-0 max-w-2xl flex-1 flex-col gap-6">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-base font-semibold text-[var(--ink)]">{heading}</h2>
                        <p className="font-mono text-xs text-[var(--muted)]">{subheading}</p>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
