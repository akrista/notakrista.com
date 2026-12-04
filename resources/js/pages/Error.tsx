import { Head, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

type ErrorLocale = 'en' | 'es';

interface ErrorCopy {
    title: string;
    message: string;
    svg: string;
}

const GENERIC_SERVER_MESSAGES = new Set([
    '',
    'Unauthorized',
    'Unauthorized.',
    'Forbidden',
    'Forbidden.',
    'Not Found',
    'Page Not Found',
    'Page Expired',
    'Too Many Requests',
    'Internal Server Error',
    'Server Error',
    'Service Unavailable',
]);

function resolveErrorCopy(status: number, rawMessage: string, locale: ErrorLocale): ErrorCopy {
    const trimmed = (rawMessage ?? '').trim();
    const hasCustomMessage = trimmed.length > 0 && !GENERIC_SERVER_MESSAGES.has(trimmed);

    switch (status) {
        case 401:
            return {
                title: locale === 'es' ? 'No autorizado' : 'Unauthorized',
                message:
                    locale === 'es'
                        ? 'Lo sentimos, no está autorizado para acceder a esta página.'
                        : 'Sorry, you are not authorized to access this page.',
                svg: '/svg/403.svg',
            };
        case 403:
            return {
                title: locale === 'es' ? 'Prohibido' : 'Forbidden',
                message: hasCustomMessage
                    ? trimmed
                    : locale === 'es'
                      ? 'Lo sentimos, tiene prohibido el acceso a esta página.'
                      : 'Sorry, you are forbidden from accessing this page.',
                svg: '/svg/403.svg',
            };
        case 404:
            return {
                title: locale === 'es' ? 'Página no encontrada' : 'Page Not Found',
                message:
                    locale === 'es'
                        ? 'Lo sentimos, la página que busca no pudo ser encontrada.'
                        : 'Sorry, the page you are looking for could not be found.',
                svg: '/svg/404.svg',
            };
        case 419:
            return {
                title: locale === 'es' ? 'Página expirada' : 'Page Expired',
                message:
                    locale === 'es'
                        ? 'Lo sentimos, su sesión ha expirado. Por favor, recargue y vuelva a intentarlo.'
                        : 'Sorry, your session has expired. Please refresh and try again.',
                svg: '/svg/403.svg',
            };
        case 429:
            return {
                title: locale === 'es' ? 'Demasiadas solicitudes' : 'Too Many Requests',
                message:
                    locale === 'es'
                        ? 'Lo sentimos, está realizando demasiadas solicitudes a nuestros servidores.'
                        : 'Sorry, you are making too many requests to our servers.',
                svg: '/svg/403.svg',
            };
        case 503:
            return {
                title: locale === 'es' ? 'Servicio no disponible' : 'Service Unavailable',
                message: hasCustomMessage
                    ? trimmed
                    : locale === 'es'
                      ? 'Servicio no disponible'
                      : 'Service Unavailable',
                svg: '/svg/503.svg',
            };
        default:
            if (status >= 500) {
                return {
                    title: locale === 'es' ? 'Error del servidor' : 'Server Error',
                    message:
                        locale === 'es'
                            ? 'Vaya, algo salió mal en nuestros servidores.'
                            : 'Whoops, something went wrong on our servers.',
                    svg: '/svg/500.svg',
                };
            }
            return {
                title: `${status}`,
                message:
                    trimmed ||
                    (locale === 'es'
                        ? 'Lo sentimos, no pudimos procesar su solicitud.'
                        : 'Sorry, we could not process your request.'),
                svg: '/svg/404.svg',
            };
    }
}

export default function Error({ error }: Props) {
    const [locale, setLocale] = useState<ErrorLocale>('en');

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }
        const stored = window.localStorage.getItem('language');
        if (stored === 'en' || stored === 'es') {
            setLocale(stored);
        } else if (window.navigator.language?.toLowerCase().startsWith('es')) {
            setLocale('es');
        }
    }, []);

    const copy = resolveErrorCopy(error.status, error.message, locale);
    const goHomeLabel = locale === 'es' ? 'Ir al Inicio' : 'Go Home';

    return (
        <>
            <Head title={copy.title}>
                <link rel="stylesheet" href="https://fonts.bunny.net/css?family=nunito:300,400,700,900" />
            </Head>

            <div
                className="min-h-screen antialiased md:flex"
                style={{ fontFamily: 'Nunito, var(--font-sans), sans-serif' }}
            >
                <div className="flex w-full items-center justify-center bg-white md:w-1/2">
                    <div className="m-8 max-w-[30rem]">
                        <div className="text-[3rem] leading-[1.15] font-black text-[#22292f] md:text-[9rem]">
                            {error.status}
                        </div>

                        <div className="my-3 h-1 w-16 bg-[#a779e9] md:my-6" />

                        <p className="mb-8 text-2xl leading-normal font-light text-[#606f7b] md:text-3xl">
                            {copy.message}
                        </p>

                        <Link
                            href="/"
                            className="inline-block rounded-lg border-2 border-[#dae1e7] bg-transparent px-6 py-3 font-bold tracking-[0.05em] text-[#3d4852] uppercase transition-colors hover:border-[#b8c2cc]"
                        >
                            {goHomeLabel}
                        </Link>
                    </div>
                </div>

                <div className="relative w-full pb-[100%] md:flex md:min-h-screen md:w-1/2 md:pb-0">
                    <div
                        style={{ backgroundImage: `url(${copy.svg})` }}
                        className="absolute inset-0 bg-cover bg-no-repeat md:bg-left lg:bg-center"
                    />
                </div>
            </div>
        </>
    );
}
