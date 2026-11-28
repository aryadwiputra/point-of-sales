import axios from 'axios';

export function buildUrl(base, path) {
    const normalizedBase = String(base ?? '').replace(/\/+$/, '');
    const normalizedPath = String(path ?? '').replace(/^\/+/, '');

    return `${normalizedBase}/${normalizedPath}`;
}

function normalizeError(error) {
    const response = error?.response;
    const normalized = new Error(
        response?.data?.message || error?.message || 'Terjadi kesalahan pada server',
    );

    normalized.status = response?.status;
    normalized.errors = response?.data?.errors ?? {};
    normalized.data = response?.data;

    return normalized;
}

export const http = axios.create({
    headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    },
});

http.interceptors.response.use(
    (response) => response,
    (error) => Promise.reject(normalizeError(error)),
);

export const get = (url, config) => http.get(url, config);
export const post = (url, data, config) => http.post(url, data, config);
export const put = (url, data, config) => http.put(url, data, config);
export const patch = (url, data, config) => http.patch(url, data, config);
export const del = (url, config) => http.delete(url, config);