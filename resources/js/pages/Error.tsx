import { Head } from '@inertiajs/react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <>
            <Head title={`${error.status} | notakrista`} />
            <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 text-[var(--ink)]">
                <main className="card-bench border border-[var(--border)] flex items-center gap-4">
                    <span className="border-r border-[var(--border)] pr-4 font-mono text-lg font-semibold text-[var(--primary)]">
                        {error.status}
                    </span>
                    <p className="text-sm text-[var(--muted)]">{error.message}</p>
                </main>
            </div>
        </>
    );
}
