import { useEffect, type RefObject } from 'react';

/** Lleva el foco al título solo si nada lo tiene: un selector usado para navegar lo conserva. */
export function enfocarTitulo() {
  const activo = document.activeElement;
  if (activo && activo !== document.body && activo.isConnected) return;
  document.querySelector('h1')?.focus();
}

/**
 * Se monta junto a la vista, dentro de `Suspense` si la carga es diferida: su efecto corre cuando
 * el título ya existe. Solo actúa si hubo navegación.
 */
export function FocoDeVista({ clave, pendiente }: { clave: string; pendiente: RefObject<boolean> }) {
  useEffect(() => {
    if (!pendiente.current) return;
    pendiente.current = false;
    enfocarTitulo();
  }, [clave, pendiente]);
  return null;
}
