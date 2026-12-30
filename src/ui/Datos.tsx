import type { CSSProperties, ReactNode } from 'react';
import { formatear, type Arreglo, type Celda, type Detalle, type Estado, type Lista, type Operacion, type Procedencia, type Serie, type Tabla, type Vinculo } from '../domain';

interface Props {
  estado: Estado;
  operacion: Operacion | null;
  /** Lo ejecutado hasta aquí: la operación que creó un objeto decide cómo se dibuja. */
  hechas: readonly Operacion[];
  nombre(v: Vinculo): ReactNode;
}

type De<C extends Detalle['clase']> = Extract<Detalle, { clase: C }>;
type Origen = De<'repetir-lista'> | De<'crear-arreglo'> | De<'multiplicar-celdas'>;

/** Una celda, en los atributos que comprueban las pruebas: «N1:0,2». */
const ref = ({ objeto, posicion }: Celda) => `${objeto ?? ''}:${posicion.join(',')}`;
const refs = (celdas: readonly Celda[]) => celdas.map(ref).join(' ');
/** Como la escribe Python: (3,) y (2, 3); sin ejes, (). */
export const enTupla = (forma: readonly number[]) => (forma.length === 1 ? `(${forma[0]},)` : `(${forma.join(', ')})`);
export const PYTHON = (v: string | number | boolean) => (typeof v === 'boolean' ? (v ? 'True' : 'False') : String(v));
/** Hasta aquí el nombre del resultado cabe también junto a sus celdas; uno más largo queda solo en su etiqueta. */
const NOMBRE_JUNTO = 4;
const en = (fila: number, columna: number | string): CSSProperties => ({ gridRow: fila, gridColumn: columna });

/**
 * Arreglos, tablas y series. Aquí no hay flechas: cada nombre rotula su objeto, y cada valor queda alineado con las
 * celdas de las que sale, con el operador entre ambos (DESIGN.md, «Arreglos y tablas»). Los enlaces son los de
 * `procedencia`; qué se dibuja lo decide la clase de la operación, nunca el caso.
 */
export default function Datos({ estado, operacion, hechas, nombre }: Props) {
  const d = operacion?.detalle;
  const actual = d && 'procedencia' in d ? d.procedencia : [];
  const leidas = new Set(actual.flatMap((p) => p.origenes).map(ref));
  const escritas = new Set(actual.map((p) => ref(p.destino)));
  const clase = (r: string) => (escritas.has(r) ? 'celda cambio' : leidas.has(r) ? 'celda lee' : 'celda');
  const detalles = hechas.map((o) => o.detalle);
  const hecho = <C extends Detalle['clase']>(c: C, cumple: (x: De<C>) => boolean = () => true) => detalles.find((x): x is De<C> => x.clase === c && cumple(x as De<C>));
  const chips = (id: string) => estado.nombres.filter(({ valor: v }) => ('lista' in v && v.lista === id) || ('dato' in v && v.dato === id)).map(nombre);
  const etiqueta = (chip: ReactNode) => <ul className="chips">{chip}</ul>;
  /** Las listas que llenan una tabla van una junto a otra, sobre ella. */
  const enPareja = hecho('importar', (x) => x.modulo === 'pandas') !== undefined;
  /** Marca que un objeto se acaba de crear: entra entero. */
  const recien = (id: string) => (operacion?.destino && estado.nombres.some(({ nombre: n, valor: v }) => n === operacion.destino && (('dato' in v && v.dato === id) || ('lista' in v && v.lista === id))) && d?.clase !== 'compartir' ? ' recien' : '');

  const celda = (r: string, valor: string, arriba: ReactNode, de: readonly Celda[] | undefined, estilo?: CSSProperties) => (
    <div key={r} className={clase(r)} data-ref={r} data-de={de && refs(de)} style={estilo}>
      {arriba !== null && <span className="pos">{arriba}</span>}
      <span className="valor">{valor}</span>
    </div>
  );

  /** Una lista o un arreglo de una dimensión. Una lista repetida va por vueltas, cada una bajo su origen. */
  const hilera = (o: Lista | Arreglo, origen?: Origen) => {
    const deLista = 'elementos' in o;
    const valores = deLista ? o.elementos.map((e) => formatear(e, 'repr')) : o.celdas.map(String);
    const vueltas = origen?.clase === 'repetir-lista' ? origen.veces : 1;
    const largo = valores.length / vueltas;
    const enlace = (k: number) => origen?.procedencia.find((p) => p.destino.posicion[0] === k)?.origenes;
    const arriba = (k: number) => (origen?.clase === 'multiplicar-celdas' ? `×${origen.factor}` : origen?.clase === 'crear-arreglo' && origen.lista ? '↓' : k);
    return (
      <div key={o.id} className={`bloque-dato${enPareja && deLista && o.elementos.some((e) => e.tipo === 'str') ? ' de-textos' : ''}${recien(o.id)}`} data-objeto={o.id}>
        <div className="titulo-dato">
          {etiqueta(chips(o.id))}
          {!enPareja && <span className="clase-dato">{deLista ? `lista ${o.id}` : `arreglo ${o.dtype} ${enTupla(o.forma)}`}</span>}
        </div>
        <div className={deLista ? 'hilera de-lista' : 'hilera de-arreglo'}>
          {Array.from({ length: vueltas }, (_, v) => (
            <div key={v} className="tanda">
              <span className="rotulo-tanda">{enPareja ? `lista ${o.id}` : vueltas > 1 ? `vuelta ${v + 1}` : origen?.clase === 'crear-arreglo' && origen.lista ? 'copia' : origen?.clase === 'multiplicar-celdas' ? 'cada valor' : null}</span>
              <div className="celdas-dato">
                {valores.slice(v * largo, (v + 1) * largo).map((x, i) => celda(`${o.id}:${v * largo + i}`, x, arriba(v * largo + i), enlace(v * largo + i)))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  /** Un arreglo de dos dimensiones y, cuando ya se sumó, sus grupos con el resultado de cada uno al lado. */
  const matriz = (a: Arreglo) => {
    const [filas, columnas] = a.forma as [number, number];
    const suma = hecho('reducir', (x) => x.de === a.id);
    // Las pistas alternan celda y hueco: en el hueco va el operador.
    const [fila, columna] = [(f: number) => 2 + f * 2, (c: number) => 2 + c * 2];
    const [ultimaFila, ultimaColumna] = [fila(filas - 1), columna(columnas - 1)];
    const resultado = estado.nombres.find((v) => v.nombre === hechas.find((o) => o.detalle === suma)?.destino);
    const nuevo = d === suma;
    const caja = ({ origenes }: Procedencia): CSSProperties => {
      const [f, c] = [origenes.map((o) => o.posicion[0]!), origenes.map((o) => o.posicion[1]!)];
      return {
        gridRow: `${suma!.eje === 1 ? fila(f[0]!) : 1} / ${fila(Math.max(...f)) + 1}`,
        gridColumn: `${suma!.eje === 0 ? columna(c[0]!) : 1} / ${columna(Math.max(...c)) + 1}`,
      };
    };
    const lugar = (n: number): CSSProperties =>
      suma!.eje === 0 ? en(ultimaFila + 2, columna(n)) : suma!.eje === 1 ? en(fila(n), ultimaColumna + 2) : { gridRow: `2 / ${ultimaFila + 1}`, gridColumn: ultimaColumna + 2 };
    const igual = (n: number): CSSProperties =>
      suma!.eje === 0 ? en(ultimaFila + 1, columna(n)) : suma!.eje === 1 ? en(fila(n), ultimaColumna + 1) : { gridRow: `2 / ${ultimaFila + 1}`, gridColumn: ultimaColumna + 1 };
    const hasta = (n: number) => Array.from({ length: n }, (_, k) => k);
    const marca = suma ? ' de-grupo' : '';
    return (
      <div key={a.id} className={`bloque-dato de-matriz${recien(a.id)}`} data-objeto={a.id}>
        <div className="titulo-dato">
          {etiqueta(chips(a.id))}
          <span className="clase-dato">{`arreglo ${a.dtype} ${enTupla(a.forma)}`}</span>
        </div>
        <div className="matriz" style={{ '--columnas': columnas, '--filas': filas } as CSSProperties}>
          {suma?.procedencia.map((p, n) => (
            <div key={`g${n}`} className={`grupo${suma.eje === 0 ? ' por-columna' : ''}${nuevo ? ' lee' : ''}`} data-grupo={refs(p.origenes)} style={caja(p)} />
          ))}
          {hasta(columnas).map((c) => (
            <span key={`c${c}`} className={`eje de-columna${suma?.eje === 0 ? marca : ''}`} style={en(1, columna(c))}>{`columna ${c}`}</span>
          ))}
          {hasta(filas).map((f) => (
            <span key={`f${f}`} className={`eje${suma?.eje === 1 ? marca : ''}`} style={en(fila(f), 1)}>{`fila ${f}`}</span>
          ))}
          {hasta(filas).flatMap((f) => hasta(columnas).map((c) => celda(`${a.id}:${f},${c}`, String(a.celdas[f * columnas + c]), null, undefined, en(fila(f), columna(c)))))}
          {/* Un «+» entre cada dos celdas vecinas del mismo grupo. Sin eje, los renglones se unen una sola vez. */}
          {suma && suma.eje !== 0 && hasta(filas).flatMap((f) => hasta(columnas - 1).map((c) => <span key={`h${f}${c}`} className="operador" style={en(fila(f), columna(c) + 1)}>+</span>))}
          {suma?.eje === 0 && hasta(filas - 1).flatMap((f) => hasta(columnas).map((c) => <span key={`v${f}${c}`} className="operador" style={en(fila(f) + 1, columna(c))}>+</span>))}
          {suma?.eje === null && hasta(filas - 1).map((f) => <span key={`v${f}`} className="operador" style={en(fila(f) + 1, `2 / ${ultimaColumna + 1}`)}>+</span>)}
          {suma?.valores.map((v, n) => {
            const { destino, origenes } = suma.procedencia[n]!;
            const r = ref(destino);
            return [
              <span key={`i${n}`} className="operador" style={igual(n)}>=</span>,
              celda(r, String(v), null, origenes, lugar(n)),
            ];
          })}
          {suma && resultado && resultado.nombre.length <= NOMBRE_JUNTO && <code className="de-resultado" style={suma.eje === 0 ? en(ultimaFila + 2, 1) : en(1, ultimaColumna + 2)}>{resultado.nombre}</code>}
        </div>
        {suma && resultado && (
          <div className="titulo-dato de-suma" data-objeto={suma.a ?? undefined}>
            {etiqueta(nombre(resultado))}
            <span className="clase-dato">{suma.a === null ? 'número int64' : `arreglo int64 ${enTupla(suma.formaA)}`}</span>
            <span className="cambio-forma">
              {`forma ${enTupla(suma.formaDe)} → ${enTupla(suma.formaA)}: `}
              {suma.eje === 0 && `desaparece el eje 0, el de las ${filas} filas`}
              {suma.eje === 1 && `desaparece el eje 1, el de las ${columnas} columnas`}
              {suma.eje === null && 'desaparecen los dos ejes'}
            </span>
          </div>
        )}
      </div>
    );
  };

  /** Una tabla con su máscara como una columna más, fila a fila, y la serie elegida a la misma altura. */
  const tabla = (t: Tabla) => {
    const llenado = hecho('crear-tabla', (x) => x.dato === t.id);
    const mascara = hecho('enmascarar', (x) => x.de === t.id);
    const filtro = hecho('filtrar', (x) => x.de === t.id);
    const serieDe = (id: string | undefined) => estado.datos.find((x): x is Serie => x.id === id && x.clase === 'Series');
    const [m, s] = [serieDe(mascara?.a), serieDe(filtro?.a)];
    const fuera = (fila: number) => filtro?.descartadas.includes(fila) ?? false;
    const columnaMascara = t.columnas.length + 2;
    // En ancho, la serie empieza a la altura de la primera fila que conserva.
    const primera = filtro?.procedencia[0]?.origenes[0]?.posicion[0] ?? 0;
    return (
      <div key={t.id} className={`bloque-dato de-tabla${recien(t.id)}`} data-objeto={t.id}>
        <div className="titulo-dato">
          {etiqueta(chips(t.id))}
          <span className="clase-dato">tabla</span>
        </div>
        <div className="tabla-dato">
          <span className="eje" style={en(1, 1)}>índice</span>
          {t.columnas.map((c, n) => <code key={c.nombre} className="eje" style={en(1, n + 2)}>{c.nombre}</code>)}
          {t.indice.map((fila, f) => (
            <div key={fila} className={fuera(fila) ? 'fila-dato fuera' : 'fila-dato'} data-fila={fila} style={{ gridRow: f + 2 }}>
              <span className="etiqueta-fila" style={en(1, 1)}>{fila}</span>
              {t.columnas.map((c, n) => celda(`${t.id}:${f},${n}`, PYTHON(c.valores[f]!), null, llenado?.procedencia.find((p) => p.destino.posicion[0] === f && p.destino.posicion[1] === n)?.origenes, en(1, n + 2)))}
              {m && celda(`${m.id}:${f}`, PYTHON(m.valores[f]!), null, mascara!.procedencia[f]!.origenes, en(1, columnaMascara))}
              {filtro && <span className="destino-fila" style={en(1, columnaMascara + 1)}>{fuera(fila) ? 'fuera' : 'pasa'}</span>}
              {filtro && !fuera(fila) && <span className="paso-fila" style={en(1, columnaMascara + 2)}>→</span>}
            </div>
          ))}
          {m && (
            <div className="titulo-dato de-mascara" data-objeto={m.id} style={en(1, columnaMascara)}>
              {etiqueta(chips(m.id))}
              <code>{`${mascara!.operador} ${mascara!.umbral}`}</code>
            </div>
          )}
        </div>
        {s && (
          <div className={`de-serie${recien(s.id)}`} data-objeto={s.id} style={{ '--primera': primera } as CSSProperties}>
            <div className="titulo-dato">
              {etiqueta(chips(s.id))}
              <span className="clase-dato">{`serie ${s.dtype}, de ${s.nombre}`}</span>
            </div>
            <div className="filas-serie">
              {s.valores.length === 0 && <span className="hueco">sin filas</span>}
              {s.valores.map((v, k) => {
                const { origenes } = filtro!.procedencia[k]!;
                const anterior = k ? filtro!.procedencia[k - 1]!.origenes[0]!.posicion[0]! : primera - 1;
                return (
                  <div key={s.indice[k]} className="fila-dato" style={{ '--salto': origenes[0]!.posicion[0]! - anterior - 1 } as CSSProperties}>
                    <span className="etiqueta-fila">{s.indice[k]}</span>
                    {celda(`${s.id}:${k}`, PYTHON(v), null, origenes)}
                    <span className="viene-de">{`de la fila ${s.indice[k]}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const vectores = estado.datos.filter((x): x is Arreglo => x.clase === 'ndarray' && x.forma.length === 1 && !hecho('reducir', (r) => r.a === x.id));
  const repeticion = (l: Lista) => hecho('repetir-lista', (x) => x.a === l.id);
  const modulos = estado.nombres.filter((v) => v.valor.tipo === 'module');
  return (
    <div className="estructura">
      <div className={enPareja ? 'cabeza-datos en-pareja' : 'cabeza-datos'}>
        {modulos.length > 0 && <ul className="modulos">{modulos.map(nombre)}</ul>}
        {estado.listas.filter((l) => !repeticion(l)).map((l) => hilera(l))}
      </div>
      {vectores.map((a) => hilera(a, hecho('multiplicar-celdas', (x) => x.a === a.id) ?? hecho('crear-arreglo', (x) => x.dato === a.id)))}
      {estado.listas.filter(repeticion).map((l) => hilera(l, repeticion(l)))}
      {estado.datos.filter((x): x is Arreglo => x.clase === 'ndarray' && x.forma.length === 2).map(matriz)}
      {estado.datos.filter((x): x is Tabla => x.clase === 'DataFrame').map(tabla)}
    </div>
  );
}
