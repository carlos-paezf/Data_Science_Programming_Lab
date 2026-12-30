// Los casos del banco sin publicar, con la forma de las matrices publicadas, para que pasen las mismas pruebas
// (diseno-2 R16.6). La tabla está escrita a mano, por id de variante («v6»: vuelve la llamada de la línea 6); los
// estados de cada paso salen de CPython por el mismo ejecutor de tools/reference (`bloques.ejecutar`).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { VisitaReferencia } from '../tests/apoyo';
import { capitulos as publicados } from '../src/content';
import { codigo } from '../src/content/codigo';
import type { Capitulo } from '../src/content/tipos';
import { aplanar } from '../src/domain/programa';
import { capitulos as catalogoBanco } from './banco/capitulos';
import type { Caso, Visita } from './apoyo';

/** Uno publicado deja de probarse desde aquí y pasa a las pruebas del catálogo. */
export const delBanco: readonly Capitulo[] = catalogoBanco.filter((c) => !publicados.some((p) => p.id === c.id));
export const esDelBanco = (capitulo: string) => delBanco.some((c) => c.id === capitulo);
export const versionesBanco: Record<string, string> = Object.fromEntries(delBanco.flatMap((c) => c.variantes.map((v) => [`${c.id}/${v.id}`, v.version])));

/** El mismo intérprete que busca `verify:python`: PYTHON, `py -3`, python3 y python. */
function interprete(): [orden: string, previos: string[]] {
  const candidatos: [string, string[]][] = [['py', ['-3']], ['python3', []], ['python', []]];
  if (process.env.PYTHON) candidatos.unshift([process.env.PYTHON, []]);
  const sirve = candidatos.find(([orden, previos]) => {
    const r = spawnSync(orden, [...previos, '-I', '-c', 'import sys; print(sys.version_info[0])'], { encoding: 'utf8', timeout: 20_000 });
    return r.status === 0 && r.stdout.trim() === '3';
  });
  if (!sirve) throw new Error('no hay un Python 3 utilizable: instálalo o define PYTHON con su ruta');
  return sirve;
}

const SOLO_CPYTHON = [
  'import json, sys',
  'sys.path.insert(0, sys.argv[1])',
  'from bloques import ejecutar',
  'informes = [ejecutar(c) for c in json.load(sys.stdin)]',
  'print(json.dumps([{k: r[k] for k in ("visitas", "alVolver", "salida", "excepcion")} for r in informes], default=repr))',
].join('\n');
/** Los programas con NumPy o pandas los ejecuta datos.py: cada línea se visita una vez y no hay ámbito local. */
const CON_PAQUETES = [
  'import json, sys',
  'sys.path.insert(0, sys.argv[1])',
  'from datos import ejecutar',
  'informes = [ejecutar(c) for c in json.load(sys.stdin)]',
  'vacios = {"vuelta": None, "tuplas": {}, "diccionarios": {}, "local": None}',
  'print(json.dumps([{"visitas": [{**p, **vacios} for p in r["pasos"]], "alVolver": None, "salida": r["salida"], "excepcion": None} for r in informes]))',
].join('\n');

function lanzar(guion: string, aislado: readonly string[], programas: readonly string[][]): Informe[] {
  if (!programas.length) return [];
  const referencia = fileURLToPath(new URL('../tools/reference/', import.meta.url));
  const [orden, previos] = interprete();
  const r = spawnSync(orden, [...previos, ...aislado, '-B', '-X', 'utf8', '-c', guion, referencia], { input: JSON.stringify(programas), encoding: 'utf8', timeout: 60_000 });
  if (r.status !== 0) throw new Error(`Python 3 (${orden}): ${r.error?.message ?? r.stderr}`);
  return JSON.parse(r.stdout);
}

const conPaquetes = (programa: readonly string[]) => programa[0]!.startsWith('import ');
export function cpython(programas: string[][]): Informe[] {
  // `-I` excluye la carpeta de usuario, donde pueden estar NumPy y pandas: con ellos se aísla solo del entorno.
  const grupos = [
    lanzar(SOLO_CPYTHON, ['-I'], programas.filter((p) => !conPaquetes(p))),
    lanzar(CON_PAQUETES, ['-E', '-P'], programas.filter(conPaquetes)),
  ].map((g) => g[Symbol.iterator]());
  return programas.map((p) => grupos[conPaquetes(p) ? 1 : 0]!.next().value!);
}

type Fila = { lineas: string; pausa: number; salida: string | null; error: string | null };
export const FILAS: Record<string, Record<string, Fila>> = {
  // El vivero tiene además su propio recorrido con comparación (banco.spec.ts).
  vivero: {
    'mas-de-7': { lineas: '1 2 3 4 3 4 5 3 4 3 4 5 3 6', pausa: 8, salida: '[8, 9]', error: null },
    'desde-7': { lineas: '1 2 3 4 5 3 4 5 3 4 5 3 4 5 3 6', pausa: 9, salida: '[7, 8, 7, 9]', error: null },
  },
  panaderia: {
    segundo: { lineas: '1 2 3 4', pausa: 3, salida: null, error: null },
    escrito: { lineas: '1 2 3 4', pausa: 3, salida: null, error: "ValueError: invalid literal for int() with base 10: 'dos'" },
  },
  'cuaderno-de-cuotas': {
    'en-cifras': { lineas: '1 2 3', pausa: 1, salida: '-61500', error: null },
    'sin-convertir': { lineas: '1 2 3', pausa: 1, salida: '11111', error: null },
    'en-letras': { lineas: '1 2', pausa: 1, salida: null, error: "ValueError: invalid literal for int() with base 10: 'mil-dos'" },
  },
  'buzon-de-recados': {
    'con-recados': { lineas: '1 2 3 4', pausa: 2, salida: 'carta', error: null },
    'sin-recados': { lineas: '1 2 3', pausa: 2, salida: null, error: 'IndexError: list index out of range' },
  },
  'estante-del-taller': {
    'segundo-color': { lineas: '1 2 3 4', pausa: 2, salida: 'gris', error: null },
    'fuera-del-estante': { lineas: '1 2 3', pausa: 2, salida: null, error: 'IndexError: list index out of range' },
  },
  'reserva-de-sillas': {
    'con-copia': { lineas: '1 2 3 4', pausa: 2, salida: '[80, -9, 99]', error: null },
    'sin-copia': { lineas: '1 2 3 4', pausa: 2, salida: '[-5, -9, 99]', error: null },
  },
  'balance-de-bodega': { 'corte-estricto': { lineas: '1 2 3 4 3 4 5 3 4 3 4 5 3 6', pausa: 5, salida: '[100, 888]', error: null } },
  estacion: {
    'con-lecturas': { lineas: '1 5 6 2 4 v6 7', pausa: 3, salida: '-998.0', error: null },
    'sin-lecturas': { lineas: '1 5 6 2 3 v6 7', pausa: 3, salida: 'None', error: null },
  },
  turnos: {
    'turno-b': { lineas: '1 2 3 4', pausa: 1, salida: '930', error: null },
    'sin-turno': { lineas: '1 2', pausa: 1, salida: null, error: "KeyError: 'festivos'" },
  },
  ferreteria: { 'tres-piezas': { lineas: '1 2 3 2 3 2 3 2', pausa: 4, salida: '-999\n-999\n888', error: null } },
  'recorrido-largo': {
    'ruta-uno': { lineas: '1 2 3 2 3 2 3 2', pausa: 2, salida: 'Tunja\nChivatá\nDuitama', error: null },
    'ruta-dos': { lineas: '1 2 3 2 3 2 3 2', pausa: 2, salida: 'Duitama\nChivatá\nTunja', error: null },
  },
  'mapa-de-distancias': {
    'en-lista': { lineas: '1 2 3 4 5', pausa: 3, salida: '[-111, 0, 111, -111, 0, 111]', error: null },
    'en-arreglo': { lineas: '1 2 3 4 5', pausa: 3, salida: '[-999    0  999]', error: null },
  },
  'planta-por-filas': {
    'por-columna': { lineas: '1 2 3 4', pausa: 2, salida: '[-999  999   42]', error: null },
    'en-total': { lineas: '1 2 3 4', pausa: 2, salida: '42', error: null },
  },
  'libreta-de-saldos': {
    'pasan-dos': { lineas: '1 2 3 4 5 6 7', pausa: 4, salida: '1    Elena\n2    Tomás\nName: persona, dtype: object', error: null },
    'pasa-nadie': { lineas: '1 2 3 4 5 6 7', pausa: 4, salida: 'Series([], Name: persona, dtype: object)', error: null },
  },
};

type Informe = { visitas: VisitaReferencia[]; alVolver: VisitaReferencia | null; salida: string[]; excepcion: { clase: string; mensaje: string; linea: number } | null };
const programaDe = (v: Capitulo['variantes'][number]) => aplanar(v.instrucciones).map((l) => '    '.repeat(l.nivel) + codigo(l.instruccion));

/** Vuelta de cada visita, con la regla de `bloques.py`: cuenta las entradas al cuerpo; el `for` que lo agota, null. */
function vueltas(programa: readonly string[], lineas: readonly number[]): (number | null)[] {
  const salida: (number | null)[] = lineas.map(() => null);
  const sangria = (l: string) => l.length - l.trimStart().length;
  programa.forEach((texto, n) => {
    if (!texto.trimStart().startsWith('for ')) return;
    const cabecera = n + 1;
    let ultima = cabecera;
    while (ultima < programa.length && sangria(programa[ultima]!) > sangria(texto)) ultima += 1;
    let vuelta = 0;
    lineas.forEach((linea, i) => {
      if (linea === cabecera) {
        if (lineas[i + 1] === cabecera + 1) salida[i] = vuelta += 1;
      } else if (linea > cabecera && linea <= ultima) salida[i] = vuelta;
    });
  });
  return salida;
}

// El barrido (R17.3) no tiene filas escritas a mano: salen de CPython, que no conoce el motor. La pausa es la visita
// que declara el caso, y la vuelta didáctica de una función va antes de la línea a la que CPython dice volver.
const mezclas = delBanco.filter((c) => c.id.startsWith('barrido-'));
if (mezclas.length) {
  const variantes = mezclas.flatMap((c) => c.variantes.map((v) => [c.id, v] as const));
  const leidos = cpython(variantes.map(([, v]) => programaDe(v)));
  for (const [n, [capitulo, v]] of variantes.entries()) {
    const { visitas, alVolver, salida, excepcion } = leidos[n]!;
    const lineas = visitas.map((x) => String(x.linea));
    if (alVolver) {
      const llamada = aplanar(v.instrucciones).findIndex((l) => l.instruccion.op === 'llamar') + 1;
      lineas.splice(visitas.findIndex((x) => x.linea > llamada), 0, `v${llamada}`);
    }
    const punto = v.prediccion.pausaTras;
    const { linea, visita } = typeof punto === 'string' ? { linea: punto, visita: 1 } : punto;
    const pausa = lineas.flatMap((l, i) => (l === linea.slice(1) ? [i + 1] : []))[visita - 1]!;
    (FILAS[capitulo] ??= {})[v.id] = {
      lineas: lineas.join(' '),
      pausa,
      salida: salida.join('\n') || null,
      error: excepcion ? `${excepcion.clase}: ${excepcion.mensaje}` : null,
    };
  }
}

export const casosBanco: Caso[] = delBanco.flatMap((c) =>
  c.variantes.map((v): Caso => {
    const nombre = `${c.id}/${v.id}`;
    const fila = FILAS[c.id]?.[v.id];
    if (!fila) throw new Error(`Caso del banco ${nombre}: escribe su fila en FILAS (e2e/casos-banco.ts)`);
    const programa = programaDe(v);
    const marcas = fila.lineas.split(' ').map((x) => ({ didactico: x.startsWith('v'), linea: Number(x.replace('v', '')) }));
    const reales = vueltas(programa, marcas.filter((m) => !m.didactico).map((m) => m.linea));
    let n = 0;
    const visitas: Visita[] = marcas.map((m) => ({ ...m, vuelta: m.didactico ? null : reales[n++]! }));
    const [clase, ...resto] = fila.error?.split(': ') ?? [];
    return {
      capitulo: c.id,
      variante: v.id,
      nombre,
      codigo: programa,
      visitas,
      pasos: visitas.length,
      pausa: fila.pausa,
      salida: fila.salida?.split('\n') ?? [],
      excepcion: clase ? { clase, mensaje: resto.join(': '), linea: visitas.at(-1)!.linea } : null,
    };
  }),
);

let informes: Map<string, Informe> | undefined;
/** Lo que CPython vio en un caso del banco. Se ejecuta una vez por proceso y solo si una prueba lo pide. */
export function referenciaBanco(capitulo: string, variante: string): (Informe & { capitulo: string; variante: string; pasos: VisitaReferencia[] }) | undefined {
  if (!esDelBanco(capitulo)) return undefined;
  if (!informes) {
    const variantes = delBanco.flatMap((c) => c.variantes.map((v) => [`${c.id}/${v.id}`, v] as const));
    const leidos = cpython(variantes.map(([, v]) => programaDe(v)));
    informes = new Map(variantes.map(([nombre], i) => [nombre, leidos[i]!]));
  }
  const r = informes.get(`${capitulo}/${variante}`);
  return r && { ...r, capitulo, variante, pasos: r.visitas };
}
