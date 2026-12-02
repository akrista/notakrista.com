import { Head, router, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import SettingsLayout from '../../layouts/SettingsLayout';

interface TeamMemberView {
    user_id: number;
    name: string;
    email: string;
    initials: string;
    avatar_url: string | null;
    role: string;
    role_label: string;
    is_owner: boolean;
}

interface SentInvitationView {
    id: number;
    code: string;
    email: string;
    role: string;
    role_label: string;
}

interface TeamEditProps {
    team: {
        id: number;
        name: string;
        slug: string;
        is_personal: boolean;
    };
    permissions: {
        role: string;
        roleLabel: string;
        canUpdateTeam: boolean;
        canDeleteTeam: boolean;
        canManageMembers: boolean;
        canManageInvitations: boolean;
        canLeaveTeam: boolean;
    };
    members: TeamMemberView[];
    invitations: SentInvitationView[];
}

export default function TeamEdit({ team, permissions, members, invitations }: TeamEditProps) {
    const [inviteOpen, setInviteOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const nameForm = useForm({
        name: team.name,
    });

    const inviteForm = useForm({
        email: '',
        role: 'member',
    });

    const deleteForm = useForm({
        name: '',
    });

    const submitName = (e: FormEvent) => {
        e.preventDefault();
        nameForm.post(`/settings/teams/${team.slug}`);
    };

    const submitInvite = (e: FormEvent) => {
        e.preventDefault();
        inviteForm.post(`/settings/teams/${team.slug}/invitations`, {
            onSuccess: () => {
                inviteForm.reset();
                setInviteOpen(false);
            },
        });
    };

    const submitDelete = (e: FormEvent) => {
        e.preventDefault();
        deleteForm.post(`/settings/teams/${team.slug}/delete`);
    };

    const updateMemberRole = (userId: number, role: string) => {
        router.post(`/settings/teams/${team.slug}/members/${userId}`, { role });
    };

    const removeMember = (member: TeamMemberView) => {
        if (window.confirm(`Remove ${member.name} from "${team.name}"?`)) {
            router.delete(`/settings/teams/${team.slug}/members/${member.user_id}`);
        }
    };

    const cancelInvitation = (inv: SentInvitationView) => {
        router.delete(`/settings/teams/${team.slug}/invitations/${inv.id}`);
    };

    return (
        <>
            <Head title={`${team.name} · Team settings`} />

            <SettingsLayout
                heading={team.name}
                subheading={`Manage team details, members, and invitations (${permissions.roleLabel}).`}
            >
                {/* Team Name */}
                <form
                    onSubmit={submitName}
                    className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[var(--ink)]">Team details</h3>
                        {team.is_personal && (
                            <span className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--muted)]">
                                Personal team
                            </span>
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="team-name" className="font-mono text-xs uppercase text-[var(--muted)]">
                            Team name
                        </label>
                        <input
                            id="team-name"
                            type="text"
                            required
                            disabled={!permissions.canUpdateTeam}
                            value={nameForm.data.name}
                            onChange={(e) => nameForm.setData('name', e.target.value)}
                            className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none disabled:opacity-60"
                        />
                        {nameForm.errors.name && (
                            <span className="font-mono text-xs text-[var(--red)]">{nameForm.errors.name}</span>
                        )}
                    </div>

                    {permissions.canUpdateTeam && (
                        <div>
                            <button
                                type="submit"
                                disabled={nameForm.processing}
                                className="focus-ring-signature rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] disabled:opacity-50"
                            >
                                {nameForm.processing ? 'Saving...' : 'Save changes'}
                            </button>
                        </div>
                    )}
                </form>

                {/* Team Members */}
                <div className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                            <h3 className="text-sm font-semibold text-[var(--ink)]">Team members ({members.length})</h3>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                People with access to this workspace team.
                            </p>
                        </div>
                        {permissions.canManageInvitations && (
                            <button
                                type="button"
                                onClick={() => setInviteOpen(true)}
                                className="focus-ring-signature rounded-md bg-[var(--primary)] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)]"
                            >
                                + Invite member
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col gap-2.5">
                        {members.map((member) => (
                            <div
                                key={member.user_id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] font-mono text-xs font-semibold text-[var(--primary)]">
                                        {member.initials}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs font-semibold text-[var(--ink)]">{member.name}</span>
                                        <span className="font-mono text-[11px] text-[var(--muted)]">
                                            {member.email}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {permissions.canManageMembers && !member.is_owner ? (
                                        <>
                                            <select
                                                aria-label={`Role for ${member.name}`}
                                                value={member.role}
                                                onChange={(e) => updateMemberRole(member.user_id, e.target.value)}
                                                className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--ink)]"
                                            >
                                                <option value="admin">Admin</option>
                                                <option value="member">Member</option>
                                            </select>
                                            <button
                                                type="button"
                                                onClick={() => removeMember(member)}
                                                className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--red)] hover:border-[var(--red)]"
                                            >
                                                Remove
                                            </button>
                                        </>
                                    ) : (
                                        <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] uppercase text-[var(--muted)]">
                                            {member.role_label}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {invitations.length > 0 && (
                        <div className="flex flex-col gap-2.5 border-t border-[var(--border)] pt-4">
                            <span className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                                Pending invitations ({invitations.length})
                            </span>
                            {invitations.map((inv) => (
                                <div
                                    key={inv.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="font-mono text-xs text-[var(--ink)]">{inv.email}</span>
                                        <span className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--muted)]">
                                            {inv.role_label}
                                        </span>
                                    </div>
                                    {permissions.canManageInvitations && (
                                        <button
                                            type="button"
                                            onClick={() => cancelInvitation(inv)}
                                            className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--red)] hover:border-[var(--red)]"
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Leave or Delete Team */}
                {permissions.canLeaveTeam && (
                    <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h3 className="text-sm font-semibold text-[var(--ink)]">Leave team</h3>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Revoke your membership in this team workspace.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => router.post(`/settings/teams/${team.slug}/leave`)}
                            className="rounded-md border border-[var(--red)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--red)]"
                        >
                            Leave team
                        </button>
                    </div>
                )}

                {permissions.canDeleteTeam && (
                    <div className="flex flex-col gap-3 rounded-lg border border-[var(--red)]/50 bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h3 className="text-sm font-semibold text-[var(--ink)]">Delete team</h3>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Permanently delete this team, its memberships, and pending invitations.
                            </p>
                        </div>
                        <div>
                            <button
                                type="button"
                                onClick={() => setDeleteOpen(true)}
                                className="rounded-md border border-[var(--red)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--red)] hover:bg-[color-mix(in_oklch,var(--red)_14%,transparent)]"
                            >
                                Delete team
                            </button>
                        </div>
                    </div>
                )}
            </SettingsLayout>

            {/* Invite Member Modal */}
            {inviteOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-base font-semibold text-[var(--ink)]">Invite team member</h2>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Send an email invitation to join <strong>{team.name}</strong>.
                            </p>
                        </div>
                        <form onSubmit={submitInvite} className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="invite-email"
                                    className="font-mono text-xs uppercase text-[var(--muted)]"
                                >
                                    Email address
                                </label>
                                <input
                                    id="invite-email"
                                    type="email"
                                    required
                                    autoFocus
                                    value={inviteForm.data.email}
                                    onChange={(e) => inviteForm.setData('email', e.target.value)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                                />
                                {inviteForm.errors.email && (
                                    <span className="font-mono text-xs text-[var(--red)]">
                                        {inviteForm.errors.email}
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="invite-role"
                                    className="font-mono text-xs uppercase text-[var(--muted)]"
                                >
                                    Role
                                </label>
                                <select
                                    id="invite-role"
                                    value={inviteForm.data.role}
                                    onChange={(e) => inviteForm.setData('role', e.target.value)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                                >
                                    <option value="member">Member</option>
                                    <option value="admin">Admin</option>
                                </select>
                                {inviteForm.errors.role && (
                                    <span className="font-mono text-xs text-[var(--red)]">
                                        {inviteForm.errors.role}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setInviteOpen(false)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={inviteForm.processing}
                                    className="rounded-md bg-[var(--primary)] px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] disabled:opacity-50"
                                >
                                    {inviteForm.processing ? 'Sending...' : 'Send invitation'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Team Modal */}
            {deleteOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-base font-semibold text-[var(--ink)]">Delete team</h2>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Type <strong>{team.name}</strong> to confirm permanent deletion.
                            </p>
                        </div>
                        <form onSubmit={submitDelete} className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="confirm-team-name"
                                    className="font-mono text-xs uppercase text-[var(--muted)]"
                                >
                                    Confirm team name
                                </label>
                                <input
                                    id="confirm-team-name"
                                    type="text"
                                    required
                                    autoFocus
                                    value={deleteForm.data.name}
                                    onChange={(e) => deleteForm.setData('name', e.target.value)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--red)] focus:outline-none"
                                />
                                {deleteForm.errors.name && (
                                    <span className="font-mono text-xs text-[var(--red)]">
                                        {deleteForm.errors.name}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setDeleteOpen(false)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={deleteForm.processing}
                                    className="rounded-md bg-[var(--red)] px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-50"
                                >
                                    {deleteForm.processing ? 'Deleting...' : 'Delete team'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
