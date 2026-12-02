import { Head, Link, router } from '@inertiajs/react';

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
    return (
        <svg aria-hidden="true" className="absolute inset-0 size-full stroke-[var(--ink)]/15" fill="none">
            <defs>
                <pattern id="bench-grid-pattern" x="0" y="0" width="12" height="12" patternUnits="userSpaceOnUse">
                    <path d="M-3 15 15 -3M-3 3 3 -3M9 15 15 9" strokeWidth="1" />
                </pattern>
            </defs>
            <rect stroke="none" fill="url(#bench-grid-pattern)" width="100%" height="100%" />
        </svg>
    );
}

export default function Dashboard({ team, pendingInvitations }: DashboardProps) {
    const acceptInvitation = (code: string) => {
        router.visit(`/invitations/${encodeURIComponent(code)}/accept`);
    };

    const declineInvitation = (code: string) => {
        router.post(`/invitations/${encodeURIComponent(code)}/decline`);
    };

    return (
        <>
            <Head title={`${team.name} · Dashboard`} />

            <div className="flex flex-1 flex-col gap-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
                    <div className="flex items-center gap-3">
                        <h1 className="text-xl font-bold tracking-tight text-[var(--ink)]">{team.name}</h1>
                        {team.is_personal && (
                            <span className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--muted)]">
                                Personal
                            </span>
                        )}
                        <span className="rounded border border-[var(--primary)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--primary)]">
                            {team.role_label}
                        </span>
                    </div>
                    <Link
                        href={`/settings/teams/${team.slug}`}
                        className="focus-ring-signature rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] transition-colors hover:border-[var(--primary)]"
                    >
                        Team settings →
                    </Link>
                </div>

                <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <PlaceholderPattern />
                    </div>
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <PlaceholderPattern />
                    </div>
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <PlaceholderPattern />
                    </div>
                </div>

                <div className="relative min-h-[280px] flex-1 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                    <PlaceholderPattern />
                </div>
            </div>

            {/* Pending Team Invitations Modal */}
            {pendingInvitations.length > 0 && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="flex w-full max-w-lg flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-base font-semibold text-[var(--ink)]">Pending team invitations</h2>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                You have been invited to join the following workspace teams.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3">
                            {pendingInvitations.map((inv) => (
                                <div
                                    key={inv.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3.5"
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
                                            onClick={() => declineInvitation(inv.code)}
                                            className="rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-xs text-[var(--red)] hover:border-[var(--red)]"
                                        >
                                            Decline
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => acceptInvitation(inv.code)}
                                            className="rounded bg-[var(--primary)] px-3 py-1 font-mono text-xs font-semibold text-[var(--primary-ink)] hover:opacity-90"
                                        >
                                            Accept
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
