import { Head, Link } from '@inertiajs/react';

interface DashboardProps {
    metrics: {
        yearMonth: string;
        monthLabel: string;
        monthlyIncome: number;
        monthlySpent: number;
        monthlyNet: number;
        accounts: number;
        transactions: number;
        activeSchedules: number;
        dueSchedules: number;
        items: number;
        categories: number;
        mtgCards: number;
        yugiohCards: number;
        independenciaCards: number;
        warframeAccount: {
            accountName: string;
            masteryRank: number;
            totalItems: number;
        } | null;
        locales: number;
        translations: number;
        users: number;
        queuedJobs: number;
        failedJobs: number;
    };
}

export default function Dashboard({ metrics }: DashboardProps) {
    return (
        <>
            <Head title="Studio Overview · nk. studio" />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col justify-between gap-2 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-end">
                    <div>
                        <span className="text-label text-[var(--muted)]">Backoffice</span>
                        <h1 className="text-headline text-[var(--ink)]">Studio Overview</h1>
                    </div>
                    <span className="font-mono text-xs text-[var(--muted)]">{metrics.monthLabel}</span>
                </div>

                {/* Budget Pulse Strip */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                    <Link
                        href="/admin/budget"
                        className="focus-ring-signature flex flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--primary)]"
                    >
                        <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
                            Income ({metrics.yearMonth})
                        </span>
                        <span className="font-mono text-2xl font-bold text-[var(--accent)]">
                            ${metrics.monthlyIncome.toFixed(2)}
                        </span>
                    </Link>

                    <Link
                        href="/admin/budget"
                        className="focus-ring-signature flex flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--primary)]"
                    >
                        <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
                            Spent ({metrics.yearMonth})
                        </span>
                        <span className="font-mono text-2xl font-bold text-[var(--red)]">
                            ${metrics.monthlySpent.toFixed(2)}
                        </span>
                    </Link>

                    <Link
                        href="/admin/budget"
                        className="focus-ring-signature flex flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--primary)]"
                    >
                        <span className="font-mono text-[10px] uppercase text-[var(--muted)]">Net Balance</span>
                        <span
                            className={`font-mono text-2xl font-bold ${
                                metrics.monthlyNet >= 0 ? 'text-[var(--accent)]' : 'text-[var(--red)]'
                            }`}
                        >
                            ${metrics.monthlyNet.toFixed(2)}
                        </span>
                    </Link>

                    <Link
                        href="/admin/schedules"
                        className="focus-ring-signature flex flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--primary)]"
                    >
                        <span className="font-mono text-[10px] uppercase text-[var(--muted)]">Due Schedules</span>
                        <span
                            className={`font-mono text-2xl font-bold ${
                                metrics.dueSchedules > 0 ? 'text-[var(--yellow)]' : 'text-[var(--ink)]'
                            }`}
                        >
                            {metrics.dueSchedules} / {metrics.activeSchedules}
                        </span>
                    </Link>
                </div>

                {/* Resource Cards */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                        <h2 className="text-title text-[var(--ink)]">Finance</h2>
                        <div className="flex flex-col divide-y divide-[var(--border)] font-mono text-xs">
                            <Link
                                href="/admin/accounts"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>Accounts & Donation Channels</span>
                                <span className="font-bold">{metrics.accounts}</span>
                            </Link>
                            <Link
                                href="/admin/transactions"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>Ledger Transactions</span>
                                <span className="font-bold">{metrics.transactions}</span>
                            </Link>
                            <Link
                                href="/admin/schedules"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>Active Schedules</span>
                                <span className="font-bold">{metrics.activeSchedules}</span>
                            </Link>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                        <h2 className="text-title text-[var(--ink)]">Inventory</h2>
                        <div className="flex flex-col divide-y divide-[var(--border)] font-mono text-xs">
                            <Link href="/admin/items" className="flex justify-between py-2 hover:text-[var(--primary)]">
                                <span>RPG Items ({metrics.categories} cats)</span>
                                <span className="font-bold">{metrics.items}</span>
                            </Link>
                            <Link
                                href="/admin/yugioh-cards"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>Yu-Gi-Oh! Prints</span>
                                <span className="font-bold">{metrics.yugiohCards}</span>
                            </Link>
                            <Link
                                href="/admin/mtg-cards"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>MTG Prints</span>
                                <span className="font-bold">{metrics.mtgCards}</span>
                            </Link>
                            <Link
                                href="/admin/independencia-cards"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>Independencia Cards</span>
                                <span className="font-bold">{metrics.independenciaCards}</span>
                            </Link>
                            <Link
                                href="/admin/warframe"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>Warframe Profile</span>
                                <span className="font-bold text-[var(--yellow)]">
                                    {metrics.warframeAccount ? `MR ${metrics.warframeAccount.masteryRank}` : 'None'}
                                </span>
                            </Link>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                        <h2 className="text-title text-[var(--ink)]">Localization, Queues & Access</h2>
                        <div className="flex flex-col divide-y divide-[var(--border)] font-mono text-xs">
                            <Link
                                href="/admin/locales"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>Active Locales</span>
                                <span className="font-bold">{metrics.locales}</span>
                            </Link>
                            <Link
                                href="/admin/translations"
                                className="flex justify-between py-2 hover:text-[var(--primary)]"
                            >
                                <span>Language Lines</span>
                                <span className="font-bold">{metrics.translations}</span>
                            </Link>
                            <Link href="/admin/users" className="flex justify-between py-2 hover:text-[var(--primary)]">
                                <span>Users</span>
                                <span className="font-bold">{metrics.users}</span>
                            </Link>
                            <div className="flex justify-between py-2 text-[var(--muted)]">
                                <span>Pending Queue Jobs</span>
                                <span className="font-bold text-[var(--ink)]">{metrics.queuedJobs}</span>
                            </div>
                            <div className="flex justify-between py-2 text-[var(--muted)]">
                                <span>Failed Queue Jobs</span>
                                <span
                                    className={`font-bold ${
                                        metrics.failedJobs > 0 ? 'text-[var(--red)]' : 'text-[var(--accent)]'
                                    }`}
                                >
                                    {metrics.failedJobs}
                                </span>
                            </div>
                            <a href="/admin/health" className="flex justify-between py-2 hover:text-[var(--primary)]">
                                <span>System Health (Spatie)</span>
                                <span className="font-bold text-[var(--accent)]">View ↗</span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
