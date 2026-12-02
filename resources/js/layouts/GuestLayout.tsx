import { Link, usePage } from '@inertiajs/react';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';

export type Language = 'en' | 'es';
export type ThemeMode = 'light' | 'dark' | 'system';

interface BenchPreferences {
    language: Language;
    setLanguage: (lang: Language) => void;
    theme: ThemeMode;
    cycleTheme: () => void;
}

const BenchPreferencesContext = createContext<BenchPreferences>({
    language: 'en',
    setLanguage: () => undefined,
    theme: 'system',
    cycleTheme: () => undefined,
});

export function useBenchPreferences(): BenchPreferences {
    return useContext(BenchPreferencesContext);
}

const NAV_ITEMS = [
    { href: '/', en: 'Home', es: 'Inicio' },
    { href: '/foundry', en: 'Foundry', es: 'Fundición' },
    { href: '/character', en: 'Character', es: 'Personaje' },
    { href: '/inventory', en: 'Inventory', es: 'Inventario' },
    { href: '/skills', en: 'Skills', es: 'Habilidades' },
    { href: '/stats', en: 'Stats', es: 'Estadísticas' },
] as const;

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/-';

function DonationsGlitchLink({
    active,
    language,
    mobile = false,
    onNavigate,
}: {
    active: boolean;
    language: Language;
    mobile?: boolean;
    onNavigate?: () => void;
}) {
    const original = language === 'es' ? 'Donaciones' : 'Donations';
    const glitchTarget = language === 'es' ? 'Mendicidad' : 'E-Begging';
    const [text, setText] = useState(original);
    const [isHovered, setIsHovered] = useState(false);
    const [isGlitching, setIsGlitching] = useState(false);
    const intervalRef = useRef<number | null>(null);
    const timeoutRef = useRef<number | null>(null);

    const cleanup = useCallback(() => {
        if (intervalRef.current !== null) {
            window.clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (timeoutRef.current !== null) {
            window.clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
    }, []);

    useEffect(() => {
        cleanup();
        setIsGlitching(false);
        setIsHovered(false);
        setText(original);
        return cleanup;
    }, [original, cleanup]);

    const scramble = (target: string) => {
        cleanup();
        if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setIsGlitching(true);
            setText(target);
            timeoutRef.current = window.setTimeout(() => {
                setIsGlitching(false);
                timeoutRef.current = null;
            }, 90);
            return;
        }

        setIsGlitching(true);
        let count = 1;
        const len = target.length;
        intervalRef.current = window.setInterval(() => {
            setText(
                target
                    .split('')
                    .map((ch, idx) => {
                        if (idx < count || ch === '-' || ch === ' ') {
                            return ch;
                        }
                        return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
                    })
                    .join(''),
            );
            count += 1.6;
            if (count >= len) {
                setText(target);
                setIsGlitching(false);
                cleanup();
            }
        }, 24);
    };

    const baseClass = active
        ? `text-[var(--primary)] font-bold border-b border-[var(--primary)] ${mobile ? 'self-start' : ''}`
        : isHovered
          ? 'text-[var(--primary)]'
          : 'text-[var(--muted)] hover:text-[var(--ink)]';

    return (
        <Link
            href="/donations"
            onClick={onNavigate}
            onMouseEnter={() => {
                setIsHovered(true);
                scramble(glitchTarget);
            }}
            onMouseLeave={() => {
                setIsHovered(false);
                scramble(original);
            }}
            className={`inline-grid items-center transition-colors pb-0.5 ${baseClass}`}
        >
            <span aria-hidden="true" className="invisible select-none [grid-area:1/1]">
                {original}
            </span>
            <span aria-hidden="true" className="invisible select-none [grid-area:1/1]">
                {glitchTarget}
            </span>
            <span className={`[grid-area:1/1] ${isGlitching ? 'glitch-hack-active' : ''}`}>{text}</span>
        </Link>
    );
}

export default function GuestLayout({ children }: { children: ReactNode }) {
    const page = usePage<{ auth?: { user?: { is_admin?: boolean } | null } }>();
    const currentPath = page.url.split('?')[0] || '/';
    const isAdmin = Boolean(page.props.auth?.user?.is_admin);

    const [language, setLanguageState] = useState<Language>('en');
    const [theme, setThemeState] = useState<ThemeMode>('system');
    const [systemDark, setSystemDark] = useState<boolean>(true);
    const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
    const [privacyBannerOpen, setPrivacyBannerOpen] = useState<boolean>(false);

    useEffect(() => {
        const storedLang = window.localStorage.getItem('language');
        if (storedLang === 'en' || storedLang === 'es') {
            setLanguageState(storedLang);
        } else if (window.navigator.language?.toLowerCase().startsWith('es')) {
            setLanguageState('es');
        }

        const storedTheme = window.localStorage.getItem('theme');
        if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
            setThemeState(storedTheme);
        }

        const mql = window.matchMedia('(prefers-color-scheme: dark)');
        setSystemDark(mql.matches);
        const onMediaChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
        mql.addEventListener('change', onMediaChange);

        if (!window.localStorage.getItem('privacy_dismissed')) {
            setPrivacyBannerOpen(true);
        }

        return () => mql.removeEventListener('change', onMediaChange);
    }, []);

    const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

    useEffect(() => {
        document.documentElement.classList.toggle('light', resolvedTheme === 'light');
        document.documentElement.classList.toggle('dark', resolvedTheme !== 'light');
        document.documentElement.lang = language;
    }, [resolvedTheme, language]);

    const setLanguage = useCallback((next: Language) => {
        setLanguageState(next);
        window.localStorage.setItem('language', next);
    }, []);

    const cycleTheme = useCallback(() => {
        const order: ThemeMode[] = ['light', 'dark', 'system'];
        setThemeState((prev) => {
            const next = order[(order.indexOf(prev) + 1) % order.length];
            window.localStorage.setItem('theme', next);
            return next;
        });
    }, []);

    const dismissPrivacy = () => {
        setPrivacyBannerOpen(false);
        window.localStorage.setItem('privacy_dismissed', 'true');
    };

    return (
        <BenchPreferencesContext.Provider value={{ language, setLanguage, theme, cycleTheme }}>
            <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-theme duration-300 flex flex-col justify-between p-6 md:p-12 font-sans">
                <header className="w-full max-w-6xl mx-auto flex justify-between items-center gap-6 mb-12 sm:mb-16">
                    <Link href="/" className="flex items-center gap-3 group focus-ring-signature rounded-md shrink-0">
                        <img
                            src="/logo-circle.png"
                            className="size-10 object-contain rounded-full border border-[var(--border)] transition-theme"
                            alt="Logo"
                        />
                        <div className="flex flex-col items-start">
                            <span className="text-xl font-bold tracking-tight text-[var(--primary)] font-sans">
                                nk.
                            </span>
                            <span className="text-mono text-xs text-[var(--muted)]">notakrista.com</span>
                        </div>
                    </Link>

                    <nav className="hidden md:flex flex-wrap justify-center items-center gap-4 md:gap-6 text-label">
                        {NAV_ITEMS.map((item) => {
                            const active = currentPath === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`transition-colors pb-0.5 ${
                                        active
                                            ? 'text-[var(--primary)] font-bold border-b border-[var(--primary)]'
                                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                                    }`}
                                >
                                    <span>{language === 'es' ? item.es : item.en}</span>
                                </Link>
                            );
                        })}
                        <DonationsGlitchLink active={currentPath === '/donations'} language={language} />
                    </nav>

                    <div className="hidden md:flex items-center justify-end gap-4 shrink-0">
                        {isAdmin && (
                            <Link
                                href="/admin"
                                className="focus-ring-signature rounded border border-[var(--primary)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--primary)] hover:bg-[var(--surface-raised)]"
                            >
                                Studio
                            </Link>
                        )}
                        <button
                            type="button"
                            onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
                            className="font-mono text-xs uppercase tracking-wider transition-colors focus-ring-signature rounded px-2 py-1 flex items-center gap-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                            aria-label={language === 'es' ? 'Cambiar a Inglés' : 'Switch to Spanish'}
                        >
                            <span className={language === 'en' ? 'text-[var(--accent)] font-bold' : ''}>en</span>
                            <span className="text-[var(--border)] font-normal">|</span>
                            <span className={language === 'es' ? 'text-[var(--accent)] font-bold' : ''}>es</span>
                        </button>

                        <button
                            type="button"
                            onClick={cycleTheme}
                            className="interactive-link focus-ring-signature rounded-full p-2 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-raised)] transition-all flex items-center justify-center shrink-0 border border-[var(--border)] cursor-pointer"
                            aria-label={
                                language === 'es'
                                    ? `Tema activo: ${theme}. Cambiar tema`
                                    : `Active theme: ${theme}. Toggle theme`
                            }
                        >
                            {theme === 'light' && (
                                <svg className="size-4 fill-current" viewBox="0 0 24 24">
                                    <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.01a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z" />
                                </svg>
                            )}
                            {theme === 'dark' && (
                                <svg className="size-4.5 fill-current" viewBox="0 0 24 24">
                                    <path d="M12.3 22h-.1c-5.5 0-10-4.5-10-10 0-4.8 3.5-9 8.3-9.9.5-.1.9.3.8.8-.4 1.5-.2 3.2.7 4.7 1 1.7 2.8 2.7 4.7 2.7.5 0 .9.2 1 .7.4 1.8 1.4 3.4 2.8 4.5.3.3.4.6.3 1-.9 3.1-3.7 5.4-7.2 5.5z" />
                                </svg>
                            )}
                            {theme === 'system' && (
                                <svg className="size-4 fill-current" viewBox="0 0 24 24">
                                    <path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z" />
                                </svg>
                            )}
                        </button>
                    </div>

                    <div className="flex md:hidden items-center gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
                            className="font-mono text-xs uppercase tracking-wider transition-colors focus-ring-signature rounded px-2 py-1 flex items-center gap-1 text-[var(--muted)] hover:text-[var(--ink)]"
                            aria-label={language === 'es' ? 'Cambiar a Inglés' : 'Switch to Spanish'}
                        >
                            <span className={language === 'en' ? 'text-[var(--accent)] font-bold' : ''}>en</span>
                            <span className="text-[var(--border)] font-normal">|</span>
                            <span className={language === 'es' ? 'text-[var(--accent)] font-bold' : ''}>es</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            className="interactive-link focus-ring-signature rounded-full p-2 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-raised)] transition-all flex items-center justify-center shrink-0 border border-[var(--border)]"
                            aria-label={language === 'es' ? 'Abrir menú' : 'Open menu'}
                        >
                            <svg className="size-4.5 fill-current" viewBox="0 0 24 24">
                                <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
                            </svg>
                        </button>
                    </div>
                </header>

                {mobileMenuOpen && (
                    <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
                        <div
                            onClick={() => setMobileMenuOpen(false)}
                            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                        />
                        <div className="fixed inset-y-0 right-0 w-full max-w-xs bg-[var(--bg)] border-l border-[var(--border)] p-6 flex flex-col gap-8 transition-theme z-10">
                            <div className="flex justify-between items-center">
                                <span className="text-xl font-bold tracking-tight text-[var(--primary)] font-sans">
                                    nk.
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="interactive-link focus-ring-signature rounded-full p-2 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-raised)] flex items-center justify-center shrink-0 border border-[var(--border)]"
                                    aria-label={language === 'es' ? 'Cerrar menú' : 'Close menu'}
                                >
                                    <svg className="size-4.5 fill-current" viewBox="0 0 24 24">
                                        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                                    </svg>
                                </button>
                            </div>

                            <nav className="flex flex-col gap-6 text-label pt-4">
                                {NAV_ITEMS.map((item) => {
                                    const active = currentPath === item.href;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() => setMobileMenuOpen(false)}
                                            className={`transition-colors pb-0.5 ${
                                                active
                                                    ? 'text-[var(--primary)] font-bold border-b border-[var(--primary)] self-start'
                                                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                                            }`}
                                        >
                                            <span>{language === 'es' ? item.es : item.en}</span>
                                        </Link>
                                    );
                                })}
                                <DonationsGlitchLink
                                    active={currentPath === '/donations'}
                                    language={language}
                                    mobile
                                    onNavigate={() => setMobileMenuOpen(false)}
                                />
                            </nav>

                            <div className="flex flex-col gap-4 border-t border-[var(--border)] pt-6 mt-auto">
                                <button
                                    type="button"
                                    onClick={cycleTheme}
                                    className="interactive-link focus-ring-signature rounded-md py-2.5 px-4 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-raised)] transition-all flex items-center justify-center gap-2 border border-[var(--border)]"
                                >
                                    <span className="text-mono text-xs uppercase tracking-wider">
                                        {language === 'es' ? `Tema: ${theme}` : `Theme: ${theme}`}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <main className="w-full max-w-6xl mx-auto flex-1 flex flex-col gap-12 items-start py-4">
                    {children}
                </main>

                <footer className="w-full max-w-6xl mx-auto border-t border-[var(--border)] mt-16 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-mono text-xs text-[var(--muted)]">
                    <div className="flex flex-wrap items-center gap-2">
                        <span>Jorge Thomas &copy; 2026</span>
                        <span>&middot;</span>
                        <a
                            href="https://github.com/akrista/notakrista.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[var(--accent)] hover:text-[var(--ink)] focus-ring-signature rounded-sm px-1 py-0.5 transition-colors"
                        >
                            <span>{language === 'es' ? '[Código Abierto / MIT]' : '[Open Source / MIT]'}</span>
                        </a>
                        <span>&middot;</span>
                        <button
                            type="button"
                            onClick={() => setPrivacyBannerOpen(true)}
                            className="text-[var(--muted)] hover:text-[var(--ink)] focus-ring-signature rounded-sm px-1 py-0.5 transition-colors cursor-pointer"
                        >
                            <span>{language === 'es' ? '[Privacidad]' : '[Privacy]'}</span>
                        </button>
                    </div>
                    <div className="flex items-center gap-3">
                        <span>
                            {language === 'es'
                                ? 'Construido con Laravel for Rust, Inertia y React'
                                : 'Built with Laravel for Rust, Inertia & React'}
                        </span>
                        <span>&middot;</span>
                        <a
                            href="https://github.com/akrista"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[var(--ink)] focus-ring-signature rounded-sm px-1 py-0.5 transition-colors"
                        >
                            [GitHub]
                        </a>
                    </div>
                </footer>

                {privacyBannerOpen && (
                    <div
                        className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 p-5 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-xs text-[var(--ink)] space-y-3"
                        style={{ boxShadow: '0 12px 32px oklch(0 0 0 / 0.45)' }}
                        role="region"
                        aria-label="Privacy Disclaimer"
                    >
                        <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                            <div className="flex items-center gap-2">
                                <span className="inline-block size-2.5 rounded-full bg-[var(--accent)]" />
                                <h3 className="font-semibold text-mono text-xs uppercase tracking-wider text-[var(--ink)]">
                                    {language === 'es' ? 'Privacidad y Analítica' : 'Privacy & Analytics'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={dismissPrivacy}
                                className="text-[var(--muted)] hover:text-[var(--ink)] focus-ring-signature rounded p-1 transition-colors cursor-pointer"
                                aria-label="Close"
                            >
                                ✕
                            </button>
                        </div>
                        <p className="text-body text-xs text-[var(--muted)] leading-relaxed">
                            {language === 'es'
                                ? 'Este sitio utiliza Google Analytics y Microsoft Clarity para medir de forma anónima el rendimiento y la interacción de los visitantes. No se venden ni comparten datos personales.'
                                : 'This site uses Google Analytics and Microsoft Clarity to anonymously measure visitor interactions and performance. No personal data is sold or shared.'}
                        </p>
                        <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                                type="button"
                                onClick={dismissPrivacy}
                                className="px-3 py-1.5 rounded-md bg-[var(--primary)] text-[var(--primary-ink)] font-semibold text-mono text-xs uppercase tracking-wider focus-ring-signature hover:opacity-90 transition-opacity cursor-pointer"
                            >
                                <span>{language === 'es' ? 'Entendido' : 'Got It'}</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </BenchPreferencesContext.Provider>
    );
}
