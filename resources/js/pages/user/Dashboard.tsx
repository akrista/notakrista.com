import { Head, router } from '@inertiajs/react';
import { useId, useState } from 'react';

import { FLUX_FILLED_BTN_CLASS, FLUX_PRIMARY_BTN_CLASS, FluxModal } from '../../components/FluxPrimitives';

export interface PendingInvitationItem {
    id: number;
    code: string;
    team_id: number;
    team_name: string;
    inviter_name: string;
    role: string;
    role_label: string;
}

interface DashboardProps {
    team: {
        id: number;
        name: string;
        slug: string;
        is_personal: boolean;
        role: string;
        role_label: string;
    };
    pendingInvitations: PendingInvitationItem[];
}

function PlaceholderPattern() {
    const patternId = useId();

    return (
        <svg className="absolute inset-0 size-full stroke-[var(--ink)]/20" fill="none">
            <defs>
                <pattern id={patternId} x="0" y="0" width="8" height="8" patternUnits="userSpaceOnUse">
                    <path d="M-1 5L5 -1M3 9L8.5 3.5" strokeWidth="0.5" />
                </pattern>
            </defs>
            <rect stroke="none" fill={`url(#${patternId})`} width="100%" height="100%" />
        </svg>
    );
}

export default function Dashboard({ pendingInvitations }: DashboardProps) {
    const [dismissed, setDismissed] = useState(false);

    const acceptInvitation = (code: string) => {
        router.visit(`/invitations/${encodeURIComponent(code)}/accept`);
    };

    const declineInvitation = (code: string) => {
        router.post(`/invitations/${encodeURIComponent(code)}/decline`);
    };

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex h-full w-full flex-1 flex-col gap-4 rounded-lg">
                <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-[var(--border)]">
                        <PlaceholderPattern />
                    </div>
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-[var(--border)]">
                        <PlaceholderPattern />
                    </div>
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-[var(--border)]">
                        <PlaceholderPattern />
                    </div>
                </div>
                <div className="relative h-full min-h-[320px] flex-1 overflow-hidden rounded-lg border border-[var(--border)]">
                    <PlaceholderPattern />
                </div>
            </div>

            <FluxModal
                open={!dismissed && pendingInvitations.length > 0}
                onClose={() => setDismissed(true)}
                maxWidthClass="max-w-lg"
            >
                <div className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">Pending team invitations</h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            Accept or decline the teams you have been invited to join.
                        </p>
                    </div>

                    <div className="space-y-4">
                        {pendingInvitations.map((inv) => (
                            <div
                                key={inv.id}
                                className="rounded-lg border border-[var(--border)] bg-white p-4 dark:bg-white/[5%]"
                            >
                                <div className="font-medium text-[var(--ink)]">{inv.team_name}</div>
                                <div className="mt-0.5 text-sm text-[var(--muted)]">
                                    {inv.inviter_name} invited you to join this team.
                                </div>
                                <div className="mt-4 flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => declineInvitation(inv.code)}
                                        className={FLUX_FILLED_BTN_CLASS}
                                    >
                                        Decline
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => acceptInvitation(inv.code)}
                                        className={FLUX_PRIMARY_BTN_CLASS}
                                    >
                                        Accept
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </FluxModal>
        </>
    );
}
