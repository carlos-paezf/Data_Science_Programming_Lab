// Reserva del diagrama de arreglos, tablas y series: ancho y alto salen de los programas de todas las variantes, así
// que son los mismos en cada paso. En `em` de --m (la letra del diagrama) y de --f2 (la auxiliar). Puro, sin DOM.
import type { Dato, Estado, Lista, Operacion, Traza } from '../domain';

/** Los mismos valores que usa estilos.css en «Arreglos y tablas». */
const TITULO = 1.9;
const VALOR = 2.1;
const AUXILIAR = 1.35;
const HUECO = 0.5;
const MONO = 0.62;
/** Título de un objeto en su columna: el nombre, su rótulo y la clase del objeto debajo. */
const MARCA = 3;

const redondear = (n: number) => Math.round(n * 100) / 100;
const mayor = (xs: readonly number[]) => Math.max(0, ...xs);
const largo = (x: unknown) => (typeof x === 'boolean' ? (x ? 4 : 5) : String(x).length);

const valoresDe = (e: Estado) => [
  ...e.listas.flatMap((l) => l.elementos.map((x) => x.valor)),
  ...e.datos.flatMap((d) => (d.clase === 'ndarray' ? d.celdas : [])),
  ...e.nombres.flatMap(({ valor: v }) => (v.tipo === 'int64' ? [v.valor] : [])),
];

interface Alto { m: number; f: number }
const mas = (...xs: Alto[]): Alto => ({ m: xs.reduce((a, x) => a + x.m, 0), f: xs.reduce((a, x) => a + x.f, 0) });

/** Una lista o un arreglo de una dimensión: `estrecho`, con el título encima en vez de al lado. */
function altoDeHilera(nombres: number, vueltas: number, estrecho: boolean): Alto {
  const celdas = { m: vueltas * VALOR + 0.6, f: vueltas * AUXILIAR };
  if (estrecho) return mas(celdas, { m: TITULO * nombres + HUECO, f: 0 });
  // El título puede ser más alto que sus celdas cuando dos nombres llegan a la misma lista.
  return { m: Math.max(celdas.m, TITULO * nombres) + HUECO, f: Math.max(celdas.f, AUXILIAR) };
}

type Disposicion = 'ancho' | 'apilado' | 'apilado-dos-filas';

function altoDe({ nombres, listas, datos }: Estado, hechas: readonly Operacion[], disposicion: Disposicion): Alto {
  const estrecho = disposicion !== 'ancho';
  const cuantos = (id: string) => nombres.filter(({ valor: v }) => ('lista' in v && v.lista === id) || ('dato' in v && v.dato === id)).length;
  const detalles = hechas.map((o) => o.detalle);
  const vueltas = (l: Lista) => detalles.reduce((n, d) => (d.clase === 'repetir-lista' && d.a === l.id ? d.veces : n), 1);
  const reducidos = new Set<string | null>(detalles.flatMap((d) => (d.clase === 'reducir' ? [d.a] : [])));
  const modulo = { m: TITULO + HUECO, f: 0 };
  const deDato = (d: Dato): Alto => {
    if (d.clase === 'ndarray') {
      if (reducidos.has(d.id)) return { m: 0, f: 0 }; // va con su matriz
      if (d.forma.length === 1) return altoDeHilera(cuantos(d.id), 1, estrecho);
      // Título, rótulos de columna, filas con su hueco, el resultado y la línea que dice cómo cambia la forma.
      return { m: TITULO * 2 + d.forma[0]! * VALOR + VALOR + HUECO * 2 + 0.3, f: (d.forma[0]! + (estrecho ? 3 : 1)) * AUXILIAR };
    }
    if (d.clase === 'DataFrame') {
      const filas = d.indice.length;
      const propia = { m: TITULO + 3.4 + filas * VALOR + HUECO, f: 0 };
      return estrecho ? mas(propia, { m: TITULO + filas * VALOR + HUECO, f: 0 }) : propia;
    }
    return { m: 0, f: 0 }; // máscara y serie van con su tabla
  };
  if (datos.some((d) => d.clase === 'DataFrame')) {
    const lista = altoDeHilera(1, 1, true);
    const cabeza = disposicion === 'ancho' ? lista : mas(modulo, lista, ...(disposicion === 'apilado' ? [] : [lista]));
    return mas(cabeza, ...datos.map(deDato));
  }
  return mas(modulo, ...listas.map((l) => altoDeHilera(cuantos(l.id), vueltas(l), estrecho)), ...datos.map(deDato));
}

export function medidasDeDatos(trazas: readonly Traza[]): Record<`--${string}`, number> {
  const finales = trazas.map((t) => ({ estado: t.pasos.at(-1)!.estado, hechas: t.pasos.map((p) => p.operacion) }));
  const estados = finales.map((f) => f.estado);
  const datos = estados.flatMap((e) => e.datos);
  const nombre = mayor(estados.flatMap((e) => e.nombres.filter((v) => v.valor.tipo !== 'module').map((v) => v.nombre.length))) * MONO * 1.2 + 1.2;
  const caracteres = Math.max(1, ...estados.flatMap((e) => valoresDe(e).map(largo)));
  const celda = Math.max(3.2, caracteres * MONO * 1.3 + 0.6);
  // «columna», el rótulo de cada grupo, es lo más ancho que una celda apilada tiene encima.
  const celdaApilada = Math.max(3.4, caracteres * 0.61 + 0.5);
  const matrices = datos.flatMap((d) => (d.clase === 'ndarray' && d.forma.length === 2 ? [d.forma[1]!] : []));
  const tablas = datos.flatMap((d) => (d.clase === 'DataFrame' ? [d] : []));
  const columnaTabla = mayor(tablas.flatMap((t) => t.columnas.flatMap((c) => [c.nombre.length * MONO * 0.86 + 0.3, ...c.valores.map((v) => largo(v) * MONO + 1)])));
  // «False» es el valor más largo.
  const valorMascara = 5 * MONO * 1.15 + 0.8;
  const mascara = Math.max(nombre * 0.86, valorMascara);
  // Una lista repetida va por vueltas: su ancho es el de su origen.
  const porTanda = mayor(finales.flatMap((f) => {
    const repetidas = new Set<string>(f.hechas.flatMap((o) => (o.detalle.clase === 'repetir-lista' ? [o.detalle.a] : [])));
    return [...f.estado.listas.filter((l) => !repetidas.has(l.id)).map((l) => l.elementos.length), ...f.estado.datos.flatMap((d) => (d.clase === 'ndarray' && d.forma.length === 1 ? [d.forma[0]!] : []))];
  }));
  // Las dos listas de una tabla, con su rótulo, una junto a otra.
  const deLista = (tipo: 'str' | 'int') => {
    // Los textos se escriben con sus comillas.
    const n = mayor(estados.flatMap((e) => e.listas.flatMap((l) => l.elementos.flatMap((x) => (x.tipo === tipo ? [largo(x.valor) + (tipo === 'str' ? 2 : 0)] : [])))));
    const celda = Math.max(2.4, n * 0.6 + 0.4);
    return { n, celda, lista: Math.max(2.48 + porTanda * celda + (porTanda - 1) * 0.4 + 0.8, nombre + MARCA - 1.2) };
  };
  const [textos, enteros] = [deLista('str'), deLista('int')];
  const pareja = tablas.length ? textos.lista + enteros.lista + 0.6 : 0;
  const alto = (disposicion: Disposicion) => {
    const altos = finales.map((f) => altoDe(f.estado, f.hechas, disposicion));
    return { m: redondear(mayor(altos.map((a) => a.m))), f: redondear(mayor(altos.map((a) => a.f))) };
  };
  const [ancho, apilado, dosFilas] = [alto('ancho'), alto('apilado'), alto('apilado-dos-filas')];
  const titulo = nombre + MARCA;
  const columnas = Math.max(...matrices, ...tablas.map((t) => t.columnas.length), 1);
  return {
    '--caracteres': caracteres,
    '--celda': redondear(celda),
    '--celda-apilada': redondear(celdaApilada),
    '--caracteres-textos': Math.max(1, textos.n),
    '--celda-textos': redondear(textos.celda),
    '--celda-enteros': redondear(enteros.celda),
    '--lista-textos': redondear(textos.lista),
    '--lista-enteros': redondear(enteros.lista),
    '--ancho-pareja': redondear(pareja),
    '--columnas': columnas,
    '--columna-tabla': redondear(columnaTabla),
    '--mascara': redondear(mascara),
    '--mascara-apilada': redondear(valorMascara),
    '--titulo': redondear(titulo),
    // El ancho entero, con todo ya dibujado: decide si se apila y no cambia con el paso.
    '--ancho-datos': redondear(
      Math.max(
        tablas.length ? Math.max(5.6 + columnas * columnaTabla + mascara + 3.2 + Math.max(titulo, 13), 10.8 + pareja) : 0,
        matrices.length ? titulo + 4 + columnas * Math.max(celda, 4.4) + (columnas - 1) * 1.1 + 1.6 + celda : 0,
        tablas.length ? 0 : titulo + 5 + porTanda * (celda + 0.4) + 1,
      ),
    ),
    // Apilado, la letra cede hasta su mínimo para que esto quepa.
    '--ancho-apilado': redondear(
      Math.max(
        tablas.length ? 6.6 + columnas * columnaTabla + valorMascara : 0,
        matrices.length ? 2.8 + (columnas + 1) * celdaApilada + (columnas - 1) * 0.8 + 0.9 : 0,
        tablas.length || matrices.length ? 0 : 3.8 + porTanda * (celda + 0.4),
        titulo + 5,
      ),
    ),
    '--alto-m': ancho.m, '--alto-f': ancho.f,
    '--alto-m-apilado': apilado.m, '--alto-f-apilado': apilado.f,
    '--alto-m-pareja': dosFilas.m, '--alto-f-pareja': dosFilas.f,
  };
}
