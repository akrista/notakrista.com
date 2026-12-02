import { Head } from '@inertiajs/react';
import { type ReactNode, useEffect, useState } from 'react';

import {
    ComputerIcon,
    MoonIcon,
    SunIcon,
    applyThemePreference,
    readStoredTheme,
} from '../../components/FluxPrimitives';
import { type ThemeMode } from '../../layouts/GuestLayout';
import SettingsLayout from '../../layouts/SettingsLayout';

const OPTIONS: { value: ThemeMode; label: string; icon: ReactNode }[] = [
    { value: 'light', label: 'Light', icon: <SunIcon className="size-4" /> },
    { value: 'dark', label: 'Dark', icon: <MoonIcon className="size-4" /> },
    { value: 'system', label: 'System', icon: <ComputerIcon className="size-4" /> },
];

export default function Appearance() {
    const [selected, setSelected] = useState<ThemeMode>('system');

    useEffect(() => {
        setSelected(readStoredTheme());
    }, []);

    const selectMode = (mode: ThemeMode) => {
        setSelected(mode);
        applyThemePreference(mode);
    };

    return (
        <>
            <Head title="Appearance settings" />

            <SettingsLayout heading="Appearance" subheading="Update the appearance settings for your account">
                <div
                    role="radiogroup"
                    aria-label="Theme appearance"
                    className="inline-flex rounded-lg border border-[var(--border)] bg-black/[4%] p-1 dark:bg-white/10"
                >
                    {OPTIONS.map((opt) => {
                        const active = selected === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => selectMode(opt.value)}
                                className={`focus-ring-signature inline-flex h-8 cursor-pointer items-center gap-2 rounded-md px-3.5 text-sm font-medium transition-colors ${
                                    active
                                        ? 'bg-white text-[var(--ink)] shadow-xs dark:bg-[var(--surface-raised)]'
                                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                                }`}
                            >
                                {opt.icon}
                                <span>{opt.label}</span>
                            </button>
                        );
                    })}
                </div>
            </SettingsLayout>
        </>
    );
}
