import { http } from './http';

export function pricingPreview(payload) {
    return http.post(route('transactions.pricing-preview'), payload);
}

export function syncOfflineTransactions(transactions) {
    return http.post(
        '/api/v1/pos/transactions/sync',
        { transactions },
        { headers: { Accept: 'application/json' } },
    );
}

/** Resolve one offline conflict: keep the server copy or override quantities. */
export function resolveOfflineTransaction(uuid, payload) {
    return http.post(
        `/api/v1/pos/transactions/${uuid}/resolve`,
        payload,
        { headers: { Accept: 'application/json' } },
    );
}