import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';

import GuestLayout from './layouts/GuestLayout';

void createInertiaApp({
    serverHead: true,
    layout: (name) => (name === 'Error' ? undefined : GuestLayout),
    progress: {
        color: 'oklch(0.700 0.180 50)',
    },
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
