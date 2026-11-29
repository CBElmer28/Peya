import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Nombre del error para registrar en consola sin exponer datos del mensaje. */
export function errorName(err: unknown): string {
  return err instanceof Error ? err.name : "error"
}

/** Mensaje del error, o el texto por defecto si no es un Error. */
export function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback
}

/** Reemplaza en la lista el elemento con el mismo id (con `match` se busca otro id). */
export function replaceById<T extends { id: string }>(list: T[], item: T, match: string = item.id): T[] {
  return list.map((current) => (current.id === match ? item : current))
}

/** Valor para aria-describedby: el id solo si hay un error que describir. */
export function describedBy(error: string | null | undefined, id: string): string | undefined {
  return error ? id : undefined
}

/** Handler onChange que guarda el valor del input/select/textarea en el setter dado. */
export function inputValue(setter: (value: string) => void) {
  return (event: { target: { value: string } }) => setter(event.target.value)
}

/** Enmascara un CCI dejando visibles el primer y el ultimo bloque (HU06/HU07). */
export function maskCci(rawCci: string): string {
  if (!rawCci) return "191-****-00"
  const parts = rawCci.split("-")
  if (parts.length === 3) {
    return `${parts[0]}-****-${parts[2]}`
  }
  return `****${rawCci.slice(-4)}`
}

export const MIN_PASSWORD_LENGTH = 8

/** Problemas de la nueva contraseña frente a su confirmacion (solo se evalua lo ya escrito). */
export function passwordIssues(password: string, confirmation: string): { tooShort: boolean; mismatch: boolean; valid: boolean } {
  const tooShort = password.length < MIN_PASSWORD_LENGTH
  const mismatch = password !== confirmation
  return { tooShort, mismatch, valid: !tooShort && !mismatch }
}

/** Actualizadores para setState: `setOpen(toggle)` invierte un booleano, `setCount(increment)` suma 1. */
export const toggle = (value: boolean): boolean => !value
export const increment = (value: number): number => value + 1

/** Mensaje de un error de la API: el del Error, el del cuerpo de la respuesta o el texto por defecto. */
export function apiErrorMessage(err: unknown, fallback = ""): string {
  const error = err as { message?: string; body?: { message?: string } } | null | undefined
  return error?.message || error?.body?.message || fallback
}

/** Actualizadores de pagina para setPage: sin bajar de 1 ni pasar de la ultima. */
export const previousPage = (page: number): number => Math.max(1, page - 1)
export const nextPage = (totalPages: number) => (page: number): number => Math.min(totalPages, page + 1)

/** Lee un campo de un error de la API (p. ej. "body" o "statusCode") sin asumir su forma. */
export function getErrorField<T>(err: unknown, field: string): T | undefined {
  if (typeof err !== "object" || err === null || !(field in err)) return undefined
  return (err as Record<string, unknown>)[field] as T
}

/** Codigo de negocio que el backend envia en body.error (p. ej. "EMAIL_IN_USE"). */
export function getErrorCode(err: unknown): string | undefined {
  return getErrorField<{ error?: string }>(err, "body")?.error
}
