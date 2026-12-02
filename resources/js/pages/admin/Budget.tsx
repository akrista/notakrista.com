import { Head, Link, router } from '@inertiajs/react';

interface CategoryBreakdown {
    slug: string;
    name: string;
    icon: string | null;
    color_token: string | null;
    spent: number;
    count: number;
}

interface PreviousMonth {
    year_month: string;
    label: string;
    income: number;
    spent: number;
}

interface BudgetProps {
    yearMonth: string;
    currentMonth: string;
    prevMonth: string;
    nextMonth: string;
    dueScheduleCount: number;
    summary: {
        yearMonth: string;
        monthLabel: string;
        income: number;
        spent: number;
        net: number;
        transactionCount: number;
        categories: CategoryBreakdown[];
        previousMonths: PreviousMonth[];
    };
}

export default function Budget({
    yearMonth,
    currentMonth,
    prevMonth,
    nextMonth,
    dueScheduleCount,
    summary,
}: BudgetProps) {
    return (
        <>
            <Head title="Budget Dashboard · nk. studio" />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center">
                    <div>
                        <span className="text-label text-[var(--muted)]">Full Ledger (Public + Private)</span>
                        <h1 className="text-headline text-[var(--ink)]">Budget Dashboard</h1>
                    </div>

                    {dueScheduleCount > 0 && (
                        <button
                            type="button"
                            onClick={() => router.post('/admin/budget/post-due')}
                            className="focus-ring-signature rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                        >
                            Post {dueScheduleCount} Due Schedule(s) Now
                        </button>
                    )}
                </div>

                {/* Month Switcher & KPI Cards */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="flex flex-col justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                            Selected Month
                        </span>
                        <div className="flex items-center justify-between gap-2">
                            <Link
                                href={`/admin/budget?month=${prevMonth}`}
                                className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 font-mono text-xs text-[var(--ink)] hover:border-[var(--primary)]"
                                aria-label="Previous month"
                            >
                                ←
                            </Link>
                            <span className="font-mono text-base font-semibold text-[var(--ink)]">
                                {summary.monthLabel}
                            </span>
                            <Link
                                href={`/admin/budget?month=${nextMonth}`}
                                className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 font-mono text-xs text-[var(--ink)] hover:border-[var(--primary)]"
                                aria-label="Next month"
                            >
                                →
                            </Link>
                        </div>
                        {yearMonth !== currentMonth && (
                            <Link
                                href={`/admin/budget?month=${currentMonth}`}
                                className="font-mono text-xs text-[var(--primary)] hover:underline"
                            >
                                Jump to current month ({currentMonth})
                            </Link>
                        )}
                    </div>

                    <div className="flex flex-col gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                            Income
                        </span>
                        <span className="font-mono text-3xl font-bold text-[var(--accent)]">
                            ${summary.income.toFixed(2)} USD
                        </span>
                    </div>

                    <div className="flex flex-col gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                            Spent
                        </span>
                        <span
                            className={`font-mono text-3xl font-bold ${
                                summary.spent > 0 ? 'text-[var(--red)]' : 'text-[var(--ink)]'
                            }`}
                        >
                            ${summary.spent.toFixed(2)} USD
                        </span>
                    </div>
                </div>

                {/* Net + Due Schedules */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="flex flex-col gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                            To Budget (Net)
                        </span>
                        <span
                            className={`font-mono text-3xl font-bold ${
                                summary.net > 0
                                    ? 'text-[var(--accent)]'
                                    : summary.net < 0
                                      ? 'text-[var(--red)]'
                                      : 'text-[var(--ink)]'
                            }`}
                        >
                            ${summary.net.toFixed(2)} USD
                        </span>
                        <span className="font-mono text-xs text-[var(--muted)]">
                            Posted inflows minus posted outflows across all accounts.
                        </span>
                    </div>

                    <div className="flex flex-col gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                            Due Schedules
                        </span>
                        <span
                            className={`font-mono text-3xl font-bold ${
                                dueScheduleCount > 0 ? 'text-[var(--yellow)]' : 'text-[var(--ink)]'
                            }`}
                        >
                            {dueScheduleCount}
                        </span>
                        <span className="font-mono text-xs text-[var(--muted)]">
                            Active schedules with next_run_on on or before today.
                        </span>
                    </div>
                </div>

                {/* Category Breakdown */}
                <div className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                    <div>
                        <h2 className="text-title text-[var(--ink)]">Spending by Category</h2>
                        <p className="font-mono text-xs text-[var(--muted)]">
                            Posted outflows grouped by category for {summary.monthLabel}.
                        </p>
                    </div>

                    {summary.categories.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[var(--border)] p-8 text-center font-mono text-xs text-[var(--muted)]">
                            No posted expenses recorded for {summary.monthLabel}.
                        </div>
                    ) : (
                        <div className="flex flex-col divide-y divide-[var(--border)]">
                            {summary.categories.map((cat) => (
                                <div
                                    key={cat.slug}
                                    className="grid grid-cols-12 items-center gap-3 py-2.5"
                                >
                                    <div className="col-span-6 flex items-center gap-2">
                                        <span>{cat.icon ?? '🏷️'}</span>
                                        <span className="text-sm font-medium text-[var(--ink)]">
                                            {cat.name}
                                        </span>
                                    </div>
                                    <div className="col-span-3 text-right font-mono text-xs text-[var(--muted)]">
                                        {cat.count} tx
                                    </div>
                                    <div className="col-span-3 text-right font-mono text-sm font-semibold text-[var(--ink)]">
                                        ${cat.spent.toFixed(2)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Last 3 Months Strip */}
                <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                    <h2 className="text-title text-[var(--ink)]">Previous 3 Months</h2>
                    <div className="flex flex-col gap-2 font-mono text-xs">
                        {summary.previousMonths.map((prev) => (
                            <div
                                key={prev.year_month}
                                className="grid grid-cols-12 items-center gap-2 border-b border-[var(--border)] pb-2 last:border-0 last:pb-0"
                            >
                                <span className="col-span-4 text-[var(--muted)]">{prev.label}</span>
                                <span className="col-span-4 text-[var(--accent)]">
                                    Income: ${prev.income.toFixed(2)}
                                </span>
                                <span className="col-span-4 text-[var(--red)]">
                                    Spent: ${prev.spent.toFixed(2)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}
