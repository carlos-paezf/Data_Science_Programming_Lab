import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Borde superior de lo que queda fijo abajo. */
function techoDeBarra() {
  const barra = document.querySelector('.caso .barra');
  return barra ? barra.getBoundingClientRect().top : window.innerHeight;
}

export function todoALaVista(elementos: Element[]) {
  const techo = techoDeBarra();
  return elementos.every((e) => {
    const r = e.getBoundingClientRect();
    return r.top >= -1 && r.bottom <= techo + 1;
  });
}

/** Desplaza lo mínimo para que se vean sobre la barra; si ya se ven, la página no se mueve. */
export function mostrarConLoMinimo(elementos: Element[]) {
  if (!elementos.length) return;
  const cajas = elementos.map((e) => e.getBoundingClientRect());
  const arriba = Math.min(...cajas.map((c) => c.top));
  const abajo = Math.max(...cajas.map((c) => c.bottom));
  const techo = techoDeBarra();
  // Si no cabe todo, manda el principio.
  if (arriba < 0) window.scrollBy(0, arriba - 8);
  else if (abajo > techo) window.scrollBy(0, Math.min(abajo - techo + 8, arriba - 8));
}

/** Si todos los elementos se ven enteros sobre la barra. Sin elementos, también. */
export function useAlaVista(buscar: () => Element[]): boolean {
  return useMedida(() => todoALaVista(buscar()), true);
}

/** Una medida de lo que hay en pantalla, repetida al desplazar, cambiar el tamaño o desplegar. */
export function useMedida<T extends string | boolean>(tomar: () => T, inicial: T): T {
  const [valor, setValor] = useState<T>(inicial);
  const medir = () => setValor(tomar());
  const actual = useRef(medir);
  actual.current = medir;
  useLayoutEffect(medir);
  useEffect(() => {
    const alCambiar = () => actual.current();
    window.addEventListener('scroll', alCambiar, { passive: true });
    window.addEventListener('resize', alCambiar);
    document.addEventListener('toggle', alCambiar, true);
    return () => {
      window.removeEventListener('scroll', alCambiar);
      window.removeEventListener('resize', alCambiar);
      document.removeEventListener('toggle', alCambiar, true);
    };
  }, []);
  return valor;
}
