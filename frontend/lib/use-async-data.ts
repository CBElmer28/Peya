"use client"

import { useCallback, useEffect, useState, type DependencyList } from "react"
import { errorName } from "@/lib/utils"

type AsyncState<T> = { data: T | undefined; loading: boolean; error: unknown }

/**
 * Carga datos asincronos y expone { data, loading, error }.
 * - `load` en null significa "no hay nada que cargar" (p. ej. sin sesion): loading queda en false.
 * - Ignora respuestas que llegan despues de desmontar o de cambiar las dependencias.
 * - `setData` permite actualizar localmente los datos ya cargados.
 */
export function useAsyncData<T>(load: (() => Promise<T>) | null, deps: DependencyList, errorLabel = "Error cargando datos:") {
  const [state, setState] = useState<AsyncState<T>>({ data: undefined, loading: load !== null, error: null })

  useEffect(() => {
    if (!load) {
      setState((prev) => ({ ...prev, loading: false, error: null }))
      return
    }
    let active = true
    setState((prev) => ({ ...prev, loading: true, error: null }))
    load().then(
      (data) => {
        if (active) setState({ data, loading: false, error: null })
      },
      (error: unknown) => {
        console.error(errorLabel, errorName(error))
        if (active) setState((prev) => ({ ...prev, loading: false, error }))
      },
    )
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- las dependencias las define quien llama
  }, deps)

  const setData = useCallback((update: T | ((current: T | undefined) => T)) => {
    setState((prev) => ({ ...prev, data: update instanceof Function ? update(prev.data) : update }))
  }, [])

  return { ...state, setData }
}
