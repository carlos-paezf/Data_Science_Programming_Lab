import { useState, type RefObject } from 'react';
import type { Estado } from '../domain';

export interface Flecha { nombre: string; d: string }

/** Trazos de cada nombre a su lista, medidos sobre lo dibujado. */
export function useFlechas(lienzo: RefObject<HTMLDivElement | null>, estado: Estado) {
  const [flechas, setFlechas] = useState<readonly Flecha[]>([]);
  const medir = () => {
    const base = lienzo.current;
    if (!base) return;
    const marco = base.getBoundingClientRect();
    // Cada flecha depende solo de su nombre y su lista: otro nombre no la mueve.
    const acotar = (v: number, desde: number, largo: number) => Math.min(desde + largo * 0.75, Math.max(desde + largo * 0.25, v));
    const nuevas: Flecha[] = [];
    for (const v of [...estado.nombres, ...(estado.marco?.nombres ?? [])]) {
      const { valor } = v;
      const caja = valor.tipo === 'ref' ? valor.lista : valor.tipo === 'dict' ? valor.diccionario : valor.tipo === 'tuple' ? valor.tupla : null;
      if (caja === null) continue;
      const origen = base.querySelector(`[data-origen="${v.nombre}"]`)?.getBoundingClientRect();
      const destino = base.querySelector(`[data-caja="${caja}"]`)?.getBoundingClientRect();
      if (!origen || !destino) continue;
      let d: string;
      // La celda que no existe ocupa el lado izquierdo de la lista: se entra por debajo.
      if (valor.tipo === 'ref' && base.classList.contains('fantasma-antes') && !base.matches('.fantasma-abajo, .vertical')) {
        const lado = destino.left >= origen.right + 8;
        const x1 = (lado ? origen.right : origen.left) - marco.left;
        const y1 = origen.top + origen.height / 2 - marco.top;
        const x2 = destino.left - marco.left + 14;
        const bajo = destino.bottom - marco.top + 8;
        const x = lado ? x1 + 10 : Math.max(-6, x1 - 14);
        d = `M${x1} ${y1}H${x}V${bajo}H${x2}V${destino.bottom - marco.top + 1}`;
      } else if (destino.left >= origen.right + 8) {
        const x1 = origen.right - marco.left;
        const y1 = origen.top + origen.height / 2 - marco.top;
        const x2 = destino.left - marco.left - 2;
        const y2 = acotar(origen.top + origen.height / 2, destino.top, destino.height) - marco.top;
        const m = (x2 - x1) / 2;
        d = `M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`;
      } else {
        // Apilado: se rodea y se entra por el borde izquierdo, para no señalar la columna de ninguna celda
        // ni pasar junto a otro nombre. Desde arriba entra más alto que desde abajo (dos nombres, una lista).
        const sube = destino.bottom <= origen.top;
        const x1 = origen.left - marco.left;
        const y1 = origen.top + origen.height / 2 - marco.top;
        const x2 = destino.left - marco.left - 2;
        const y2 = destino.top + destino.height * (sube ? 0.65 : 0.35) - marco.top;
        // Carril estrecho: sin salir del relleno del panel, también a 320 px.
        const x = Math.max(-6, Math.min(x1, x2) - 14);
        const c = Math.min(7, Math.max(2, Math.min(x1, x2) - x));
        const r = sube ? -c : c;
        d = `M${x1} ${y1}H${x + c}Q${x} ${y1} ${x} ${y1 + r}V${y2 - r}Q${x} ${y2} ${x + c} ${y2}H${x2}`;
      }
      nuevas.push({ nombre: v.nombre, d: d.replace(/-?\d+\.\d+/g, (n) => Number(n).toFixed(1)) });
    }
    setFlechas((previas) =>
      previas.length === nuevas.length && previas.every((f, i) => f.d === nuevas[i]?.d && f.nombre === nuevas[i]?.nombre)
        ? previas
        : nuevas,
    );
  };
  return { flechas, medir };
}
