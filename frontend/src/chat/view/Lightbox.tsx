import { X } from 'lucide-react'
import { useEffect } from 'react'
import { useRedactor } from '../store.ts'
import { useLightbox } from './lightbox.ts'
import { Presence } from './Presence.tsx'

export function Lightbox() {
  const { item, close } = useLightbox()
  const redactor = useRedactor()

  useEffect(() => {
    if (!item) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, close])

  return (
    <Presence show={item !== null}>
      {item && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={redactor.text(item.fileName)}
          className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-black/90 leaving:animate-fade-out"
          onClick={close}
        >
          <div className="flex items-center gap-3 px-4 py-3 text-white">
            <p className="min-w-0 flex-1 truncate text-sm">{redactor.text(item.fileName)}</p>
            <button type="button" onClick={close} aria-label="Fechar" className="rounded-full p-2 hover:bg-white/10">
              <X size={22} />
            </button>
          </div>
          <div
            className="flex min-h-0 flex-1 animate-pop-in items-center justify-center p-4 leaving:animate-pop-out"
            onClick={(event) => event.stopPropagation()}
          >
            {item.kind === 'image' ? (
              <img src={item.url} alt="" className="max-h-full max-w-full object-contain" />
            ) : (
              <video src={item.url} controls autoPlay playsInline className="max-h-full max-w-full" />
            )}
          </div>
        </div>
      )}
    </Presence>
  )
}
