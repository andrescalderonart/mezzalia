/*
 * Service worker del panel (app instalable, 2026-12-13).
 *
 * Regla de oro: NUNCA se guarda en caché nada de /api ni de /uploads. Un
 * pedido, un llamado de mesa o una cuenta siempre vienen del servidor: un
 * mesero no puede ver un pedido viejo como si fuera nuevo. Lo único que se
 * guarda es la "cáscara" de la app (HTML, JS, CSS e íconos) para que abra
 * rápido y muestre un aviso claro si se cae el internet.
 *
 * - Páginas (navegación): red primero; sin red, la última copia de la app.
 * - /assets/* (archivos con hash, no cambian): caché primero.
 * - Lo demás del mismo origen (íconos, manifiesto): red primero.
 */
const VERSION = 'mezzalia-panel-v1'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

function esPrivado(url) {
  return url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/') || url.pathname.startsWith('/actuator')
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || esPrivado(url)) return // directo a la red, sin tocar

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((respuesta) => {
          const copia = respuesta.clone()
          caches.open(VERSION).then((c) => c.put('/index.html', copia))
          return respuesta
        })
        .catch(() => caches.match('/index.html')),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (guardada) =>
          guardada ||
          fetch(request).then((respuesta) => {
            if (respuesta.ok) {
              const copia = respuesta.clone()
              caches.open(VERSION).then((c) => c.put(request, copia))
            }
            return respuesta
          }),
      ),
    )
    return
  }

  event.respondWith(
    fetch(request)
      .then((respuesta) => {
        if (respuesta.ok) {
          const copia = respuesta.clone()
          caches.open(VERSION).then((c) => c.put(request, copia))
        }
        return respuesta
      })
      .catch(() => caches.match(request)),
  )
})
