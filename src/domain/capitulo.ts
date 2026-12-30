// Todo lo que se exige a un capítulo antes de publicarlo. Vive aparte de programa.ts porque además necesita ejecutar
// sus variantes, y traza.ts ya depende de programa.ts.
import type { Capitulo } from '../content/tipos';
import { validarComparacion } from './alineacion';
import { ConfiguracionInvalida } from './errores';
import { formaDe, type IdForma, validarCapitulo as validarForma } from './programa';
import { pasoDe, trazarPrograma } from './traza';

/**
 * El texto libre también ocupa: cada forma admite hasta el más largo que sus ejemplares y lo publicado han pasado por
 * el navegador (tests/validacion.test.ts exige que sea exactamente ese). El barrido usa textos de estas longitudes.
 */
export const LIMITES_TEXTO: Readonly<Record<IdForma, Readonly<Record<CampoTexto, number>>>> = Object.freeze({
  conversion: { titulo: 30, situacion: 83, consigna: 57, pregunta: 72, etiqueta: 16 },
  lectura: { titulo: 24, situacion: 88, consigna: 66, pregunta: 91, etiqueta: 22 },
  'dos-nombres': { titulo: 30, situacion: 94, consigna: 67, pregunta: 73, etiqueta: 28 },
  diccionario: { titulo: 22, situacion: 147, consigna: 128, pregunta: 66, etiqueta: 20 },
  'ciclo-filtro': { titulo: 89, situacion: 129, consigna: 71, pregunta: 60, etiqueta: 16 },
  'ciclo-salida': { titulo: 19, situacion: 74, consigna: 50, pregunta: 48, etiqueta: 11 },
  funcion: { titulo: 34, situacion: 101, consigna: 59, pregunta: 36, etiqueta: 16 },
  producto: { titulo: 24, situacion: 91, consigna: 72, pregunta: 34, etiqueta: 13 },
  reduccion: { titulo: 28, situacion: 92, consigna: 68, pregunta: 29, etiqueta: 9 },
  'tabla-filtro': { titulo: 17, situacion: 96, consigna: 57, pregunta: 49, etiqueta: 13 },
});
export type CampoTexto = 'titulo' | 'situacion' | 'consigna' | 'pregunta' | 'etiqueta';

/** Los textos libres de un capítulo, con su campo y dónde están. */
export const textosLibres = ({ id, titulo, situacion, variantes }: Capitulo): [campo: CampoTexto, texto: string, donde: string][] => [
  ['titulo', titulo, id],
  ['situacion', situacion, id],
  ...variantes.flatMap((v): [CampoTexto, string, string][] => [
    ['consigna', v.consigna, `${id}/${v.id}`],
    ['pregunta', v.prediccion.pregunta, `${id}/${v.id}`],
    ['etiqueta', v.etiqueta, `${id}/${v.id}`],
  ]),
];

export function validarCapitulo(capitulo: Capitulo): void {
  validarForma(capitulo);
  for (const v of capitulo.variantes) {
    const { demostracion } = v;
    if (!demostracion) continue;
    const rechazar = (motivo: string): never => {
      throw new ConfiguracionInvalida(`${capitulo.id}/${v.id}: ${motivo}`);
    };
    if (!demostracion.texto.trim()) rechazar('demostracion necesita un texto');
    const traza = trazarPrograma(capitulo.id, v.id, v.instrucciones);
    let paso = 0;
    try {
      paso = pasoDe(traza, demostracion.tras);
    } catch (e) {
      if (!(e instanceof ConfiguracionInvalida)) throw e;
      rechazar(`demostracion: ${e.message}`);
    }
    if (paso <= pasoDe(traza, v.prediccion.pausaTras)) rechazar('demostracion va en un paso posterior a la pausa');
  }
  // Los puntos de una comparación se resuelven sobre las dos ejecuciones antes de que alguien la abra.
  for (const definicion of capitulo.comparaciones ?? []) {
    const lados = definicion.variantes.map((id) => {
      const v = capitulo.variantes.find((x) => x.id === id)!;
      const traza = trazarPrograma(capitulo.id, v.id, v.instrucciones);
      return { traza, pausa: pasoDe(traza, v.prediccion.pausaTras) };
    });
    try {
      validarComparacion(definicion, lados[0]!.traza, lados[1]!.traza, [lados[0]!.pausa, lados[1]!.pausa]);
    } catch (e) {
      if (e instanceof ConfiguracionInvalida) throw new ConfiguracionInvalida(`${capitulo.id}: ${e.message}`);
      throw e;
    }
  }
  const forma = formaDe(capitulo.variantes[0]!.instrucciones).id;
  for (const [campo, texto, donde] of textosLibres(capitulo)) {
    const maximo = LIMITES_TEXTO[forma][campo];
    if ([...texto].length > maximo)
      throw new ConfiguracionInvalida(`${donde}: ${campo} tiene ${[...texto].length} caracteres y en «${forma}» caben ${maximo}`);
  }
}
