import { useEffect } from 'react';

/* El segundo clic o toque de un doble no actúa ni enfoca un control distinto del que recibió el primero:
   la vista suele cambiar entre los dos y debajo del puntero queda otra cosa. */
const CONTROL = 'button, a, summary, label, input, select';
let primero: Element | null = null;
let previo = { t: -Infinity, x: 0, y: 0 };
let tactil = false;
let segundo = false;

/** Si el clic que se está atendiendo es el segundo de un doble (también sobre el mismo control). */
export const esSegundoClic = () => segundo;

const control = (e: Event) => {
  const destino = e.target as Element;
  const c = destino.closest(CONTROL);
  return c instanceof HTMLLabelElement ? (c.control ?? c) : (c ?? destino);
};
// El toque no siempre aumenta `detail`: se reconoce por cercanía en tiempo y lugar.
const repetido = (e: MouseEvent) =>
  e.detail > 1 || (tactil && e.detail === 1 && e.timeStamp - previo.t < 500 && Math.hypot(e.clientX - previo.x, e.clientY - previo.y) < 30);
/* Las opciones de una misma pregunta son contiguas y no se mueven: pasar de una a otra es una corrección. */
const esCorreccion = (c: Element) =>
  c instanceof HTMLInputElement && c.type === 'radio' && primero instanceof HTMLInputElement && primero.name === c.name;
const ajeno = (c: Element) => c !== primero && !esCorreccion(c);
const anular = (e: Event) => {
  e.preventDefault();
  e.stopPropagation();
};

export function usarGuardaDoble() {
  useEffect(() => {
    const alApuntar = (e: PointerEvent) => {
      tactil = e.pointerType === 'touch';
    };
    const alPulsar = (e: MouseEvent) => {
      if (repetido(e) && ajeno(control(e))) anular(e);
    };
    const alClic = (e: MouseEvent) => {
      segundo = e.detail > 0 && repetido(e);
      if (!segundo) primero = control(e);
      else if (ajeno(control(e))) anular(e);
      // El teclado y la activación desde una etiqueta no traen posición.
      if (e.detail > 0 && (e.clientX || e.clientY)) previo = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    };
    document.addEventListener('pointerdown', alApuntar, true);
    document.addEventListener('mousedown', alPulsar, true);
    document.addEventListener('click', alClic, true);
    return () => {
      document.removeEventListener('pointerdown', alApuntar, true);
      document.removeEventListener('mousedown', alPulsar, true);
      document.removeEventListener('click', alClic, true);
    };
  }, []);
}
