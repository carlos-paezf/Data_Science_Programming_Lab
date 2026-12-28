// Forma de un programa declarativo: aplanado, linealidad y reglas que debe cumplir antes de ejecutarse.
import type { Capitulo } from '../content/tipos';
import { ladoAusente } from './ausente';
import { esEntero } from './entero';
import { ConfiguracionInvalida } from './errores';
import { formatear } from './formato';
import type { Instruccion, PuntoTraza } from './tipos';

export interface LineaPrograma {
  readonly instruccion: Instruccion;
  readonly nivel: number; // sangría: 0 fuera de todo bloque
}

/** Cada instrucción una vez, en orden de fuente, con su nivel. */
export function aplanar(programa: readonly Instruccion[], nivel = 0): LineaPrograma[] {
  return programa.flatMap((instruccion) => [
    { instruccion, nivel },
    ...('cuerpo' in instruccion ? aplanar(instruccion.cuerpo, nivel + 1) : []),
  ]);
}

/** Sin `para`, `si` ni `definir`: cada línea se visita una vez y en orden. */
export const esLineal = (programa: readonly Instruccion[]): boolean => !programa.some((i) => 'cuerpo' in i);

/** Forma del diagrama. */
export type Forma = 'escalares' | 'una-lista' | 'dos-listas' | 'diccionario' | 'ciclo' | 'funcion';
/** Forma de programa admitida: la que se ha ensayado entera (R16). */
export type IdForma = 'conversion' | 'lectura' | 'dos-nombres' | 'diccionario' | 'ciclo-filtro' | 'ciclo-salida' | 'funcion';

type Op = Instruccion['op'];

interface Alternativa {
  readonly op: Op;
  /** Un rótulo por cada nombre de la sentencia, en el orden de `nombresDe`: igual rótulo, igual nombre; distinto, distinto. */
  readonly nombres: readonly string[];
  /** Lo que además se exige de sus valores: null si lo cumple. */
  readonly pide?: (i: Instruccion) => string | null;
}
export interface LineaForma {
  readonly nivel: number;
  readonly alternativas: readonly Alternativa[];
}
export interface DefinicionForma {
  readonly id: IdForma;
  readonly diagrama: Forma;
  /** Fila de la tabla de R16 y de la guía. */
  readonly descripcion: string;
  readonly programas: readonly (readonly LineaForma[])[];
  /** R17.1: dónde puede ir `pausaTras` (líneas contadas desde 1; en un `for`, solo mientras toma un dato). */
  readonly pausas: { readonly lineas: readonly number[]; readonly donde: string };
}

const alt = (op: Op, nombres: readonly string[], pide?: Alternativa['pide']): Alternativa =>
  pide ? { op, nombres, pide } : { op, nombres };
const linea = (nivel: number, ...alternativas: Alternativa[]): LineaForma => ({ nivel, alternativas });

const todos = (tipo: 'string' | 'number') => (i: Instruccion) =>
  i.op === 'asignar-lista' && i.elementos.some((x) => typeof x !== tipo)
    ? `todos los elementos deben ser ${tipo === 'string' ? 'textos' : 'enteros'}`
    : null;
const conDatos = (tipo?: 'string' | 'number') => (i: Instruccion) =>
  i.op === 'asignar-lista' && !i.elementos.length ? 'la lista no puede estar vacía' : tipo ? todos(tipo)(i) : null;
const literalDe = (tipo: 'string' | 'number') => (i: Instruccion) =>
  i.op === 'asignar-literal' && typeof i.valor !== tipo ? `se asigna ${tipo === 'string' ? 'un texto' : 'un entero'}` : null;
const vaciaAlEmpezar = (i: Instruccion) => (i.op === 'asignar-lista' && i.elementos.length ? 'la lista de resultados empieza vacía' : null);
const condicionDe = (clase: 'comparar' | 'vacia') => (i: Instruccion) =>
  i.op === 'si' && i.condicion.clase !== clase ? `la condición debe ser «if ${clase === 'vacia' ? 'not lista' : 'dato > número'}»` : null;

const acceso = (ultima: Alternativa): readonly LineaForma[] => [
  linea(0, alt('asignar-lista', ['lista'], todos('string'))),
  linea(0, alt('asignar-literal', ['i'], literalDe('number'))),
  linea(0, alt('leer-indice', ['leido', 'lista', 'i'])),
  linea(0, ultima),
];

/** La lista cerrada: toda otra combinación se rechaza. */
export const FORMAS: readonly DefinicionForma[] = [
  {
    id: 'conversion',
    diagrama: 'escalares',
    descripcion: 'asignar un texto; convertir y multiplicar, o multiplicar; print()',
    pausas: { lineas: [1], donde: 'tras asignar el texto (L1)' },
    programas: [[
      linea(0, alt('asignar-literal', ['texto'], literalDe('string'))),
      linea(0, alt('convertir-multiplicar', ['resultado', 'texto']), alt('repetir', ['resultado', 'texto'])),
      linea(0, alt('imprimir', ['resultado'])),
    ]],
  },
  {
    id: 'lectura',
    diagrama: 'una-lista',
    descripcion: 'una lista de textos; asignar un entero como índice; leer ese índice; print(), o convertir y multiplicar lo leído',
    pausas: { lineas: [2, 3], donde: 'tras asignar el índice (L2) o tras leerlo sin error (L3)' },
    programas: [
      acceso(alt('imprimir', ['leido'])),
      acceso(alt('convertir-multiplicar', ['resultado', 'leido'])),
    ],
  },
  {
    id: 'dos-nombres',
    diagrama: 'dos-listas',
    descripcion: 'una lista de enteros; compartir o copiar; escribir un índice en el segundo nombre; print() del primero',
    pausas: { lineas: [2], donde: 'tras compartir o copiar (L2)' },
    programas: [[
      linea(0, alt('asignar-lista', ['lista'], conDatos('number'))),
      linea(0, alt('compartir', ['otro', 'lista']), alt('copiar', ['otro', 'lista'])),
      linea(0, alt('escribir-indice', ['otro'])),
      linea(0, alt('imprimir', ['lista'])),
    ]],
  },
  {
    id: 'diccionario',
    diagrama: 'diccionario',
    descripcion: 'un diccionario de tuplas; leer una clave; leer una posición; print()',
    pausas: { lineas: [1], donde: 'tras crear el diccionario (L1)' },
    programas: [[
      linea(0, alt('asignar-diccionario', ['diccionario'])),
      linea(0, alt('leer-clave', ['tupla', 'diccionario'])),
      linea(0, alt('leer-posicion', ['valor', 'tupla'])),
      linea(0, alt('imprimir', ['valor'])),
    ]],
  },
  {
    id: 'ciclo-filtro',
    diagrama: 'ciclo',
    descripcion: 'lista de enteros; lista vacía; for con un if que compara el dato y append; print() al final',
    pausas: { lineas: [2, 3], donde: 'tras crear la lista de resultados (L2) o cuando el for toma un dato (L3)' },
    programas: [[
      linea(0, alt('asignar-lista', ['datos'], todos('number'))),
      linea(0, alt('asignar-lista', ['elegidos'], vaciaAlEmpezar)),
      linea(0, alt('para', ['dato', 'datos'])),
      linea(1, alt('si', ['dato'], condicionDe('comparar'))),
      linea(2, alt('agregar', ['elegidos', 'dato'])),
      linea(0, alt('imprimir', ['elegidos'])),
    ]],
  },
  {
    id: 'ciclo-salida',
    diagrama: 'ciclo',
    descripcion: 'lista con datos; for que solo imprime la variable',
    pausas: { lineas: [2], donde: 'cuando el for toma un dato (L2)' },
    programas: [[
      linea(0, alt('asignar-lista', ['datos'], conDatos())),
      linea(0, alt('para', ['dato', 'datos'])),
      linea(1, alt('imprimir', ['dato'])),
    ]],
  },
  {
    id: 'funcion',
    diagrama: 'funcion',
    descripcion: 'una función con if not, return None y return del promedio; lista de enteros; una llamada asignada; print()',
    pausas: { lineas: [6], donde: 'en la llamada, al entrar en la función (L6, visita 1)' },
    programas: [[
      linea(0, alt('definir', ['funcion', 'parametro'])),
      linea(1, alt('si', ['parametro'], condicionDe('vacia'))),
      linea(2, alt('devolver-none', [])),
      linea(1, alt('devolver-media', ['parametro'])),
      linea(0, alt('asignar-lista', ['lista'], todos('number'))),
      linea(0, alt('llamar', ['resultado', 'funcion', 'lista'])),
      linea(0, alt('imprimir', ['resultado'])),
    ]],
  },
];

/** Cómo se nombra cada sentencia en un rechazo. */
const NOMBRE_DE: Record<Op, string> = {
  'asignar-literal': 'una asignación',
  'asignar-lista': 'una lista',
  repetir: 'una multiplicación de texto',
  'convertir-multiplicar': 'int() y multiplicar',
  'leer-indice': 'leer un índice',
  compartir: 'compartir una lista',
  copiar: 'copy()',
  'escribir-indice': 'escribir un índice',
  imprimir: 'print()',
  'asignar-diccionario': 'un diccionario',
  'leer-clave': 'leer una clave',
  'leer-posicion': 'leer una posición',
  para: 'un for',
  si: 'un if',
  agregar: 'append()',
  definir: 'def',
  'devolver-none': 'return None',
  'devolver-media': 'return del promedio',
  llamar: 'una llamada',
};

/** Los nombres que escribe o lee una sentencia, en orden fijo. */
function nombresDe(i: Instruccion): readonly string[] {
  switch (i.op) {
    case 'asignar-literal':
    case 'asignar-lista':
    case 'asignar-diccionario':
    case 'imprimir':
      return [i.nombre];
    case 'repetir':
    case 'convertir-multiplicar':
    case 'compartir':
    case 'copiar':
      return [i.destino, i.origen];
    case 'leer-indice':
      return [i.destino, i.lista, i.indice];
    case 'escribir-indice':
      return [i.lista];
    case 'leer-clave':
      return [i.destino, i.diccionario];
    case 'leer-posicion':
      return [i.destino, i.tupla];
    case 'para':
      return [i.variable, i.lista];
    case 'si':
      return [i.condicion.nombre];
    case 'agregar':
      return [i.lista, i.elemento];
    case 'definir':
      return [i.funcion, i.parametro];
    case 'devolver-none':
      return [];
    case 'devolver-media':
      return [i.lista];
    case 'llamar':
      return [i.destino, i.funcion, i.argumento];
  }
}

/** Cuántas líneas encajan y por qué falla la primera que no; motivo null si encaja entero. */
function cotejar(lineas: readonly LineaPrograma[], forma: readonly LineaForma[]): { encajan: number; motivo: string | null } {
  const ligados = new Map<string, string>(); // rótulo → nombre
  const esperada = (l: LineaForma) => `${l.alternativas.map((a) => NOMBRE_DE[a.op]).join(' o ')}${l.nivel ? ` con sangría ${l.nivel}` : ''}`;
  for (let n = 0; n < Math.max(lineas.length, forma.length); n++) {
    const no = (motivo: string) => ({ encajan: n, motivo });
    const real = lineas[n];
    const linea = forma[n];
    if (!linea) return no(`sobra la línea L${n + 1} (${NOMBRE_DE[real!.instruccion.op]})`);
    if (!real) return no(`falta ${esperada(linea)} en L${n + 1}`);
    const { instruccion: i, nivel } = real;
    const a = linea.alternativas.find((x) => x.op === i.op);
    if (!a || nivel !== linea.nivel) return no(`en L${n + 1} se esperaba ${esperada(linea)} y hay ${NOMBRE_DE[i.op]}`);
    const falta = a.pide?.(i);
    if (falta) return no(`en L${n + 1}, ${falta}`);
    for (const [k, nombre] of nombresDe(i).entries()) {
      const rotulo = a.nombres[k]!;
      const ligado = ligados.get(rotulo);
      if (ligado === undefined) {
        if ([...ligados.values()].includes(nombre)) return no(`en L${n + 1}, «${nombre}» ya nombra otra cosa: falta un nombre distinto`);
        ligados.set(rotulo, nombre);
      } else if (ligado !== nombre) return no(`en L${n + 1}, falta «${ligado}» donde hay «${nombre}»`);
    }
  }
  return { encajan: forma.length, motivo: null };
}

/** Sentencias del programa que la forma también tiene, cada una una vez. */
function compartidas(lineas: readonly LineaPrograma[], forma: readonly LineaForma[]): number {
  const libres = [...forma];
  return lineas.filter(({ instruccion }) => {
    const k = libres.findIndex((l) => l.alternativas.some((a) => a.op === instruccion.op));
    if (k >= 0) libres.splice(k, 1);
    return k >= 0;
  }).length;
}

/** La forma a la que pertenece el programa. Si ninguna, explica la diferencia con la más parecida. */
export function formaDe(programa: readonly Instruccion[]): DefinicionForma {
  const lineas = aplanar(programa);
  // La más parecida: la que comparte más sentencias; a igualdad, la que tiene las mismas líneas (falla solo una
  // condición, como una lista vacía), luego más líneas seguidas desde la primera y el largo más próximo.
  let cerca: { id: IdForma; parecido: number; motivo: string } | null = null;
  for (const forma of FORMAS)
    for (const patron of forma.programas) {
      const { encajan, motivo } = cotejar(lineas, patron);
      if (motivo === null) return forma;
      const mismas = patron.length === lineas.length && patron.every((l, n) => l.nivel === lineas[n]!.nivel && l.alternativas.some((a) => a.op === lineas[n]!.instruccion.op));
      const parecido = compartidas(lineas, patron) * 1000 + (mismas ? 500 : 0) + encajan * 10 - Math.abs(patron.length - lineas.length);
      if (!cerca || parecido > cerca.parecido) cerca = { id: forma.id, parecido, motivo };
    }
  throw new ConfiguracionInvalida(`El programa no es de ninguna forma admitida. La más parecida es «${cerca!.id}»: ${cerca!.motivo}`);
}

export const formaDePrograma = (programa: readonly Instruccion[]): Forma => formaDe(programa).diagrama;

function invalido(i: Instruccion, motivo: string): never {
  throw new ConfiguracionInvalida(`${i.id}: ${motivo}`);
}

/** Los tamaños ensayados (R16.5). Para subir uno se añade antes un ejemplar del banco que lo alcance. */
export const LIMITES = Object.freeze({
  elementos: 3, // por lista: con cuatro textos las palabras se parten en estrecho y el cierre de una función no cabe
  elementosCicloFiltro: 4, // la única excepción: el ciclo que filtra, ya publicado con 4
  listaDeTextos: 19, // en `lectura`, suma de caracteres: hasta ahí «nombre = [...]» ocupa un renglón a 390 px
  enteroDosNombres: 2, // en `dos-nombres`, caracteres de un entero con su signo (-9 a 99): las dos listas caben a 320 px
  claves: 2, // de un diccionario
  valores: 2, // por tupla
  texto: 7, // caracteres de un texto, como la parada más larga publicada
  clave: 8, // caracteres de una clave
  nombre: 9, // caracteres de un nombre; 'resultado' y 'aceptados' ya están publicados
  cifras: 3, // de un entero
  veces: 5, // repeticiones de un texto
  resultado: 6, // caracteres de un promedio o de un producto, con signo y punto
});
const MAYOR_ENTERO = 10 ** LIMITES.cifras - 1;

const RESERVADAS = new Set(
  ('False None True and as assert async await break class continue def del elif else except finally for from global if import in is ' +
    'lambda nonlocal not or pass raise return try while with yield print int sum len').split(' '),
);
/** Caracteres que Python escribe tal cual en repr(), y sin dígitos de otros alfabetos, que int() admitiría. */
const TEXTO = /^(?: |[^\p{C}\p{Z}])*$/u;
const OTRO_DIGITO = /(?![0-9])\p{Nd}/u;

function revisarValores(i: Instruccion): void {
  for (const nombre of nombresDe(i)) {
    if (!/^[A-Za-z_]\w*$/.test(nombre) || nombre.startsWith('__') || RESERVADAS.has(nombre))
      invalido(i, `«${nombre}» no sirve como nombre: solo admite letras sin tilde ni ñ, dígitos y guion bajo, no empieza por dígito ni por «__» y no es una palabra de Python`);
    if (nombre.length > LIMITES.nombre) invalido(i, `«${nombre}» pasa de ${LIMITES.nombre} caracteres por nombre`);
  }
  const entero = (n: number) => {
    if (!Number.isInteger(n) || Object.is(n, -0)) invalido(i, `solo se admiten enteros: ${n}`);
    if (Math.abs(n) > MAYOR_ENTERO) invalido(i, `los enteros tienen como máximo ${LIMITES.cifras} cifras`);
  };
  const texto = (t: string, maximo: number, que: string) => {
    if (!t.length) invalido(i, `${que} no puede estar vacío`);
    if (t.length > maximo) invalido(i, `${que} admite como máximo ${maximo} caracteres`);
    if (!TEXTO.test(t) || OTRO_DIGITO.test(t)) invalido(i, `${que} solo admite caracteres visibles, con dígitos del 0 al 9`);
    // Cambian cómo lo escribe Python y ningún ejemplar los ensaya (R16.8).
    if (/["'\\]/.test(t)) invalido(i, `${que} no admite comillas ni barra invertida`);
  };
  const valor = (x: string | number) => (typeof x === 'string' ? texto(x, LIMITES.texto, 'un texto') : entero(x));
  switch (i.op) {
    case 'asignar-literal':
      valor(i.valor);
      break;
    case 'asignar-lista':
      i.elementos.forEach(valor);
      if (new Set(i.elementos.map((x) => typeof x)).size > 1) invalido(i, 'una lista no mezcla textos y enteros');
      break;
    case 'asignar-diccionario':
      if (!i.entradas.length || i.entradas.some((e) => !e.valores.length))
        invalido(i, 'el diccionario necesita al menos una entrada y cada tupla al menos un valor');
      if (i.entradas.length > LIMITES.claves) invalido(i, `un diccionario tiene como máximo ${LIMITES.claves} claves`);
      if (i.entradas.length < LIMITES.claves) invalido(i, `un diccionario tiene exactamente ${LIMITES.claves} claves`);
      if (new Set(i.entradas.map((e) => e.clave)).size !== i.entradas.length) invalido(i, 'hay claves repetidas');
      for (const e of i.entradas) {
        texto(e.clave, LIMITES.clave, 'una clave');
        if (e.valores.length > LIMITES.valores) invalido(i, `una tupla tiene como máximo ${LIMITES.valores} valores`);
        if (e.valores.length < LIMITES.valores) invalido(i, `una tupla tiene exactamente ${LIMITES.valores} valores`);
        e.valores.forEach(entero);
      }
      break;
    case 'leer-clave':
      texto(i.clave, LIMITES.clave, 'una clave');
      break;
    case 'repetir':
      entero(i.veces);
      if (i.veces < 1 || i.veces > LIMITES.veces) invalido(i, `un texto se repite de 1 a ${LIMITES.veces} veces`);
      break;
    case 'convertir-multiplicar':
      entero(i.factor);
      if (i.factor < 1) invalido(i, `el factor es 1 o más: ${i.factor}`);
      break;
    case 'leer-posicion':
      entero(i.indice);
      break;
    case 'escribir-indice':
      entero(i.indice);
      entero(i.valor);
      break;
    case 'si':
      if (i.condicion.clase === 'comparar') entero(i.condicion.umbral);
      break;
  }
}

/** Los tamaños que dependen de dos líneas: el texto repetido, el entero que se lee de un texto, el producto y el promedio. */
function revisarResultados(programa: readonly Instruccion[]): void {
  const todas = aplanar(programa).map((l) => l.instruccion);
  const textos = todas
    .flatMap((i) => (i.op === 'asignar-literal' ? [i.valor] : i.op === 'asignar-lista' ? i.elementos : []))
    .filter((x) => typeof x === 'string');
  // Las tuplas de un diccionario no rotulan posiciones negativas y ningún ejemplar las ensaya.
  const porTupla = Math.max(0, ...todas.flatMap((i) => (i.op === 'asignar-diccionario' ? i.entradas.map((e) => e.valores.length) : [])));
  for (const i of todas) {
    if (i.op === 'leer-posicion' && i.indice < 0)
      invalido(i, `una posición de tupla se cuenta desde 0: ${i.indice} no está admitida; para enseñar IndexError usa una posición desde ${porTupla}`);
    if (i.op === 'repetir' && textos.some((t) => t.length * i.veces > LIMITES.texto))
      invalido(i, `el texto repetido pasaría de ${LIMITES.texto} caracteres`);
    if (i.op === 'convertir-multiplicar' && textos.some((t) => esEntero(t) && Math.abs(Number(t.replace(/_/g, ''))) > MAYOR_ENTERO))
      invalido(i, `int() daría un entero de más de ${LIMITES.cifras} cifras`);
    if (i.op === 'convertir-multiplicar')
      for (const t of textos.filter(esEntero)) {
        const producto = String(Number(t.replace(/_/g, '')) * i.factor);
        if (producto.length > LIMITES.resultado)
          invalido(i, `int("${t}") * ${i.factor} daría ${producto}, de más de ${LIMITES.resultado} caracteres: usa un número o un factor menor`);
      }
    if (i.op === 'devolver-media')
      for (const lista of todas.flatMap((x) => (x.op === 'asignar-lista' && x.elementos.length ? [x.elementos as readonly number[]] : []))) {
        const media = formatear({ tipo: 'float', valor: lista.reduce((a, x) => a + x, 0) / lista.length }, 'repr');
        if (media.length > LIMITES.resultado)
          invalido(i, `el promedio de [${lista.join(', ')}] daría ${media}, de más de ${LIMITES.resultado} caracteres: cambia los datos para que la división termine antes`);
      }
  }
}

export function validarPrograma(programa: readonly Instruccion[]): void {
  aplanar(programa).forEach(({ instruccion }, n) => {
    if (instruccion.id !== `L${n + 1}`) invalido(instruccion, `se esperaba el identificador L${n + 1}`);
    revisarValores(instruccion);
  });
  const { id } = formaDe(programa);
  const elementos = id === 'ciclo-filtro' ? LIMITES.elementosCicloFiltro : LIMITES.elementos;
  for (const { instruccion: i } of aplanar(programa))
    if (i.op === 'asignar-lista' && i.elementos.length > elementos)
      invalido(i, `en la forma «${id}» una lista tiene como máximo ${elementos} elementos`);
  for (const { instruccion: i } of aplanar(programa)) {
    if (id === 'lectura' && i.op === 'asignar-lista' && i.elementos.join('').length > LIMITES.listaDeTextos)
      invalido(i, `en «lectura» los textos de la lista suman como máximo ${LIMITES.listaDeTextos} caracteres`);
    const enteros = i.op === 'asignar-lista' ? i.elementos : i.op === 'escribir-indice' ? [i.valor] : [];
    if (id === 'dos-nombres' && enteros.some((n) => String(n).length > LIMITES.enteroDosNombres))
      invalido(i, `en «dos-nombres» un entero tiene como máximo ${LIMITES.enteroDosNombres} caracteres, con el signo (de -9 a 99)`);
  }
  for (const { instruccion: i } of aplanar(programa))
    if (id === 'dos-nombres' && i.op === 'escribir-indice' && i.indice < 0)
      invalido(i, `en «dos-nombres» la posición se cuenta desde 0: ${i.indice} no está admitida`);
  revisarResultados(programa);
}

/**
 * Las variantes comparten reserva: la misma forma, que fija también sus líneas (cantidad, ids y sangría)
 * y su diagrama.
 */
export function validarCapitulo(capitulo: Capitulo): void {
  let primera: { id: string; forma: IdForma } | null = null;
  for (const { id, instrucciones } of capitulo.variantes) {
    const donde = `${capitulo.id}/${id}`;
    try {
      validarPrograma(instrucciones);
    } catch (e) {
      if (e instanceof ConfiguracionInvalida) throw new ConfiguracionInvalida(`${donde}: ${e.message}`);
      throw e;
    }
    const forma = formaDe(instrucciones).id;
    primera ??= { id, forma };
    if (forma !== primera.forma)
      throw new ConfiguracionInvalida(`${donde}: su forma es «${forma}» y la de ${primera.id}, «${primera.forma}»`);
  }
  revisarCapitulo(capitulo);
  revisarVersiones(capitulo);
  if (primera) {
    revisarVariantes(capitulo, primera.forma);
    revisarComparaciones(capitulo, primera.forma);
    revisarReciprocidad(capitulo);
    revisarCombinaciones(capitulo, primera.forma);
  }
}

function revisarReciprocidad({ id, variantes, comparaciones = [] }: Capitulo): void {
  const rechazar = (motivo: string): never => {
    throw new ConfiguracionInvalida(`${id}: ${motivo}`);
  };
  if (comparaciones.length > 2) rechazar('como máximo 2 comparaciones');
  const con = (de: string) => variantes.find((v) => v.id === de)?.comparacion?.con;
  for (const { variantes: [a, b] } of comparaciones)
    if (a === b || con(a) !== b || con(b) !== a) rechazar('cada variante de una comparación la declara con la otra');
}

/** Lo que puede cambiar de una variante a otra: solo las combinaciones que algún ejemplar ensaya (R16.6). */
function revisarCombinaciones({ id, variantes }: Capitulo, forma: IdForma): void {
  const rechazar = (donde: string, motivo: string): never => {
    throw new ConfiguracionInvalida(`${donde}: ${motivo}`);
  };
  const todas = variantes.map((v) => ({ v, lineas: aplanar(v.instrucciones).map((l) => l.instruccion) }));
  const primera = todas[0]!;
  const nombres = (lineas: readonly Instruccion[]) => [...new Set(lineas.flatMap((i) => nombresDe(i)))].sort().join();
  const diccionario = (lineas: readonly Instruccion[]) => JSON.stringify(lineas.flatMap((i) => (i.op === 'asignar-diccionario' ? [i.entradas] : [])));
  const tipos = new Set(todas.flatMap(({ lineas }) => lineas.flatMap((i) => (i.op === 'asignar-lista' ? i.elementos.map((x) => typeof x) : []))));
  if (tipos.size > 1) rechazar(id, 'una lista no cambia de textos a enteros entre variantes');
  for (const { v, lineas } of todas) {
    const donde = `${id}/${v.id}`;
    if (nombres(lineas) !== nombres(primera.lineas)) rechazar(donde, `usa los mismos nombres que «${primera.v.id}»`);
    if (diccionario(lineas) !== diccionario(primera.lineas)) rechazar(donde, `usa el mismo diccionario que «${primera.v.id}»`);
    if (Boolean(v.expresion) !== Boolean(primera.v.expresion)) rechazar(donde, 'expresion va en todas las variantes o en ninguna');
  }
  if (forma !== 'lectura') return;
  // De qué lado sale la celda que no existe (la misma función que la dibuja): la página reserva uno solo.
  const lados = new Set(
    todas.flatMap(({ lineas }) => {
      const lista = lineas.find((i) => i.op === 'asignar-lista') as Extract<Instruccion, { op: 'asignar-lista' }>;
      const indice = (lineas.find((i) => i.op === 'asignar-literal') as Extract<Instruccion, { op: 'asignar-literal' }>).valor as number;
      const n = lista.elementos.length;
      return indice >= n || indice < -n ? [ladoAusente(indice, n)] : [];
    }),
  );
  if (lados.size > 1)
    rechazar(id, 'la celda que no existe saldría a los dos lados: si un índice negativo queda fuera de una lista con datos, ninguno puede quedar fuera por el otro lado (tampoco sobre [])');
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Lo que ningún ejemplar varía se rechaza (R16.6). */
function revisarCapitulo({ id, terminos, variantes, variantePredeterminada, conceptos, ayudaDocente }: Capitulo): void {
  const rechazar = (motivo: string): never => {
    throw new ConfiguracionInvalida(`${id}: ${motivo}`);
  };
  if (!ID.test(id)) rechazar('el id solo admite minúsculas, dígitos y guiones');
  for (const v of variantes) if (!ID.test(v.id)) rechazar(`«${v.id}»: el id solo admite minúsculas, dígitos y guiones`);
  if (variantes.length < 1 || variantes.length > 5) rechazar('de 1 a 5 variantes');
  if (variantes[0]!.id !== variantePredeterminada)
    rechazar(`la predeterminada es siempre la primera del arreglo («${variantes[0]!.id}»), no «${variantePredeterminada}»`);
  if (new Set(terminos.map((t) => t.termino)).size !== terminos.length) rechazar('hay términos repetidos');
  const ids = new Set<string>(variantes.flatMap((v) => aplanar(v.instrucciones).map((l) => l.instruccion.id)));
  for (const { termino, lineas = [] } of terminos)
    for (const linea of lineas) if (!ids.has(linea)) rechazar(`«${termino}» cita la línea ${linea}, que el programa no tiene`);
  if (conceptos.length < 1 || conceptos.length > 3) rechazar('de 1 a 3 conceptos');
  if (ayudaDocente.length < 1 || ayudaDocente.length > 4) rechazar('de 1 a 4 entradas en ayudaDocente');
  // «siguiente» es la única salida de una variante a otra: desde la primera las recorre todas y termina.
  const vistas = new Set<string>();
  let actual: string | null = variantePredeterminada;
  while (actual !== null && !vistas.has(actual)) {
    vistas.add(actual);
    const v: Capitulo['variantes'][number] | undefined = variantes.find((x) => x.id === actual);
    actual = v ? (v.cierre.siguiente?.varianteId ?? null) : actual;
  }
  if (actual !== null || vistas.size !== variantes.length)
    rechazar('«siguiente» recorre desde la primera todas las variantes una vez y termina en null');
}

function revisarVariantes({ id, variantes, comparaciones = [] }: Capitulo, forma: IdForma): void {
  for (const v of variantes) {
    const rechazar = (motivo: string): never => {
      throw new ConfiguracionInvalida(`${id}/${v.id}: ${motivo}`);
    };
    const { prediccion: p, transferencia } = v;
    const lineas = aplanar(v.instrucciones).map((l) => l.instruccion.id);
    if (v.etiquetaNeutra !== `Versión ${Number(v.version)}`) rechazar(`etiquetaNeutra es «Versión ${Number(v.version)}»`);
    if (Object.keys(v.anotaciones).sort().join() !== [...lineas].sort().join()) rechazar('anotaciones necesita una por línea');
    if (p.pistas.length !== 3) rechazar('la predicción lleva 3 pistas');
    if (p.opciones.length < 3 || p.opciones.length > 4) rechazar('la predicción lleva 3 o 4 opciones');
    if (transferencia.opciones.length < 3 || transferencia.opciones.length > 4) rechazar('el reto lleva 3 o 4 opciones');
    if (transferencia.codigo.length < 2 || transferencia.codigo.length > 6) rechazar('el código del reto tiene de 2 a 6 líneas');
    revisarPausa(v.instrucciones, p.pausaTras, forma, rechazar);
    if (p.esperado.en && forma !== 'ciclo-filtro') rechazar('esperado.en solo se admite en «ciclo-filtro»');
    // La pregunta intermedia habla del dato que se está mirando: fuera de una vuelta no hay ninguno.
    if (p.esperado.en && lineas.indexOf(typeof p.pausaTras === 'string' ? p.pausaTras : p.pausaTras.linea) !== 2)
      rechazar('esperado.en necesita que la pausa esté dentro de una vuelta (en la línea del for)');
    if (v.expresion && forma !== 'diccionario') rechazar('expresion solo se admite en «diccionario»');
    if (v.expresion && v.expresion.tramos.length !== 3) rechazar('expresion tiene 3 tramos');
    if (v.comparacion && !comparaciones.some((c) => c.variantes.includes(v.id) && c.variantes.includes(v.comparacion!.con)))
      rechazar('comparacion no corresponde a ninguna entrada de comparaciones');
  }
}

/** El índice que lee el programa cae fuera de su lista. */
function indiceFuera(lineas: readonly Instruccion[]): boolean {
  const lista = lineas.find((i) => i.op === 'asignar-lista') as Extract<Instruccion, { op: 'asignar-lista' }>;
  const indice = (lineas.find((i) => i.op === 'asignar-literal') as Extract<Instruccion, { op: 'asignar-literal' }>).valor as number;
  return indice >= lista.elementos.length || indice < -lista.elementos.length;
}

/** R17.1: la pausa es una lista cerrada por forma; todo otro punto se rechaza. */
function revisarPausa(programa: readonly Instruccion[], punto: PuntoTraza, forma: IdForma, rechazar: (motivo: string) => never): void {
  const { linea, visita } = typeof punto === 'string' ? { linea: punto, visita: 1 } : punto;
  const todas = aplanar(programa).map((l) => l.instruccion);
  const n = todas.findIndex((i) => i.id === linea);
  const i = todas[n];
  // Un `for` se visita una vez por dato y otra para agotarse; las demás líneas admitidas, solo cuenta la primera.
  const ultima =
    i?.op === 'para' ? (todas.find((x) => x.op === 'asignar-lista' && x.nombre === i.lista) as Extract<Instruccion, { op: 'asignar-lista' }>).elementos.length : 1;
  const falla = i?.op === 'leer-indice' && indiceFuera(todas);
  const { lineas, donde } = FORMAS.find((f) => f.id === forma)!.pausas;
  if (!lineas.includes(n + 1) || !Number.isInteger(visita) || visita < 1 || visita > ultima || falla)
    rechazar(`la pausa no puede ir en ${linea}, visita ${visita}; en «${forma}» solo va ${donde}`);
}

/** Cada versión es un enlace estable: 01…NN sin huecos ni repetidas, en cualquier orden respecto al arreglo (R16.7). */
function revisarVersiones({ id, variantes }: Capitulo): void {
  const hay = variantes.map((v) => v.version).sort();
  const esperadas = hay.map((_, n) => String(n + 1).padStart(2, '0'));
  if (hay.some((v, n) => v !== esperadas[n]))
    throw new ConfiguracionInvalida(`${id}: las versiones van de 01 a ${esperadas.at(-1)} sin huecos ni repetidas; hay ${hay.join(', ')}`);
}

/** Solo se compara donde hay un ejemplar que lo ensaya, y solo nombres que los dos programas crean (R16.8). */
function revisarComparaciones(capitulo: Capitulo, forma: IdForma): void {
  for (const { variantes, filas } of capitulo.comparaciones ?? []) {
    if (forma !== 'dos-nombres' && forma !== 'ciclo-filtro')
      throw new ConfiguracionInvalida(`${capitulo.id}: la forma «${forma}» no admite comparaciones: solo «dos-nombres» y «ciclo-filtro»`);
    for (const id of variantes) {
      const v = capitulo.variantes.find((x) => x.id === id);
      if (!v) throw new ConfiguracionInvalida(`${capitulo.id}: la comparación nombra la variante «${id}», que no existe`);
      const creados = new Set(aplanar(v.instrucciones).flatMap((l) => nombresDe(l.instruccion)));
      const falta = filas.find((f) => !creados.has(f));
      if (falta !== undefined)
        throw new ConfiguracionInvalida(`${capitulo.id}: la comparación tabula «${falta}», que el programa de ${id} no crea`);
    }
  }
}
