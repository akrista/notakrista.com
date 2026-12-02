import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import { type ThemeMode } from '../../layouts/GuestLayout';
import SettingsLayout from '../../layouts/SettingsLayout';

const MODES: { value: ThemeMode; label: string; description: string }[] = [
    {
        value: 'dark',
        label: 'Dark (Personal Bench)',
        description: 'Warm Gruvbox dark surface — the default Working Bench palette.',
    },
    {
        value: 'light',
        label: 'Light (Daylight Bench)',
        description: 'High-contrast warm paper surface for bright environments.',
    },
    {
        value: 'system',
        label: 'System',
        description: 'Automatically follow your operating system preference.',
    },
];

export default function Appearance() {
    const [selected, setSelected] = useState<ThemeMode>('system');

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }
        const saved = (window.localStorage.getItem('theme') as ThemeMode | null) ?? 'system';
        setSelected(saved);
    }, []);

    const applyMode = (mode: ThemeMode) => {
        setSelected(mode);
        if (typeof window !== 'undefined' && typeof document !== 'undefined') {
            window.localStorage.setItem('theme', mode);
            const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
            const useLight = mode === 'light' || (mode === 'system' && prefersLight);
            document.documentElement.classList.toggle('light', useLight);
        }
    };

    return (
        <>
            <Head title="Appearance settings" />

            <SettingsLayout heading="Appearance" subheading="Choose how the workspace theme renders on this device.">
                <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                    {MODES.map((mode) => {
                        const active = selected === mode.value;
                        return (
                            <button
                                key={mode.value}
                                type="button"
                                onClick={() => applyMode(mode.value)}
                                className={`focus-ring-signature flex items-start justify-between gap-4 rounded-md border p-4 text-left transition-colors ${
                                    active
                                        ? 'border-[var(--primary)] bg-[var(--surface-raised)]'
                                        : 'border-[var(--border)] bg-[var(--surface-raised)]/50 hover:border-[var(--muted)]'
                                }`}
                            >
                                <div className="flex flex-col gap-1">
                                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
                                        {mode.label}
                                    </span>
                                    <span className="font-mono text-xs text-[var(--muted)]">{mode.description}</span>
                                </div>
                                <span
                                    className={`font-mono text-xs font-semibold ${
                                        active ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
                                    }`}
                                >
                                    {active ? 'Active ✓' : 'Select'}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </SettingsLayout>
        </>
    );
}
