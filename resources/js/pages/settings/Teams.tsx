import { Head, Link, router, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import {
    EyeIcon,
    FLUX_DANGER_BTN_CLASS,
    FLUX_FILLED_BTN_CLASS,
    FLUX_INPUT_CLASS,
    FLUX_PRIMARY_BTN_CLASS,
    FluxModal,
    LogoutIcon,
    PencilIcon,
    PlusIcon,
} from '../../components/FluxPrimitives';
import SettingsLayout from '../../layouts/SettingsLayout';
import { type UserTeamSummary } from '../../layouts/UserAppLayout';

interface TeamsProps {
    teams: UserTeamSummary[];
}

export default function Teams({ teams }: TeamsProps) {
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [leaveTarget, setLeaveTarget] = useState<UserTeamSummary | null>(null);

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

    const confirmLeave = () => {
        if (!leaveTarget) {
            return;
        }
        const slug = leaveTarget.slug;
        setLeaveTarget(null);
        router.post(`/settings/teams/${slug}/leave`);
    };

    return (
        <>
            <Head title="Teams" />

            <SettingsLayout heading="Teams" subheading="Manage your teams and team memberships">
                <div className="my-6 w-full space-y-6">
                    <div className="flex items-center justify-end">
                        <button
                            type="button"
                            onClick={() => setCreateModalOpen(true)}
                            className={FLUX_PRIMARY_BTN_CLASS}
                        >
                            <PlusIcon className="size-4" />
                            <span>New team</span>
                        </button>
                    </div>

                    <div className="space-y-2">
                        {teams.map((team) => (
                            <div
                                key={team.id}
                                className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-white p-4 dark:bg-[var(--surface)]"
                            >
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-[var(--ink)]">{team.name}</span>
                                        {team.is_personal && (
                                            <span className="inline-flex items-center rounded-md bg-black/[6%] px-2 py-0.5 text-xs font-medium text-[var(--muted)] dark:bg-white/10">
                                                Personal
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-sm text-[var(--muted)]">{team.role_label}</div>
                                </div>

                                <div className="flex items-center gap-1">
                                    {team.can_leave && (
                                        <button
                                            type="button"
                                            title="Leave team"
                                            aria-label={`Leave ${team.name}`}
                                            onClick={() => setLeaveTarget(team)}
                                            className="rounded-lg p-2 text-[var(--muted)] transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
                                        >
                                            <LogoutIcon className="size-4" />
                                        </button>
                                    )}

                                    <Link
                                        href={`/settings/teams/${team.slug}`}
                                        title={team.can_update ? 'Edit team' : 'View team'}
                                        aria-label={team.can_update ? `Edit ${team.name}` : `View ${team.name}`}
                                        className="rounded-lg p-2 text-[var(--muted)] transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
                                    >
                                        {team.can_update ? (
                                            <PencilIcon className="size-4" />
                                        ) : (
                                            <EyeIcon className="size-4" />
                                        )}
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </SettingsLayout>

            {/* Create Team Modal */}
            <FluxModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} maxWidthClass="max-w-lg">
                <form onSubmit={submitCreate} className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">Create a new team</h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">Give your team a name to get started.</p>
                    </div>

                    <div className="grid gap-2">
                        <label htmlFor="new-team-name" className="text-sm font-medium text-[var(--ink)]">
                            Team name
                        </label>
                        <input
                            id="new-team-name"
                            type="text"
                            required
                            autoFocus
                            value={createForm.data.name}
                            onChange={(e) => createForm.setData('name', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {createForm.errors.name && (
                            <p className="text-sm text-[var(--red)]">{createForm.errors.name}</p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setCreateModalOpen(false)}
                            className={FLUX_FILLED_BTN_CLASS}
                        >
                            Cancel
                        </button>
                        <button type="submit" disabled={createForm.processing} className={FLUX_PRIMARY_BTN_CLASS}>
                            Create team
                        </button>
                    </div>
                </form>
            </FluxModal>

            {/* Leave Team Confirmation Modal */}
            <FluxModal open={Boolean(leaveTarget)} onClose={() => setLeaveTarget(null)} maxWidthClass="max-w-md">
                <div className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">Leave team</h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            Are you sure you would like to leave the &ldquo;{leaveTarget?.name}&rdquo; team?
                        </p>
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setLeaveTarget(null)} className={FLUX_FILLED_BTN_CLASS}>
                            Cancel
                        </button>
                        <button type="button" onClick={confirmLeave} className={FLUX_DANGER_BTN_CLASS}>
                            Leave team
                        </button>
                    </div>
                </div>
            </FluxModal>
        </>
    );
}
