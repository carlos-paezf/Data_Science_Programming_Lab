/** Extremos verticales de una caja, en coordenadas de la ventana. */
export interface Tramo {
  readonly arriba: number;
  readonly abajo: number;
}

const unir = (tramos: readonly Tramo[]): Tramo => ({
  arriba: Math.min(...tramos.map((t) => t.arriba)),
  abajo: Math.max(...tramos.map((t) => t.abajo)),
});

/**
 * R13.3: cuánto desplazar la página, de una sola vez, para ver el grupo de un paso en la banda 0–`banda`.
 * El grupo es el `nucleo` (si no cabe entero, su elemento más alto) y, si el conjunto cabe, también `extra`.
 * Devuelve 0 si ya se ve o no hay núcleo; si no, lo mínimo, con hasta 4 px de respiro cuando sobran.
 */
export function deltaDeDesplazamiento(nucleo: readonly Tramo[], extra: readonly Tramo[], banda: number): number {
  if (!nucleo.length) return 0;
  const cabe = (t: Tramo) => t.abajo - t.arriba <= banda;
  const entero = unir(nucleo);
  const base = cabe(entero) ? entero : nucleo.reduce((a, b) => (b.arriba < a.arriba ? b : a));
  const conExtra = unir([base, ...extra]);
  const grupo = cabe(conExtra) ? conExtra : base;
  if (grupo.arriba >= -1 && grupo.abajo <= banda + 1) return 0;
  const respiro = Math.max(0, Math.min(4, (banda - (grupo.abajo - grupo.arriba)) / 2));
  const alPrincipio = grupo.arriba - respiro;
  // Si sobresale por arriba, o no cabe, manda el principio.
  return grupo.arriba < 0 ? alPrincipio : Math.min(grupo.abajo - banda + respiro, alPrincipio);
}
