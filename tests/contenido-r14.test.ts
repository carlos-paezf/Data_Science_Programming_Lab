// R14.4 y R14.5 sobre el contenido publicado y el banco. La lista de palabras está escrita a mano.
import { describe, expect, it } from 'vitest';
import { capitulos as banco } from '../e2e/banco/capitulos';
import { capitulos as publicados, glosario } from '../src/content';
import { codigo } from '../src/content/codigo';
import type { Capitulo, Variante } from '../src/content/tipos';
import { aplanar, explicarIndice, formaDePrograma, pasoDe, trazarPrograma } from '../src/domain';
import { literalesDeLaInterfaz } from './literales';
import { CODIGO, ROTULOS, type Contexto } from './rotulos';
import { COMUNES, EN_INGLES, TECNICAS, type Grupo } from './vocabulario';

// Los publicados y, además, los que solo existen en el banco (el `indices` del banco es el publicado, alargado).
const capitulos = [...publicados, ...banco.filter((c) => !publicados.some((p) => p.id === c.id))];
const traza = (capituloId: string, v: Variante) => trazarPrograma(capituloId, v.id, v.instrucciones);

describe('R14.4: la consigna no da pistas estadísticas', () => {
  it.each(capitulos)('$id: las variantes con la misma pregunta ofrecen el mismo número de opciones de error', (c) => {
    const porPregunta = new Map<string, Record<string, number>>();
    for (const v of c.variantes) {
      const grupo = porPregunta.get(v.prediccion.pregunta) ?? {};
      grupo[v.id] = v.prediccion.opciones.filter((o) => /Error\b|se detiene/i.test(o.texto)).length;
      porPregunta.set(v.prediccion.pregunta, grupo);
    }
    for (const grupo of porPregunta.values()) expect(new Set(Object.values(grupo)).size, JSON.stringify(grupo)).toBe(1);
  });
});

/**
 * Escrita a mano: por variante, las frases que darían su resultado a quien todavía está en otra del mismo caso.
 * Una variante nueva necesita su fila.
 */
const RESULTADOS: Record<string, Record<string, RegExp>> = {
  tipos: { texto: /777/, entero: /\b21\b/, invalido: /La x (no forma|impide)|"7x" no se/i },
  indices: {
    ultimo: /Duitama/,
    primero: /Tunja/,
    fuera: /3 queda fuera|(índice|posición) 3 no existe|válidos van de -3 a 2/i,
    vacia: /vacía no tiene índices|(sin|0) elementos[^.]*ningún índice|ningún índice (es )?válido/i,
  },
  referencias: {
    alias: /cupos quedará|\[2, 0, 3\]/i,
    copia: /cupos seguirá|\[2, 1, 3\]/i,
    'alias-fuera': /ninguna lista cambia|sin cambiar ninguna lista/i,
    'copia-fuera': /ninguna lista cambia|sin cambiar ninguna lista/i,
  },
  coordenadas: {
    'sur-vertical': /recibe 9\b|\b9, la posición/,
    'norte-vertical': /recibe 7\b|\b7, la posición/,
    'sur-horizontal': /recibe 2\b|\b2, la posición/,
    'sede-ausente': /(clave|sede) "E"/,
    'posicion-ausente': /(no hay|no tiene|pedir la) (posición )?2\b/i,
  },
  demoras: {
    mayor: /deja fuera el 10|\[12, 15\]/,
    'mayor-igual': /incluye el 10|\[12, 10, 15\]/,
    'sin-datos': /no (hay|da)( ninguna)? vueltas?/i,
  },
  promedio: { varias: /4[.,]0|12 \/ 3/, ninguna: /(sin notas|not datos es verdadero)[^.]*None/i, 'un-cero': /\b0[.,]0\b|0 \/ 1\b/ },
  panaderia: { segundo: /\b119880\b/, escrito: /pedido guarda "dos"/ },
  vivero: { 'mas-de-7': /deja fuera cada 7|\[8, 9\]/, 'desde-7': /incluye cada 7|\[7, 8, 7, 9\]/ },
  estacion: { 'con-lecturas': /-998[.,]0|-2994 \/ 3/, 'sin-lecturas': /(lecturas es verdadero|lista está vacía)[^.]*None/i },
  turnos: { 'turno-b': /salida recibe 930/, 'sin-turno': /clave "?festivos/ },
  ferreteria: { 'tres-piezas': /y luego 888/ },
  'balance-de-bodega': { 'corte-estricto': /Queda la lista \[100, 888\]|Solo 100 y 888/ },
  'cuaderno-de-cuotas': { 'en-cifras': /-61500/, 'en-letras': /"mil-dos" no|como "mil-dos/, 'sin-convertir': /11111/ },
  'buzon-de-recados': { 'con-recados': /recados\[-1\] es/, 'sin-recados': /lista está vacía/ },
  'estante-del-taller': { 'segundo-color': /tonos_via\[-2\] es/, 'fuera-del-estante': /posición -999 no existe/ },
  'reserva-de-sillas': { 'con-copia': /sigue empezando por 80|sala_gris sigue igual/, 'sin-copia': /sala_gris empieza por -5/ },
  vector: {
    'lista-doble': /\[2, 4, 6, 2, 4, 6\]|la repite entera/,
    'arreglo-doble': /\[ 4 {2}8 12\]|2 \* 2, 4 \* 2/,
    'arreglo-cero': /\[0 0 0\]|tres ceros|2 \* 0/,
  },
  ejes: { 'eje-0': /\[ 3 {2}7 15\]|1 \+ 2, 3 \+ 4 y 7 \+ 8/, 'eje-1': /\[11 14\]|1 \+ 3 \+ 7 y/, 'sin-eje': /\b25\b/ },
  seleccion: {
    'desde-80': /B y C|80 y 94 sí/,
    'sobre-80': /Solo la fila C|80 no son mayores|deja fuera el puntaje/,
    'desde-95': /serie vacía|tres False/,
  },
  'mapa-de-distancias': { 'en-lista': /111, -111/, 'en-arreglo': /\[-999/ },
  'planta-por-filas': { 'por-columna': /\[-999/, 'en-total': /seis celdas/ },
  'libreta-de-saldos': { 'pasan-dos': /Elena y Tomás|filas 1 y 2/, 'pasa-nadie': /serie vacía|sin filas/i },
  'recorrido-largo': { 'ruta-uno': /Duitama es la que sale al final/, 'ruta-dos': /Tunja es la que sale al final/ },
};

const delReto = (v: Variante) => [
  v.transferencia.situacion, v.transferencia.pregunta, ...v.transferencia.opciones.flatMap((o) => [o.texto, o.explicacion]),
];
const deAmpliacion = (c: Capitulo) => [c.ampliacion.regla, c.ampliacion.errorFrecuente, c.ampliacion.ejemplo];

describe('R14.4: ningún cierre, reto, ampliación o glosario dice el resultado de otra variante', () => {
  it.each(capitulos)('$id', (c) => {
    const filas = RESULTADOS[c.id] ?? {};
    expect(Object.keys(filas).sort()).toEqual(c.variantes.map((v) => v.id).sort());
    for (const v of c.variantes) {
      const frase = filas[v.id]!;
      // La fila no está muerta: la propia variante dice su resultado con esa frase.
      const correcta = v.prediccion.opciones.find((o) => o.correcta)!;
      expect([correcta.texto, correcta.explicacion, v.prediccion.justificacion, v.cierre.idea].join('\n'), v.id).toMatch(frase);
      for (const otra of c.variantes.filter((x) => x !== v))
        for (const texto of [otra.cierre.idea, ...delReto(otra)]) expect(texto, `${otra.id} dice lo de ${v.id}`).not.toMatch(frase);
      for (const texto of [...deAmpliacion(c), ...glosario.map((g) => g.definicion)]) expect(texto, v.id).not.toMatch(frase);
    }
  });
});

/** «la línea 3», «las líneas 2 y 3», «la línea 2 y después la 3». */
function lineasCitadas(texto: string): number[] {
  const cita = /líneas?\s+\d+(?:\s*(?:,|y|e|o|a)\s+(?:después\s+)?(?:la\s+)?(?:línea\s+)?\d+)*/gi;
  return (texto.match(cita) ?? []).flatMap((c) => c.match(/\d+/g)!.map(Number));
}

describe('R16.10: «Qué observar» solo cita líneas que se visitan después de la pausa', () => {
  it('reconoce las citas sueltas y las enumeradas', () => {
    expect(lineasCitadas('Ejecuta la línea 2 y después la línea 3.')).toEqual([2, 3]);
    expect(lineasCitadas('Mira las líneas 2 y 3, y la línea 4 y después la 5.')).toEqual([2, 3, 4, 5]);
  });

  it.each(capitulos)('$id', (c) => {
    for (const v of c.variantes) {
      const t = traza(c.id, v);
      const despues = new Set(t.pasos.slice(pasoDe(t, v.prediccion.pausaTras)).map((p) => Number(p.operacion.sentencia.slice(1))));
      for (const linea of lineasCitadas(v.prediccion.comprobacion))
        expect(despues.has(linea), `${v.id}: la línea ${linea} no se visita después de la pausa`).toBe(true);
    }
  });
});

/** La palabra entera: `int` no cuenta dentro de `interior`, ni `print` dentro de `_print`. */
const aparece = (formas: string, texto: string) => new RegExp(`(?<![\\p{L}_])(?:${formas})(?![\\p{L}_])`, 'iu').test(texto);

/** Las etiquetas de tipo que pintan memoria, las notas del paso y el inspector (src/ui/Nombre, Marco, Notas, Detalles). */
function etiquetasDeTipo(c: Capitulo, forma: string, pasos: ReturnType<typeof traza>['pasos']): string[] {
  const conVocabulario = ['ciclo', 'funcion', 'diccionario', 'datos'].includes(forma);
  const vocabulario = c.terminos.map((t) => `${t.termino} ${t.definicion}`).join(' ');
  const castellano: Record<string, string> = { int: 'entero', float: 'decimal', str: 'texto' };
  // Con vocabulario, «Ver detalles» solo usa el nombre de Python que el caso menciona.
  const enDetalles = (t: string) => (!conVocabulario || aparece(t, vocabulario) ? t : (castellano[t] ?? ''));
  const deObjetos: Record<string, string> = conVocabulario ? {} : { ref: 'list' };
  return pasos.flatMap(({ estado, operacion }) => [
    ...[...estado.nombres, ...(estado.marco?.nombres ?? [])].flatMap(({ valor: { tipo } }) =>
      // Un objeto lo nombra su dibujo o «Ver detalles», en español: esas palabras están en tests/rotulos.ts.
      ['ref', 'dict', 'tuple', 'function', 'module', 'ndarray', 'DataFrame', 'Series'].includes(tipo) ? [deObjetos[tipo] ?? ''] : [tipo, enDetalles(tipo)],
    ),
    estado.marco?.devuelto?.tipo ?? '',
    ...(conVocabulario || !estado.listas.length ? [] : ['list']),
    ...(operacion.detalle.clase === 'repetir-texto' ? ['str'] : operacion.detalle.clase === 'convertir-multiplicar' ? ['int'] : []),
  ]);
}

/** Lo que la interfaz pinta en un caso: lo escrito en src/ui (tests/rotulos.ts) y lo que calcula de sus datos. */
/** Solo lo escrito en src/ui que se ve en esta variante. */
function deLaInterfaz(v: Variante): string[] {
  const c = capituloDe.get(v)!;
  const forma = formaDePrograma(v.instrucciones);
  const { pasos } = traza(c.id, v);
  const lineas = aplanar(v.instrucciones);
  const contexto: Contexto = {
    forma,
    ops: new Set(lineas.map((l) => l.instruccion.op)),
    detalles: new Set(pasos.map((p) => p.operacion.detalle.clase)),
    primera: v.instrucciones[0]!.op,
    conListas: pasos.some((p) => p.estado.listas.length > 0),
    conExcepcion: pasos.some((p) => p.estado.excepcion),
    conIndiceNegativo: pasos.some(({ operacion: { detalle: d } }) => (d.clase === 'leer-indice' || d.clase === 'escribir-indice') && d.indice < 0 && d.posicion !== null),
    conBloques: lineas.some((l) => codigo(l.instruccion) !== '' && l.nivel > 0),
    comparable: (c.comparaciones?.length ?? 0) > 0 || v.comparacion !== undefined,
  };
  return ROTULOS.filter((g) => g.cuando(contexto)).flatMap((g) => g.textos);
}

function rotulos(v: Variante): string[] {
  const c = capituloDe.get(v)!;
  const forma = formaDePrograma(v.instrucciones);
  const { pasos } = traza(c.id, v);
  return [
    ...deLaInterfaz(v),
    ...etiquetasDeTipo(c, forma, pasos),
    ...pasos.flatMap(({ estado, operacion: { accion, cambio, detalle: d } }) => [
      accion, cambio ?? '',
      d.clase === 'leer-indice' || d.clase === 'escribir-indice' ? explicarIndice(d) : '',
      ...estado.listas.map((l) => `lista ${l.id}`),
    ]),
  ];
}
const capituloDe = new Map<Variante, Capitulo>(capitulos.flatMap((c) => c.variantes.map((v) => [v, c] as const)));

/** Lo que la traza dice en cada paso y lo propio del caso que Presentación le añade. */
const narrado = (c: Capitulo, v: Variante): string[] => [
  ...traza(c.id, v).pasos.flatMap((paso) => Object.values(paso.operacion.narracion) as (string | null)[]).filter((t): t is string => t !== null),
  ...(v.demostracion ? [v.demostracion.texto] : []),
];

function textos(c: Capitulo, v: Variante, programa: string): string[] {
  const p = v.prediccion;
  const opciones = [...p.opciones, ...v.transferencia.opciones].flatMap((o) => [o.texto, o.explicacion]);
  return [
    // `tema` queda fuera: es el nombre de la unidad del curso, pedido así por el usuario; no explica nada del caso.
    c.titulo, c.invitacion, c.situacion, c.objetivo, ...c.conceptos,
    v.etiquetaNeutra, ...(c.comparaciones ?? []).flatMap((x) => [x.nombre, ...x.rotulos, x.textoRetorno]),
    ...v.transferencia.codigo, c.ampliacion.regla, c.ampliacion.errorFrecuente, c.ampliacion.ejemplo,
    ...c.terminos.filter((t) => !t.enCodigo || programa.includes(t.enCodigo)).map((t) => t.definicion),
    v.etiqueta, v.proposito, v.consigna, ...(Object.values(v.anotaciones) as string[]), ...v.datosPrevistos.map((d) => d.texto),
    p.pregunta, ...p.pistas, p.evidenciaVisible, p.comprobacion, p.justificacion, ...opciones,
    v.cierre.idea, v.cierre.siguiente?.texto ?? '', v.transferencia.situacion, v.transferencia.pregunta,
    v.expresion?.intro ?? '', ...(v.expresion?.tramos.map((t) => t.selecciona) ?? []), v.comparacion?.texto ?? '',
    ...narrado(c, v),
    ...rotulos(v),
  ];
}

/** Lo que dice el programa de una variante y el código de su reto. */
const codigoDe = (v: Variante) => [...aplanar(v.instrucciones).map((l) => codigo(l.instruccion)), ...v.transferencia.codigo];

/** R16.9 (a): cada signo, palabra reservada, función y método, los términos que lo explican y lo que deben nombrar. */
const SIMBOLOS: readonly [simbolo: string, enCodigo: RegExp, terminos: readonly string[], seNombra: RegExp][] = [
  ['=', /(?<![=<>!])=(?!=)/, ['='], /=/],
  ['*', /\*/, ['*'], /\*/],
  ['/', /\//, ['/'], /\//],
  ['>', />(?!=)/, ['>'], />/],
  ['>=', />=/, ['>='], />=/],
  ['[ ] de lista', /(^|[=(,]\s*|\bin\s+)\[/, ['lista'], /\[/],
  ['[ ] de índice', /[\p{L}\]]\[(?!["'])/u, ['índice'], /\[/],
  ['[ ] de clave', /[\p{L}\]]\[["']/u, ['clave'], /\[/],
  ['( ) de tupla', /(^|[:=,{]\s*)\(/, ['tupla'], /\(/],
  ['{ }', /\{/, ['diccionario'], /\{/],
  [': de diccionario', /\{[^}]*:/, ['diccionario'], /:/],
  [': de bloque', /:\s*$/, ['bloque', 'sangría'], /\(:\)/],
  ['comillas', /["']/, ['comillas', 'texto (str)', 'cadena (str)', 'str', 'clave'], /comillas|"/],
  ['for … in', /\bfor\b.*\bin\b/, ['for … in'], /for/],
  ['if', /\bif\b/, ['if'], /if/],
  ['not', /\bnot\b/, ['not'], /not/],
  ['def', /\bdef\b/, ['def'], /def/],
  ['return', /\breturn\b/, ['return'], /return/],
  ['None', /\bNone\b/, ['None'], /None/],
  ['.append()', /\.append\(/, ['append'], /append/],
  ['.copy()', /\.copy\(/, ['copy()'], /copy/],
  ['int()', /\bint\(/, ['int()'], /int/],
  ['len()', /\blen\(/, ['len()'], /len/],
  ['sum()', /\bsum\(/, ['sum()'], /sum/],
  ['print()', /\bprint\(/, ['print()'], /print/],
  ['import … as', /^import\b/, ['import'], /import.*\bas\b/],
  ['.array()', /\.array\(/, ['array()'], /array/],
  ['axis', /\baxis=/, ['axis'], /eje 0.*eje 1/],
  ['.DataFrame()', /\.DataFrame\(/, ['DataFrame()'], /DataFrame/],
  ['.loc[ ]', /\.loc\[/, ['loc'], /corchetes/],
];

/** Los signos que también pueden salir en una frase, una opción o un rótulo, fuera del programa. */
const SIGNOS: typeof SIMBOLOS = [
  ['<', /<(?!=)/, ['<'], /</],
  ['<=', /<=/, ['<='], /<=/],
  ['!=', /!=/, ['!='], /!=/],
  // Restar, o cambiar de signo a un nombre (`-n`). Un número negativo (`-1`) se entiende sin término.
  ['-', /(?<![\p{L}\p{N}_])[-−](?=\p{L})|(?<=[\p{L}\p{N})\]]\s)[-−](?=\s[\p{L}\p{N}(])/u, ['-'], /-/],
  ['+', /\+/, ['+'], /\+/],
];
const EN_PROSA = ['=', '*', '/', '>', '>='];

/** Las frases donde un signo se lee como tal, también lo que narra el dominio en cada paso, errores incluidos. */
const prosaDe = (c: Capitulo, v: Variante) => [
  c.ampliacion.regla, c.ampliacion.errorFrecuente, c.ampliacion.ejemplo, v.prediccion.comprobacion, ...v.prediccion.pistas,
  ...[...v.prediccion.opciones, ...v.transferencia.opciones].flatMap((o) => [o.texto, o.explicacion]),
  ...glosario.map((g) => g.definicion), ...deLaInterfaz(v),
  ...narrado(c, v),
];

const terminosDe = (c: Capitulo, programa: string) => c.terminos.filter((t) => !t.enCodigo || programa.includes(t.enCodigo));

describe('R16.9 (a): cada signo y palabra del código y de sus explicaciones tiene término', () => {
  it.each(capitulos)('$id', (c) => {
    const sinTermino = new Set<string>();
    for (const v of c.variantes) {
      const lineas = codigoDe(v);
      const terminos = terminosDe(c, lineas.join('\n'));
      const prosa = prosaDe(c, v);
      const enProsa = [...SIMBOLOS.filter(([x]) => EN_PROSA.includes(x)), ...SIGNOS];
      for (const [simbolos, textos] of [[[...SIMBOLOS, ...SIGNOS], lineas], [enProsa, prosa]] as const)
        for (const [simbolo, patron, nombres, seNombra] of simbolos)
          if (textos.some((l) => patron.test(l)) && !terminos.some((t) => nombres.includes(t.termino) && seNombra.test(`${t.termino} ${t.definicion}`)))
            sinTermino.add(simbolo);
    }
    expect(sinTermino.size, [...sinTermino].sort().join(' · ')).toBe(0);
  });
});

/** «idea clave» y «volver al índice» no son la clave de un diccionario ni el índice de una lista. */
const sinHomonimos = (texto: string) => texto.replace(/idea clave/gi, 'idea').replace(/al índice/gi, 'al inicio');
const palabras = (texto: string): string[] => (sinHomonimos(texto).match(/int64|\p{L}+(?:_\p{L}+)*/gu) ?? []).map((p) => p.toLowerCase());

/** Nombres y literales del caso: programas, retos y los ejemplos de la ampliación. */
function propias(c: Capitulo): Set<string> {
  const lineas = c.variantes.flatMap(codigoDe);
  const literales = [...lineas, c.ampliacion.ejemplo].flatMap((l) => l.match(/"[^"]*"|'[^']*'/g) ?? []);
  const nombres = [...lineas, c.ampliacion.ejemplo].flatMap((l) => [...l.matchAll(/([\p{L}_]+)\s*(?:=(?!=)|\[|\(|\.)|\b(?:for|def)\s+([\p{L}_]+)/gu)].map((m) => m[1] ?? m[2]!));
  // Lo que Python escribe al imprimir una serie (`Name:`, `Series([])`) se muestra literal, como el mensaje de una
  // excepción; la razón del mismo paso dice qué es cada parte. Las palabras técnicas siguen exigiendo su término.
  const impreso = c.variantes.flatMap((v) => traza(c.id, v).pasos.at(-1)!.estado).flatMap((e) => (e.nombres.at(-1)?.valor.tipo === 'Series' ? e.salida : []));
  return new Set([...literales, ...nombres, ...nombresDelPrograma(c), ...v_datos(c), ...impreso].flatMap(palabras));
}
const CAMPOS = ['nombre', 'destino', 'origen', 'variable', 'lista', 'diccionario', 'tupla', 'funcion', 'parametro', 'argumento', 'clave', 'indice', 'arreglo', 'tabla', 'mascara', 'columna'];
/** Los nombres que el programa crea o usa: `recorrido` es aquí una lista, no el verbo de un bucle. */
const nombresDelPrograma = (c: Capitulo) =>
  c.variantes.flatMap((v) =>
    aplanar(v.instrucciones).flatMap(({ instruccion }) =>
      Object.entries(instruccion).flatMap(([campo, x]) => (CAMPOS.includes(campo) && typeof x === 'string' ? [x] : [])),
    ),
  );
const v_datos = (c: Capitulo) => c.variantes.flatMap((v) => v.datosPrevistos.map((d) => `${d.nombre} ${d.texto}`));

const grupoDe = new Map(TECNICAS.flatMap((g) => g.formas.map((f) => [f, g] as const)));
const delGlosario = glosario.flatMap((g) => [g.termino, g.definicion]);

/**
 * R17.5, la única excepción a R16.9 (b): el texto de una excepción se muestra tal como lo escribe Python, en inglés y
 * sin clasificar sus palabras, siempre junto a su explicación en español. Solo estos mensajes; verify:python los
 * contrasta con CPython.
 */
const MENSAJE_DE_PYTHON: Record<string, RegExp> = {
  IndexError: /^(list|list assignment|tuple) index out of range$/,
  KeyError: /^'[^']+'$/,
  ValueError: /^invalid literal for int\(\) with base 10: '.*'$/,
};

describe('R17.5: el mensaje de Python se muestra en inglés junto a su explicación', () => {
  it('en cada variante que falla, el mensaje es de Python y el paso que falla lo explica en español', () => {
    let vistas = 0;
    for (const c of capitulos)
      for (const v of c.variantes)
        for (const { operacion, estado } of traza(c.id, v).pasos) {
          if (!estado.excepcion) continue;
          vistas += 1;
          const { clase, mensaje } = estado.excepcion;
          expect(mensaje, `${c.id}/${v.id}`).toMatch(MENSAJE_DE_PYTHON[clase]!);
          // La explicación pasa por R16.9 (b) con el resto de la narración: está en español y sin el mensaje.
          const { porque, frase } = operacion.narracion;
          expect(porque.length, `${c.id}/${v.id}`).toBeGreaterThan(0);
          // El de KeyError es solo la clave pedida, y la explicación la nombra.
          if (clase !== 'KeyError') expect(`${porque} ${frase}`, `${c.id}/${v.id}`).not.toContain(mensaje);
          expect(textos(c, v, codigoDe(v).join('\n')), `${c.id}/${v.id}`).toContain(porque);
        }
    expect(vistas).toBeGreaterThan(0);
  });
});

describe('R16.9 (b): cada palabra que se muestra es común o tiene término', () => {
  it('ninguna forma está en las dos listas ni en dos grupos', () => {
    const formas = TECNICAS.flatMap((g) => g.formas);
    expect(formas.filter((f, n) => formas.indexOf(f) !== n || COMUNES.has(f))).toEqual([]);
  });

  it.each(capitulos)('$id', (c) => {
    const fallos = new Set<string>();
    const nombres = propias(c);
    const identificadores = new Set(nombresDelPrograma(c).flatMap(palabras));
    const enGlosario = new Set(glosario.map((g) => g.termino.toLowerCase()));
    for (const v of c.variantes) {
      const programa = codigoDe(v).join('\n');
      const terminos = terminosDe(c, programa);
      const definida = (g: Grupo) =>
        terminos.some((t) => g.terminos.includes(t.termino) && g.formas.some((f) => aparece(f, `${t.termino} ${t.definicion}`)));
      const revisar = (textos: readonly string[], glosa: boolean) => {
        // `int(`, `copy(`: es una función, y la define el término `int()` o el propio programa.
        for (const funcion of textos.flatMap((t) => [...t.matchAll(/(?<![\p{L}_])([\p{L}_]+)\(/gu)].map((m) => m[1]!)))
          if (!nombres.has(funcion.toLowerCase()) && !terminos.some((t) => t.termino === `${funcion}()`)) fallos.add(`sin término: ${funcion}()`);
        for (const palabra of textos.map((t) => t.replace(/(?<![\p{L}_])[\p{L}_]+\(/gu, '(')).flatMap(palabras)) {
          if (identificadores.has(palabra)) continue;
          const grupo = grupoDe.get(palabra);
          if (grupo) {
            // En el glosario general basta con que él mismo tenga la entrada.
            if (!definida(grupo) && !(glosa && [...grupo.formas, ...grupo.terminos].some((f) => enGlosario.has(f.toLowerCase())))) fallos.add(`sin término: ${palabra}`);
          } else if (!COMUNES.has(palabra) && !nombres.has(palabra)) fallos.add(`sin clasificar: ${palabra}`);
        }
      };
      revisar(textos(c, v, programa), false);
      revisar(delGlosario, true);
      for (const palabra of glosario.flatMap((g) => palabras(g.ingles)))
        if (!EN_INGLES.has(palabra)) fallos.add(`sin clasificar: ${palabra}`);
    }
    expect(fallos.size, [...fallos].sort().join(' · ')).toBe(0);
  });
});

describe('R16.9 (b): tests/rotulos.ts copia todo lo que src/ui escribe', () => {
  const originales = literalesDeLaInterfaz();
  const copiados = new Set(ROTULOS.flatMap((g) => g.textos));
  const calculados = new Set(['list', 'tuple', 'dict', 'entero', 'decimal', 'texto']);

  it('no falta ningún texto de la interfaz', () => {
    const faltan = originales.filter(({ texto }) => !copiados.has(texto) && !CODIGO.has(texto) && !calculados.has(texto));
    expect(faltan.map((f) => `${f.archivo}: ${f.texto}`)).toEqual([]);
  });

  it('no queda una copia de algo que la interfaz ya no escribe', () => {
    const hay = new Set(originales.map((o) => o.texto));
    expect([...copiados, ...CODIGO].filter((t) => !hay.has(t))).toEqual([]);
  });
});

/** Cada pareja nombra los dos desenlaces entre los que se duda: en la pausa se ofrecen los dos juntos o ninguno. */
const PAREJAS: Record<string, readonly (readonly [string, string])[]> = {
  tipos: [['texto (str)', 'entero (int)']],
  indices: [['None', 'IndexError']],
  coordenadas: [['KeyError', 'IndexError']],
  demoras: [['>', '>=']],
  promedio: [['None', 'float']],
};

describe('en la pausa, un desenlace no se ofrece sin su alternativa', () => {
  it.each(capitulos.filter((c) => c.id in PAREJAS))('$id', (c) => {
    for (const v of c.variantes) {
      const { pasos } = traza(c.id, v);
      const k = pasoDe(traza(c.id, v), v.prediccion.pausaTras);
      // Como src/ui/ZonaPregunta: la línea hecha y la que sigue van primero; sin líneas declaradas, el orden de la lista.
      const enCurso = k === 0 ? ['L1', 'L2'] : [pasos[k - 1]?.operacion.sentencia, pasos[k]?.operacion.sentencia];
      const ofrecidos = terminosDe(c, codigoDe(v).join('\n'));
      const fila = c.terminos.some((t) => t.lineas)
        ? [...new Set(enCurso.flatMap((l) => ofrecidos.filter((t) => t.lineas?.some((x) => x === l))))]
        : ofrecidos;
      for (const [a, b] of PAREJAS[c.id]!) {
        const [i, j] = [a, b].map((n) => fila.findIndex((t) => t.termino === n)) as [number, number];
        expect(i === -1 ? j === -1 : Math.abs(i - j) === 1, `${v.id}: «${a}» y «${b}»`).toBe(true);
      }
    }
  });
});
