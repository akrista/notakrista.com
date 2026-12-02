import { Head, Link, router, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import SettingsLayout from '../../layouts/SettingsLayout';
import { type UserTeamSummary } from '../../layouts/UserAppLayout';
import { type PendingInvitationItem } from '../user/Dashboard';

interface TeamsProps {
    teams: UserTeamSummary[];
    pendingInvitations: PendingInvitationItem[];
}

export default function Teams({ teams, pendingInvitations }: TeamsProps) {
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const createForm = useForm({
        name: '',
    });

    const submitCreate = (e: FormEvent) => {
        e.preventDefault();
        createForm.post('/teams', {
            onSuccess: () => {
                createForm.reset();
                setCreateModalOpen(false);
            },
        });
    };

    const handleLeave = (team: UserTeamSummary) => {
        if (window.confirm(`Leave "${team.name}"?`)) {
            router.post(`/settings/teams/${team.slug}/leave`);
        }
    };

    return (
        <>
            <Head title="Teams settings" />

            <SettingsLayout heading="Teams" subheading="Manage your workspace teams and pending invitations.">
                <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                        Your teams ({teams.length})
                    </span>
                    <button
                        type="button"
                        onClick={() => setCreateModalOpen(true)}
                        className="focus-ring-signature rounded-md bg-[var(--primary)] px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)]"
                    >
                        + New team
                    </button>
                </div>

                <div className="flex flex-col gap-3">
                    {teams.map((team) => (
                        <div
                            key={team.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
                        >
                            <div className="flex items-center gap-2.5">
                                <span className="text-sm font-semibold text-[var(--ink)]">{team.name}</span>
                                {team.is_personal && (
                                    <span className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--muted)]">
                                        Personal
                                    </span>
                                )}
                                <span className="rounded border border-[var(--primary)]/50 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--primary)]">
                                    {team.role_label}
                                </span>
                                {team.is_current && (
                                    <span className="rounded border border-[var(--accent)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--accent)]">
                                        Current
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                {team.can_leave && (
                                    <button
                                        type="button"
                                        onClick={() => handleLeave(team)}
                                        className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-xs text-[var(--red)] hover:border-[var(--red)]"
                                    >
                                        Leave
                                    </button>
                                )}
                                <Link
                                    href={`/settings/teams/${team.slug}`}
                                    className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-xs text-[var(--ink)] hover:border-[var(--primary)]"
                                >
                                    {team.can_update ? 'Manage' : 'View'}
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>

                {pendingInvitations.length > 0 && (
                    <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-6">
                        <h3 className="text-sm font-semibold text-[var(--ink)]">Pending invitations</h3>
                        {pendingInvitations.map((inv) => (
                            <div
                                key={inv.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
                            >
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-sm font-semibold text-[var(--ink)]">{inv.team_name}</span>
                                    <span className="font-mono text-xs text-[var(--muted)]">
                                        Invited by {inv.inviter_name} · {inv.role_label}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.post(`/invitations/${encodeURIComponent(inv.code)}/decline`)
                                        }
                                        className="rounded border border-[var(--border)] px-3 py-1 font-mono text-xs text-[var(--red)] hover:border-[var(--red)]"
                                    >
                                        Decline
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.visit(`/invitations/${encodeURIComponent(inv.code)}/accept`)
                                        }
                                        className="rounded bg-[var(--primary)] px-3 py-1 font-mono text-xs font-semibold text-[var(--primary-ink)]"
                                    >
                                        Accept
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </SettingsLayout>

            {createModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-base font-semibold text-[var(--ink)]">Create a new team</h2>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Enter a name for your new workspace team.
                            </p>
                        </div>
                        <form onSubmit={submitCreate} className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="new-team-name"
                                    className="font-mono text-xs uppercase text-[var(--muted)]"
                                >
                                    Team name
                                </label>
                                <input
                                    id="new-team-name"
                                    type="text"
                                    required
                                    autoFocus
                                    value={createForm.data.name}
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                                />
                                {createForm.errors.name && (
                                    <span className="font-mono text-xs text-[var(--red)]">
                                        {createForm.errors.name}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCreateModalOpen(false)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="rounded-md bg-[var(--primary)] px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] disabled:opacity-50"
                                >
                                    {createForm.processing ? 'Creating...' : 'Create team'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
