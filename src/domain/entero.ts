/** Textos que int() admite en base 10 (dígitos ASCII, que son los que usan estos programas). */
export const esEntero = (texto: string): boolean => /^\s*[+-]?\d+(_\d+)*\s*$/.test(texto);

const digito = (c: string): boolean => /\d/.test(c);
const espacio = (c: string): boolean => /\s/.test(c);

/**
 * Tramo [desde, hasta) que impide leer `texto` como entero, o null si se puede.
 * Empieza en el primer carácter que rompe la forma «espacios, signo, dígitos con «_» sueltos entre ellos,
 * espacios» y se extiende mientras sigan caracteres que no sean dígitos ni espacios.
 * Un signo o un «_» sin dígito detrás se señala a sí mismo. Sin ningún dígito ni carácter extraño
 * (vacío o solo espacios) el tramo abarca todo el texto.
 */
export function tramoInvalido(texto: string): { desde: number; hasta: number } | null {
  if (esEntero(texto)) return null;
  // Qué se leyó por último; `pendiente` es un signo o «_» que exige un dígito.
  let previo: 'nada' | 'pendiente' | 'digito' | 'cola' = 'nada';
  for (let n = 0; n < texto.length; n++) {
    const c = texto[n]!;
    if (digito(c) && previo !== 'cola') previo = 'digito';
    else if (espacio(c) && previo !== 'pendiente') previo = previo === 'nada' ? 'nada' : 'cola';
    else if ((c === '+' || c === '-') && previo === 'nada') previo = 'pendiente';
    else if (c === '_' && previo === 'digito') previo = 'pendiente';
    else {
      if (previo === 'pendiente' && espacio(c)) return { desde: n - 1, hasta: n };
      let hasta = n + 1;
      if (!digito(c)) while (hasta < texto.length && !digito(texto[hasta]!) && !espacio(texto[hasta]!)) hasta++;
      return { desde: n, hasta };
    }
  }
  return previo === 'pendiente' ? { desde: texto.length - 1, hasta: texto.length } : { desde: 0, hasta: texto.length };
}
