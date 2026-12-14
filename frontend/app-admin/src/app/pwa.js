/**
 * La parte "app" del panel (2026-12-13): instalarlo en la pantalla de inicio,
 * el contador en el ícono, la pantalla de cocina siempre encendida y el aviso
 * de "sin conexión". Todo es mejora progresiva: en un navegador que no lo
 * soporta, el panel funciona igual que antes.
 */
import { useEffect, useState } from 'react'

// El navegador avisa que la app se puede instalar UNA vez y muy temprano (a
// veces antes de que React monte), así que el aviso se guarda a nivel de
// módulo y los componentes se suscriben.
let avisoInstalacion = null
const suscriptores = new Set()
const avisar = () => suscriptores.forEach((f) => f())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    avisoInstalacion = e
    avisar()
  })
  window.addEventListener('appinstalled', () => {
    avisoInstalacion = null
    avisar()
  })
}

/** Registra el service worker solo en producción (en desarrollo cachearía el código que se edita). */
export function registrarServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Sin service worker el panel funciona igual; solo no abre sin red.
    })
  })
}

export function estaInstalada() {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
}

export function esIPhone() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  // iPadOS se presenta como Mac, pero con pantalla táctil.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

/**
 * Estado de la instalación para el botón "Instalar app":
 * - modo 'instalada': ya corre como app, no se muestra nada.
 * - modo 'aviso': Android, Chrome o Edge pueden instalar con un toque.
 * - modo 'iphone': Safari no tiene botón; hay que explicar Compartir → Agregar a inicio.
 * - modo null: este navegador no ofrece instalar.
 */
export function useInstalacion() {
  const [, refrescar] = useState(0)
  useEffect(() => {
    const f = () => refrescar((n) => n + 1)
    suscriptores.add(f)
    return () => suscriptores.delete(f)
  }, [])

  let modo = null
  if (estaInstalada()) modo = 'instalada'
  else if (avisoInstalacion) modo = 'aviso'
  else if (esIPhone()) modo = 'iphone'

  async function instalar() {
    if (!avisoInstalacion) return false
    const aviso = avisoInstalacion
    aviso.prompt()
    const { outcome } = await aviso.userChoice
    if (outcome === 'accepted') {
      avisoInstalacion = null
      avisar()
    }
    return outcome === 'accepted'
  }

  return { modo, instalar }
}

// Contador en el ícono de la app (mesas por confirmar + mesas que llaman).
// Cada fuente reporta su propia cuenta y el ícono muestra la suma.
const contadores = new Map()

export function actualizarContador(fuente, cantidad) {
  contadores.set(fuente, cantidad)
  const total = [...contadores.values()].reduce((a, b) => a + b, 0)
  if (typeof navigator === 'undefined' || !('setAppBadge' in navigator)) return
  const promesa = total > 0 ? navigator.setAppBadge(total) : navigator.clearAppBadge()
  promesa?.catch?.(() => {})
}

/**
 * Mantiene la pantalla encendida mientras `activo` (la tablet de la cocina no
 * debe apagarse en pleno servicio). El sistema suelta el bloqueo cuando la
 * pestaña se oculta, así que se vuelve a pedir al volver.
 */
export function useMantenerPantalla(activo) {
  useEffect(() => {
    if (!activo || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return undefined
    let bloqueo = null
    let vivo = true
    const pedir = () => {
      if (!vivo || document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((b) => {
          bloqueo = b
        })
        .catch(() => {})
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      vivo = false
      document.removeEventListener('visibilitychange', pedir)
      bloqueo?.release().catch(() => {})
    }
  }, [activo])
}

/** true mientras el dispositivo tiene conexión. */
export function useEnLinea() {
  const [enLinea, setEnLinea] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  useEffect(() => {
    const si = () => setEnLinea(true)
    const no = () => setEnLinea(false)
    window.addEventListener('online', si)
    window.addEventListener('offline', no)
    return () => {
      window.removeEventListener('online', si)
      window.removeEventListener('offline', no)
    }
  }, [])
  return enLinea
}
