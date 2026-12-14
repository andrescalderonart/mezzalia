import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { actualizarContador, esIPhone, useInstalacion } from './pwa.js'

afterEach(() => {
  delete navigator.setAppBadge
  delete navigator.clearAppBadge
})

describe('contador en el ícono de la app', () => {
  it('suma las fuentes y lo borra cuando no queda nada', () => {
    navigator.setAppBadge = vi.fn(() => Promise.resolve())
    navigator.clearAppBadge = vi.fn(() => Promise.resolve())
    actualizarContador('por-confirmar', 2)
    actualizarContador('llamados', 1)
    expect(navigator.setAppBadge).toHaveBeenLastCalledWith(3)
    actualizarContador('por-confirmar', 0)
    actualizarContador('llamados', 0)
    expect(navigator.clearAppBadge).toHaveBeenCalled()
  })

  it('no falla en navegadores sin contador', () => {
    expect(() => actualizarContador('llamados', 4)).not.toThrow()
  })
})

describe('instalación', () => {
  it('ofrece instalar con un toque cuando el navegador lo permite', async () => {
    const aviso = new Event('beforeinstallprompt')
    aviso.prompt = vi.fn()
    aviso.userChoice = Promise.resolve({ outcome: 'accepted' })
    const { result } = renderHook(() => useInstalacion())
    expect(result.current.modo).toBe(null)

    act(() => {
      window.dispatchEvent(aviso)
    })
    expect(result.current.modo).toBe('aviso')

    let aceptada
    await act(async () => {
      aceptada = await result.current.instalar()
    })
    expect(aviso.prompt).toHaveBeenCalled()
    expect(aceptada).toBe(true)
    expect(result.current.modo).toBe(null)
  })

  it('reconoce el iPhone, que se instala desde Compartir', () => {
    const ua = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')
    expect(esIPhone()).toBe(true)
    ua.mockReturnValue('Mozilla/5.0 (Linux; Android 14)')
    expect(esIPhone()).toBe(false)
  })
})
