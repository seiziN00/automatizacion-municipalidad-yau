import { useCallback, useEffect, useState } from "react";

// Ejecuta una función asíncrona al montar y expone { data, cargando, error, recargar }.
export function useAsync(fn, deps = []) {
  const [estado, setEstado] = useState({ data: null, cargando: true, error: "" });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ejecutar = useCallback(fn, deps);

  const recargar = useCallback(async () => {
    setEstado((s) => ({ ...s, cargando: true }));
    try {
      const data = await ejecutar();
      setEstado({ data, cargando: false, error: "" });
    } catch (err) {
      setEstado((s) => ({ ...s, cargando: false, error: err.message }));
    }
  }, [ejecutar]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { ...estado, recargar, setData: (data) => setEstado((s) => ({ ...s, data })) };
}
