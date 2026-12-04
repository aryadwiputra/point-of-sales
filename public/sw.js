/**
 * Dikasir service worker.
 *
 * Aturan penting:
 * - Hanya menangani request GET. POST/PATCH/PUT/DELETE tidak pernah diintersepsi
 *   supaya aksi transaksi (add to cart, checkout) tidak pernah "ditelan" SW.
 * - Navigasi/HTML: network-first, cache hanya dipakai saat benar-benar offline.
 * - Aset build (nama file ber-hash): cache-first, aman karena hash berubah tiap deploy.
 * - Nama cache diturunkan dari hash build, jadi deploy baru otomatis membuang cache lama.
 */

const ASSET_CACHE_PREFIX = 'pos-assets-';
const FALLBACK_CACHE = 'pos-fallback';
const MASTER_API_PATTERNS = ['/products', '/customers', '/pricing', '/categories', '/warehouses'];

let assetCacheName = ASSET_CACHE_PREFIX + 'boot';

async function resolveCacheName() {
    try {
        const response = await fetch('/build/manifest.json', { cache: 'no-store' });
        if (!response.ok) throw new Error('manifest ' + response.status);
        const manifest = await response.json();
        const entry = manifest['resources/js/app.jsx'];
        const file = entry && entry.file ? entry.file : '';
        const hash = file.split('.').slice(-2, -1)[0] || 'boot';
        return ASSET_CACHE_PREFIX + hash;
    } catch (_error) {
        return ASSET_CACHE_PREFIX + 'boot';
    }
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        resolveCacheName().then((name) => {
            assetCacheName = name;
            return self.skipWaiting();
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const keep = new Set([assetCacheName, FALLBACK_CACHE]);
            const keys = await caches.keys();
            await Promise.all(
                keys.filter((key) => !keep.has(key)).map((key) => caches.delete(key))
            );
            await self.clients.claim();
        })()
    );
});

function isAssetRequest(url) {
    return (
        url.pathname.startsWith('/build/') ||
        url.pathname.startsWith('/images/') ||
        url.pathname.startsWith('/storage/')
    );
}

function isMasterApi(url) {
    return MASTER_API_PATTERNS.some((pattern) => url.pathname.includes(pattern));
}

self.addEventListener('fetch', (event) => {
    const request = event.request;

    // Jangan pernah menyentuh request non-GET (POST checkout, add to cart, dsb).
    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) {
        return;
    }

    // Navigasi/HTML: network-first, fallback ke cache saat offline.
    if (request.mode === 'navigate') {
        event.respondWith(
            (async () => {
                try {
                    const response = await fetch(request);
                    const cache = await caches.open(FALLBACK_CACHE);
                    cache.put(request, response.clone());
                    return response;
                } catch (_error) {
                    const cached = await caches.match(request);
                    if (cached) return cached;
                    return new Response(
                        '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">' +
                            '<meta name="viewport" content="width=device-width,initial-scale=1">' +
                            '<title>Offline</title></head><body style="font-family:sans-serif;padding:24px">' +
                            '<h1>Koneksi terputus</h1><p>Muat ulang halaman ini setelah internet kembali.</p>' +
                            '</body></html>',
                        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
                    );
                }
            })()
        );
        return;
    }

    // Aset build ber-hash: cache-first.
    if (isAssetRequest(url)) {
        event.respondWith(
            caches.match(request).then((cached) => {
                if (cached) return cached;
                return fetch(request).then((response) => {
                    if (response && response.status === 200) {
                        const copy = response.clone();
                        caches.open(assetCacheName).then((cache) => cache.put(request, copy));
                    }
                    return response;
                });
            })
        );
        return;
    }

    // Master data API: network-first (jangan sajikan data master basi).
    if (isMasterApi(url)) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response && response.status === 200) {
                        const copy = response.clone();
                        caches.open(FALLBACK_CACHE).then((cache) => cache.put(request, copy));
                    }
                    return response;
                })
                .catch(() => caches.match(request).then((cached) => cached || Response.error()))
        );
        return;
    }

    // Sisanya: langsung ke jaringan, tanpa intervensi.
});
