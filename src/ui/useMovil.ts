import { useSyncExternalStore } from 'react';

const CONSULTA = '(max-width: 699px)';

/** El mismo corte que la maqueta estrecha de estilos.css. */
export default function useMovil() {
  return useSyncExternalStore(
    (avisar) => {
      const m = window.matchMedia(CONSULTA);
      m.addEventListener('change', avisar);
      return () => m.removeEventListener('change', avisar);
    },
    () => window.matchMedia(CONSULTA).matches,
  );
}
