import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

import { type SharedUser } from '../../layouts/AdminLayout';

interface LanguageLineRow {
    id: number;
    group: string;
    key: string;
    en: string;
    es: string;
    is_active: boolean;
}

interface LocaleRow {
    id: string;
    code: string;
    name: string;
    native_name: string;
    direction: string;
    is_active: boolean;
    is_default: boolean;
    position: number;
}

interface RoleRow {
    id: number;
    name: string;
    guard_name: string;
}

interface SettingsAdminProps {
    section: 'home-phrases' | 'translations' | 'locales' | 'users' | 'roles';
    lines: LanguageLineRow[];
    locales: LocaleRow[];
    users: SharedUser[];
    roles: RoleRow[];
}

export default function SettingsAdmin({
    section,
    lines,
    locales,
    users,
    roles,
}: SettingsAdminProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | number | null>(null);

    const phraseForm = useForm({
        key: '',
        en: '',
        es: '',
        is_active: true,
    });

    const transForm = useForm({
        group: 'items',
        key: '',
        en: '',
        es: '',
        is_active: true,
    });

    const localeForm = useForm({
        code: '',
        name: '',
        native_name: '',
        direction: 'ltr',
        position: 10,
        is_active: true,
        is_default: false,
    });

    const userForm = useForm({
        name: '',
        username: '',
        firstname: '',
        lastname: '',
        email: '',
        password: '',
        is_admin: true,
    });

    const roleForm = useForm({
        name: '',
        guard_name: 'web',
    });

    const titles: Record<SettingsAdminProps['section'], string> = {
        'home-phrases': 'Home Subtitle Phrases',
        translations: 'Database Translations',
        locales: 'Supported Locales',
        users: 'Studio Users',
        roles: 'Access Roles',
    };

    return (
        <>
            <Head title={`${titles[section]} · nk. studio`} />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center">
                    <div>
                        <span className="text-label text-[var(--muted)]">Settings & Access</span>
                        <h1 className="text-headline text-[var(--ink)]">{titles[section]}</h1>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setEditingId(null);
                            phraseForm.reset();
                            transForm.reset();
                            localeForm.reset();
                            userForm.reset();
                            roleForm.reset();
                            setModalOpen(true);
                        }}
                        className="focus-ring-signature rounded bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                    >
                        + Add Record
                    </button>
                </div>

                {(section === 'home-phrases' || section === 'translations') && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    {section === 'translations' && (
                                        <th className="px-4 py-3">Group</th>
                                    )}
                                    <th className="px-4 py-3">Key</th>
                                    <th className="px-4 py-3">English</th>
                                    <th className="px-4 py-3">Español</th>
                                    <th className="px-4 py-3 text-center">Active</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {lines.map((l) => (
                                    <tr key={l.id} className="hover:bg-[var(--surface-raised)]">
                                        {section === 'translations' && (
                                            <td className="px-4 py-3 text-[var(--primary)]">
                                                {l.group}
                                            </td>
                                        )}
                                        <td className="px-4 py-3 text-[var(--muted)]">{l.key}</td>
                                        <td className="px-4 py-3 font-sans">{l.en}</td>
                                        <td className="px-4 py-3 font-sans">{l.es}</td>
                                        <td className="px-4 py-3 text-center">
                                            {l.is_active ? 'Yes' : 'No'}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(l.id);
                                                    if (section === 'home-phrases') {
                                                        phraseForm.setData({
                                                            key: l.key,
                                                            en: l.en,
                                                            es: l.es,
                                                            is_active: l.is_active,
                                                        });
                                                    } else {
                                                        transForm.setData({
                                                            group: l.group,
                                                            key: l.key,
                                                            en: l.en,
                                                            es: l.es,
                                                            is_active: l.is_active,
                                                        });
                                                    }
                                                    setModalOpen(true);
                                                }}
                                                className="text-[var(--primary)] hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(`/admin/${section}/${l.id}`)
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

                {section === 'locales' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Code</th>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Native</th>
                                    <th className="px-4 py-3 text-center">Default</th>
                                    <th className="px-4 py-3 text-center">Active</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {locales.map((loc) => (
                                    <tr key={loc.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-bold text-[var(--primary)]">
                                            {loc.code}
                                        </td>
                                        <td className="px-4 py-3 font-sans">{loc.name}</td>
                                        <td className="px-4 py-3 font-sans">{loc.native_name}</td>
                                        <td className="px-4 py-3 text-center">
                                            {loc.is_default ? '★' : '—'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {loc.is_active ? 'Yes' : 'No'}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            {!loc.is_default && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.delete(`/admin/locales/${loc.id}`)
                                                    }
                                                    className="text-[var(--red)] hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {section === 'users' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Username</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-4 py-3 text-center">Admin</th>
                                    <th className="px-4 py-3 text-center">2FA</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {users.map((u) => (
                                    <tr key={u.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-sans font-semibold">
                                            {u.name}
                                        </td>
                                        <td className="px-4 py-3 text-[var(--muted)]">
                                            {u.username ? `@${u.username}` : '—'}
                                        </td>
                                        <td className="px-4 py-3">{u.email}</td>
                                        <td className="px-4 py-3 text-center">
                                            {u.is_admin ? 'Yes' : 'No'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {u.has_two_factor ? 'Enabled' : '—'}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(`/admin/users/${u.id}`)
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

                {section === 'roles' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Role</th>
                                    <th className="px-4 py-3">Guard</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {roles.map((r) => (
                                    <tr key={r.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-semibold text-[var(--primary)]">
                                            {r.name}
                                        </td>
                                        <td className="px-4 py-3 text-[var(--muted)]">
                                            {r.guard_name}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            {r.name !== 'admin' && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.delete(`/admin/roles/${r.id}`)
                                                    }
                                                    className="text-[var(--red)] hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Modal */}
                {modalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                        <div className="modal-lift w-full max-w-lg rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 font-mono text-xs">
                            <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                                <h2 className="text-title font-sans text-[var(--ink)]">
                                    {editingId ? 'Edit Record' : 'New Record'}
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="text-lg text-[var(--muted)]"
                                >
                                    &times;
                                </button>
                            </div>

                            {section === 'home-phrases' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        const url = editingId
                                            ? `/admin/home-phrases/${editingId}`
                                            : '/admin/home-phrases';
                                        phraseForm.post(url, {
                                            onSuccess: () => setModalOpen(false),
                                        });
                                    }}
                                    className="flex flex-col gap-3"
                                >
                                    <label className="flex flex-col gap-1">
                                        Key
                                        <input
                                            type="text"
                                            required
                                            value={phraseForm.data.key}
                                            onChange={(e) =>
                                                phraseForm.setData('key', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        English Phrase
                                        <input
                                            type="text"
                                            required
                                            value={phraseForm.data.en}
                                            onChange={(e) =>
                                                phraseForm.setData('en', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Spanish Phrase
                                        <input
                                            type="text"
                                            required
                                            value={phraseForm.data.es}
                                            onChange={(e) =>
                                                phraseForm.setData('es', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={phraseForm.data.is_active}
                                            onChange={(e) =>
                                                phraseForm.setData('is_active', e.target.checked)
                                            }
                                        />
                                        Active
                                    </label>
                                    <button
                                        type="submit"
                                        className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                    >
                                        Save Phrase
                                    </button>
                                </form>
                            )}

                            {section === 'translations' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        const url = editingId
                                            ? `/admin/translations/${editingId}`
                                            : '/admin/translations';
                                        transForm.post(url, {
                                            onSuccess: () => setModalOpen(false),
                                        });
                                    }}
                                    className="flex flex-col gap-3"
                                >
                                    <label className="flex flex-col gap-1">
                                        Group
                                        <input
                                            type="text"
                                            required
                                            value={transForm.data.group}
                                            onChange={(e) =>
                                                transForm.setData('group', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Key
                                        <input
                                            type="text"
                                            required
                                            value={transForm.data.key}
                                            onChange={(e) =>
                                                transForm.setData('key', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        English
                                        <input
                                            type="text"
                                            required
                                            value={transForm.data.en}
                                            onChange={(e) =>
                                                transForm.setData('en', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Español
                                        <input
                                            type="text"
                                            value={transForm.data.es}
                                            onChange={(e) =>
                                                transForm.setData('es', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <button
                                        type="submit"
                                        className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                    >
                                        Save Translation
                                    </button>
                                </form>
                            )}

                            {section === 'locales' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        localeForm.post('/admin/locales', {
                                            onSuccess: () => setModalOpen(false),
                                        });
                                    }}
                                    className="flex flex-col gap-3"
                                >
                                    <label className="flex flex-col gap-1">
                                        Code (e.g. pt)
                                        <input
                                            type="text"
                                            required
                                            value={localeForm.data.code}
                                            onChange={(e) =>
                                                localeForm.setData('code', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Name
                                        <input
                                            type="text"
                                            required
                                            value={localeForm.data.name}
                                            onChange={(e) =>
                                                localeForm.setData('name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Native Name
                                        <input
                                            type="text"
                                            required
                                            value={localeForm.data.native_name}
                                            onChange={(e) =>
                                                localeForm.setData('native_name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <button
                                        type="submit"
                                        className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                    >
                                        Save Locale
                                    </button>
                                </form>
                            )}

                            {section === 'users' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        userForm.post('/admin/users', {
                                            onSuccess: () => setModalOpen(false),
                                        });
                                    }}
                                    className="flex flex-col gap-3"
                                >
                                    <label className="flex flex-col gap-1">
                                        Display Name
                                        <input
                                            type="text"
                                            required
                                            value={userForm.data.name}
                                            onChange={(e) =>
                                                userForm.setData('name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Username
                                        <input
                                            type="text"
                                            value={userForm.data.username}
                                            onChange={(e) =>
                                                userForm.setData('username', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Email
                                        <input
                                            type="email"
                                            required
                                            value={userForm.data.email}
                                            onChange={(e) =>
                                                userForm.setData('email', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Password
                                        <input
                                            type="password"
                                            required
                                            value={userForm.data.password}
                                            onChange={(e) =>
                                                userForm.setData('password', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={userForm.data.is_admin}
                                            onChange={(e) =>
                                                userForm.setData('is_admin', e.target.checked)
                                            }
                                        />
                                        Studio Administrator
                                    </label>
                                    <button
                                        type="submit"
                                        className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                    >
                                        Create User
                                    </button>
                                </form>
                            )}

                            {section === 'roles' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        roleForm.post('/admin/roles', {
                                            onSuccess: () => setModalOpen(false),
                                        });
                                    }}
                                    className="flex flex-col gap-3"
                                >
                                    <label className="flex flex-col gap-1">
                                        Role Name
                                        <input
                                            type="text"
                                            required
                                            value={roleForm.data.name}
                                            onChange={(e) =>
                                                roleForm.setData('name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <button
                                        type="submit"
                                        className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                    >
                                        Create Role
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
