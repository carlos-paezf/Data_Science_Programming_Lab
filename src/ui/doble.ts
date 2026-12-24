import { useEffect } from 'react';

/* El segundo clic o toque de un doble no actúa ni enfoca un control distinto del que recibió el primero:
   la vista suele cambiar entre los dos y debajo del puntero queda otra cosa. */
const CONTROL = 'button, a, summary, label, input, select';
let primero: Element | null = null;
let previo = { t: -Infinity, x: 0, y: 0 };
let tactil = false;

/** Si la última pulsación fue con el dedo. */
export const esTactil = () => tactil;

const control = (e: Event) => {
  const destino = e.target as Element;
  const c = destino.closest(CONTROL);
  return c instanceof HTMLLabelElement ? (c.control ?? c) : (c ?? destino);
};
// `detail` cuenta los clics seguidos, pero sigue aumentando mientras no se pare, así que el plazo se mide desde
// el primer clic del gesto. Con el dedo ni siquiera aumenta siempre: se mira además la cercanía.
const repetido = (e: MouseEvent) =>
  e.timeStamp - previo.t < 500 &&
  (tactil ? e.detail > 0 && Math.hypot(e.clientX - previo.x, e.clientY - previo.y) < 30 : e.detail > 1);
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
      const segundo = e.detail > 0 && repetido(e);
      if (!segundo) primero = control(e);
      else if (ajeno(control(e))) anular(e);
      // El plazo se cuenta desde el primer toque del gesto: si lo reiniciara cada toque ignorado, tocar
      // seguido no volvería a actuar nunca. El teclado y la activación desde una etiqueta no traen posición.
      if (!segundo && e.detail > 0 && (e.clientX || e.clientY)) previo = { t: e.timeStamp, x: e.clientX, y: e.clientY };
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
