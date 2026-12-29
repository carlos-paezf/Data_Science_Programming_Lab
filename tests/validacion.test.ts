// R16.1: solo se admiten las formas de FORMAS; lo demás se rechaza con su motivo.
import { describe, expect, it } from 'vitest';
import { capitulos as banco, TITULO_LARGO } from '../e2e/banco/capitulos';
import { capitulos } from '../src/content';
import type { Capitulo } from '../src/content/tipos';
import { ConfiguracionInvalida, formaDe, FORMAS, LIMITES_TEXTO, textosLibres, validarCapitulo, validarPrograma, type Instruccion } from '../src/domain';
import { aplanar } from '../src/domain/programa';
import type { PuntoTraza } from '../src/domain/tipos';

/** Árbol sin identificadores: se numeran en orden de fuente. */
type SinId<T> = T extends Instruccion ? Omit<T, 'id' | 'cuerpo'> & (T extends { cuerpo: unknown } ? { cuerpo: Nodo[] } : object) : never;
type Nodo = SinId<Instruccion>;
function numerar(nodos: Nodo[]): Instruccion[] {
  let n = 0;
  const ir = (bloque: Nodo[]): Instruccion[] =>
    bloque.map((x) => {
      const id = `L${++n}` as const;
      return ('cuerpo' in x ? { ...x, id, cuerpo: ir(x.cuerpo) } : { ...x, id }) as Instruccion;
    });
  return ir(nodos);
}

const lista = (nombre: string, elementos = [1, 2]): Nodo => ({ op: 'asignar-lista', nombre, elementos });
const literal = (nombre: string, valor: string | number = 1): Nodo => ({ op: 'asignar-literal', nombre, valor });
const imprime = (nombre: string): Nodo => ({ op: 'imprimir', nombre });
const agrega = (l: string, elemento: string): Nodo => ({ op: 'agregar', lista: l, elemento });
const para = (cuerpo: Nodo[], l = 'a', variable = 'x'): Nodo => ({ op: 'para', variable, lista: l, cuerpo });
const si = (nombre: string, cuerpo: Nodo[]): Nodo => ({ op: 'si', condicion: { clase: 'comparar', nombre, operador: '>', umbral: 0 }, cuerpo });
const vacia = (nombre: string, cuerpo: Nodo[]): Nodo => ({ op: 'si', condicion: { clase: 'vacia', nombre }, cuerpo });
const def = (cuerpo: Nodo[], parametro = 'p', funcion = 'f'): Nodo => ({ op: 'definir', funcion, parametro, cuerpo });
const nada: Nodo = { op: 'devolver-none' };
const llama = (argumento = 'a', destino = 'r'): Nodo => ({ op: 'llamar', destino, funcion: 'f', argumento });
const dic: Nodo = { op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [1, 2] }, { clave: 'S', valores: [3, 4] }] };

const media: Nodo = { op: 'devolver-media', lista: 'p' };
const funcion = (lineas: Nodo[] = []): Nodo[] => [def([vacia('p', [nada]), media]), lista('a'), llama(), imprime('r'), ...lineas];
const filtro = (cuerpo: Nodo[], despues: Nodo[] = [imprime('b')]): Nodo[] => [lista('a'), lista('b', []), para(cuerpo), ...despues];
const elige = si('x', [agrega('b', 'x')]);
const conversion = (valor: string | number): Nodo[] => [
  { op: 'asignar-literal', nombre: 'u', valor }, { op: 'convertir-multiplicar', destino: 'r', origen: 'u', factor: 3 }, imprime('r'),
];
const posicion: Nodo[] = [{ op: 'leer-clave', destino: 't', diccionario: 'd', clave: 'N' }, { op: 'leer-posicion', destino: 'v', tupla: 't', indice: 0 }, imprime('v')];

describe('validarPrograma rechaza y dice qué sobra o falta', () => {
  it.each<[string, Nodo[], RegExp]>([
    ['promedio que no termina', [def([vacia('p', [nada]), media]), lista('a', [3, 4, 4]), llama(), imprime('r')], /el promedio de \[3, 4, 4\] daría 3\.6666666666666665, de más de 6 caracteres: cambia los datos/],
    ['producto de 7 caracteres', [literal('u', '-999'), { op: 'convertir-multiplicar', destino: 'r', origen: 'u', factor: 999 }, imprime('r')], /int\("-999"\) \* 999 daría -998001, de más de 6 caracteres: usa un número o un factor menor/],
    ['posición negativa que el par sí tiene', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [4, 7] }, { clave: 'S', valores: [2, 5] }] }, posicion[0]!, { op: 'leer-posicion', destino: 'v', tupla: 't', indice: -1 }, imprime('v')], /una posición de tupla se cuenta desde 0: -1 no está admitida; para enseñar IndexError usa una posición desde 2/],
    ['posición negativa que el par no tiene', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [4, 7] }, { clave: 'S', valores: [2, 5] }] }, posicion[0]!, { op: 'leer-posicion', destino: 'v', tupla: 't', indice: -3 }, imprime('v')], /-3 no está admitida; para enseñar IndexError usa una posición desde 2/],
    ['falta print()', conversion('7').slice(0, 2), /«conversion»: falta print\(\) en L3/],
    ['sobra una línea', [...conversion('7'), imprime('r')], /«conversion»: sobra la línea L4 \(print\(\)\)/],
    ['convertir un entero escrito', conversion(7), /se asigna un texto/],
    ['imprimir otro nombre', [...conversion('7').slice(0, 2), imprime('u')], /en L3, falta «r» donde hay «u»/],
    ['diccionario con un ciclo', [dic, ...posicion, para([imprime('x')])], /«diccionario»: sobra la línea L5 \(un for\)/],
    ['ciclo y función', [...funcion(), para([imprime('x')])], /«funcion»: sobra la línea L8 \(un for\)/],
    ['segunda llamada', funcion([llama('a', 's')]), /sobra la línea L8 \(una llamada\)/],
    ['función sin if not', [def([media]), lista('a'), llama(), imprime('r')], /se esperaba un if con sangría 1/],
    ['dos ciclos', [lista('a'), para([imprime('x')]), para([imprime('y')], 'a', 'y')], /sobra la línea L4 \(un for\)/],
    ['ciclo que imprime y sigue', [lista('a'), para([imprime('x')]), imprime('a')], /sobra la línea L4/],
    ['append sin if', filtro([agrega('b', 'x')]), /se esperaba un if con sangría 1 y hay append\(\)/],
    ['append fuera del if', filtro([elige, agrega('b', 'x')]), /se esperaba print\(\) y hay append\(\)/],
    ['dos if en el ciclo', filtro([elige, elige]), /se esperaba print\(\) y hay un if/],
    ['resultados que no empiezan vacíos', [lista('a'), lista('b'), para([elige]), imprime('b')], /empieza vacía/],
    ['agregar a la lista recorrida', filtro([si('x', [agrega('a', 'x')])]), /falta «b» donde hay «a»/],
    ['variable del ciclo con nombre de lista', [lista('a'), para([imprime('a')], 'a', 'a')], /«a» ya nombra otra cosa/],
    ['parámetro igual a un nombre exterior', [def([vacia('a', [nada]), { op: 'devolver-media', lista: 'a' }], 'a'), lista('a'), llama(), imprime('r')], /«a» ya nombra otra cosa/],
    ['nombre que Python reserva', [literal('print'), imprime('print')], /«print» no sirve como nombre.*no es una palabra de Python/],
    ['nombre con ñ', [literal('año'), imprime('año')], /«año» no sirve como nombre: solo admite letras sin tilde ni ñ, dígitos y guion bajo/],
    ['texto largo', conversion('7'.repeat(8)), /un texto admite como máximo 7 caracteres/],
    ['dígitos de otro alfabeto', conversion('\u0661'), /dígitos del 0 al 9/],
    ['entero que int() saca de un texto', conversion('1000'), /int\(\) daría un entero de más de 3 cifras/],
    ['lista larga para consultar', [{ op: 'asignar-lista', nombre: 'a', elementos: ['w', 'x', 'y', 'z'] }, { op: 'asignar-literal', nombre: 'i', valor: 0 }, { op: 'leer-indice', destino: 'v', lista: 'a', indice: 'i' }, imprime('v')], /«lectura» una lista tiene como máximo 3 elementos/],
    ['textos que no caben en un renglón', [{ op: 'asignar-lista', nombre: 'a', elementos: ['abcdefg', 'abcdefg', 'abcdef'] }, { op: 'asignar-literal', nombre: 'i', valor: 0 }, { op: 'leer-indice', destino: 'v', lista: 'a', indice: 'i' }, imprime('v')], /«lectura» los textos de la lista suman como máximo 19 caracteres/],
    ['entero negativo de tres cifras entre dos nombres', [lista('a', [-10]), { op: 'compartir', destino: 'b', origen: 'a' }, { op: 'escribir-indice', lista: 'b', indice: 0, valor: 1 }, imprime('a')], /«dos-nombres» un entero tiene como máximo 2 caracteres/],
    ['valor escrito de cuatro caracteres', [lista('a', [1]), { op: 'compartir', destino: 'b', origen: 'a' }, { op: 'escribir-indice', lista: 'b', indice: 0, valor: 100 }, imprime('a')], /«dos-nombres» un entero tiene como máximo 2 caracteres/],
    ['lista larga', [lista('a', [1, 2, 3, 4]), para([imprime('x')])], /«ciclo-salida» una lista tiene como máximo 3 elementos/],
    ['lista larga para filtrar', filtro([elige]).map((i, n) => (n ? i : lista('a', [1, 2, 3, 4, 5]))), /«ciclo-filtro» una lista tiene como máximo 4 elementos/],
    ['entero de cuatro cifras', [lista('a', [1000]), para([imprime('x')])], /como máximo 3 cifras/],
    ['nombre largo', [literal('nombre_larguisimo', '7')], /9 caracteres por nombre/],
    ['demasiadas claves', [{ op: 'asignar-diccionario', nombre: 'd', entradas: ['a', 'b', 'c'].map((clave) => ({ clave, valores: [1] })) }], /como máximo 2 claves/],
    ['tupla larga', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [1, 2, 3] }, { clave: 'S', valores: [1, 2] }] }], /como máximo 2 valores/],
    ['clave larga', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'k'.repeat(9), valores: [1, 2] }, { clave: 'S', valores: [1, 2] }] }], /una clave admite como máximo 8 caracteres/],
    ['demasiadas repeticiones', [{ op: 'asignar-literal', nombre: 'u', valor: '7' }, { op: 'repetir', destino: 'r', origen: 'u', veces: 6 }, imprime('r')], /de 1 a 5 veces/],
    ['claves repetidas', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [1] }, { clave: 'N', valores: [2] }] }], /claves repetidas/],
    ['diccionario sin entradas', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [] }], /al menos una entrada/],
    ['textos en dos-nombres', [{ op: 'asignar-lista', nombre: 'a', elementos: ['x', 'y'] }, { op: 'copiar', destino: 'b', origen: 'a' }, { op: 'escribir-indice', lista: 'b', indice: 0, valor: 1 }, imprime('a')], /en L1, todos los elementos deben ser enteros/],
    ['enteros en lectura', [lista('a'), { op: 'asignar-literal', nombre: 'i', valor: 0 }, { op: 'leer-indice', destino: 'v', lista: 'a', indice: 'i' }, imprime('v')], /en L1, todos los elementos deben ser textos/],
    ['lista vacía en dos-nombres', [lista('a', []), { op: 'copiar', destino: 'b', origen: 'a' }, { op: 'escribir-indice', lista: 'b', indice: 0, valor: 1 }, imprime('a')], /en L1, la lista no puede estar vacía/],
    ['lista vacía en ciclo-salida', [lista('a', []), para([imprime('x')])], /en L1, la lista no puede estar vacía/],
    ['lista mezclada', [{ op: 'asignar-lista', nombre: 'a', elementos: [1, 'x'] }, para([imprime('x')])], /una lista no mezcla textos y enteros/],
    ['texto vacío', conversion(''), /un texto no puede estar vacío/],
    ['cero repeticiones', [{ op: 'asignar-literal', nombre: 'u', valor: '7' }, { op: 'repetir', destino: 'r', origen: 'u', veces: 0 }, imprime('r')], /de 1 a 5 veces/],
    ['factor cero', [literal('u', '7'), { op: 'convertir-multiplicar', destino: 'r', origen: 'u', factor: 0 }, imprime('r')], /el factor es 1 o más/],
    ['una sola clave', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [4, 7] }] }, ...posicion], /un diccionario tiene exactamente 2 claves/],
    ['tupla de uno', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [4] }, { clave: 'S', valores: [2] }] }, ...posicion], /una tupla tiene exactamente 2 valores/],
    ['tupla sin valores', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: 'N', valores: [] }] }], /al menos un valor/],
    ['texto con comillas dobles', [{ op: 'asignar-lista', nombre: 'a', elementos: ['a"b'] }, para([imprime('x')])], /un texto no admite comillas ni barra invertida/],
    ['texto con comilla simple', conversion("a'b"), /un texto no admite comillas ni barra invertida/],
    ['texto con barra invertida', conversion('a\\b'), /un texto no admite comillas ni barra invertida/],
    ['clave con comillas', [{ op: 'asignar-diccionario', nombre: 'd', entradas: [{ clave: "a'b", valores: [1, 2] }, { clave: 'S', valores: [1, 2] }] }], /una clave no admite comillas ni barra invertida/],
    ['dos-nombres con posición negativa', [lista('a', [1, 2]), { op: 'copiar', destino: 'b', origen: 'a' }, { op: 'escribir-indice', lista: 'b', indice: -1, valor: 1 }, imprime('a')], /en «dos-nombres» la posición se cuenta desde 0: -1 no está admitida/],
  ])('%s', (_, nodos, motivo) => {
    const programa = numerar(nodos);
    expect(() => validarPrograma(programa)).toThrow(ConfiguracionInvalida);
    expect(() => validarPrograma(programa)).toThrow(motivo);
  });
});

describe('validarCapitulo', () => {
  const base = capitulos.find((c) => c.id === 'demoras')!;
  /** La primera pausa admitida de su forma; un programa sin forma se rechaza antes de mirarla. */
  const pausaDe = (programa: Instruccion[]) => {
    try {
      return aplanar(programa)[formaDe(programa).pausas.lineas[0]! - 1]!.instruccion.id;
    } catch {
      return 'L1' as const;
    }
  };
  const con = (...programas: Instruccion[][]): Capitulo => ({
    ...base,
    // Textos mínimos: los de demoras no caben en otras formas.
    titulo: '.',
    situacion: '.',
    terminos: [],
    variantePredeterminada: 'v0',
    // Cadena v0 → v1 → … → fin, sin comparación: cada prueba estropea una sola cosa.
    variantes: programas.map((instrucciones, n) => {
      const { comparacion, ...v } = base.variantes[0]!;
      const siguiente = n + 1 < programas.length ? { varianteId: `v${n + 1}`, texto: 'Seguir' } : null;
      return { ...v, demostracion: undefined, consigna: '.', etiqueta: '.', id: `v${n}`, version: `0${n + 1}`, etiquetaNeutra: `Versión ${n + 1}`, instrucciones, prediccion: { ...v.prediccion, pregunta: '.', pausaTras: pausaDe(instrucciones), esperado: { ...v.prediccion.esperado, en: undefined } }, anotaciones: Object.fromEntries(aplanar(instrucciones).map((l) => [l.instruccion.id, 'a'])), cierre: { ...v.cierre, siguiente } };
    }),
    comparaciones: [],
  });
  const comparando = (c: Capitulo, filas: string[]): Capitulo => ({ ...c, comparaciones: [{ ...base.comparaciones![0]!, variantes: ['v0', 'v1'], filas }] });
  const numeradas = (...versiones: string[]): Capitulo => {
    const c = con(...versiones.map(() => plano));
    return { ...c, variantes: c.variantes.map((v, n) => ({ ...v, version: versiones[n]!, etiquetaNeutra: `Versión ${Number(versiones[n])}` })) };
  };
  const plano = numerar(conversion('7'));
  const par = con(plano, plano);
  /** El capítulo `par` con un cambio en su segunda variante. */
  const otra = (cambio: (v: Capitulo['variantes'][number]) => Partial<Capitulo['variantes'][number]>): Capitulo => ({
    ...par,
    variantes: [par.variantes[0]!, { ...par.variantes[1]!, ...cambio(par.variantes[1]!) }],
  });

  it.each<[string, Capitulo, RegExp]>([
    ['distinta forma', con(plano, numerar([lista('a'), para([imprime('x')])])), /v1: su forma es «ciclo-salida» y la de v0, «conversion»/],
    ['una variante inválida', con(plano, plano.slice(0, 2)), /demoras\/v1: El programa no es de ninguna forma/],
    ['un hueco en las versiones', numeradas('01', '03'), /las versiones van de 01 a 02 sin huecos ni repetidas; hay 01, 03/],
    ['una versión repetida', numeradas('01', '01'), /las versiones van de 01 a 02 sin huecos ni repetidas; hay 01, 01/],
    ['una versión sin cero', numeradas('1'), /las versiones van de 01 a 01/],
    ['comparar en una forma que no lo ensaya', comparando(con(plano, plano), ['r']), /demoras: la forma «conversion» no admite comparaciones: solo «dos-nombres» y «ciclo-filtro»/],
    ['comparar un nombre que no existe', comparando(con([...base.variantes[0]!.instrucciones], [...base.variantes[1]!.instrucciones]), ['nadie']), /demoras: la comparación tabula «nadie», que el programa de v0 no crea/],
    ['predeterminada que no es la primera', { ...par, variantePredeterminada: 'v1' }, /demoras: la predeterminada es siempre la primera del arreglo \(«v0»\), no «v1»/],
    ['id de caso con mayúsculas', { ...par, id: 'Sin_Caso' }, /Sin_Caso: el id solo admite minúsculas, dígitos y guiones/],
    ['id de variante con espacio', otra(() => ({ id: 'v 1' })), /«v 1»: el id solo admite minúsculas/],
    ['rótulo neutro que no es la versión', otra(() => ({ etiquetaNeutra: 'Versión 7' })), /demoras\/v1: etiquetaNeutra es «Versión 2»/],
    ['seis variantes', con(plano, plano, plano, plano, plano, plano), /demoras: de 1 a 5 variantes/],
    ['línea sin anotación', otra(() => ({ anotaciones: { L1: 'a', L2: 'b' } })), /demoras\/v1: anotaciones necesita una por línea/],
    ['dos pistas', otra((v) => ({ prediccion: { ...v.prediccion, pistas: ['a', 'b'] } })), /demoras\/v1: la predicción lleva 3 pistas/],
    ['dos opciones', otra((v) => ({ prediccion: { ...v.prediccion, opciones: v.prediccion.opciones.slice(0, 2) } })), /demoras\/v1: la predicción lleva 3 o 4 opciones/],
    ['dos opciones en el reto', otra((v) => ({ transferencia: { ...v.transferencia, opciones: v.transferencia.opciones.slice(0, 2) } })), /demoras\/v1: el reto lleva 3 o 4 opciones/],
    ['esperado.en fuera del filtro', otra((v) => ({ prediccion: { ...v.prediccion, esperado: { ...v.prediccion.esperado, en: { punto: 'L3', nombre: 'r', texto: '1' } } } })), /demoras\/v1: esperado\.en solo se admite en «ciclo-filtro»/],
    ['expresión fuera del diccionario', otra(() => ({ expresion: { intro: 'a', tramos: [] } })), /demoras\/v1: expresion solo se admite en «diccionario»/],
    ['cadena que no llega a todas', otra(() => ({ cierre: { idea: 'a', siguiente: { varianteId: 'v0', texto: 'b' } } })), /demoras: «siguiente» recorre desde la primera todas las variantes una vez y termina en null/],
    ['cuatro conceptos', { ...par, conceptos: ['a', 'b', 'c', 'd'] }, /demoras: de 1 a 3 conceptos/],
    ['sin ayuda docente', { ...par, ayudaDocente: [] }, /demoras: de 1 a 4 entradas en ayudaDocente/],
    ['comparación que la variante no ofrece', { ...con(plano, plano), comparaciones: [] , variantes: par.variantes.map((v) => ({ ...v, comparacion: { con: 'v0', texto: 'a' } })) }, /demoras\/v0: comparacion no corresponde a ninguna entrada de comparaciones/],
    ['término repetido', { ...par, terminos: [{ termino: 'print()', definicion: 'a' }, { termino: 'print()', definicion: 'b' }] }, /demoras: hay términos repetidos/],
    ['término en una línea que no existe', { ...par, terminos: [{ termino: 'print()', definicion: 'a', lineas: ['L9'] }] }, /demoras: «print\(\)» cita la línea L9, que el programa no tiene/],
    ['reto de una línea', otra((v) => ({ transferencia: { ...v.transferencia, codigo: ['print(1)'] } })), /demoras\/v1: el código del reto tiene de 2 a 6 líneas/],
    ['reto de siete líneas', otra((v) => ({ transferencia: { ...v.transferencia, codigo: Array(7).fill('print(1)') } })), /demoras\/v1: el código del reto tiene de 2 a 6 líneas/],
    ['otro nombre en una variante', con(plano, numerar([literal('v', '7'), { op: 'convertir-multiplicar', destino: 'r', origen: 'v', factor: 3 }, imprime('r')])), /demoras\/v1: usa los mismos nombres que «v0»/],
  ])('rechaza: %s', (_, capitulo, motivo) => {
    expect(() => validarCapitulo(capitulo)).toThrow(ConfiguracionInvalida);
    expect(() => validarCapitulo(capitulo)).toThrow(motivo);
  });

  it('una comparación la declaran sus dos variantes, y un caso tiene como máximo 2', () => {
    const vivero = banco.find((c) => c.id === 'vivero')!;
    const [a, ...resto] = vivero.variantes;
    const { comparacion: _, ...sola } = a!;
    expect(() => validarCapitulo({ ...vivero, variantes: [sola, ...resto] })).toThrow(/vivero: cada variante de una comparación la declara con la otra/);
    const [d] = vivero.comparaciones!;
    expect(() => validarCapitulo({ ...vivero, comparaciones: [d!, d!, d!] })).toThrow(/vivero: como máximo 2 comparaciones/);
  });
  it('una expresión compacta tiene 3 tramos', () => {
    const sedes = capitulos.find((c) => c.id === 'coordenadas')!;
    const [a, ...resto] = sedes.variantes;
    const corta = { ...a!, expresion: { ...a!.expresion!, tramos: a!.expresion!.tramos.slice(1) } };
    expect(() => validarCapitulo({ ...sedes, variantes: [corta, ...resto] })).toThrow(/coordenadas\/.+: expresion tiene 3 tramos/);
  });
  it('las variantes comparten diccionario y tipo de datos, y la expresión va en todas o en ninguna', () => {
    const sedes = capitulos.find((c) => c.id === 'coordenadas')!;
    const [a, b, ...resto] = sedes.variantes;
    const otra = b!.instrucciones.map((i) => (i.op === 'asignar-diccionario' ? { ...i, entradas: i.entradas.map((e) => ({ ...e, valores: [9, 9] })) } : i));
    expect(() => validarCapitulo({ ...sedes, variantes: [a!, { ...b!, instrucciones: otra }, ...resto] })).toThrow(/usa el mismo diccionario que/);
    const { expresion: _, ...sin } = b!;
    expect(() => validarCapitulo({ ...sedes, variantes: [a!, sin, ...resto] })).toThrow(/expresion va en todas las variantes o en ninguna/);
    const rutas = banco.find((c) => c.id === 'recorrido-largo')!;
    const [r, s] = rutas.variantes;
    const enteros = s!.instrucciones.map((i) => (i.op === 'asignar-lista' ? { ...i, elementos: [1, 2, 3] } : i));
    expect(() => validarCapitulo({ ...rutas, variantes: [r!, { ...s!, instrucciones: enteros }] })).toThrow(/no cambia de textos a enteros entre variantes/);
  });
  // R17.1: la pausa es una lista cerrada por forma. Cada fila mueve la pausa de un caso publicado o del banco.
  const conPausa = (nombre: string, pausaTras: PuntoTraza, cambio: Partial<Capitulo['variantes'][number]['prediccion']> = {}) => {
    const [capitulo, variante] = nombre.split('/');
    const c = [...capitulos, ...banco].find((x) => x.id === capitulo)!;
    expect(c.variantes.map((v) => v.id), nombre).toContain(variante);
    return { ...c, variantes: c.variantes.map((v) => (v.id === variante ? { ...v, prediccion: { ...v.prediccion, ...cambio, pausaTras } } : v)) };
  };
  it.each<[string, PuntoTraza]>([
    ['tipos/texto', 'L2'], // conversion: el resultado ya está calculado
    ['indices/ultimo', 'L1'],
    ['indices/ultimo', 'L4'],
    ['indices/fuera', 'L3'], // la lectura falla: no queda nada que predecir
    ['referencias/alias', 'L1'],
    ['referencias/alias', 'L3'],
    ['coordenadas/sur-vertical', 'L2'],
    ['demoras/mayor', 'L1'], // los datos: la pausa va con la lista de resultados ya creada
    ['demoras/mayor', { linea: 'L3', visita: 5 }], // se agota el ciclo habiendo dado vueltas
    ['demoras/mayor', { linea: 'L4', visita: 3 }],
    ['demoras/mayor', { linea: 'L5', visita: 1 }],
    ['demoras/mayor', 'L6'],
    ['demoras/sin-datos', 'L3'], // se agota sin vueltas
    ['ferreteria/tres-piezas', 'L1'],
    ['ferreteria/tres-piezas', 'L3'],
    ['ferreteria/tres-piezas', { linea: 'L2', visita: 4 }],
    ['promedio/varias', { linea: 'L6', visita: 2 }], // al recibir lo devuelto
    ['promedio/varias', 'L4'], // return
    ['promedio/ninguna', 'L3'], // return None
    ['promedio/varias', 'L2'],
    ['promedio/varias', 'L5'],
    ['promedio/varias', 'L7'],
  ])('rechaza la pausa de %s en %o', (nombre, punto) => {
    expect(() => validarCapitulo(conPausa(nombre, punto))).toThrow(new RegExp(`${nombre}: la pausa no puede ir en .+; en «[a-z-]+» solo va `));
  });
  it.each<[string, PuntoTraza]>([
    ['panaderia/escrito', 'L2'],
    ['indices/fuera', 'L2'],
    ['ferreteria/tres-piezas', { linea: 'L2', visita: 3 }],
  ])('admite la pausa de %s en %o', (nombre, punto) => {
    expect(() => validarCapitulo(conPausa(nombre, punto))).not.toThrow();
  });
  it('esperado.en pide que la pausa esté dentro de una vuelta', () => {
    const en = { punto: { linea: 'L3' as const, visita: 4 }, nombre: 'aceptados', texto: '[]' };
    const c = [...capitulos].find((x) => x.id === 'demoras')!;
    const esperado = { ...c.variantes[0]!.prediccion.esperado, en };
    expect(() => validarCapitulo(conPausa(`demoras/${c.variantes[0]!.id}`, 'L2', { esperado }))).toThrow(/demoras\/.+: esperado\.en necesita que la pausa esté dentro de una vuelta/);
  });

  // Los puntos de una comparación se resuelven al abrirla: sin esta regla el fallo saldría en la pantalla.
  it.each<[string, string, Partial<NonNullable<Capitulo['comparaciones']>[number]>, RegExp]>([
    ['una vuelta que los datos no tienen', 'demoras', { desde: { linea: 'L4', visita: 6 } }, /demoras: .*ausente.*L4, visita 6/i],
    ['un retorno a una línea que no está', 'demoras', { retorno: 'L9' }, /demoras: .*ausente.*L9/i],
    ['«desde» antes de la pausa', 'referencias', { desde: 'L2' }, /referencias: .*«desde» debe quedar después de la pausa/],
  ])('rechaza una comparación con %s', (_, id, cambio, motivo) => {
    const c = capitulos.find((x) => x.id === id)!;
    const comparaciones = c.comparaciones!.map((x, n) => (n ? x : { ...x, ...cambio }));
    expect(() => validarCapitulo({ ...c, comparaciones })).toThrow(motivo);
  });

  it('admite versiones en cualquier orden respecto al arreglo', () => {
    expect(() => validarCapitulo(numeradas('03', '01', '02'))).not.toThrow();
  });

  // El banco estira a propósito el título y las definiciones de «indices» más allá de lo que se admite publicar.
  it.each(banco.filter((c) => c.titulo !== TITULO_LARGO))('admite $id, publicado o del banco', (capitulo) => {
    expect(() => validarCapitulo(capitulo)).not.toThrow();
  });
});

// R16.2: admitido significa ensayado. La enumeración contra CPython está en tools/reference/verificar.mjs.
describe('límites de los textos libres', () => {
  it('son exactamente el texto más largo que cada forma tiene publicado o en el banco', () => {
    const ejemplos = [...capitulos, ...banco.filter((c) => c.titulo !== TITULO_LARGO && !capitulos.some((p) => p.id === c.id))];
    const maximos: Record<string, Record<string, number>> = {};
    for (const c of ejemplos) {
      const forma = (maximos[formaDe(c.variantes[0]!.instrucciones).id] ??= {});
      for (const [campo, texto] of textosLibres(c)) forma[campo] = Math.max(forma[campo] ?? 0, [...texto].length);
    }
    expect(maximos).toEqual(LIMITES_TEXTO);
  });

  it.each(['titulo', 'situacion', 'consigna', 'pregunta', 'etiqueta'] as const)('rechaza %s un carácter por encima', (campo) => {
    const c = capitulos.find((x) => x.id === 'indices')!;
    const largo = 'a'.repeat(LIMITES_TEXTO.lectura[campo] + 1);
    const cambiado: Capitulo =
      campo === 'titulo' || campo === 'situacion'
        ? { ...c, [campo]: largo }
        : {
            ...c,
            variantes: c.variantes.map((v) => (campo === 'pregunta' ? { ...v, prediccion: { ...v.prediccion, pregunta: largo } } : { ...v, [campo]: largo })),
          };
    expect(() => validarCapitulo(cambiado)).toThrow(new RegExp(`indices.*: ${campo} tiene \\d+ caracteres y en «lectura» caben \\d+`));
  });
});

describe('cada forma de la lista cerrada', () => {
  const ids = (cs: readonly Capitulo[]) => cs.flatMap((c) => c.variantes.map((v) => formaDe(v.instrucciones).id));

  // Un ejemplar del banco sigue contando cuando se publica; los seis casos originales, no.
  const ORIGINALES = ['tipos', 'indices', 'referencias', 'coordenadas', 'demoras', 'promedio'];
  const delBanco = [...banco, ...capitulos.filter((c) => !banco.some((b) => b.id === c.id))].filter((c) => !ORIGINALES.includes(c.id));

  it.each(FORMAS)('$id tiene un ejemplar propio en e2e/banco', ({ id }) => {
    expect(ids(delBanco)).toContain(id);
  });

  it('todo lo publicado es de una forma', () => {
    expect(() => ids(capitulos)).not.toThrow();
  });
});
