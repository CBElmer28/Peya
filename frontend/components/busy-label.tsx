import type { ReactNode } from "react"
import { Loader2 } from "lucide-react"

/**
 * Contenido de un boton con estado de carga: mientras `busy` muestra el spinner y `busyLabel`;
 * si no, el icono opcional y `label`.
 */
export function BusyLabel({
  busy,
  label,
  busyLabel,
  icon = null,
}: {
  busy: boolean
  label: ReactNode
  busyLabel: ReactNode
  icon?: ReactNode
}) {
  if (busy) {
    return (
      <>
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        {busyLabel}
      </>
    )
  }
  return (
    <>
      {icon}
      {label}
    </>
  )
}
