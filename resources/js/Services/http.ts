import axios from 'axios';
import type { AxiosRequestConfig } from 'axios';

export function buildUrl(base, path) {
    const normalizedBase = String(base ?? '').replace(/\/+$/, '');
    const normalizedPath = String(path ?? '').replace(/^\/+/, '');

    return `${normalizedBase}/${normalizedPath}`;
}

type NormalizedError = Error & {
    status?: number;
    errors?: Record<string, string>;
    data?: Record<string, unknown>;
};

function normalizeError(error: { response?: { status?: number; data?: { message?: string; errors?: Record<string, string>; data?: Record<string, unknown> } }; message?: string }): NormalizedError {
    const response = error?.response;
    const normalized = new Error(
        response?.data?.message || error?.message || 'Terjadi kesalahan pada server',
    ) as NormalizedError;

    normalized.status = response?.status;
    normalized.errors = response?.data?.errors ?? {};
    normalized.data = response?.data?.data;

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

export const get = (url: string, config?: AxiosRequestConfig) => http.get(url, config);
export const post = (url: string, data?: unknown, config?: AxiosRequestConfig) => http.post(url, data, config);
export const put = (url: string, data?: unknown, config?: AxiosRequestConfig) => http.put(url, data, config);
export const patch = (url: string, data?: unknown, config?: AxiosRequestConfig) => http.patch(url, data, config);
export const del = (url: string, config?: AxiosRequestConfig) => http.delete(url, config);