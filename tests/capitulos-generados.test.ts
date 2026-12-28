// R16.6: lo que varía entre variantes. Se generan capítulos de dos variantes y, para los que el validador admite,
// se comprueba que la reserva de la celda ausente coincide con lo que se dibuja en cada paso.
import { describe, expect, it, vi } from 'vitest';
import { capitulos } from '../src/content/capitulos';
import type { Capitulo } from '../src/content/tipos';
import { formaDe, generarTraza, ladoAusente, validarCapitulo, type Instruccion } from '../src/domain';
import { medidasDe } from '../src/ui/medidas';

const registro = vi.hoisted(() => [] as unknown[]);
vi.mock('../src/content/capitulos', async (original) => {
  const real = await original<typeof import('../src/content/capitulos')>();
  registro.push(...real.capitulos);
  return { capitulos: registro };
});

const base = capitulos.find((c) => c.id === 'indices')!;

const lectura = (elementos: string[], indice: number): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'paradas', elementos },
  { id: 'L2', op: 'asignar-literal', nombre: 'i', valor: indice },
  { id: 'L3', op: 'leer-indice', destino: 'destino', lista: 'paradas', indice: 'i' },
  { id: 'L4', op: 'imprimir', nombre: 'destino' },
];

/** Dos variantes encadenadas, sin nada más que las distinga. */
function par(id: string, a: Instruccion[], b: Instruccion[]): Capitulo {
  return {
    ...base,
    id,
    variantePredeterminada: 'a',
    variantes: [a, b].map((instrucciones, n) => ({
      ...base.variantes[0]!,
      id: n ? 'b' : 'a',
      version: `0${n + 1}`,
      etiquetaNeutra: `Versión ${n + 1}`,
      instrucciones,
      // La primera pausa admitida de su forma (R17.1); aquí el id de cada sentencia es su número de línea.
      prediccion: { ...base.variantes[0]!.prediccion, pausaTras: `L${formaDe(instrucciones).pausas.lineas[0]!}` as const },
      cierre: { idea: '.', siguiente: n ? null : { varianteId: 'b', texto: '.' } },
    })),
  };
}

const LISTAS = [[], ['A'], ['A', 'B', 'C']];
const INDICES = [-4, -3, -1, 0, 1, 2, 3];
const programas = LISTAS.flatMap((l) => INDICES.map((i) => ({ l, i })));
const fuera = ({ l, i }: { l: string[]; i: number }) => i >= l.length || i < -l.length;

describe('capítulos de dos variantes en «lectura»', () => {
  it('se rechaza exactamente cuando la celda ausente iría a los dos lados, y la reserva coincide con lo dibujado', () => {
    const fallos: string[] = [];
    let admitidos = 0;
    programas.forEach((x, n) => {
      programas.forEach((y, m) => {
        const capitulo = par(`g${n}-${m}`, lectura(x.l, x.i), lectura(y.l, y.i));
        const lados = new Set([x, y].filter(fuera).map(({ l, i }) => ladoAusente(i, l.length)));
        let motivo = '';
        try {
          validarCapitulo(capitulo);
        } catch (e) {
          motivo = (e as Error).message;
        }
        const nombre = `[${x.l}][${x.i}] + [${y.l}][${y.i}]`;
        if (lados.size > 1) {
          if (!/la celda que no existe saldría a los dos lados/.test(motivo)) fallos.push(`${nombre}: se admite con dos lados`);
          return;
        }
        if (motivo) return void fallos.push(`${nombre}: ${motivo}`);
        admitidos += 1;
        registro.push(capitulo);
        const { soloAntes } = medidasDe(capitulo);
        const dibujados = capitulo.variantes.flatMap((v) =>
          generarTraza(capitulo.id, v.id).pasos.flatMap(({ operacion: { detalle: d } }) =>
            d.clase === 'leer-indice' && d.posicion === null ? [ladoAusente(d.indice, d.longitud)] : [],
          ),
        );
        if (Boolean(soloAntes) !== (dibujados.length > 0 && dibujados.every((lado) => lado === 'antes'))) fallos.push(`${nombre}: reserva ${soloAntes}, dibujo ${dibujados}`);
        registro.pop();
      });
    });
    expect(fallos.slice(0, 8)).toEqual([]);
    expect(admitidos).toBeGreaterThan(200);
  });
});

describe('capítulos de dos variantes en «dos-nombres» y «diccionario»', () => {
  const nombres = (indice: number): Instruccion[] => [
    { id: 'L1', op: 'asignar-lista', nombre: 'a', elementos: [2, 1, 3] },
    { id: 'L2', op: 'copiar', destino: 'b', origen: 'a' },
    { id: 'L3', op: 'escribir-indice', lista: 'b', indice, valor: 0 },
    { id: 'L4', op: 'imprimir', nombre: 'a' },
  ];
  const consulta = (clave: string, posicion: number): Instruccion[] => [
    { id: 'L1', op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [4, 7] }, { clave: 'S', valores: [2, 5] }] },
    { id: 'L2', op: 'leer-clave', destino: 't', diccionario: 'd', clave },
    { id: 'L3', op: 'leer-posicion', destino: 'v', tupla: 't', indice: posicion },
    { id: 'L4', op: 'imprimir', nombre: 'v' },
  ];

  it('«dos-nombres»: la celda ausente solo puede salir después, y así se reserva', () => {
    for (const i of [0, 3, 5])
      for (const j of [1, 4]) {
        const capitulo = par(`d${i}-${j}`, nombres(i), nombres(j));
        validarCapitulo(capitulo);
        registro.push(capitulo);
        expect(Boolean(medidasDe(capitulo).soloAntes), `${i}, ${j}`).toBe(false);
        registro.pop();
      }
  });

  it('«diccionario»: se reserva la clave o la posición ausente exactamente cuando alguna variante la dibuja', () => {
    for (const [c1, p1] of [['N', 0], ['E', 0], ['S', 2]] as const)
      for (const [c2, p2] of [['S', 1], ['O', 1], ['N', 3]] as const) {
        const capitulo = par(`t${c1}${p1}-${c2}${p2}`.toLowerCase(), consulta(c1, p1), consulta(c2, p2));
        validarCapitulo(capitulo);
        registro.push(capitulo);
        const claveAusente = [c1, c2].some((c) => !['N', 'S'].includes(c));
        const posicionAusente = ([[c1, p1], [c2, p2]] as const).some(([c, p]) => ['N', 'S'].includes(c) && p >= 2);
        expect(medidasDe(capitulo).estructura, `${c1}${p1} ${c2}${p2}`).toMatchObject({ claveAusente, posicionAusente });
        registro.pop();
      }
  });
});
