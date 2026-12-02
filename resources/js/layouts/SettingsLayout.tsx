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
        <div className="w-full font-sans">
            <div className="relative mb-6 w-full">
                <h1 className="text-2xl font-medium tracking-tight text-[var(--ink)]">Settings</h1>
                <p className="mt-1 mb-6 text-base text-[var(--muted)]">Manage your profile and account settings</p>
                <div className="border-b border-[var(--border)]/60" />
            </div>

            <div className="flex items-start max-md:flex-col">
                <div className="me-10 w-full pb-4 md:w-[220px]">
                    <nav className="flex flex-col gap-0.5">
                        {SETTINGS_NAV.map((item) => {
                            const active =
                                item.href === '/settings/teams'
                                    ? currentPath === '/settings/teams' || currentPath.startsWith('/settings/teams/')
                                    : currentPath === item.href;

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`focus-ring-signature flex h-9 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                                        active
                                            ? 'bg-black/[4%] text-[var(--primary)] dark:bg-white/[7%]'
                                            : 'text-[var(--ink)]/80 hover:bg-black/[4%] hover:text-[var(--ink)] dark:hover:bg-white/[7%]'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div className="mb-6 w-full border-b border-[var(--border)]/60 md:hidden" />

                <div className="flex-1 self-stretch max-md:pt-2">
                    <h2 className="text-lg font-medium text-[var(--ink)]">{heading}</h2>
                    <p className="mt-1 text-sm text-[var(--muted)]">{subheading}</p>

                    <div className="mt-5 w-full max-w-lg">{children}</div>
                </div>
            </div>
        </div>
    );
}
