// Catálogo del banco (diseño §6): sustituye a src/content/capitulos.ts solo al compilar el banco. Parte del real,
// sin CSS ni ramas propias, y estira lo que puede romper la maqueta. Nunca entra en dist/.
import { capitulos as reales } from '../../src/content/capitulos';
import type { Capitulo } from '../../src/content/tipos';
import { distancias, libreta, planta } from './arreglos';
import { ejemplo } from './ejemplo';
import { umbral } from './umbral';
import { saldos } from './saldos';
import { piezas } from './ciclo';
import { turnos } from './diccionario';
import { estacion } from './funcion';
import { ciudades } from './ciudades';
import { conversion } from './conversion';
import { lectura } from './lectura';
import { nombres } from './nombres';
import { recados } from './ultimo';
import { barrido } from './barrido';

export const TITULO_LARGO = 'Índices de una lista de paradas intermunicipales con nombres extraordinariamente extensos';
export const PARADAS_BANCO = ['A', 'Central', 'Yo'];
export const DEFINICION_EXTENSA = Array.from({ length: 12 }, () => 'Una lista guarda varios elementos en orden y cada uno se consulta por su posición.').join(' ');
export const EXPLICACION_ADICIONAL = 'Explicación adicional del banco: ' + 'la posición no depende del largo del texto que guarda la celda. '.repeat(8);

const largo = (c: Capitulo): Capitulo => ({
  ...c,
  titulo: TITULO_LARGO,
  terminos: c.terminos.map((t) => (t.termino === 'lista' ? { ...t, definicion: DEFINICION_EXTENSA } : t)),
  variantes: c.variantes.map((v) => ({
    ...v,
    instrucciones: v.instrucciones.map((i) => (i.op === 'asignar-lista' && i.elementos.length ? { ...i, elementos: PARADAS_BANCO } : i)),
    datosPrevistos: v.datosPrevistos.map((d) =>
      d.nombre === 'paradas' && d.texto !== '[]' ? { ...d, texto: `[${PARADAS_BANCO.map((p) => `"${p}"`).join(', ')}]` } : d,
    ),
    cierre: { ...v.cierre, idea: `${v.cierre.idea} ${EXPLICACION_ADICIONAL}` },
    prediccion: {
      ...v.prediccion,
      opciones: v.prediccion.opciones.map((o) => ({ ...o, explicacion: `${o.explicacion} ${EXPLICACION_ADICIONAL}` })),
    },
  })),
});

const ejemplares: readonly Capitulo[] = [
  ...reales.map((c) => (c.id === 'indices' ? largo(c) : c)),
  // Si ya está publicado, no se repite.
  ...[ejemplo, umbral, estacion, turnos, piezas, ciudades, conversion, lectura, nombres, saldos, recados, distancias, planta, libreta].filter((nuevo) => !reales.some((c) => c.id === nuevo.id)),
];

// R17.3: las mezclas son vacías salvo con DSPL_BARRIDO=1.
export const capitulos: readonly Capitulo[] = [...ejemplares, ...barrido(ejemplares)];
