// verify:python: compara tres fuentes independientes de DSP-1 y DSP-2.
//   1. Referencia: referencia.py (DSP-1) y bloques.py (DSP-2), ejecutadas con CPython.
//   2. Matriz esperada: tests/fixtures/matriz-dsp1.json y matriz-dsp2.json.
//   3. Motor: src/domain/ y src/content/, cargados con la API SSR de Vite (sin abrir puertos).
// Ademas, cada reto de transferencia del contenido se ejecuta con CPython (transferencia.py).
// Codigo de salida 0 solo si las tres coinciden. 1: diferencias o falta una fuente. 2: sin Python 3.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, inspect } from 'node:util';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const referenciaPy = fileURLToPath(new URL('./referencia.py', import.meta.url));
const bloquesPy = fileURLToPath(new URL('./bloques.py', import.meta.url));
const transferenciaPy = fileURLToPath(new URL('./transferencia.py', import.meta.url));
const rutaMatriz = join(raiz, 'tests', 'fixtures', 'matriz-dsp1.json');
const rutaMatriz2 = join(raiz, 'tests', 'fixtures', 'matriz-dsp2.json');

// ---------- Registro de comprobaciones ----------
let totales = 0;
const fallos = [];
const mostrar = (v) => inspect(v, { depth: 6, breakLength: Infinity });

function igual(fuente, caso, que, obtenido, esperado) {
  totales += 1;
  if (isDeepStrictEqual(obtenido, esperado)) return true;
  fallos.push({ fuente, caso, texto: `${que}: obtenido ${mostrar(obtenido)}; esperado ${mostrar(esperado)}` });
  return false;
}

function fallo(fuente, caso, texto) {
  totales += 1;
  fallos.push({ fuente, caso, texto });
}

// ---------- Python ----------
function localizarPython() {
  const candidatos = [];
  if (process.env.PYTHON) candidatos.push([process.env.PYTHON, []]);
  candidatos.push(['py', ['-3']], ['python3', []], ['python', []]);
  const descartados = [];
  for (const [orden, previos] of candidatos) {
    const r = spawnSync(orden, [...previos, '-I', '-c', 'import sys; print(sys.version_info[0])'], {
      encoding: 'utf8',
      timeout: 20000,
    });
    if (!r.error && r.status === 0 && r.stdout.trim() === '3') return { orden, previos };
    const motivo = r.error ? r.error.code : r.status === 0 ? `version ${r.stdout.trim()}` : `salida ${r.status}`;
    descartados.push(`  ${[orden, ...previos].join(' ')}: ${motivo}`);
  }
  console.error('ERROR: no se encontro un Python 3 utilizable. Candidatos probados:');
  console.error(descartados.join('\n'));
  console.error('Instala Python 3 o define la variable PYTHON con la ruta del ejecutable. No se verifico nada.');
  process.exit(2);
}

function ejecutarReferencia(python, programa, nombre) {
  const r = spawnSync(python.orden, [...python.previos, '-I', '-B', programa], {
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 16 * 1024 * 1024,
  });
  if (r.error || r.status !== 0) {
    console.error(`ERROR: ${nombre} fallo (${r.error?.message ?? `salida ${r.status}`}).\n${r.stderr ?? ''}`);
    process.exit(2);
  }
  return JSON.parse(r.stdout);
}

// ---------- Utilidades de comparacion ----------
const clave = (v) => `${v.capitulo}/${v.variante}`;
const tipoJs = (v) => (Array.isArray(v) ? 'list' : typeof v === 'string' ? 'str' : Number.isInteger(v) ? 'int' : typeof v);

function compararConjunto(fuente, obtenidas, esperadas) {
  igual(fuente, '(conjunto)', 'numero de variantes', obtenidas.length, esperadas.length);
  igual(fuente, '(conjunto)', 'variantes repetidas', obtenidas.filter((v, i) => obtenidas.indexOf(v) !== i), []);
  igual(fuente, '(conjunto)', 'variantes que faltan', esperadas.filter((v) => !obtenidas.includes(v)), []);
  igual(fuente, '(conjunto)', 'variantes sobrantes', obtenidas.filter((v) => !esperadas.includes(v)), []);
}

// Estado de la referencia en la forma comun: nombres en orden, listas por rotulo.
function estadoReferencia(paso) {
  const nombre = (n) => {
    if (n.tipo === 'list') return { nombre: n.nombre, tipo: 'ref', lista: n.lista };
    if (n.tipo === 'tuple') return { nombre: n.nombre, tipo: 'tuple', tupla: n.tupla };
    if (n.tipo === 'dict') return { nombre: n.nombre, tipo: 'dict', diccionario: n.diccionario };
    if (n.tipo === 'function') return { nombre: n.nombre, tipo: 'function', funcion: n.funcion, parametros: n.parametros };
    return { nombre: n.nombre, tipo: n.tipo, valor: n.valor };
  };
  const contenedores = (grupo) => Object.entries(grupo ?? {}).map(([id, elementos]) => ({ id, elementos }));
  return {
    nombres: paso.nombres.map(nombre),
    // referencia.py envuelve los elementos de cada lista; bloques.py los da directamente.
    listas: Object.keys(paso.listas)
      .sort()
      .map((id) => ({ id, elementos: paso.listas[id].elementos ?? paso.listas[id] })),
    tuplas: contenedores(paso.tuplas),
    diccionarios: Object.entries(paso.diccionarios ?? {}).map(([id, entradas]) => ({ id, entradas })),
    marco: paso.local ? { funcion: paso.local.funcion, nombres: paso.local.nombres.map(nombre), devuelto: paso.local.devuelto } : null,
    salida: paso.salida,
    excepcion: paso.excepcion
      ? { clase: paso.excepcion.clase, mensaje: paso.excepcion.mensaje, sentencia: `L${paso.excepcion.linea}` }
      : null,
  };
}

function estadoMotor(estado) {
  const nombre = ({ nombre, valor }) => {
    if (valor.tipo === 'ref') return { nombre, tipo: 'ref', lista: valor.lista };
    if (valor.tipo === 'tuple') return { nombre, tipo: 'tuple', tupla: valor.tupla };
    if (valor.tipo === 'dict') return { nombre, tipo: 'dict', diccionario: valor.diccionario };
    if (valor.tipo === 'function') return { nombre, tipo: 'function', funcion: valor.funcion, parametros: [...valor.parametros] };
    return { nombre, tipo: valor.tipo, valor: valor.valor };
  };
  const escalar = (e) => ({ tipo: e.tipo, valor: e.valor });
  const contenedor = (c) => ({ id: c.id, elementos: c.elementos.map(escalar) });
  return {
    nombres: estado.nombres.map(nombre),
    listas: estado.listas.map(contenedor),
    tuplas: (estado.tuplas ?? []).map(contenedor),
    diccionarios: (estado.diccionarios ?? []).map((d) => ({ id: d.id, entradas: d.entradas.map((e) => ({ clave: e.clave, tupla: e.tupla })) })),
    marco: estado.marco
      ? { funcion: estado.marco.funcion, nombres: estado.marco.nombres.map(nombre), devuelto: estado.marco.devuelto && escalar(estado.marco.devuelto) }
      : null,
    salida: [...estado.salida],
    excepcion: estado.excepcion && {
      clase: estado.excepcion.clase,
      mensaje: estado.excepcion.mensaje,
      sentencia: estado.excepcion.sentencia,
    },
  };
}

const CAMPOS = ['nombres', 'listas', 'tuplas', 'diccionarios', 'marco', 'salida', 'excepcion'];
const estadoVacio = { nombres: [], listas: [], tuplas: [], diccionarios: [], marco: null, salida: [], excepcion: null };

// ---------- Comprobaciones ----------
function comprobarReferencia(ref) {
  igual('referencia', '(python)', 'implementacion', ref.python.implementacion, 'CPython');
  for (const v of ref.variantes) {
    if (v.excepcion) igual('referencia', clave(v), 'la sentencia fallida no altera el estado', v.pasos.at(-1).estadoIntacto, true);
  }
  for (const c of ref.limites) {
    if (!c.escritura.valido) {
      igual('referencia', '(limites)', `escritura fallida n=${c.longitud} i=${c.indice} no muta`, c.escritura.intacta, true);
    }
  }
}

function comprobarMatriz(ref) {
  let matriz;
  try {
    matriz = JSON.parse(readFileSync(rutaMatriz, 'utf8'));
    if (!Array.isArray(matriz)) throw new Error('la raiz no es un arreglo');
  } catch (e) {
    fallo('matriz', '(archivo)', `no se pudo leer ${rutaMatriz}: ${e.message}`);
    return null;
  }
  compararConjunto('matriz', matriz.map(clave), ref.variantes.map(clave));
  for (const r of ref.variantes) {
    const k = clave(r);
    const m = matriz.find((x) => clave(x) === k);
    if (!m) continue;
    const ultimo = r.pasos.at(-1);
    igual('matriz', k, 'codigo', m.codigo, r.codigo);
    igual('matriz', k, 'pasos', m.pasos, r.pasos.length);
    totales += 1;
    if (!(Number.isInteger(m.pausa) && m.pausa >= 1 && m.pausa < r.pasos.length)) {
      fallos.push({ fuente: 'matriz', caso: k, texto: `pausa fuera de rango: ${mostrar(m.pausa)}` });
    }
    igual('matriz', k, 'salida', m.salida, r.salida);
    igual('matriz', k, 'excepcion', m.excepcion, r.excepcion);
    const final = Object.fromEntries(ultimo.nombres.map((n) => [n.nombre, n.valor]));
    const tipos = Object.fromEntries(ultimo.nombres.map((n) => [n.nombre, n.tipo]));
    igual('matriz', k, 'final (valores)', m.final, final);
    igual('matriz', k, 'final (tipos)', Object.fromEntries(Object.entries(m.final ?? {}).map(([n, v]) => [n, tipoJs(v)])), tipos);
    const contenedores = Object.fromEntries(ultimo.nombres.filter((n) => n.lista).map((n) => [n.nombre, n.lista]));
    igual('matriz', k, 'contenedores (identidad)', m.contenedores, contenedores);
  }
  // Cada capitulo marca una sola predeterminada, sea cual sea su lugar; el motor se contrasta con esa marca.
  comprobarUnaPredeterminada(matriz.filter((m) => 'predeterminada' in m));
  return matriz;
}

// ---------- DSP-2: referencia y matriz ----------
// Forma comun del ultimo estado de CPython: tipo, contenido y rotulo de identidad de cada nombre.
function finalReferencia(paso) {
  const valores = (grupo, id) => paso[grupo][id].map((e) => e.valor);
  return Object.fromEntries(
    paso.nombres.map((n) => {
      if (n.tipo === 'list') return [n.nombre, { tipo: 'list', valor: valores('listas', n.lista), objeto: n.lista }];
      if (n.tipo === 'tuple') return [n.nombre, { tipo: 'tuple', valor: valores('tuplas', n.tupla), objeto: n.tupla }];
      if (n.tipo === 'dict') {
        const valor = Object.fromEntries(paso.diccionarios[n.diccionario].map((e) => [e.clave, valores('tuplas', e.tupla)]));
        return [n.nombre, { tipo: 'dict', valor, objeto: n.diccionario }];
      }
      if (n.tipo === 'function') return [n.nombre, { tipo: 'function', valor: n.funcion }];
      return [n.nombre, { tipo: n.tipo, valor: n.valor }];
    }),
  );
}

// Decisiones de cada vuelta segun CPython: la condicion (L4) fue verdadera si despues se visita L5.
// Solo el ciclo que filtra compara y agrega: sale del programa, no del id del caso.
const filtra = (r) => r.codigo.some((l) => l.includes('.append('));
const decisionesDe = (r) =>
  r.pasos.flatMap((p, i) => (p.linea === 4 ? [r.pasos[i + 1].linea === 5] : []));

// Linea de cada llamada que devolvio, segun CPython: la primera de cada tramo de visitas con ambito local
// que acaba en un return.
const llamadasDe = (r) => {
  const lineas = [];
  let inicio = null;
  for (const p of r.pasos) {
    if (!p.local) inicio = null;
    else {
      inicio ??= p.linea;
      if (p.local.devuelto) lineas.push(inicio);
    }
  }
  return lineas;
};

function comprobarBloques(ref) {
  igual('referencia', '(python)', 'implementacion (bloques.py)', ref.python.implementacion, 'CPython');
  for (const v of ref.variantes) {
    if (v.excepcion) igual('referencia', clave(v), 'la linea fallida no altera el estado', v.pasos.at(-1).estadoIntacto, true);
    const llamadas = llamadasDe(v);
    if (llamadas.length) igual('referencia', clave(v), 'CPython vuelve a la linea que sigue a la llamada', v.alVolver?.siguiente, llamadas.at(-1) + 1);
    if (!v.excepcion) igual('referencia', clave(v), 'sin ambito local al final', v.pasos.at(-1).local, null);
  }

  // Limites: expectativas escritas a mano.
  const L = ref.limites;
  const casos = [
    [[true, 1, 10], [false, false, true], [11]],
    [[true, 2, 10], [true, true, true], [10, 10, 11]],
    [[true, 3, 7], [false, true, false, true], [8, 9]],
  ];
  casos.forEach(([[, n], agregado, aceptados]) => {
    const c = L.decisiones[n - 1];
    const k = `decisiones ${JSON.stringify(c.entrada)} ${c.operador} ${c.umbral}`;
    igual('referencia', '(limites)', `${k}: por vuelta`, c.decisiones.map((d) => [d.vuelta, d.valor, d.agregado]), c.entrada.map((v, i) => [i + 1, v, agregado[i]]));
    igual('referencia', '(limites)', `${k}: aceptados`, c.aceptados, aceptados);
  });
  igual('referencia', '(limites)', 'entradas de los casos de decision', L.decisiones.map((c) => [c.entrada, c.operador, c.umbral]), [
    [[10, 10, 11], '>', 10],
    [[10, 10, 11], '>=', 10],
    [[7, 8, 7, 9], '>', 7],
  ]);
  igual('referencia', '(limites)', 'append conserva la identidad de la lista', [L.append.mismaLista, L.append.elementos], [true, 2]);
  igual('referencia', '(limites)', 'punto es la misma tupla de sedes', [L.punto.puntoEsLaTupla, L.punto.puntoEsOtraTupla], [true, false]);
  igual(
    'referencia',
    '(limites)',
    'promedio: entrada, tipo, repr, datos es notas y datos solo local',
    L.funcion.map((f) => [f.entrada, f.tipo, f.repr, f.salida, f.datosEsNotas, f.datosEnGlobal, f.datosEnGlobalAlFinal]),
    [
      [[3, 4], 'float', '3.5', ['3.5'], true, false, false],
      [[3, 4, 5], 'float', '4.0', ['4.0'], true, false, false],
      [[0], 'float', '0.0', ['0.0'], true, false, false],
      [[], 'NoneType', 'None', ['None'], true, false, false],
    ],
  );
}

function comprobarUnaPredeterminada(filas) {
  for (const capitulo of new Set(filas.map((m) => m.capitulo))) {
    const propias = filas.filter((m) => m.capitulo === capitulo);
    igual('matriz', clave(propias[0]), 'una sola predeterminada', propias.filter((m) => m.predeterminada).length, 1);
  }
}

function comprobarMatriz2(ref) {
  let matriz;
  try {
    matriz = JSON.parse(readFileSync(rutaMatriz2, 'utf8'));
    if (!Array.isArray(matriz)) throw new Error('la raiz no es un arreglo');
  } catch (e) {
    fallo('matriz', '(archivo)', `no se pudo leer ${rutaMatriz2}: ${e.message}`);
    return null;
  }
  compararConjunto('matriz', matriz.map(clave), ref.variantes.map(clave));
  for (const r of ref.variantes) {
    const k = clave(r);
    const m = matriz.find((x) => clave(x) === k);
    if (!m) continue;
    const lineas = r.pasos.map((p) => p.linea);
    igual('matriz', k, 'codigo', m.codigo, r.codigo);
    igual('matriz', k, 'lineas visitadas', m.lineas, lineas);
    igual('matriz', k, 'vueltas', m.vueltas, r.pasos.map((p) => p.vuelta));
    const hasta = m.lineas?.slice(0, m.pausa?.paso) ?? [];
    igual(
      'matriz',
      k,
      'pausa (linea y visita que corresponden al paso)',
      [`L${hasta.at(-1)}`, hasta.filter((l) => l === hasta.at(-1)).length, m.pausa?.paso >= 1 && m.pausa?.paso < r.pasos.length],
      [m.pausa?.linea, m.pausa?.visita, true],
    );
    igual('matriz', k, 'salida', m.salida, r.salida);
    igual('matriz', k, 'excepcion', m.excepcion, r.excepcion);
    const final = finalReferencia(r.pasos.at(-1));
    igual('matriz', k, 'nombres finales en orden', Object.keys(m.final ?? {}), Object.keys(final));
    igual('matriz', k, 'final (tipos, valores e identidad)', m.final, final);
    const impreso = /^\s*print\((\w+)\)$/.exec(r.codigo.at(-1))?.[1];
    igual('matriz', k, 'tipo de lo impreso', m.tipoImpreso, r.excepcion ? null : final[impreso]?.tipo);
    if (filtra(r)) {
      const decisiones = decisionesDe(r);
      igual('matriz', k, 'comparaciones', m.comparaciones, decisiones.length);
      igual('matriz', k, 'adiciones', m.adiciones, decisiones.filter(Boolean).length);
    }
  }
  for (const capitulo of new Set(matriz.map((m) => m.capitulo))) {
    const propias = matriz.filter((m) => m.capitulo === capitulo);
    // En cualquier orden respecto al arreglo, sin huecos ni repetidas (diseno-2 R16.7).
    igual('matriz', clave(propias[0]), 'versiones del capitulo', propias.map((m) => m.version).sort(), propias.map((_, i) => String(i + 1).padStart(2, '0')));
  }
  comprobarUnaPredeterminada(matriz);
  return matriz;
}

// Lo que imprime CPython debe ser `esperado`; en los programas con hueco, solo la opcion correcta lo logra.
function comprobarTransferencias(capitulos) {
  const todos = capitulos.flatMap((c) => c.variantes.map((v) => ({ caso: `${c.id}/${v.id}`, ...v.transferencia })));
  for (const t of todos) if (!t.codigo) fallo('transferencia', t.caso, 'la variante no tiene reto de transferencia');
  const retos = todos.filter((t) => t.codigo);
  const ejecuciones = retos.flatMap((t) => {
    const programa = t.codigo.join('\n');
    if (!programa.includes('___')) return [{ reto: t, correcta: true, programa }];
    return t.opciones.map((o) => ({ reto: t, correcta: o.correcta, programa: programa.replace('___', () => o.texto) }));
  });
  const r = spawnSync(python.orden, [...python.previos, '-I', '-B', transferenciaPy], {
    input: JSON.stringify(ejecuciones.map((e) => e.programa)),
    encoding: 'utf8',
    timeout: 60000,
  });
  if (r.error || r.status !== 0) {
    fallo('transferencia', '(python)', `transferencia.py fallo: ${r.error?.message ?? r.stderr}`);
    return;
  }
  JSON.parse(r.stdout).forEach(({ salida, excepcion }, n) => {
    const { reto, correcta, programa } = ejecuciones[n];
    if (!reto.codigo.join('\n').includes('___')) {
      // Sin hueco cada opcion es una salida posible: la marcada tiene que ser la que imprime CPython.
      const textos = (filtro) => reto.opciones.filter(filtro).map((o) => o.texto);
      igual('transferencia', reto.caso, 'opcion marcada frente a la salida de CPython', textos((o) => o.correcta), textos((o) => o.texto === salida));
    }
    if (correcta) igual('transferencia', reto.caso, 'salida de CPython', { salida, excepcion }, { salida: reto.esperado, excepcion: null });
    else igual('transferencia', reto.caso, `opcion erronea no logra esperado (${programa})`, excepcion === null && salida === reto.esperado, false);
  });
}

async function cargarCarpeta(servidor, carpeta) {
  const directorio = join(raiz, 'src', carpeta);
  const archivos = existsSync(directorio)
    ? readdirSync(directorio).filter((f) => /\.tsx?$/.test(f) && !/\.(test|spec|d)\.tsx?$/.test(f))
    : [];
  if (archivos.length === 0) throw new Error(`no hay modulos en src/${carpeta}/`);
  const exportado = {};
  for (const f of archivos) Object.assign(exportado, await servidor.ssrLoadModule(`/src/${carpeta}/${f}`));
  return exportado;
}

async function comprobarMotor(ref, ref2, matriz, matriz2) {
  const variantes = [...ref.variantes, ...ref2.variantes];
  let servidor;
  try {
    for (const carpeta of ['domain', 'content']) {
      if (!existsSync(join(raiz, 'src', carpeta))) throw new Error(`no existe src/${carpeta}/`);
    }
    const { createServer } = await import('vite');
    servidor = await createServer({
      root: raiz,
      configFile: false,
      appType: 'custom',
      logLevel: 'error',
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
    });
    const dominio = await cargarCarpeta(servidor, 'domain');
    const contenido = await cargarCarpeta(servidor, 'content');
    const faltan = [
      ['generarTraza', dominio],
      ['resolverIndice', dominio],
      ['puntoPrediccion', dominio],
      ['listado', contenido],
      ['capitulos', contenido],
    ].filter(([nombre, modulo]) => modulo[nombre] === undefined);
    if (faltan.length) throw new Error(`faltan exportaciones: ${faltan.map(([n]) => n).join(', ')}`);

    const { capitulos } = contenido;
    comprobarGenerativa(dominio, contenido);
    compararConjunto(
      'motor',
      capitulos.flatMap((c) => c.variantes.map((v) => `${c.id}/${v.id}`)),
      variantes.map(clave),
    );
    comprobarTransferencias(capitulos);

    for (const r of variantes) {
      const k = clave(r);
      const nueva = ref2.variantes.includes(r);
      const capitulo = capitulos.find((c) => c.id === r.capitulo);
      const variante = capitulo?.variantes.find((v) => v.id === r.variante);
      if (!variante) {
        fallo('motor', k, 'variante AUSENTE en src/content/: no se verifico su traza');
        continue;
      }
      try {
        const lineas = contenido.listado(r.capitulo, r.variante);
        igual('motor', k, 'codigo (con sangria)', lineas.map((l) => '    '.repeat(l.nivel ?? 0) + l.codigo), r.codigo);
        igual('motor', k, 'identificadores de linea', lineas.map((l) => [l.id, l.numero]), r.codigo.map((_, i) => [`L${i + 1}`, i + 1]));
        const traza = dominio.generarTraza(r.capitulo, r.variante);
        igual('motor', k, 'identificacion de la traza', [traza.capituloId, traza.varianteId], [r.capitulo, r.variante]);
        igual('motor', k, 'estado inicial', estadoMotor(traza.inicial), estadoVacio);

        const punto = dominio.puntoPrediccion(r.capitulo, r.variante);
        if (nueva) {
          const m = matriz2?.find((x) => clave(x) === k);
          if (m) {
            igual('motor', k, 'predeterminada (matriz)', capitulo.variantePredeterminada === r.variante, m.predeterminada);
            igual('motor', k, 'version (matriz)', variante.version, m.version);
            igual('motor', k, 'pausa resuelta (paso)', punto, m.pausa.paso);
            const hasta = traza.pasos.slice(0, punto).map((p) => p.operacion.sentencia);
            igual('motor', k, 'pausa resuelta (linea y visita)', [hasta.at(-1), hasta.filter((l) => l === hasta.at(-1)).length], [m.pausa.linea, m.pausa.visita]);
          }
        } else {
          const m = matriz?.find((x) => clave(x) === k);
          if (m) {
            if ('predeterminada' in m) igual('motor', k, 'predeterminada (matriz)', capitulo.variantePredeterminada === r.variante, m.predeterminada);
            igual('motor', k, 'pausa de prediccion (matriz)', variante.prediccion.pausaTras, `L${m.pausa}`);
            igual('motor', k, 'pausa resuelta (matriz)', punto, m.pausa);
          }
        }

        const didacticos = traza.pasos.filter((p) => p.operacion.didactico === true);
        const reales = traza.pasos.filter((p) => p.operacion.didactico !== true);
        const llamadas = llamadasDe(r);
        igual('motor', k, 'pasos didacticos (uno por llamada que devuelve)', didacticos.length, llamadas.length);
        igual('motor', k, 'recibir: clase, linea, desenlace y vuelta',
          didacticos.map(({ operacion: o }) => [o.detalle.clase, o.sentencia, o.desenlace, o.vuelta]),
          llamadas.map((l) => ['recibir', `L${l}`, 'completada', null]));
        // bloques.py fotografia la vuelta de la ultima llamada.
        if (llamadas.length && didacticos.length === llamadas.length) {
          const { estado } = didacticos.at(-1);
          const posicion = traza.pasos.indexOf(didacticos.at(-1));
          igual('motor', k, 'recibir: justo antes de la linea siguiente', traza.pasos[posicion + 1]?.operacion.sentencia, `L${r.alVolver.siguiente}`);
          const obtenido = estadoMotor(estado);
          const esperado = estadoReferencia({ ...r.alVolver, excepcion: null });
          for (const campo of CAMPOS) igual('motor', k, `recibir ${campo} (CPython en la linea siguiente)`, obtenido[campo], esperado[campo]);
        }
        if (nueva) {
          igual('motor', k, 'ordinales', traza.pasos.map((p) => p.operacion.ordinal), traza.pasos.map((_, i) => i + 1));
        }
        if (filtra(r)) {
          const decisiones = traza.pasos.flatMap((p) => (p.operacion.detalle.clase === 'comparar' ? [p.operacion.detalle.resultado] : []));
          igual('motor', k, 'resultado de cada comparacion', decisiones, decisionesDe(r));
          igual('motor', k, 'numero de adiciones', traza.pasos.filter((p) => p.operacion.detalle.clase === 'agregar').length, decisionesDe(r).filter(Boolean).length);
        }

        igual('motor', k, 'numero de pasos (sin didacticos)', reales.length, r.pasos.length);
        for (let i = 0; i < Math.min(reales.length, r.pasos.length); i += 1) {
          const { operacion, estado } = reales[i];
          const esperado = estadoReferencia(r.pasos[i]);
          const obtenido = estadoMotor(estado);
          const n = `visita ${i + 1} (L${r.pasos[i].linea})`;
          igual('motor', k, `${n} linea activa`, operacion.sentencia, `L${r.pasos[i].linea}`);
          igual('motor', k, `${n} desenlace`, operacion.desenlace, r.pasos[i].excepcion ? 'excepcion' : 'completada');
          if (nueva) igual('motor', k, `${n} vuelta`, operacion.vuelta, r.pasos[i].vuelta);
          for (const campo of CAMPOS) igual('motor', k, `${n} ${campo}`, obtenido[campo], esperado[campo]);
        }
      } catch (e) {
        fallo('motor', k, `el motor lanzo ${e?.name}: ${e?.message}`);
      }
    }
    for (const c of ref.limites) {
      igual('motor', '(limites)', `resolverIndice(${c.longitud}, ${c.indice})`, dominio.resolverIndice(c.longitud, c.indice), c.posicion);
    }
    return true;
  } catch (e) {
    fallo('motor', '(carga)', `MOTOR NO VERIFICADO: ${e.message}`);
    return false;
  } finally {
    await servidor?.close();
  }
}

// ---------- R16.3: prueba generativa ----------
// Lo que validarPrograma acepta, entre combinaciones cortas y valores limite, es de una forma de FORMAS, se traza
// entero y coincide con CPython en lineas, salida y excepcion. Sin azar: siempre son los mismos programas.
// R16.5, escritos aqui a mano: el dominio tiene que declarar estos mismos.
const LIMITES = { elementos: 3, elementosCicloFiltro: 4, listaDeTextos: 19, enteroDosNombres: 2, claves: 2, valores: 2, texto: 7, clave: 8, nombre: 9, cifras: 3, veces: 5, resultado: 6 };
const MAXIMO = 999;

function candidatos() {
  const literal = (nombre, valor) => ({ op: 'asignar-literal', nombre, valor });
  const lista = (nombre, elementos) => ({ op: 'asignar-lista', nombre, elementos });
  const imprime = (nombre) => ({ op: 'imprimir', nombre });
  const convierte = (destino, origen, factor) => ({ op: 'convertir-multiplicar', destino, origen, factor });
  const repite = (destino, origen, veces) => ({ op: 'repetir', destino, origen, veces });
  const lee = (destino, l, indice) => ({ op: 'leer-indice', destino, lista: l, indice });
  const vincula = (op, destino, origen) => ({ op, destino, origen });
  const escribe = (l, indice, valor) => ({ op: 'escribir-indice', lista: l, indice, valor });
  const dic = (entradas) => ({ op: 'asignar-diccionario', nombre: 'd', entradas });
  const clave = (c) => ({ op: 'leer-clave', destino: 't', diccionario: 'd', clave: c });
  const posicion = (indice) => ({ op: 'leer-posicion', destino: 'v', tupla: 't', indice });
  const para = (variable, l, cuerpo) => ({ op: 'para', variable, lista: l, cuerpo });
  const si = (nombre, operador, umbral, cuerpo) => ({ op: 'si', condicion: { clase: 'comparar', nombre, operador, umbral }, cuerpo });
  const vacia = (nombre, cuerpo) => ({ op: 'si', condicion: { clase: 'vacia', nombre }, cuerpo });
  const agrega = (l, elemento) => ({ op: 'agregar', lista: l, elemento });
  const nada = { op: 'devolver-none' };
  const media = { op: 'devolver-media', lista: 'p' };
  const funcion = (notas) => [
    { op: 'definir', funcion: 'f', parametro: 'p', cuerpo: [vacia('p', [nada]), media] },
    lista('a', notas),
    { op: 'llamar', destino: 'r', funcion: 'f', argumento: 'a' },
    imprime('r'),
  ];
  const filtro = (datos, operador, umbral) => [
    lista('a', datos), lista('b', []), para('x', 'a', [si('x', operador, umbral, [agrega('b', 'x')])]), imprime('b'),
  ];

  const programas = [];

  // Toda secuencia de hasta cuatro sentencias de una linea.
  const sueltas = [
    literal('u', '7'), literal('i', 0), lista('a', ['3', 'x']), convierte('r', 'u', 3), repite('r', 'u', 2), lee('v', 'a', 'i'),
    convierte('r', 'v', 2), vincula('compartir', 'o', 'a'), vincula('copiar', 'o', 'a'), escribe('o', 0, 9), escribe('a', 0, 9),
    imprime('r'), imprime('v'), imprime('a'), imprime('u'), dic([{ clave: 'N', valores: [4, 7] }, { clave: 'S', valores: [2, 9] }]), clave('N'), posicion(1),
  ];
  let nivel = [[]];
  for (let n = 1; n <= 4; n += 1) {
    nivel = nivel.flatMap((p) => sueltas.map((i) => [...p, i]));
    for (const p of nivel) programas.push(p);
  }

  // Cada forma con bloques y sus vecinas: quitar, repetir, cambiar de sitio o insertar una sentencia.
  const extra = [
    imprime('x'), imprime('a'), imprime('b'), agrega('b', 'x'), agrega('a', 'x'), literal('n', 1), lista('z', [1]),
    vincula('compartir', 'z', 'a'), para('y', 'a', [imprime('y')]), si('x', '>', 0, [imprime('x')]), nada,
    { op: 'llamar', destino: 's', funcion: 'f', argumento: 'a' },
  ];
  const vecinos = (bloque) => {
    const salida = [];
    bloque.forEach((i, n) => {
      const con = (...nuevo) => [...bloque.slice(0, n), ...nuevo, ...bloque.slice(n + 1)];
      salida.push(con(), con(i, i));
      if (bloque[n + 1]) salida.push([...bloque.slice(0, n), bloque[n + 1], i, ...bloque.slice(n + 2)]);
      if (i.cuerpo) {
        salida.push(con(...i.cuerpo), ...vecinos(i.cuerpo).map((cuerpo) => con({ ...i, cuerpo })));
      }
    });
    for (let n = 0; n <= bloque.length; n += 1) for (const i of extra) salida.push([...bloque.slice(0, n), i, ...bloque.slice(n)]);
    return salida;
  };
  for (const base of [filtro([9, 11], '>', 10), [lista('a', [1, 2]), para('x', 'a', [imprime('x')])], funcion([3, 4])]) {
    programas.push(base, ...vecinos(base));
  }

  // Valores limite de cada forma, a un lado y otro de cada tope.
  const t = (n) => '7'.repeat(n);
  const textos = [
    '7', '-7', '+7', ' 7 ', '007', '1_000', '-0', '0', '7x', 'x', '', '  ', '7.5', '7_', '_7', '7__5', '--7', '+ 7', '12a34',
    'ñ7', "'", '"', '\\', 'a\'b"c', '{}', '9999', '-9999', '10000', '9_999', '000000009999', '7\n', '\u0661', 'x'.repeat(7), 'x'.repeat(8), '999', '-999', '1000', '000000000999',
  ];
  for (const texto of textos)
    for (const k of [-MAXIMO, -1, 0, 1, 3, 5, 6, MAXIMO, MAXIMO + 1]) {
      programas.push([literal('u', texto), convierte('r', 'u', k), imprime('r')], [literal('u', texto), repite('r', 'u', k), imprime('r')]);
    }
  const indices = [-MAXIMO - 1, -MAXIMO, -5, -4, -1, 0, 3, 4, MAXIMO, MAXIMO + 1, 1.5];
  for (const elementos of [[], ['a'], ['5', 'x', ''], ['5', 'x', 'é'], [1, 2, 3, 4], [1, 2, 3, 4, 5], [-MAXIMO, 0, MAXIMO], ["'", '"', 'é'], ['x'.repeat(7)]])
    for (const n of indices) {
      const inicio = [lista('a', elementos), literal('i', n), lee('v', 'a', 'i')];
      programas.push([...inicio, imprime('v')], [...inicio, convierte('r', 'v', 12)]);
    }
  for (const elementos of [[], [1], [2, 1, 3], [2, 1, 3, 4], [2, 1, 3, 4, 5], ['a', 'b'], [MAXIMO], ['a', 1]])
    for (const op of ['compartir', 'copiar'])
      for (const n of indices)
        for (const valor of [0, -MAXIMO, MAXIMO + 1]) programas.push([lista('a', elementos), vincula(op, 'o', 'a'), escribe('o', n, valor), imprime('a')]);
  const entrada = (c, ...valores) => ({ clave: c, valores });
  for (const entradas of [
    [entrada('N', 4)],
    [entrada('N', 4, 7), entrada('S', 2, 9)],
    [entrada('', 0, -MAXIMO), entrada("a'b", MAXIMO), entrada('a"b', 2)],
    [entrada('k'.repeat(8), 1, 2)],
    [entrada('k'.repeat(9), 1, 2)],
    [entrada('N', 1), entrada('S', 2), entrada('E', 3), entrada('O', 4)],
    [entrada('N', 1, 2, 3)],
    [entrada('N', 1), entrada('N', 2)],
    [entrada('N')],
    [],
  ])
    for (const c of ['N', 'S', 'E', '', "a'b", 'a"b', 'a\'b"c', '\\', 'k'.repeat(8), 'k'.repeat(9)])
      for (const n of [-3, -2, -1, 0, 1, 2, MAXIMO, MAXIMO + 1]) programas.push([dic(entradas), clave(c), posicion(n), imprime('v')]);
  const enteros = [
    [], [0], [10], [9, 10, 11], [-1, 0, 1], [10, 10, 10], [7, 8, 7, 9], [1, 1, 2], [-7, 2], [MAXIMO, MAXIMO, MAXIMO, MAXIMO], [-MAXIMO],
    [MAXIMO + 1], [3, 3, 3, 3, 3],
  ];
  for (const datos of enteros) {
    for (const operador of ['>', '>=']) for (const umbral of [-MAXIMO, 0, 10, MAXIMO, MAXIMO + 1]) programas.push(filtro(datos, operador, umbral));
    programas.push(funcion(datos));
  }
  for (const datos of [...enteros, ['a', "'", '"', 'é', ''].slice(1), ['x'.repeat(7)], ['x'.repeat(8)], [1, 'a']]) {
    programas.push([lista('a', datos), para('x', 'a', [imprime('x')])]);
  }
  // Nombres que Python no admite, que pisan lo que usa el programa o que pasan del tope.
  for (const nombre of ['print', 'int', 'for', 'None', '1a', 'a b', '__x', 'año', 'n'.repeat(9), 'n'.repeat(10)])
    programas.push([literal(nombre, '7'), convierte('r', nombre, 3), imprime('r')]);
  return programas;
}

// Cada tope: el programa que lo alcanza se admite y el que lo pasa en uno, no.
function bordes() {
  const imprime = (nombre) => ({ op: 'imprimir', nombre });
  const recorre = (elementos) => [
    { op: 'asignar-lista', nombre: 'a', elementos },
    { op: 'para', variable: 'x', lista: 'a', cuerpo: [imprime('x')] },
  ];
  const convierte = (valor, nombre = 'u') => [
    { op: 'asignar-literal', nombre, valor },
    { op: 'convertir-multiplicar', destino: 'r', origen: nombre, factor: 3 },
    imprime('r'),
  ];
  const repite = (valor, veces) => [{ op: 'asignar-literal', nombre: 'u', valor }, { op: 'repetir', destino: 'r', origen: 'u', veces }, imprime('r')];
  const consulta = (entradas) => [
    { op: 'asignar-diccionario', nombre: 'd', entradas },
    { op: 'leer-clave', destino: 't', diccionario: 'd', clave: entradas[0].clave },
    { op: 'leer-posicion', destino: 'v', tupla: 't', indice: 0 },
    imprime('v'),
  ];
  const n = (cuantos, f) => Array.from({ length: cuantos }, (_, i) => f(i));
  return {
    elementos: (k) => recorre(n(k, (i) => i)),
    elementosCicloFiltro: (k) => [
      { op: 'asignar-lista', nombre: 'a', elementos: n(k, (i) => i) },
      { op: 'asignar-lista', nombre: 'b', elementos: [] },
      { op: 'para', variable: 'x', lista: 'a', cuerpo: [{ op: 'si', condicion: { clase: 'comparar', nombre: 'x', operador: '>', umbral: 0 }, cuerpo: [{ op: 'agregar', lista: 'b', elemento: 'x' }] }] },
      imprime('b'),
    ],
    // En `lectura`, suma de caracteres de la lista: 7 + 7 + el resto, sin pasar de 7 por texto ni de 3 textos.
    listaDeTextos: (k) => [
      { op: 'asignar-lista', nombre: 'a', elementos: ['x'.repeat(7), 'x'.repeat(7), 'x'.repeat(k - 14)] },
      { op: 'asignar-literal', nombre: 'i', valor: 0 },
      { op: 'leer-indice', destino: 'v', lista: 'a', indice: 'i' },
      imprime('v'),
    ],
    // En `dos-nombres`, caracteres de un entero: 99 entra y 999 no.
    enteroDosNombres: (k) => [
      { op: 'asignar-lista', nombre: 'a', elementos: [Number('9'.repeat(k))] },
      { op: 'compartir', destino: 'o', origen: 'a' },
      { op: 'escribir-indice', lista: 'o', indice: 0, valor: 1 },
      imprime('a'),
    ],
    claves: (k) => consulta(n(k, (i) => ({ clave: `c${i}`, valores: [1, 2] }))),
    valores: (k) => consulta([{ clave: 'N', valores: n(k, (i) => i) }, { clave: 'S', valores: n(k, (i) => i) }]),
    texto: (k) => recorre(['x'.repeat(k)]),
    clave: (k) => consulta([{ clave: 'k'.repeat(k), valores: [1, 2] }, { clave: 'S', valores: [1, 2] }]),
    nombre: (k) => convierte('7', 'n'.repeat(k)),
    cifras: (k) => recorre([Number('9'.repeat(k))]),
    veces: (k) => repite('7', k),
    // -123 * 500 = -61500 (6 caracteres); -999 * 999 = -998001 (7).
    resultado: (k) => [
      { op: 'asignar-literal', nombre: 'u', valor: k === 6 ? '-123' : '-999' },
      { op: 'convertir-multiplicar', destino: 'r', origen: 'u', factor: k === 6 ? 500 : 999 },
      imprime('r'),
    ],
  };
}

// Numera las lineas en orden de fuente.
function numerar(programa) {
  let n = 0;
  const ir = (bloque) =>
    bloque.map((i) => {
      const id = `L${(n += 1)}`;
      return i.cuerpo ? { ...i, id, cuerpo: ir(i.cuerpo) } : { ...i, id };
    });
  return ir(programa);
}

function comprobarGenerativa(dominio, contenido) {
  const inicio = performance.now();
  igual('generativa', '(limites)', 'LIMITES del dominio', { ...dominio.LIMITES }, LIMITES);
  const admite = (programa) => {
    try {
      dominio.validarPrograma(numerar(programa));
      return true;
    } catch (e) {
      if (e?.name === 'ConfiguracionInvalida') return false;
      throw e;
    }
  };
  for (const [tope, programa] of Object.entries(bordes()))
    igual('generativa', `(tope ${tope})`, 'admitido en el tope y en el tope + 1', [admite(programa(LIMITES[tope])), admite(programa(LIMITES[tope] + 1))], [true, false]);
  const aceptados = [];
  const vistos = new Set();
  let rechazados = 0;
  for (const candidato of [...candidatos(), ...Object.entries(bordes()).map(([tope, p]) => p(LIMITES[tope]))]) {
    const programa = numerar(candidato);
    const firma = JSON.stringify(programa);
    if (vistos.has(firma)) continue;
    vistos.add(firma);
    try {
      dominio.validarPrograma(programa);
    } catch (e) {
      if (e?.name === 'ConfiguracionInvalida') rechazados += 1;
      else fallo('generativa', firma, `validarPrograma lanzo ${e?.name}: ${e?.message}`);
      continue;
    }
    const codigo = dominio.aplanar(programa).map((l) => '    '.repeat(l.nivel) + contenido.codigo(l.instruccion));
    aceptados.push({ programa, codigo });
  }
  const textosDe = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(textosDe) : []);
  const citados = aceptados.filter((a) => textosDe(a.programa).some((x) => /["'\\]/.test(x))).length;
  igual('generativa', '(limites)', 'aceptados con comillas o barra invertida en un texto', citados, 0);
  const negativas = aceptados.filter((a) => a.programa.some((i) => i.op === 'leer-posicion' && i.indice < 0)).length;
  igual('generativa', '(limites)', 'aceptados que piden una posición negativa de tupla', negativas, 0);
  const r = spawnSync(python.orden, [...python.previos, '-I', '-B', bloquesPy, '--lote'], {
    input: JSON.stringify(aceptados.map((a) => a.codigo)),
    encoding: 'utf8',
    timeout: 50000,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.error || r.status !== 0) {
    fallo('generativa', '(python)', `bloques.py --lote fallo: ${r.error?.message ?? r.stderr}`);
    return;
  }
  const porForma = Object.fromEntries(dominio.FORMAS.map((f) => [f.id, 0]));
  JSON.parse(r.stdout).forEach((esperado, n) => {
    const { programa, codigo } = aceptados[n];
    const caso = codigo.join(' ; ');
    try {
      porForma[dominio.formaDe(programa).id] += 1;
      const traza = dominio.trazarPrograma('generativa', 'generativa', programa);
      const fin = traza.pasos.at(-1).estado;
      const obtenido = {
        lineas: traza.pasos.filter((p) => !p.operacion.didactico).map((p) => Number(p.operacion.sentencia.slice(1))),
        salida: [...fin.salida],
        excepcion: fin.excepcion && {
          clase: fin.excepcion.clase,
          mensaje: fin.excepcion.mensaje,
          linea: Number(fin.excepcion.sentencia.slice(1)),
        },
      };
      igual('generativa', caso, 'lineas, salida y excepcion', obtenido, esperado);
    } catch (e) {
      fallo('generativa', caso, `aceptado pero el motor lanzo ${e?.name}: ${e?.message}`);
    }
  });
  const sinEjemplar = Object.keys(porForma).filter((id) => porForma[id] === 0);
  igual('generativa', '(formas)', 'formas sin ningun programa generado', sinEjemplar, []);
  console.log(
    `Generativa: ${vistos.size} programas, ${aceptados.length} aceptados y contrastados, ${rechazados} rechazados, ` +
      `${((performance.now() - inicio) / 1000).toFixed(1)} s. Por forma: ${JSON.stringify(porForma)}`,
  );
}

// Copia de la referencia que usan las pruebas de Node y de navegador, para no relanzar CPython en cada una.
// `npm test` necesita Python 3 de todos modos: tests/barrido.test.ts contrasta las mezclas con él.
function comprobarCopia(ref, archivo) {
  const ruta = join(raiz, 'tests', 'fixtures', archivo);
  try {
    const copia = JSON.parse(readFileSync(ruta, 'utf8'));
    igual('referencia', '(copia)', `variantes de tests/fixtures/${archivo}`, copia.variantes, ref.variantes);
    igual('referencia', '(copia)', `limites de tests/fixtures/${archivo}`, copia.limites, ref.limites);
  } catch (e) {
    fallo('referencia', '(copia)', `no se pudo leer ${ruta}: ${e.message}`);
  }
}

// ---------- Principal ----------
const python = localizarPython();
const ref = ejecutarReferencia(python, referenciaPy, 'referencia.py');
const ref2 = ejecutarReferencia(python, bloquesPy, 'bloques.py');
console.log(`Referencia: ${ref.python.implementacion} ${ref.python.version} (${[python.orden, ...python.previos].join(' ')})`);
comprobarReferencia(ref);
comprobarBloques(ref2);
comprobarCopia(ref, 'referencia-cpython.json');
comprobarCopia(ref2, 'referencia-cpython-dsp2.json');
const matriz = comprobarMatriz(ref);
const matriz2 = comprobarMatriz2(ref2);
const motorCargado = await comprobarMotor(ref, ref2, matriz, matriz2);

const estadoDe = (fuente, caso, disponible) => {
  if (!disponible) return 'SIN VERIFICAR';
  return fallos.some((f) => f.fuente === fuente && f.caso === caso) ? 'DIFIERE' : 'ok';
};
console.table(
  [...ref.variantes, ...ref2.variantes].map((v) => ({
    caso: clave(v),
    visitas: v.pasos.length,
    excepcion: v.excepcion?.clase ?? '-',
    referencia: estadoDe('referencia', clave(v), true),
    matriz: estadoDe('matriz', clave(v), (ref2.variantes.includes(v) ? matriz2 : matriz) !== null),
    motor: estadoDe('motor', clave(v), motorCargado),
  })),
);
for (const f of fallos) console.error(`FALLO [${f.fuente}] ${f.caso} - ${f.texto}`);
console.log(
  `Variantes: ${ref.variantes.length + ref2.variantes.length}. Limites de indices: ${ref.limites.length}. ` +
    `Comprobaciones: ${totales}. Correctas: ${totales - fallos.length}. Fallidas: ${fallos.length}.`,
);
console.log(fallos.length === 0 ? 'RESULTADO: CORRECTO' : 'RESULTADO: FALLIDO');
process.exitCode = fallos.length === 0 ? 0 : 1;
