import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';

import AdminLayout from './layouts/AdminLayout';
import GuestLayout from './layouts/GuestLayout';
import UserAppLayout from './layouts/UserAppLayout';

void createInertiaApp({
    serverHead: true,
    layout: (name) => {
        if (name === 'Error' || name.startsWith('admin/auth/') || name.startsWith('auth/')) {
            return undefined;
        }
        if (name.startsWith('admin/')) {
            return AdminLayout;
        }
        if (name.startsWith('user/') || name.startsWith('settings/')) {
            return UserAppLayout;
        }
        return GuestLayout;
    },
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
