/* Materialis PWA Service Worker (v1) */
var CACHE_NAME = 'materialis-v1';
var PRECACHE_URLS = [
  "/",
  "/css/style.css",
  "/css/color.css",
  "/css/sober-adapter.css",
  "/js/sober-adapter.js",
  "/js/page-transition.js",
  "/js/widgets/appbar.js"
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) {
            // 逐个添加,单个失败不影响整体安装
            return Promise.all(PRECACHE_URLS.map(function (url) {
                return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
            }));
        }).then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (key) {
                if (key !== CACHE_NAME) return caches.delete(key);
            }));
        }).then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (event) {
    var request = event.request;
    if (request.method !== 'GET') return;

    var url = new URL(request.url);
    // 只处理同源请求
    if (url.origin !== self.location.origin) return;

    // 导航请求:网络优先,失败回退缓存
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).then(function (response) {
                var copy = response.clone();
                caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
                return response;
            }).catch(function () {
                return caches.match(request).then(function (cached) {
                    return cached || caches.match('/');
                });
            })
        );
        return;
    }

    // 静态资源:缓存优先
    event.respondWith(
        caches.match(request).then(function (cached) {
            if (cached) return cached;
            return fetch(request).then(function (response) {
                if (!response || response.status !== 200 || response.type === 'opaque') return response;
                var copy = response.clone();
                caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
                return response;
            });
        })
    );
});
