import { Head, router, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import {
    EnvelopeIcon,
    FLUX_DANGER_BTN_CLASS,
    FLUX_FILLED_BTN_CLASS,
    FLUX_INPUT_CLASS,
    FLUX_PRIMARY_BTN_CLASS,
    FluxModal,
    UserPlusIcon,
    XMarkIcon,
} from '../../components/FluxPrimitives';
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
    const [removeTarget, setRemoveTarget] = useState<TeamMemberView | null>(null);
    const [cancelTarget, setCancelTarget] = useState<SentInvitationView | null>(null);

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

    const confirmRemoveMember = () => {
        if (!removeTarget) {
            return;
        }
        const targetId = removeTarget.user_id;
        setRemoveTarget(null);
        router.delete(`/settings/teams/${team.slug}/members/${targetId}`);
    };

    const confirmCancelInvitation = () => {
        if (!cancelTarget) {
            return;
        }
        const invId = cancelTarget.id;
        setCancelTarget(null);
        router.delete(`/settings/teams/${team.slug}/invitations/${invId}`);
    };

    return (
        <>
            <Head title={`${team.name} - Teams`} />

            <SettingsLayout heading="Teams" subheading="Manage your team settings">
                <div className="my-6 w-full space-y-10">
                    {/* Team Name Section */}
                    {permissions.canUpdateTeam ? (
                        <form onSubmit={submitName} className="space-y-6">
                            <div className="grid gap-2">
                                <label htmlFor="team-name" className="text-sm font-medium text-[var(--ink)]">
                                    Team name
                                </label>
                                <input
                                    id="team-name"
                                    type="text"
                                    required
                                    value={nameForm.data.name}
                                    onChange={(e) => nameForm.setData('name', e.target.value)}
                                    className={FLUX_INPUT_CLASS}
                                />
                                {nameForm.errors.name && (
                                    <p className="text-sm text-[var(--red)]">{nameForm.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <button type="submit" disabled={nameForm.processing} className={FLUX_PRIMARY_BTN_CLASS}>
                                    {nameForm.processing ? 'Saving...' : 'Save'}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div>
                            <h3 className="text-base font-medium text-[var(--ink)]">{team.name}</h3>
                        </div>
                    )}

                    {/* Team Members Section */}
                    <section className="space-y-6">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <h3 className="text-lg font-medium text-[var(--ink)]">Team members</h3>
                                <p className="mt-1 text-sm text-[var(--muted)]">Manage who belongs to this team</p>
                            </div>
                            {permissions.canManageInvitations && (
                                <button
                                    type="button"
                                    onClick={() => setInviteOpen(true)}
                                    className={FLUX_PRIMARY_BTN_CLASS}
                                >
                                    <UserPlusIcon className="size-4" />
                                    <span>Invite member</span>
                                </button>
                            )}
                        </div>

                        <div className="space-y-2">
                            {members.map((member) => (
                                <div
                                    key={member.user_id}
                                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-white p-4 dark:bg-[var(--surface)]"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        {member.avatar_url ? (
                                            <img
                                                src={member.avatar_url}
                                                alt={member.name}
                                                className="size-8 shrink-0 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/[7%] text-xs font-medium text-[var(--ink)] dark:bg-white/10">
                                                {member.initials}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <div className="truncate text-sm font-medium text-[var(--ink)]">
                                                {member.name}
                                            </div>
                                            <div className="truncate text-sm text-[var(--muted)]">{member.email}</div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {permissions.canManageMembers && !member.is_owner ? (
                                            <>
                                                <select
                                                    aria-label={`Role for ${member.name}`}
                                                    value={member.role}
                                                    onChange={(e) => updateMemberRole(member.user_id, e.target.value)}
                                                    className="h-8 rounded-lg border border-[var(--border)] bg-transparent px-2.5 text-sm text-[var(--ink)]"
                                                >
                                                    <option value="admin">Admin</option>
                                                    <option value="member">Member</option>
                                                </select>
                                                <button
                                                    type="button"
                                                    title="Remove member"
                                                    aria-label={`Remove ${member.name}`}
                                                    onClick={() => setRemoveTarget(member)}
                                                    className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
                                                >
                                                    <XMarkIcon className="size-4" />
                                                </button>
                                            </>
                                        ) : (
                                            <span className="inline-flex items-center rounded-md bg-black/[6%] px-2.5 py-1 text-xs font-medium text-[var(--muted)] dark:bg-white/10">
                                                {member.role_label}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Pending Invitations Section */}
                    {invitations.length > 0 && (
                        <section className="space-y-6">
                            <div>
                                <h3 className="text-lg font-medium text-[var(--ink)]">Pending invitations</h3>
                                <p className="mt-1 text-sm text-[var(--muted)]">
                                    Invitations that have not been accepted yet
                                </p>
                            </div>

                            <div className="space-y-2">
                                {invitations.map((inv) => (
                                    <div
                                        key={inv.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-white p-4 dark:bg-[var(--surface)]"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/[6%] text-[var(--muted)] dark:bg-white/10">
                                                <EnvelopeIcon className="size-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="truncate text-sm font-medium text-[var(--ink)]">
                                                    {inv.email}
                                                </div>
                                                <div className="text-sm text-[var(--muted)]">{inv.role_label}</div>
                                            </div>
                                        </div>

                                        {permissions.canManageInvitations && (
                                            <button
                                                type="button"
                                                title="Cancel invitation"
                                                aria-label={`Cancel invitation for ${inv.email}`}
                                                onClick={() => setCancelTarget(inv)}
                                                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
                                            >
                                                <XMarkIcon className="size-4" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Delete Team Section */}
                    {permissions.canDeleteTeam && (
                        <section className="space-y-6">
                            <div>
                                <h3 className="text-lg font-medium text-[var(--ink)]">Delete team</h3>
                                <p className="mt-1 text-sm text-[var(--muted)]">Permanently delete your team</p>
                            </div>

                            <div className="space-y-4 rounded-lg border border-[var(--red)]/30 bg-[color-mix(in_oklch,var(--red)_10%,transparent)] p-4">
                                <div className="space-y-0.5 text-sm text-[var(--red)]">
                                    <p className="font-medium">Warning</p>
                                    <p className="opacity-90">Please proceed with caution, this cannot be undone.</p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setDeleteOpen(true)}
                                    className={FLUX_DANGER_BTN_CLASS}
                                >
                                    Delete team
                                </button>
                            </div>
                        </section>
                    )}
                </div>
            </SettingsLayout>

            {/* Invite Member Modal */}
            <FluxModal open={inviteOpen} onClose={() => setInviteOpen(false)} maxWidthClass="max-w-lg">
                <form onSubmit={submitInvite} className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">Invite a team member</h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            Send an invitation to join &ldquo;{team.name}&rdquo;.
                        </p>
                    </div>

                    <div className="grid gap-2">
                        <label htmlFor="invite-email" className="text-sm font-medium text-[var(--ink)]">
                            Email address
                        </label>
                        <input
                            id="invite-email"
                            type="email"
                            required
                            autoFocus
                            placeholder="email@example.com"
                            value={inviteForm.data.email}
                            onChange={(e) => inviteForm.setData('email', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {inviteForm.errors.email && (
                            <p className="text-sm text-[var(--red)]">{inviteForm.errors.email}</p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <label htmlFor="invite-role" className="text-sm font-medium text-[var(--ink)]">
                            Role
                        </label>
                        <select
                            id="invite-role"
                            value={inviteForm.data.role}
                            onChange={(e) => inviteForm.setData('role', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        >
                            <option value="member">Member</option>
                            <option value="admin">Admin</option>
                        </select>
                        {inviteForm.errors.role && (
                            <p className="text-sm text-[var(--red)]">{inviteForm.errors.role}</p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setInviteOpen(false)} className={FLUX_FILLED_BTN_CLASS}>
                            Cancel
                        </button>
                        <button type="submit" disabled={inviteForm.processing} className={FLUX_PRIMARY_BTN_CLASS}>
                            {inviteForm.processing ? 'Sending...' : 'Send invitation'}
                        </button>
                    </div>
                </form>
            </FluxModal>

            {/* Remove Member Modal */}
            <FluxModal open={Boolean(removeTarget)} onClose={() => setRemoveTarget(null)} maxWidthClass="max-w-md">
                <div className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">Remove team member</h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            Are you sure you would like to remove {removeTarget?.name} from this team?
                        </p>
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setRemoveTarget(null)} className={FLUX_FILLED_BTN_CLASS}>
                            Cancel
                        </button>
                        <button type="button" onClick={confirmRemoveMember} className={FLUX_DANGER_BTN_CLASS}>
                            Remove member
                        </button>
                    </div>
                </div>
            </FluxModal>

            {/* Cancel Invitation Modal */}
            <FluxModal open={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} maxWidthClass="max-w-md">
                <div className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">Cancel invitation</h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            Are you sure you want to cancel the invitation for {cancelTarget?.email}?
                        </p>
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setCancelTarget(null)} className={FLUX_FILLED_BTN_CLASS}>
                            Keep invitation
                        </button>
                        <button type="button" onClick={confirmCancelInvitation} className={FLUX_DANGER_BTN_CLASS}>
                            Cancel invitation
                        </button>
                    </div>
                </div>
            </FluxModal>

            {/* Delete Team Modal */}
            <FluxModal open={deleteOpen} onClose={() => setDeleteOpen(false)} maxWidthClass="max-w-lg">
                <form onSubmit={submitDelete} className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">Are you sure?</h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            This action cannot be undone. This will permanently delete the team &ldquo;{team.name}
                            &rdquo;.
                        </p>
                    </div>

                    <div className="grid gap-2">
                        <label htmlFor="confirm-team-name" className="text-sm font-medium text-[var(--ink)]">
                            Type &ldquo;{team.name}&rdquo; to confirm
                        </label>
                        <input
                            id="confirm-team-name"
                            type="text"
                            required
                            autoFocus
                            value={deleteForm.data.name}
                            onChange={(e) => deleteForm.setData('name', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {deleteForm.errors.name && (
                            <p className="text-sm text-[var(--red)]">{deleteForm.errors.name}</p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setDeleteOpen(false)} className={FLUX_FILLED_BTN_CLASS}>
                            Cancel
                        </button>
                        <button type="submit" disabled={deleteForm.processing} className={FLUX_DANGER_BTN_CLASS}>
                            {deleteForm.processing ? 'Deleting...' : 'Delete team'}
                        </button>
                    </div>
                </form>
            </FluxModal>
        </>
    );
}
