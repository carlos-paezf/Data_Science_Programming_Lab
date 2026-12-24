// verify:python: compara tres fuentes independientes de DSP-1.
//   1. Referencia: referencia.py, ejecutada con CPython.
//   2. Matriz esperada: tests/fixtures/matriz-dsp1.json.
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
const transferenciaPy = fileURLToPath(new URL('./transferencia.py', import.meta.url));
const rutaMatriz = join(raiz, 'tests', 'fixtures', 'matriz-dsp1.json');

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

function ejecutarReferencia(python) {
  const r = spawnSync(python.orden, [...python.previos, '-I', '-B', referenciaPy], {
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 16 * 1024 * 1024,
  });
  if (r.error || r.status !== 0) {
    console.error(`ERROR: referencia.py fallo (${r.error?.message ?? `salida ${r.status}`}).\n${r.stderr ?? ''}`);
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
  return {
    nombres: paso.nombres.map((n) =>
      n.tipo === 'list' ? { nombre: n.nombre, tipo: 'ref', lista: n.lista } : { nombre: n.nombre, tipo: n.tipo, valor: n.valor },
    ),
    listas: Object.keys(paso.listas)
      .sort()
      .map((id) => ({ id, elementos: paso.listas[id].elementos })),
    salida: paso.salida,
    excepcion: paso.excepcion && {
      clase: paso.excepcion.clase,
      mensaje: paso.excepcion.mensaje,
      sentencia: `L${paso.excepcion.linea}`,
    },
  };
}

function estadoMotor(estado) {
  return {
    nombres: estado.nombres.map(({ nombre, valor }) =>
      valor.tipo === 'ref'
        ? { nombre, tipo: 'ref', lista: valor.lista }
        : { nombre, tipo: valor.tipo, valor: valor.valor },
    ),
    listas: estado.listas.map((l) => ({ id: l.id, elementos: l.elementos.map((e) => ({ tipo: e.tipo, valor: e.valor })) })),
    salida: [...estado.salida],
    excepcion: estado.excepcion && {
      clase: estado.excepcion.clase,
      mensaje: estado.excepcion.mensaje,
      sentencia: estado.excepcion.sentencia,
    },
  };
}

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
  // El encargo fija la primera variante de cada capitulo como predeterminada.
  for (const m of matriz) {
    if ('predeterminada' in m) {
      const primera = ref.variantes.find((v) => v.capitulo === m.capitulo);
      igual('matriz', clave(m), 'predeterminada', m.predeterminada, primera?.variante === m.variante);
    }
  }
  return matriz;
}

// Lo que imprime CPython debe ser `esperado`; en los programas con hueco, solo la opcion correcta lo logra.
function comprobarTransferencias(capitulos) {
  const retos = capitulos.flatMap((c) => c.variantes.map((v) => ({ caso: `${c.id}/${v.id}`, ...v.transferencia })));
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

async function comprobarMotor(ref, matriz) {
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
      ['listado', contenido],
      ['capitulos', contenido],
    ].filter(([nombre, modulo]) => modulo[nombre] === undefined);
    if (faltan.length) throw new Error(`faltan exportaciones: ${faltan.map(([n]) => n).join(', ')}`);

    const { capitulos } = contenido;
    comprobarTransferencias(capitulos);
    compararConjunto(
      'motor',
      capitulos.flatMap((c) => c.variantes.map((v) => `${c.id}/${v.id}`)),
      ref.variantes.map(clave),
    );

    for (const r of ref.variantes) {
      const k = clave(r);
      const capitulo = capitulos.find((c) => c.id === r.capitulo);
      const variante = capitulo?.variantes.find((v) => v.id === r.variante);
      if (!variante) continue; // ya registrado por compararConjunto
      try {
        const lineas = contenido.listado(r.capitulo, r.variante);
        igual('motor', k, 'codigo', lineas.map((l) => l.codigo), r.codigo);
        igual('motor', k, 'identificadores de linea', lineas.map((l) => [l.id, l.numero]), r.codigo.map((_, i) => [`L${i + 1}`, i + 1]));
        const primera = ref.variantes.find((v) => v.capitulo === r.capitulo);
        igual('motor', k, 'variante predeterminada', capitulo.variantePredeterminada, primera.variante);
        const m = matriz?.find((x) => clave(x) === k);
        if (m) igual('motor', k, 'pausa de prediccion (matriz)', variante.prediccion.pausaTras, `L${m.pausa}`);

        const traza = dominio.generarTraza(r.capitulo, r.variante);
        igual('motor', k, 'identificacion de la traza', [traza.capituloId, traza.varianteId], [r.capitulo, r.variante]);
        igual('motor', k, 'estado inicial', estadoMotor(traza.inicial), { nombres: [], listas: [], salida: [], excepcion: null });
        igual('motor', k, 'numero de pasos', traza.pasos.length, r.pasos.length);
        for (let i = 0; i < Math.min(traza.pasos.length, r.pasos.length); i += 1) {
          const { operacion, estado } = traza.pasos[i];
          const esperado = estadoReferencia(r.pasos[i]);
          const obtenido = estadoMotor(estado);
          const n = `L${i + 1}`;
          igual('motor', k, `${n} linea activa`, operacion.sentencia, n);
          igual('motor', k, `${n} desenlace`, operacion.desenlace, r.pasos[i].excepcion ? 'excepcion' : 'completada');
          for (const campo of ['nombres', 'listas', 'salida', 'excepcion']) {
            igual('motor', k, `${n} ${campo}`, obtenido[campo], esperado[campo]);
          }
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

// Copia de la referencia que usan las pruebas de Node y de navegador, para no exigir Python en `npm test`.
function comprobarCopia(ref) {
  const ruta = join(raiz, 'tests', 'fixtures', 'referencia-cpython.json');
  try {
    const copia = JSON.parse(readFileSync(ruta, 'utf8'));
    igual('referencia', '(copia)', 'variantes de tests/fixtures/referencia-cpython.json', copia.variantes, ref.variantes);
    igual('referencia', '(copia)', 'limites de tests/fixtures/referencia-cpython.json', copia.limites, ref.limites);
  } catch (e) {
    fallo('referencia', '(copia)', `no se pudo leer ${ruta}: ${e.message}`);
  }
}

// ---------- Principal ----------
const python = localizarPython();
const ref = ejecutarReferencia(python);
console.log(`Referencia: ${ref.python.implementacion} ${ref.python.version} (${[python.orden, ...python.previos].join(' ')})`);
comprobarReferencia(ref);
comprobarCopia(ref);
const matriz = comprobarMatriz(ref);
const motorCargado = await comprobarMotor(ref, matriz);

const estadoDe = (fuente, caso, disponible) => {
  if (!disponible) return 'SIN VERIFICAR';
  return fallos.some((f) => f.fuente === fuente && f.caso === caso) ? 'DIFIERE' : 'ok';
};
console.table(
  ref.variantes.map((v) => ({
    caso: clave(v),
    pasos: v.pasos.length,
    excepcion: v.excepcion?.clase ?? '-',
    referencia: estadoDe('referencia', clave(v), true),
    matriz: estadoDe('matriz', clave(v), matriz !== null),
    motor: estadoDe('motor', clave(v), motorCargado),
  })),
);
for (const f of fallos) console.error(`FALLO [${f.fuente}] ${f.caso} - ${f.texto}`);
console.log(
  `Variantes: ${ref.variantes.length}. Limites de indices: ${ref.limites.length}. ` +
    `Comprobaciones: ${totales}. Correctas: ${totales - fallos.length}. Fallidas: ${fallos.length}.`,
);
console.log(fallos.length === 0 ? 'RESULTADO: CORRECTO' : 'RESULTADO: FALLIDO');
process.exitCode = fallos.length === 0 ? 0 : 1;
