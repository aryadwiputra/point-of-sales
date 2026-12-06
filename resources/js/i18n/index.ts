import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import id from './locales/id.json';
import en from './locales/en.json';
import landingId from './locales/landing-id.json';
import landingEn from './locales/landing-en.json';

const resources = {
    id: { translation: id, landing: landingId },
    en: { translation: en, landing: landingEn },
};

const documentLocale =
    typeof document !== 'undefined'
        ? (document.documentElement.lang || 'id').split('-')[0]
        : 'id';

const initialLocale = ['id', 'en'].includes(documentLocale) ? documentLocale : 'id';

i18n
    .use(initReactI18next)
    .init({
        resources,
        lng: initialLocale,
        fallbackLng: 'id',
        supportedLngs: ['id', 'en'],
        ns: ['translation', 'landing'],
        defaultNS: 'translation',
        interpolation: {
            escapeValue: false,
        },
    });

export default i18n;

export const languages = [
    { code: 'id', name: 'Indonesia', nativeName: 'Indonesia' },
    { code: 'en', name: 'English', nativeName: 'English' },
];
