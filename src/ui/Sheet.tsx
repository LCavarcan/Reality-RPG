import { useEffect, useRef, type ReactNode } from 'react'

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      className="rise mx-auto mt-auto mb-0 w-full max-w-lg bg-panel text-ink backdrop:bg-[#0d080fcc] md:my-auto"
    >
      <div className="px-5 pt-6 pb-[calc(24px+env(safe-area-inset-bottom))]">
        <h2 id="sheet-title" className="text-[26px] [overflow-wrap:anywhere]">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
