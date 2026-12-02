import { Head, router, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

interface AccountRow {
    id: string;
    name: string;
    type: 'bank' | 'wallet' | 'exchange' | 'cash';
    currency: string;
    opening_balance: string;
    icon: string | null;
    color_token: string | null;
    donation_url: string | null;
    donation_address: string | null;
    donation_account_number: string | null;
    donation_aba: string | null;
    donation_swift: string | null;
    donation_id_cedula: string | null;
    donation_instructions: string | null;
    donation_qr_image: string | null;
    notes: string | null;
    is_active: boolean;
    has_donation_info?: boolean;
    position: number;
}

interface CategoryOption {
    id: string;
    slug: string;
    name: string;
    icon: string | null;
    color_token: string | null;
    position: number;
    is_archived: boolean;
}

interface TransactionRow {
    id: string;
    account_id: string;
    account_name: string;
    category_id: string | null;
    category_name: string | null;
    payee_name: string | null;
    memo: string | null;
    amount: string;
    amount_num: number;
    direction: 'inflow' | 'outflow';
    occurred_on: string;
    posted_at: string | null;
    is_public: boolean;
}

interface ScheduleRow {
    id: string;
    account_id: string;
    account_name: string;
    category_id: string | null;
    category_name: string | null;
    name: string;
    payee_name: string | null;
    memo: string | null;
    amount: string;
    cadence: string;
    direction: 'inflow' | 'outflow';
    next_run_on: string;
    last_run_on: string | null;
    is_due: boolean;
    auto_post: boolean;
    is_public: boolean;
    is_active: boolean;
}

interface FinanceProps {
    section: 'accounts' | 'transactions' | 'schedules' | 'transaction-categories';
    accounts: AccountRow[];
    accountOptions: AccountRow[];
    categoryOptions: CategoryOption[];
    transactions: TransactionRow[];
    schedules: ScheduleRow[];
    filters: {
        month?: string | null;
        account_id?: string | null;
        direction?: string | null;
    };
}

export default function Finance({
    section,
    accounts,
    accountOptions,
    categoryOptions,
    transactions,
    schedules,
    filters,
}: FinanceProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const todayStr = new Date().toISOString().slice(0, 10);

    const accountForm = useForm({
        name: '',
        type: 'bank' as AccountRow['type'],
        currency: 'USD',
        opening_balance: '0.00',
        icon: '🏦',
        color_token: 'primary',
        position: 0,
        is_active: true,
        notes: '',
        donation_url: '',
        donation_address: '',
        donation_account_number: '',
        donation_aba: '',
        donation_swift: '',
        donation_id_cedula: '',
        donation_instructions: '',
        donation_qr_image: '',
    });

    const txForm = useForm({
        account_id: accountOptions[0]?.id ?? '',
        category_id: '',
        payee_name: '',
        direction: 'outflow' as 'inflow' | 'outflow',
        amount: '',
        occurred_on: todayStr,
        posted_at: todayStr,
        is_public: false,
        memo: '',
    });

    const schedForm = useForm({
        name: '',
        account_id: accountOptions[0]?.id ?? '',
        category_id: '',
        payee_name: '',
        direction: 'outflow' as 'inflow' | 'outflow',
        amount: '',
        cadence: 'monthly',
        next_run_on: todayStr,
        memo: '',
        auto_post: true,
        is_public: false,
        is_active: true,
    });

    const catForm = useForm({
        name: '',
        slug: '',
        icon: '🏷️',
        color_token: 'muted',
        position: 0,
        is_archived: false,
    });

    const openCreate = () => {
        setEditingId(null);
        accountForm.reset();
        txForm.reset();
        schedForm.reset();
        catForm.reset();
        setModalOpen(true);
    };

    const submitAccount = (e: FormEvent) => {
        e.preventDefault();
        const url = editingId ? `/admin/accounts/${editingId}` : '/admin/accounts';
        accountForm.post(url, { onSuccess: () => setModalOpen(false) });
    };

    const submitTx = (e: FormEvent) => {
        e.preventDefault();
        const url = editingId ? `/admin/transactions/${editingId}` : '/admin/transactions';
        txForm.post(url, { onSuccess: () => setModalOpen(false) });
    };

    const submitSched = (e: FormEvent) => {
        e.preventDefault();
        const url = editingId ? `/admin/schedules/${editingId}` : '/admin/schedules';
        schedForm.post(url, { onSuccess: () => setModalOpen(false) });
    };

    const submitCat = (e: FormEvent) => {
        e.preventDefault();
        const url = editingId
            ? `/admin/transaction-categories/${editingId}`
            : '/admin/transaction-categories';
        catForm.post(url, { onSuccess: () => setModalOpen(false) });
    };

    const titles: Record<FinanceProps['section'], string> = {
        accounts: 'Accounts & Donation Channels',
        transactions: 'Ledger Transactions',
        schedules: 'Recurring Schedules',
        'transaction-categories': 'Transaction Categories',
    };

    return (
        <>
            <Head title={`${titles[section]} · nk. studio`} />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center">
                    <div>
                        <span className="text-label text-[var(--muted)]">Finance & Budget</span>
                        <h1 className="text-headline text-[var(--ink)]">{titles[section]}</h1>
                    </div>
                    <button
                        type="button"
                        onClick={openCreate}
                        className="focus-ring-signature rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                    >
                        + New Record
                    </button>
                </div>

                {/* Accounts Table */}
                {section === 'accounts' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Account</th>
                                    <th className="px-4 py-3">Type</th>
                                    <th className="px-4 py-3">Currency</th>
                                    <th className="px-4 py-3 text-right">Opening</th>
                                    <th className="px-4 py-3 text-center">Donation</th>
                                    <th className="px-4 py-3 text-center">Active</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {accounts.map((acc) => (
                                    <tr key={acc.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-sans font-semibold text-[var(--ink)]">
                                            {acc.icon} {acc.name}
                                        </td>
                                        <td className="px-4 py-3 uppercase text-[var(--muted)]">
                                            {acc.type}
                                        </td>
                                        <td className="px-4 py-3">{acc.currency}</td>
                                        <td className="px-4 py-3 text-right">
                                            ${acc.opening_balance}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {acc.has_donation_info ? '✓' : '—'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {acc.is_active ? (
                                                <span className="text-[var(--accent)]">Yes</span>
                                            ) : (
                                                <span className="text-[var(--muted)]">No</span>
                                            )}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(acc.id);
                                                    accountForm.setData({
                                                        name: acc.name,
                                                        type: acc.type,
                                                        currency: acc.currency,
                                                        opening_balance: acc.opening_balance,
                                                        icon: acc.icon ?? '',
                                                        color_token: acc.color_token ?? '',
                                                        position: acc.position,
                                                        is_active: acc.is_active,
                                                        notes: acc.notes ?? '',
                                                        donation_url: acc.donation_url ?? '',
                                                        donation_address:
                                                            acc.donation_address ?? '',
                                                        donation_account_number:
                                                            acc.donation_account_number ?? '',
                                                        donation_aba: acc.donation_aba ?? '',
                                                        donation_swift: acc.donation_swift ?? '',
                                                        donation_id_cedula:
                                                            acc.donation_id_cedula ?? '',
                                                        donation_instructions:
                                                            acc.donation_instructions ?? '',
                                                        donation_qr_image:
                                                            acc.donation_qr_image ?? '',
                                                    });
                                                    setModalOpen(true);
                                                }}
                                                className="text-[var(--primary)] hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(`/admin/accounts/${acc.id}`)
                                                }
                                                className="text-[var(--red)] hover:underline"
                                            >
                                                Archive
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Transactions Table */}
                {section === 'transactions' && (
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-xs">
                            <input
                                type="month"
                                defaultValue={filters.month ?? ''}
                                onChange={(e) =>
                                    router.get(
                                        '/admin/transactions',
                                        { ...filters, month: e.target.value || undefined },
                                        { preserveState: true },
                                    )
                                }
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 text-[var(--ink)]"
                            />
                            <select
                                value={filters.account_id ?? ''}
                                onChange={(e) =>
                                    router.get(
                                        '/admin/transactions',
                                        { ...filters, account_id: e.target.value || undefined },
                                        { preserveState: true },
                                    )
                                }
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 text-[var(--ink)]"
                            >
                                <option value="">All Accounts</option>
                                {accountOptions.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                            <table className="w-full text-left font-mono text-xs">
                                <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                    <tr>
                                        <th className="px-4 py-3">Date</th>
                                        <th className="px-4 py-3">Account</th>
                                        <th className="px-4 py-3">Category / Payee</th>
                                        <th className="px-4 py-3">Dir</th>
                                        <th className="px-4 py-3 text-right">Amount</th>
                                        <th className="px-4 py-3 text-center">Posted</th>
                                        <th className="px-4 py-3 text-center">Public</th>
                                        <th className="px-4 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border)]">
                                    {transactions.map((t) => (
                                        <tr
                                            key={t.id}
                                            className="hover:bg-[var(--surface-raised)]"
                                        >
                                            <td className="px-4 py-3">{t.occurred_on}</td>
                                            <td className="px-4 py-3">{t.account_name}</td>
                                            <td className="px-4 py-3 font-sans">
                                                <div className="font-medium text-[var(--ink)]">
                                                    {t.payee_name || t.memo || '—'}
                                                </div>
                                                <div className="font-mono text-[10px] text-[var(--muted)]">
                                                    {t.category_name ?? 'Uncategorized'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 uppercase">
                                                <span
                                                    className={
                                                        t.direction === 'inflow'
                                                            ? 'text-[var(--accent)]'
                                                            : 'text-[var(--red)]'
                                                    }
                                                >
                                                    {t.direction}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right font-semibold">
                                                ${t.amount}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.post(
                                                            `/admin/transactions/${t.id}/toggle-posted`,
                                                        )
                                                    }
                                                    className={`rounded border px-2 py-0.5 text-[10px] ${
                                                        t.posted_at
                                                            ? 'border-[var(--accent)] text-[var(--accent)]'
                                                            : 'border-[var(--border)] text-[var(--muted)]'
                                                    }`}
                                                >
                                                    {t.posted_at ? 'Posted' : 'Pending'}
                                                </button>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                {t.is_public ? 'Yes' : 'No'}
                                            </td>
                                            <td className="flex justify-end gap-2 px-4 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingId(t.id);
                                                        txForm.setData({
                                                            account_id: t.account_id,
                                                            category_id: t.category_id ?? '',
                                                            payee_name: t.payee_name ?? '',
                                                            direction: t.direction,
                                                            amount: t.amount,
                                                            occurred_on: t.occurred_on,
                                                            posted_at: t.posted_at ?? '',
                                                            is_public: t.is_public,
                                                            memo: t.memo ?? '',
                                                        });
                                                        setModalOpen(true);
                                                    }}
                                                    className="text-[var(--primary)] hover:underline"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.delete(`/admin/transactions/${t.id}`)
                                                    }
                                                    className="text-[var(--red)] hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {transactions.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="px-4 py-8 text-center text-[var(--muted)]"
                                            >
                                                No transactions recorded yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Schedules Table */}
                {section === 'schedules' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Account</th>
                                    <th className="px-4 py-3">Cadence</th>
                                    <th className="px-4 py-3 text-right">Amount</th>
                                    <th className="px-4 py-3">Next Run</th>
                                    <th className="px-4 py-3 text-center">Public</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {schedules.map((s) => (
                                    <tr key={s.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-sans font-semibold text-[var(--ink)]">
                                            {s.name}
                                            <div className="font-mono text-[10px] font-normal text-[var(--muted)]">
                                                {s.category_name ?? '—'}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">{s.account_name}</td>
                                        <td className="px-4 py-3 uppercase text-[var(--muted)]">
                                            {s.cadence}
                                        </td>
                                        <td className="px-4 py-3 text-right font-semibold">
                                            ${s.amount}
                                        </td>
                                        <td
                                            className={`px-4 py-3 ${
                                                s.is_due
                                                    ? 'font-bold text-[var(--yellow)]'
                                                    : 'text-[var(--ink)]'
                                            }`}
                                        >
                                            {s.next_run_on}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {s.is_public ? 'Yes' : 'No'}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.post(`/admin/schedules/${s.id}/post-now`)
                                                }
                                                className="text-[var(--accent)] hover:underline"
                                            >
                                                Post Now
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(s.id);
                                                    schedForm.setData({
                                                        name: s.name,
                                                        account_id: s.account_id,
                                                        category_id: s.category_id ?? '',
                                                        payee_name: s.payee_name ?? '',
                                                        direction: s.direction,
                                                        amount: s.amount,
                                                        cadence: s.cadence,
                                                        next_run_on: s.next_run_on,
                                                        memo: s.memo ?? '',
                                                        auto_post: s.auto_post,
                                                        is_public: s.is_public,
                                                        is_active: s.is_active,
                                                    });
                                                    setModalOpen(true);
                                                }}
                                                className="text-[var(--primary)] hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(`/admin/schedules/${s.id}`)
                                                }
                                                className="text-[var(--red)] hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Transaction Categories Table */}
                {section === 'transaction-categories' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Slug</th>
                                    <th className="px-4 py-3">Token</th>
                                    <th className="px-4 py-3 text-center">Pos</th>
                                    <th className="px-4 py-3 text-center">Archived</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {categoryOptions.map((c) => (
                                    <tr key={c.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-sans font-semibold text-[var(--ink)]">
                                            {c.icon} {c.name}
                                        </td>
                                        <td className="px-4 py-3 text-[var(--muted)]">{c.slug}</td>
                                        <td className="px-4 py-3">{c.color_token ?? 'muted'}</td>
                                        <td className="px-4 py-3 text-center">{c.position}</td>
                                        <td className="px-4 py-3 text-center">
                                            {c.is_archived ? 'Yes' : 'No'}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(c.id);
                                                    catForm.setData({
                                                        name: c.name,
                                                        slug: c.slug,
                                                        icon: c.icon ?? '',
                                                        color_token: c.color_token ?? 'muted',
                                                        position: c.position,
                                                        is_archived: c.is_archived,
                                                    });
                                                    setModalOpen(true);
                                                }}
                                                className="text-[var(--primary)] hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(
                                                        `/admin/transaction-categories/${c.id}`,
                                                    )
                                                }
                                                className="text-[var(--red)] hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Modal Form */}
                {modalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                        <div className="modal-lift max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                            <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                                <h2 className="text-title text-[var(--ink)]">
                                    {editingId ? 'Edit Record' : 'Create Record'}
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="font-mono text-lg text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    &times;
                                </button>
                            </div>

                            {section === 'accounts' && (
                                <form
                                    onSubmit={submitAccount}
                                    className="grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1 sm:col-span-2">
                                        Name
                                        <input
                                            type="text"
                                            required
                                            value={accountForm.data.name}
                                            onChange={(e) =>
                                                accountForm.setData('name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Type
                                        <select
                                            value={accountForm.data.type}
                                            onChange={(e) =>
                                                accountForm.setData(
                                                    'type',
                                                    e.target.value as AccountRow['type'],
                                                )
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="bank">Bank</option>
                                            <option value="wallet">Wallet</option>
                                            <option value="exchange">Exchange</option>
                                            <option value="cash">Cash</option>
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Currency
                                        <input
                                            type="text"
                                            required
                                            value={accountForm.data.currency}
                                            onChange={(e) =>
                                                accountForm.setData('currency', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Opening Balance
                                        <input
                                            type="text"
                                            value={accountForm.data.opening_balance}
                                            onChange={(e) =>
                                                accountForm.setData(
                                                    'opening_balance',
                                                    e.target.value,
                                                )
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Icon
                                        <input
                                            type="text"
                                            value={accountForm.data.icon}
                                            onChange={(e) =>
                                                accountForm.setData('icon', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 sm:col-span-2">
                                        Donation URL
                                        <input
                                            type="text"
                                            value={accountForm.data.donation_url}
                                            onChange={(e) =>
                                                accountForm.setData('donation_url', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 sm:col-span-2">
                                        Donation Instructions
                                        <textarea
                                            rows={2}
                                            value={accountForm.data.donation_instructions}
                                            onChange={(e) =>
                                                accountForm.setData(
                                                    'donation_instructions',
                                                    e.target.value,
                                                )
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex items-center gap-2 sm:col-span-2">
                                        <input
                                            type="checkbox"
                                            checked={accountForm.data.is_active}
                                            onChange={(e) =>
                                                accountForm.setData('is_active', e.target.checked)
                                            }
                                        />
                                        Active
                                    </label>
                                    <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save Account
                                        </button>
                                    </div>
                                </form>
                            )}

                            {section === 'transactions' && (
                                <form
                                    onSubmit={submitTx}
                                    className="grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1">
                                        Account
                                        <select
                                            required
                                            value={txForm.data.account_id}
                                            onChange={(e) =>
                                                txForm.setData('account_id', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            {accountOptions.map((a) => (
                                                <option key={a.id} value={a.id}>
                                                    {a.name} ({a.currency})
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Category
                                        <select
                                            value={txForm.data.category_id}
                                            onChange={(e) =>
                                                txForm.setData('category_id', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="">None</option>
                                            {categoryOptions.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.icon} {c.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Direction
                                        <select
                                            value={txForm.data.direction}
                                            onChange={(e) =>
                                                txForm.setData(
                                                    'direction',
                                                    e.target.value as 'inflow' | 'outflow',
                                                )
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="outflow">Outflow</option>
                                            <option value="inflow">Inflow</option>
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Amount (USD)
                                        <input
                                            type="text"
                                            required
                                            placeholder="25.00"
                                            value={txForm.data.amount}
                                            onChange={(e) =>
                                                txForm.setData('amount', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Occurred On
                                        <input
                                            type="date"
                                            required
                                            value={txForm.data.occurred_on}
                                            onChange={(e) =>
                                                txForm.setData('occurred_on', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Posted At (blank = pending)
                                        <input
                                            type="date"
                                            value={txForm.data.posted_at}
                                            onChange={(e) =>
                                                txForm.setData('posted_at', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 sm:col-span-2">
                                        Payee Name
                                        <input
                                            type="text"
                                            value={txForm.data.payee_name}
                                            onChange={(e) =>
                                                txForm.setData('payee_name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 sm:col-span-2">
                                        Memo
                                        <textarea
                                            rows={2}
                                            value={txForm.data.memo}
                                            onChange={(e) => txForm.setData('memo', e.target.value)}
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex items-center gap-2 sm:col-span-2">
                                        <input
                                            type="checkbox"
                                            checked={txForm.data.is_public}
                                            onChange={(e) =>
                                                txForm.setData('is_public', e.target.checked)
                                            }
                                        />
                                        Include in public /donations snapshot
                                    </label>
                                    <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save Transaction
                                        </button>
                                    </div>
                                </form>
                            )}

                            {section === 'schedules' && (
                                <form
                                    onSubmit={submitSched}
                                    className="grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1 sm:col-span-2">
                                        Schedule Name
                                        <input
                                            type="text"
                                            required
                                            value={schedForm.data.name}
                                            onChange={(e) =>
                                                schedForm.setData('name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Account
                                        <select
                                            required
                                            value={schedForm.data.account_id}
                                            onChange={(e) =>
                                                schedForm.setData('account_id', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            {accountOptions.map((a) => (
                                                <option key={a.id} value={a.id}>
                                                    {a.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Category
                                        <select
                                            value={schedForm.data.category_id}
                                            onChange={(e) =>
                                                schedForm.setData('category_id', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="">None</option>
                                            {categoryOptions.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.icon} {c.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Amount (USD)
                                        <input
                                            type="text"
                                            required
                                            value={schedForm.data.amount}
                                            onChange={(e) =>
                                                schedForm.setData('amount', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Cadence
                                        <select
                                            value={schedForm.data.cadence}
                                            onChange={(e) =>
                                                schedForm.setData('cadence', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="weekly">Weekly</option>
                                            <option value="biweekly">Biweekly</option>
                                            <option value="monthly">Monthly</option>
                                            <option value="bimonthly">Bimonthly</option>
                                            <option value="quarterly">Quarterly</option>
                                            <option value="yearly">Yearly</option>
                                            <option value="once">Once</option>
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Direction
                                        <select
                                            value={schedForm.data.direction}
                                            onChange={(e) =>
                                                schedForm.setData(
                                                    'direction',
                                                    e.target.value as 'inflow' | 'outflow',
                                                )
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="outflow">Outflow</option>
                                            <option value="inflow">Inflow</option>
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Next Run On
                                        <input
                                            type="date"
                                            required
                                            value={schedForm.data.next_run_on}
                                            onChange={(e) =>
                                                schedForm.setData('next_run_on', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <div className="flex flex-wrap gap-4 sm:col-span-2">
                                        <label className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={schedForm.data.auto_post}
                                                onChange={(e) =>
                                                    schedForm.setData('auto_post', e.target.checked)
                                                }
                                            />
                                            Auto-post
                                        </label>
                                        <label className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={schedForm.data.is_public}
                                                onChange={(e) =>
                                                    schedForm.setData('is_public', e.target.checked)
                                                }
                                            />
                                            Public goal
                                        </label>
                                        <label className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={schedForm.data.is_active}
                                                onChange={(e) =>
                                                    schedForm.setData('is_active', e.target.checked)
                                                }
                                            />
                                            Active
                                        </label>
                                    </div>
                                    <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save Schedule
                                        </button>
                                    </div>
                                </form>
                            )}

                            {section === 'transaction-categories' && (
                                <form
                                    onSubmit={submitCat}
                                    className="grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1">
                                        Name
                                        <input
                                            type="text"
                                            required
                                            value={catForm.data.name}
                                            onChange={(e) =>
                                                catForm.setData('name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Slug
                                        <input
                                            type="text"
                                            required
                                            value={catForm.data.slug}
                                            onChange={(e) =>
                                                catForm.setData('slug', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Icon
                                        <input
                                            type="text"
                                            value={catForm.data.icon}
                                            onChange={(e) =>
                                                catForm.setData('icon', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Position
                                        <input
                                            type="number"
                                            value={catForm.data.position}
                                            onChange={(e) =>
                                                catForm.setData('position', Number(e.target.value))
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex items-center gap-2 sm:col-span-2">
                                        <input
                                            type="checkbox"
                                            checked={catForm.data.is_archived}
                                            onChange={(e) =>
                                                catForm.setData('is_archived', e.target.checked)
                                            }
                                        />
                                        Archived
                                    </label>
                                    <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save Category
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
