// Banco (diseño §6): el mismo producto con título largo, definición extensa, valores de anchura dispar y
// explicaciones añadidas. Sin solapes, recortes ni desbordes al recorrer el caso entero.
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Page, test as sinNavegador } from '@playwright/test';
import { boton, comprobarRespuesta, ejecutar, expect, opciones, paso, ponerModo, principal, region, reposar, tamano, test } from './apoyo';
import type { Capitulo } from '../src/content/tipos';
import { capitulos } from '../src/content';
import { capitulos as catalogoBanco } from './banco/capitulos';
import { cpython, delBanco, FILAS } from './casos-banco';
import { auditar } from './auditoria';
import { aplanar, FORMAS, formaDe, type IdForma, LIMITES, LIMITES_DATOS } from '../src/domain/programa';
import { validarCapitulo } from '../src/domain';
import type { Excepcion, Instruccion } from '../src/domain/tipos';
import { codigo } from '../src/content/codigo';
import { trazarPrograma } from '../src/domain/traza';
import { formatear } from '../src/domain/formato';

const URL_BANCO = './banco/#/caso/indices?modo=exploracion&v=01';
/** Las variantes en el orden en que se recorren: desde la predeterminada, siguiendo `siguiente`. Nunca el del arreglo. */
function cadena(c: Capitulo): Capitulo['variantes'][number][] {
  const lista: Capitulo['variantes'][number][] = [];
  for (let id: string | undefined = c.variantePredeterminada; id && !lista.some((v) => v.id === id); id = lista.at(-1)!.cierre.siguiente?.varianteId)
    lista.push(c.variantes.find((v) => v.id === id)!);
  return lista;
}
/** La tarjeta abre Presentación; los recorridos con predicción y reto se hacen en Estudiar. */
async function estudiarDesdeElIndice(page: Page, titulo: string) {
  await page.getByRole('link', { name: titulo }).click();
  await expect(paso(page)).toBeVisible();
  await expect(page).toHaveURL(/modo=presentacion&v=\d\d$/);
  await ponerModo(page, 'Estudiar');
}
/** El enlace de una variante lleva su versión, que se lee de los datos. */
const enlaceDe = (c: Capitulo, varianteId: string) => new RegExp(`#/caso/${c.id}\\?modo=exploracion&v=${c.variantes.find((v) => v.id === varianteId)!.version}$`);
const umbral = delBanco.find((c) => c.id === 'vivero');
const ejemplo = delBanco.find((c) => c.id === 'panaderia');

async function revisar(page: Page, momento: string) {
  await reposar(page);
  expect.soft(await auditar(page), momento).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${momento}: desborde horizontal`).toBeLessThanOrEqual(0);
}

for (const ancho of [320, 390, 768, 1280]) {
  for (const t of ['100', '140']) {
    test(`banco ${ancho}px al ${t} %: recorrido completo sin solapes ni desbordes`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width: ancho, height: ancho < 700 ? 844 : 800 });
      await page.goto(URL_BANCO);
      await expect(paso(page)).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toContainText('extraordinariamente extensos');
      await tamano(page, t);
      await revisar(page, 'inicio');
      // D1: en una columna (menos de 56em) los términos están plegados.
      if (await boton(page, '¿Qué significa?').count()) await boton(page, '¿Qué significa?').click();
      else expect(ancho, 'solo en dos columnas no hay plegado').toBeGreaterThan(900);
      // «lista» puede quedar tras «Más términos», según qué términos ofrece primero la línea.
      if (!(await boton(page, '¿Qué significa «lista»?').count())) await boton(page, 'Más términos').click();
      await boton(page, '¿Qué significa «lista»?').click();
      await revisar(page, 'definición extensa abierta');
      await boton(page, '¿Qué significa «lista»?').click();
      await ejecutar(page).click();
      await ejecutar(page).click();
      await revisar(page, 'pregunta');
      await boton(page, 'Pedir una pista').click();
      await opciones(page).getByRole('radio').first().check();
      await principal(page).click();
      await expect(boton(page, 'Volver a intentar')).toBeVisible();
      await page.locator('main details').filter({ hasText: 'Ver más' }).locator('summary').first().click();
      await revisar(page, 'respuesta con explicación adicional');
      await ejecutar(page).click();
      await revisar(page, 'lectura de un valor largo');
      await ejecutar(page).click();
      await expect(page.locator('[aria-label="Salida"] pre')).not.toBeEmpty();
      await revisar(page, 'cierre');
    });
  }
}

// El segundo ejemplo (vivero): ciclo, condición, valores repetidos, pausa en una visita concreta y comparación
// propia. Líneas y salida comprobadas con CPython 3.13.3; la pausa, en la tercera visita a la línea 3.
const VIVERO = {
  'mas-de-7': { lineas: '1 2 3 4 3 4 5 3 4 3 4 5 3 6', pausa: 8, decision: 9, salida: '[8, 9]', boton: 'Comparar con >=' },
  'desde-7': { lineas: '1 2 3 4 5 3 4 5 3 4 5 3 4 5 3 6', pausa: 9, decision: 10, salida: '[7, 8, 7, 9]', boton: 'Comparar con >' },
} as const;
/** Momentos fundidos de las dos reglas: la línea 5 aparece en las vueltas que solo agrega una de ellas. */
const MOMENTOS = '1 2 3 4 5 3 4 5 3 4 5 3 4 5 3 6'.split(' ').map(Number);

for (const vivero of umbral ? [umbral] : []) {
  for (const [ancho, alto] of [[320, 640], [390, 844], [1280, 720]] as const) {
    for (const t of ['100', '140']) {
      test(`banco vivero ${ancho}×${alto} al ${t} %: título largo, dos reglas, comparación, reto y salida`, async ({ page }) => {
        test.slow();
        await page.setViewportSize({ width: ancho, height: alto });
        await page.goto('./banco/#/');
        await revisar(page, 'índice del banco');
        await estudiarDesdeElIndice(page, vivero.titulo);
        await expect(page).toHaveURL(enlaceDe(vivero, vivero.variantePredeterminada));
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(vivero.titulo);
        await tamano(page, t);
        const dialogo = page.locator('dialog:modal');
        for (const v of cadena(vivero)) {
          const e = VIVERO[v.id as keyof typeof VIVERO];
          const lineas = e.lineas.split(' ').map(Number);
          const avanzar = async (p: number) => {
            await expect(principal(page)).toHaveText(`Ejecutar línea ${lineas[p - 1]}`);
            await principal(page).click();
            await expect(paso(page)).toHaveValue(String(p));
          };
          await expect(paso(page)).toHaveValue('0');
          await revisar(page, `${v.id}: inicio`);
          for (let p = 1; p <= e.pausa; p += 1) await avanzar(p);
          await expect(paso(page), 'cota común a las dos reglas').toHaveAttribute('max', '16');
          await expect(page.getByRole('button', { name: /^Comparar con/ })).toHaveCount(0);
          await revisar(page, `${v.id}: pregunta`);
          await opciones(page).getByRole('radio', { name: v.prediccion.opciones.find((o) => o.correcta)!.texto, exact: true }).check();
          await comprobarRespuesta(page).click();
          await expect(region(page, 'Predicción')).toContainText('Correcta.');
          await expect(page.getByRole('button', { name: /^Comparar con/ }), 'aún sin llegar a la decisión').toHaveCount(0);
          await revisar(page, `${v.id}: respuesta`);
          for (let p = e.pausa + 1; p <= e.decision; p += 1) await avanzar(p);

          await boton(page, e.boton).click();
          await expect(dialogo).toBeVisible();
          // Abre en la decisión sobre el segundo 7: momento 10.
          for (let m = 10; m <= MOMENTOS.length; m += 1) {
            await expect(dialogo.locator('[data-linea][aria-current="step"]')).toHaveAttribute('data-linea', `L${MOMENTOS[m - 1]}`);
            await revisar(page, `${v.id}: comparación, momento ${m}`);
            if (m < MOMENTOS.length) await ejecutar(page).click();
          }
          const elegidas = dialogo.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'elegidas', exact: true }) }).getByRole('cell');
          await expect(elegidas).toHaveText(['[8, 9]', '[7, 8, 7, 9]']);
          await dialogo.getByRole('button', { name: 'Volver a la tercera medida' }).click();
          await expect(elegidas).toHaveText(['[8]', '[7, 8]']);
          await revisar(page, `${v.id}: comparación de vuelta`);
          await page.keyboard.press('Escape');
          await expect(dialogo).toHaveCount(0);
          await expect(boton(page, e.boton)).toBeFocused();
          await expect(paso(page)).toHaveValue(String(e.decision));

          for (let p = e.decision + 1; p <= lineas.length; p += 1) await avanzar(p);
          await expect(region(page, 'Salida').locator('pre')).toHaveText(e.salida);
          await expect(region(page, 'Explicación')).toContainText(v.cierre.idea);
          await revisar(page, `${v.id}: cierre`);
          const reto = page.locator('main details').filter({ hasText: 'Reto: aplica la idea en otra situación' });
          await reto.locator('summary').click();
          const bien = v.transferencia.opciones.find((o) => o.correcta)!;
          await reto.getByRole('radio', { name: bien.texto, exact: true }).check();
          await reto.getByRole('button', { name: 'Comprobar el reto' }).click();
          await expect(reto).toContainText(bien.explicacion);
          await revisar(page, `${v.id}: reto`);
          if (await boton(page, 'Ver la idea clave').count()) await boton(page, 'Ver la idea clave').click();
          // E1: la acción que cambia de ejercicio tiene que llevar 700 ms en pantalla.
          await page.waitForTimeout(750);
          if (v.cierre.siguiente) {
            await expect(principal(page)).toHaveText(v.cierre.siguiente.texto);
            await principal(page).click();
            await expect(page).toHaveURL(enlaceDe(vivero, v.cierre.siguiente.varianteId));
          }
        }
        await expect(principal(page)).toHaveText('Elegir otro caso');
        await principal(page).click();
        await expect(page.getByRole('link', { name: vivero.titulo })).toBeVisible();
        await revisar(page, 'salida al índice');
      });
    }
  }
}

test('dist/ no contiene nada del banco', { tag: '@critico' }, async ({ page }) => {
  await page.goto('./#/caso/indices?modo=exploracion&v=01');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Índices de una lista');
  const textos = await page.evaluate(async () => {
    const urls = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.endsWith('.js'));
    return (await Promise.all(urls.map((u) => fetch(u).then((r) => r.text())))).join('\n');
  });
  expect(textos).not.toContain('extraordinariamente extensos');
  for (const c of delBanco.filter((x) => x.id !== 'indices')) expect(textos, c.id).not.toContain(c.titulo);
});

// El ejemplo mínimo de docs/guia-caso.md, recorrido entero como quien llega solo. Resultados comprobados con CPython 3.13.3:
// turno 1 → panes = 119880 (int); turno 2 → ValueError; retos → 1000 y 2.
const opcion = (page: Page, v: (Capitulo['variantes'])[number], correcta: boolean) =>
  opciones(page).getByRole('radio', { name: v.prediccion.opciones.find((o) => o.correcta === correcta)!.texto, exact: true });

for (const minimo of ejemplo ? [ejemplo] : []) {
  for (const [ancho, alto] of [[390, 844], [1280, 720]] as const) {
    for (const t of ['100', '140']) {
      test(`banco, caso nuevo ${ancho}×${alto} al ${t} %: del índice a la última variante y de vuelta`, async ({ page }) => {
        test.slow();
        await page.setViewportSize({ width: ancho, height: alto });
        await page.goto('./banco/#/');
        await expect(page.getByRole('link', { name: minimo.titulo })).toBeVisible();
        await expect(page.getByText(minimo.invitacion)).toBeVisible();
        await revisar(page, 'índice del banco');
        await estudiarDesdeElIndice(page, minimo.titulo);
        await expect(page).toHaveURL(enlaceDe(minimo, minimo.variantePredeterminada));
        await tamano(page, t);
        for (const v of cadena(minimo)) {
          const falla = v.prediccion.esperado.excepcion !== null;
          await expect(page.locator('[data-linea]')).toHaveCount(4);
          await expect(paso(page)).toHaveValue('0');
          await revisar(page, `${v.id}: inicio`);
          for (let p = 1; p <= 3; p += 1) {
            await ejecutar(page).click();
            await expect(paso(page)).toHaveValue(String(p));
            await revisar(page, `${v.id}: paso ${p}`);
          }
          await expect(page.locator('[data-nombre="pedido"]')).toContainText(falla ? "'dos'" : "'999'");
          await opcion(page, v, false).first().check();
          await comprobarRespuesta(page).click();
          await expect(region(page, 'Predicción')).toContainText('No es correcta.');
          await expect(region(page, 'Predicción')).toContainText(v.prediccion.justificacion);
          await revisar(page, `${v.id}: predicción errónea y explicación`);
          await boton(page, 'Volver a intentar').click();
          await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
          await opcion(page, v, true).check();
          await comprobarRespuesta(page).click();
          await expect(region(page, 'Predicción')).toContainText('Correcta.');
          await revisar(page, `${v.id}: acierto`);
          await ejecutar(page).click();
          await expect(paso(page)).toHaveValue('4');
          if (falla) await expect(page.getByText("ValueError: invalid literal for int() with base 10: 'dos'").first()).toBeVisible();
          else await expect(page.locator('[data-nombre="panes"]')).toContainText('119880');
          await expect(region(page, 'Explicación')).toContainText(v.cierre.idea);
          await revisar(page, `${v.id}: idea clave`);
          const reto = page.locator('main details').filter({ hasText: 'Reto: aplica la idea en otra situación' });
          await reto.locator('summary').click();
          const bien = v.transferencia.opciones.find((o) => o.correcta)!;
          await reto.getByRole('radio', { name: bien.texto, exact: true }).check();
          await reto.getByRole('button', { name: 'Comprobar el reto' }).click();
          await expect(reto).toContainText(bien.explicacion);
          await revisar(page, `${v.id}: reto`);
          if (await boton(page, 'Ver la idea clave').count()) await boton(page, 'Ver la idea clave').click();
          if (v.cierre.siguiente) {
            await expect(principal(page)).toHaveText(v.cierre.siguiente.texto);
            // E1: la acción que cambia de ejercicio tiene que llevar 700 ms en pantalla.
            await page.waitForTimeout(750);
            await principal(page).click();
            await expect(page).toHaveURL(enlaceDe(minimo, v.cierre.siguiente.varianteId));
          }
        }
        await expect(principal(page)).toHaveText('Elegir otro caso');
        await page.waitForTimeout(750);
        await principal(page).click();
        await expect(page.getByRole('link', { name: minimo.titulo })).toBeVisible();
        await revisar(page, 'salida al índice');
      });
    }
  }
}

// Los demás casos del banco. La tabla está escrita a mano, por id de variante («v6»: vuelve la llamada de la línea 6),
// y se contrasta con CPython por el mismo ejecutor de tools/reference (`bloques.ejecutar`), sin publicar los casos.
// R16.2: cada forma admitida y cada excepción tienen un ejemplo que copiar. Uno publicado desde el banco sigue
// contando; los nueve casos publicados sin pasar por él, no.
const ORIGINALES = ['tipos', 'indices', 'referencias', 'coordenadas', 'demoras', 'promedio', 'vector', 'ejes', 'seleccion'];
const ejemplares = catalogoBanco.filter((c) => !ORIGINALES.includes(c.id)).flatMap((c) => c.variantes);
const EXCEPCIONES: Record<Excepcion['clase'], true> = { ValueError: true, IndexError: true, KeyError: true };
sinNavegador('cada forma admitida y cada excepción tienen un ejemplar en el banco', () => {
  const formas = new Set(ejemplares.map((v) => formaDe(v.instrucciones).id));
  expect(FORMAS.map((f) => f.id).filter((id) => !formas.has(id)), 'formas sin ejemplar en e2e/banco').toEqual([]);
  const lanzadas = new Set(ejemplares.map((v) => v.prediccion.esperado.excepcion));
  expect(Object.keys(EXCEPCIONES).filter((e) => !lanzadas.has(e as Excepcion['clase'])), 'excepciones sin ejemplar').toEqual([]);
});

// R16.5: admitido es también un tamaño ensayado. Qué límites caben en cada forma, escrito a mano.
type Limite = keyof typeof LIMITES;
type FormaDeDatos = 'producto' | 'reduccion' | 'tabla-filtro';
const APLICA: Record<Exclude<IdForma, FormaDeDatos>, Limite[]> = {
  conversion: ['texto', 'nombre', 'cifras', 'veces', 'resultado'],
  lectura: ['elementos', 'listaDeTextos', 'texto', 'nombre', 'cifras', 'resultado'],
  // Sus enteros tienen un tope propio, más estrecho que el de cifras.
  'dos-nombres': ['elementos', 'enteroDosNombres', 'nombre'],
  diccionario: ['claves', 'valores', 'clave', 'nombre', 'cifras'],
  'ciclo-filtro': ['elementosCicloFiltro', 'nombre', 'cifras'],
  'ciclo-salida': ['elementos', 'texto', 'nombre', 'cifras'],
  funcion: ['elementos', 'nombre', 'cifras', 'resultado'],
};
const NOMBRES = ['nombre', 'destino', 'origen', 'lista', 'indice', 'diccionario', 'tupla', 'variable', 'elemento', 'funcion', 'parametro', 'argumento'];

/** Lo que mide una sentencia en cada límite; `negativo`, si trae algún entero menor que cero. */
function medidas(i: Instruccion): { medida: Partial<Record<Limite, number>>; negativo: boolean } {
  const campos = i as unknown as Record<string, unknown>;
  const sueltos: unknown[] = [campos.valor, campos.factor, campos.indice, (campos.condicion as { umbral?: number } | undefined)?.umbral];
  const lista = i.op === 'asignar-lista' ? i.elementos : [];
  const entradas = i.op === 'asignar-diccionario' ? i.entradas : [];
  const valores = [...sueltos, ...lista, ...entradas.flatMap((e) => e.valores)];
  // Un texto que int() convierte también es un entero que la pantalla tiene que mostrar.
  const enteros = valores.filter((x) => typeof x === 'number' || (typeof x === 'string' && /^-?\d+$/.test(x))).map(Number);
  // `indice` es un nombre al leer una lista y un número al leer una tupla o escribir.
  const nombres = NOMBRES.map((k) => campos[k]).filter((x): x is string => typeof x === 'string');
  const textos = [...(i.op === 'asignar-literal' ? [i.valor] : []), ...lista].filter((x): x is string => typeof x === 'string');
  return {
    medida: {
      elementos: lista.length,
      elementosCicloFiltro: lista.length,
      listaDeTextos: textos.length && lista.length ? lista.join('').length : 0,
      enteroDosNombres: Math.max(0, ...[...lista, ...(i.op === 'escribir-indice' ? [i.valor] : [])].map((n) => String(n).length)),
      claves: entradas.length,
      valores: Math.max(0, ...entradas.map((e) => e.valores.length)),
      texto: Math.max(0, ...textos.map((t) => t.length)),
      clave: Math.max(0, ...entradas.map((e) => e.clave.length)),
      nombre: Math.max(0, ...nombres.map((n) => n.length)),
      cifras: Math.max(0, ...enteros.map((n) => String(Math.abs(n)).length)),
      veces: i.op === 'repetir' ? i.veces : 0,
      resultado: 0, // depende de la ejecución: se mide abajo
    },
    negativo: enteros.some((n) => n < 0),
  };
}

/** Caracteres del producto o del promedio que la ejecución deja a la vista; 0 si no calcula ninguno. */
function largoDelResultado(programa: readonly Instruccion[]): number {
  const calculado = aplanar(programa).map((l) => l.instruccion).find((i) => i.op === 'convertir-multiplicar' || i.op === 'llamar');
  if (!calculado || !('destino' in calculado)) return 0;
  const fin = trazarPrograma('limite', 'limite', programa).pasos.at(-1)!.estado;
  const valor = fin.nombres.find((n) => n.nombre === calculado.destino)?.valor;
  return valor && (valor.tipo === 'int' || valor.tipo === 'float') ? formatear(valor, 'repr').length : 0;
}

sinNavegador('cada límite de tamaño tiene un ejemplar en cada forma donde cabe', () => {
  expect([...new Set(Object.values(APLICA).flat())].sort(), 'un límite nuevo necesita su forma y su ejemplar').toEqual(Object.keys(LIMITES).sort());
  const faltan = (Object.keys(APLICA) as (keyof typeof APLICA)[]).flatMap((id) => {
    const propios = ejemplares.filter((v) => formaDe(v.instrucciones).id === id);
    const vistas = [
      ...propios.flatMap((v) => aplanar(v.instrucciones).map((l) => medidas(l.instruccion))),
      // Lo que la pantalla llega a mostrar como producto o promedio.
      ...propios.map((v) => ({ medida: { resultado: largoDelResultado(v.instrucciones) } as Partial<Record<Limite, number>>, negativo: false })),
    ];
    return [
      ...APLICA[id].filter((k) => !vistas.some((m) => m.medida[k] === LIMITES[k])).map((k) => `${id}: ${k} = ${LIMITES[k]}`),
      ...(vistas.some((m) => m.negativo) ? [] : [`${id}: un entero negativo`]),
    ];
  });
  expect(faltan).toEqual([]);
});

// Los de las formas con diagrama `datos` (DSP-3), que se miden aparte: ningún programa de DSP-2 los usa.
type LimiteDeDatos = keyof typeof LIMITES_DATOS;
const APLICA_DATOS: Record<FormaDeDatos, LimiteDeDatos[]> = {
  producto: ['nombre', 'elementos', 'repetidos', 'factor', 'cifras'],
  reduccion: ['nombre', 'filas', 'columnas', 'cifras'],
  'tabla-filtro': ['nombre', 'elementos', 'columnasTabla', 'columna', 'textoTabla', 'cifras'],
};
sinNavegador('cada límite de los arreglos y las tablas tiene un ejemplar en cada forma donde cabe', () => {
  expect([...Object.keys(APLICA), ...Object.keys(APLICA_DATOS)].sort(), 'toda forma mide sus límites').toEqual(FORMAS.map((f) => f.id).sort());
  expect([...new Set(Object.values(APLICA_DATOS).flat())].sort()).toEqual(Object.keys(LIMITES_DATOS).sort());
  const mayor = (xs: readonly number[]) => Math.max(0, ...xs);
  const faltan = (Object.keys(APLICA_DATOS) as FormaDeDatos[]).flatMap((id) => {
    const programas = ejemplares.filter((v) => formaDe(v.instrucciones).id === id).map((v) => v.instrucciones);
    const vistas = programas.map((programa): Partial<Record<LimiteDeDatos, number>> & { negativo: boolean } => {
      const de = <O extends Instruccion['op']>(op: O) => programa.filter((i): i is Extract<Instruccion, { op: O }> => i.op === op);
      const fin = trazarPrograma('limite', 'limite', programa).pasos.at(-1)!.estado;
      const listas = de('asignar-lista').map((i) => i.elementos);
      const tablas = de('crear-tabla');
      const filas = de('crear-matriz').flatMap((i) => i.filas);
      const enteros = [...listas.flat(), ...filas.flat(), ...fin.datos.flatMap((d) => (d.clase === 'ndarray' ? d.celdas : []))].filter((x) => typeof x === 'number');
      return {
        nombre: mayor(fin.nombres.map((n) => n.nombre.length)),
        elementos: mayor(listas.map((l) => l.length)),
        repetidos: de('compartir').length ? mayor(fin.listas.map((l) => l.elementos.length)) : 0,
        factor: mayor(de('multiplicar').map((i) => i.factor)),
        filas: filas.length,
        columnas: mayor(filas.map((f) => f.length)),
        columnasTabla: mayor(tablas.map((t) => t.columnas.length)),
        columna: mayor(tablas.flatMap((t) => t.columnas.map((c) => c.nombre.length))),
        textoTabla: mayor(listas.flat().map((x) => (typeof x === 'string' ? x.length : 0))),
        cifras: mayor(enteros.map((n) => String(Math.abs(n)).length)),
        negativo: enteros.some((n) => n < 0),
      };
    });
    return [
      ...APLICA_DATOS[id].filter((k) => !vistas.some((m) => m[k] === LIMITES_DATOS[k])).map((k) => `${id}: ${k} = ${LIMITES_DATOS[k]}`),
      ...(vistas.some((m) => m.negativo) ? [] : [`${id}: un entero negativo`]),
    ];
  });
  expect(faltan).toEqual([]);
});

sinNavegador('la guía copia la tabla de formas y cada predeterminada existe', () => {
  const guia = readFileSync(new URL('../docs/guia-caso.md', import.meta.url), 'utf8');
  for (const { id, descripcion } of FORMAS) expect(guia, id).toContain(`| \`${id}\` | ${descripcion} |`);
  const rotulos: Record<Limite, string> = {
    elementos: 'Elementos por lista',
    listaDeTextos: 'Caracteres que suman los textos de una lista en `lectura`',
    enteroDosNombres: 'Caracteres de un entero en `dos-nombres`, con el signo',
    elementosCicloFiltro: 'Elementos de la lista en la forma `ciclo-filtro`',
    claves: 'Claves de un diccionario',
    valores: 'Valores por tupla',
    texto: 'Caracteres de un texto, también el ya repetido',
    clave: 'Caracteres de una clave',
    nombre: 'Caracteres de un nombre',
    cifras: 'Cifras de un entero, también el que da `int()`',
    veces: 'Veces que se repite un texto',
    resultado: 'Caracteres de un producto o de un promedio, con signo y punto',
  };
  for (const k of Object.keys(rotulos) as Limite[]) expect(guia, k).toContain(`| ${rotulos[k]} | ${LIMITES[k]} |`);
  const deDatos: Record<LimiteDeDatos, string> = {
    nombre: 'Caracteres de un nombre en un programa con arreglos o tablas',
    elementos: 'Elementos por lista, y filas de la tabla',
    repetidos: 'Elementos de una lista ya repetida',
    factor: 'Número por el que se multiplica',
    filas: 'Filas de un arreglo de dos dimensiones',
    columnas: 'Columnas de un arreglo de dos dimensiones',
    columnasTabla: 'Columnas de una tabla',
    columna: 'Caracteres del nombre de una columna',
    textoTabla: 'Caracteres de un texto de la tabla',
    cifras: 'Cifras de un entero, un producto o una suma, sin el signo',
  };
  for (const k of Object.keys(deDatos) as LimiteDeDatos[]) expect(guia, k).toContain(`| ${deDatos[k]} | ${LIMITES_DATOS[k]} |`);
  for (const c of catalogoBanco) expect(c.variantes.map((v) => v.id), c.id).toContain(c.variantePredeterminada);
});

/** Los casos del banco que no tienen un recorrido escrito aparte: cada uno necesita su fila. */
// El vivero tiene su propio recorrido con comparación; los demás, este.
const sinRecorrido = delBanco.filter((c) => c !== umbral && c.id !== 'indices');
sinNavegador('cada caso del banco tiene su fila en FILAS', () => {
  expect(sinRecorrido.filter((c) => !FILAS[c.id]).map((c) => c.id), 'escribe su fila en FILAS (e2e/casos-banco.ts)').toEqual([]);
});

for (const capitulo of sinRecorrido.filter((c) => FILAS[c.id])) {
  const variantes = FILAS[capitulo.id]!;
  sinNavegador(`banco ${capitulo.id}: cumple las reglas del programa y el motor recorre lo que recorre CPython`, () => {
    expect(() => validarCapitulo(capitulo)).not.toThrow();
    expect(capitulo.variantes.map((v) => v.id).sort(), 'cada variante tiene su fila en la tabla').toEqual(Object.keys(variantes).sort());
    expect(cadena(capitulo).length, 'la cadena «siguiente» pasa por todas las variantes').toBe(capitulo.variantes.length);
    const referencia = cpython(
      capitulo.variantes.map((v) => aplanar(v.instrucciones).map((l) => '    '.repeat(l.nivel) + codigo(l.instruccion))),
    );
    for (const [n, v] of capitulo.variantes.entries()) {
      const e = variantes[v.id]!;
      const traza = trazarPrograma(capitulo.id, v.id, v.instrucciones);
      const lineas = traza.pasos.map((p) => `${p.operacion.didactico ? 'v' : ''}${p.operacion.sentencia.slice(1)}`);
      expect(lineas.join(' '), v.id).toBe(e.lineas);
      const real = referencia[n]!;
      expect(real.visitas.map((x) => x.linea).join(' '), `${v.id}: CPython`).toBe(e.lineas.split(' ').filter((x) => !x.startsWith('v')).join(' '));
      expect(real.salida.join('\n'), `${v.id}: CPython`).toBe(e.salida ?? '');
      expect(real.excepcion ? `${real.excepcion.clase}: ${real.excepcion.mensaje}` : null, `${v.id}: CPython`).toBe(e.error);
      const fin = traza.pasos.at(-1)!.estado;
      expect(fin.salida.join('\n'), v.id).toBe(e.salida ?? '');
      expect(fin.excepcion ? `${fin.excepcion.clase}: ${fin.excepcion.mensaje}` : null, v.id).toBe(e.error);
    }
  });

  for (const [ancho, alto] of [[320, 640], [390, 844], [1280, 720]] as const) {
    for (const t of ['100', '140']) {
      test(`banco ${capitulo.id} ${ancho}×${alto} al ${t} %: todas las variantes, reto y salida`, async ({ page }) => {
        test.slow();
        await page.setViewportSize({ width: ancho, height: alto });
        await page.goto('./banco/#/');
        await estudiarDesdeElIndice(page, capitulo.titulo);
        await expect(page).toHaveURL(enlaceDe(capitulo, capitulo.variantePredeterminada));
        await tamano(page, t);
        for (const v of cadena(capitulo)) {
          const e = variantes[v.id]!;
          const secuencia = e.lineas.split(' ');
          await expect(paso(page)).toHaveValue('0');
          await revisar(page, `${v.id}: inicio`);
          for (const [i, linea] of secuencia.entries()) {
            const p = i + 1;
            await expect(principal(page)).toHaveText(linea.startsWith('v') ? `Volver a la línea ${linea.slice(1)}` : `Ejecutar línea ${linea}`);
            await principal(page).click();
            await expect(paso(page)).toHaveValue(String(p));
            // Sin condición ni append, la franja no tiene esas señales.
            if (!aplanar(capitulo.variantes[0]!.instrucciones).some((l) => l.instruccion.op === 'si' || l.instruccion.op === 'agregar') && capitulo.variantes[0]!.instrucciones.some((i) => i.op === 'para')) await expect(page.locator('.caso > main .decision dt')).toHaveText(['Registro leído']);
            await revisar(page, `${v.id}: paso ${p}`);
            if (p !== e.pausa) continue;
            await opciones(page).getByRole('radio', { name: v.prediccion.opciones.find((o) => o.correcta)!.texto, exact: true }).check();
            await comprobarRespuesta(page).click();
            await expect(region(page, 'Predicción')).toContainText('Correcta.');
            await revisar(page, `${v.id}: respuesta`);
          }
          const salida = region(page, 'Salida').locator('pre');
          if (e.salida === null) await expect(salida).toHaveCount(0);
          else await expect(salida).toHaveText(e.salida);
          if (e.error) await expect(page.getByText(e.error).first()).toBeVisible();
          await expect(region(page, 'Explicación')).toContainText(v.cierre.idea);
          await revisar(page, `${v.id}: cierre`);
          const reto = page.locator('main details').filter({ hasText: 'Reto: aplica la idea en otra situación' });
          await reto.locator('summary').click();
          const bien = v.transferencia.opciones.find((o) => o.correcta)!;
          await reto.getByRole('radio', { name: bien.texto, exact: true }).check();
          await reto.getByRole('button', { name: 'Comprobar el reto' }).click();
          await expect(reto).toContainText(bien.explicacion);
          await revisar(page, `${v.id}: reto`);
          if (await boton(page, 'Ver la idea clave').count()) await boton(page, 'Ver la idea clave').click();
          if (v.cierre.siguiente) {
            await expect(principal(page)).toHaveText(v.cierre.siguiente.texto);
            // E1: la acción que cambia de ejercicio tiene que llevar 700 ms en pantalla.
            await page.waitForTimeout(750);
            await principal(page).click();
            await expect(page).toHaveURL(enlaceDe(capitulo, v.cierre.siguiente.varianteId));
          }
        }
        await expect(principal(page)).toHaveText('Elegir otro caso');
        await page.waitForTimeout(750);
        await principal(page).click();
        await expect(page.getByRole('link', { name: capitulo.titulo })).toBeVisible();
        await revisar(page, 'salida al índice');
      });
    }
  }
}

// Un caso es solo datos: ni su id ni los publicados aparecen en condiciones o selectores fuera del contenido.
const PUBLICADOS = capitulos.map((c) => c.id);
const DEL_BANCO = delBanco.filter((c) => c.id !== 'indices');
const IDS = [...new Set([...PUBLICADOS, ...catalogoBanco.map((c) => c.id)])];
const archivos = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(join(dir, e.name)) : [join(dir, e.name)]));

test('src/ no tiene selectores ni condiciones por caso, y dist/ no contiene ningún caso del banco', { tag: '@critico' }, () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  // Los datos de los casos: el catálogo y, si está aparte, el archivo `src/content/<id>.ts` de cada uno publicado.
  // `tipos.ts` son las interfaces del contenido, no el capítulo del mismo nombre: también se revisa.
  const datos = ['capitulos', ...PUBLICADOS.filter((id) => id !== 'tipos')].map((n) => `content${sep}${n}.ts`);
  const revisados = archivos(src).filter((f) => /\.(tsx?|css)$/.test(f) && !/\.test\.tsx?$/.test(f) && !datos.some((d) => f.endsWith(d)));
  expect(revisados.length).toBeGreaterThan(20);
  const id = IDS.join('|');
  // En CSS, clase, id o valor de atributo; en TS, el id como cadena exacta (comparación, `case` o clave).
  const css = new RegExp(`[.#](${id})(?![\\w-])|\\[[^\\]]*=\\s*["']?(${id})["']?\\s*\\]`);
  const ts = new RegExp(`(["'\`])(${id})\\1|[{,]\\s*(${id})\\s*:`);
  // Propiedad que se llama como un capítulo sin serlo: las posiciones que un programa usa como índice.
  const NO_ES_UN_CASO = 'indices: nombresDeIndice(c)';
  const hallados = revisados.flatMap((f) =>
    readFileSync(f, 'utf8').split('\n').flatMap((l, i) =>
      (f.endsWith('.css') ? css : ts).test(l.replace(NO_ES_UN_CASO, '')) ? [`${f}:${i + 1}: ${l.trim()}`] : [],
    ),
  );
  expect(hallados).toEqual([]);

  const dist = process.env.E2E_DIST ?? fileURLToPath(new URL('../dist/', import.meta.url));
  const compilados = archivos(dist);
  expect(compilados.some((f) => f.endsWith('.js'))).toBe(true);
  // Si un ejemplo se publica siguiendo la guía, su sitio es dist/. Lo demás del banco no puede estar.
  const soloDelBanco = DEL_BANCO.filter((c) => !PUBLICADOS.includes(c.id));
  const huellas = soloDelBanco.flatMap((c) => [c.id, c.titulo, c.situacion, c.invitacion, ...(c.comparaciones ?? []).map((x) => x.nombre)])
    // Un texto que también está publicado (el barrido copia el de su ejemplar) puede estar en dist/ por eso.
    .filter((h) => !capitulos.some((c) => JSON.stringify(c).includes(JSON.stringify(h))));
  for (const f of compilados) {
    const texto = readFileSync(f, 'utf8');
    for (const h of huellas) expect(texto, f).not.toContain(h);
  }
});

// La vista previa del índice se saca de las instrucciones: ninguna forma del banco la deja vacía.
for (const c of delBanco) {
  test(`índice del banco: la vista previa de ${c.id} no está vacía`, async ({ page }) => {
    await page.goto('./banco/#/');
    const tarjeta = page.locator('.tarjetas > li').filter({ has: page.getByRole('link', { name: c.titulo, exact: true }) });
    await expect(tarjeta.locator('.previa')).toBeVisible();
    expect((await tarjeta.locator('.previa').innerText()).trim()).not.toBe('');
    const caja = (await tarjeta.locator('.previa').boundingBox())!;
    expect(caja.height).toBeGreaterThan(10);
  });
}

// Textos en el límite en un ciclo: la maqueta se audita en cada paso de cada variante.
for (const largo of delBanco.filter((c) => c.id === 'recorrido-largo')) {
  for (const [ancho, alto] of [[320, 640], [390, 844]] as const) {
    for (const t of ['100', '140']) {
      test(`ciclo con textos en el límite ${ancho}×${alto} al ${t} %: cada paso sin solapes, recortes ni desbordes`, async ({ page }) => {
        test.slow();
        await page.setViewportSize({ width: ancho, height: alto });
        for (const v of largo.variantes) {
          await page.goto('about:blank');
          await page.goto(`./banco/#/caso/${largo.id}?modo=presentacion&v=${v.version}`);
          await expect(paso(page)).toBeVisible();
          await tamano(page, t);
          await revisar(page, `${v.id}: paso 0`);
          const total = Number(await paso(page).getAttribute('max'));
          for (let p = 1; p <= total; p += 1) {
            await paso(page).fill(String(p));
            await revisar(page, `${v.id}: paso ${p}`);
          }
        }
      });
    }
  }
}
