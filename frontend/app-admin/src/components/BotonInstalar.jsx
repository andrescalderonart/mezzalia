import { useState } from 'react'
import { useInstalacion } from '../app/pwa.js'
import { IconoCerrar, IconoDescargar } from './iconos.jsx'

/**
 * "Instalar app": en Android, Chrome o Edge abre el instalador del sistema;
 * en iPhone (Safari no tiene botón) explica los dos toques. No se muestra si
 * ya está instalada o si el navegador no ofrece instalar.
 */
export default function BotonInstalar({ className = '' }) {
  const { modo, instalar } = useInstalacion()
  const [ayudaIPhone, setAyudaIPhone] = useState(false)

  if (modo !== 'aviso' && modo !== 'iphone') return null

  return (
    <>
      <button
        type="button"
        onClick={() => (modo === 'aviso' ? instalar() : setAyudaIPhone(true))}
        className={`inline-flex items-center gap-2 rounded-lg h-9 px-3 text-sm font-medium bg-carbon-800 text-crema hover:bg-carbon-700 transition-colors ${className}`}
      >
        <IconoDescargar className="w-4 h-4" />
        Instalar app
      </button>

      {ayudaIPhone && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label="Instalar en iPhone">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAyudaIPhone(false)} aria-hidden="true" />
          <div
            className="relative w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-carbon-900 p-6 animate-fadeInUp"
            style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-crema">Instalar en iPhone</h2>
              <button
                type="button"
                onClick={() => setAyudaIPhone(false)}
                aria-label="Cerrar"
                className="w-9 h-9 rounded-full bg-carbon-800 flex items-center justify-center text-crema"
              >
                <IconoCerrar className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-3 text-sm text-crema/80 list-decimal pl-5">
              <li>
                Abre esta página en <b className="text-crema">Safari</b>.
              </li>
              <li>
                Toca <b className="text-crema">Compartir</b> (el cuadro con la flecha hacia arriba).
              </li>
              <li>
                Elige <b className="text-crema">Agregar a inicio</b> y luego <b className="text-crema">Agregar</b>.
              </li>
            </ol>
            <p className="mt-4 text-xs text-crema/55">Mezzalia queda como una app más, con su ícono y en pantalla completa.</p>
          </div>
        </div>
      )}
    </>
  )
}
