// Las 31 variantes de punta a punta. Los valores esperados salen de la referencia CPython; el orden de las líneas,
// de las matrices escritas a mano. Un paso no es una línea: hay vueltas, ámbito local y «recibir».
import type { Page } from '@playwright/test';
import { abrirDetalles, avanzar, avanzarA, BASES, boton, casos, contadorDe, expect, lineal, paso, pasosReferencia, ponerModo, principal, ruta, test, type Caso, type PasoReferencia, ejecutar, esperarCodigo } from './apoyo';
import { capitulos } from '../src/content';
import { referencia3 } from '../tests/apoyo';
import { formaDe, lineaDeIndice } from './contenido';

const repr = (v: unknown): string =>
  typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.map(repr).join(', ')}]` : String(v);

type Nombre = PasoReferencia['nombres'][number] & { tupla?: string; diccionario?: string; dato?: string; funcion?: string; parametros?: string[] };
type Dato = { tipo: string; valor: unknown };
/** `float` siempre con decimales y `None` como lo escribe Python: manda el tipo, no el número. */
const escribir = (d: Dato): string =>
  d.tipo === 'float' ? (Number.isInteger(d.valor) ? `${d.valor}.0` : String(d.valor)) : d.tipo === 'NoneType' ? 'None' : repr(d.valor);
const escribirNombre = (n: Nombre) => (n.tipo === 'function' ? `función ${n.funcion}(${n.parametros!.join(', ')})` : n.tipo === 'module' ? `módulo ${n.valor}` : escribir(n as Dato));
/** Lo que apunta a un objeto no lleva valor: lo dice su flecha o, con arreglos y tablas, el dibujo al que rotula. */
const objetoDe = (n: Nombre) => n.lista ?? n.tupla ?? n.diccionario ?? n.dato;
const esObjeto = (n: Nombre) => objetoDe(n) !== undefined || n.tipo === 'int64';
const conArreglos = (c: Caso) => formaDe(c.capitulo, c.variante) === 'datos';
type Datos3 = (typeof referencia3)['variantes'][number]['pasos'][number]['datos'];
const suelto = (x: unknown) => (typeof x === 'boolean' ? (x ? 'True' : 'False') : String(x));
/** Cada celda de listas, arreglos, tablas y series, con su sitio y su valor, según NumPy y pandas. */
function celdasDe(r: PasoReferencia): [string, string][] {
  const { datos = [] } = r as unknown as { datos?: Datos3 };
  return [
    ...Object.entries(r.listas).flatMap(([id, l]) => l.elementos.map((e, i): [string, string] => [`${id}:${i}`, repr(e.valor)])),
    ...datos.flatMap((d): [string, string][] =>
      d.celdas ? d.celdas.map((x, i) => [`${d.id}:${d.forma!.length === 2 ? `${Math.floor(i / d.forma![1]!)},${i % d.forma![1]!}` : i}`, suelto(x)])
        : d.columnas ? d.columnas.flatMap((k, c) => k.valores.map((x, f): [string, string] => [`${d.id}:${f},${c}`, suelto(x)]))
          : d.valores!.map((x, i) => [`${d.id}:${i}`, suelto(x)])),
    ...(r.nombres as Nombre[]).filter((n) => n.tipo === 'int64').map((n): [string, string] => [':', String(n.valor)]),
  ];
}
const porTexto = <T,>(filas: T[]) => [...filas].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

/** En Presentación no hay predicción pendiente: los contadores dicen la verdad en todos los pasos (DSP-2.1 P10). */
function esperado(c: Caso, r: PasoReferencia | undefined, indexado: boolean) {
  const locales = (r?.local?.nombres ?? []) as Nombre[];
  const nombres = [...((r?.nombres ?? []) as Nombre[]), ...locales];
  const conDiccionario = pasosReferencia(c.capitulo, c.variante).some((x) => Object.keys((x as { diccionarios?: object }).diccionarios ?? {}).length > 0);
  return {
    linea: r ? [`L${r.linea}`] : [],
    escalares: porTexto(nombres.filter((n) => !esObjeto(n)).map((n) => [n.nombre, escribirNombre(n), n.tipo === 'function' || n.tipo === 'module' ? '' : n.tipo])),
    referencias: porTexto(nombres.filter(esObjeto).map((n) => n.nombre)),
    celdas: porTexto(r && conArreglos(c) ? celdasDe(r) : []),
    listas: porTexto(Object.entries(conArreglos(c) ? {} : (r?.listas ?? {})).map(([id, l]) => [
      id,
      l.elementos.map((e, i) => [String(i), repr(e.valor), indexado ? String(i - l.elementos.length) : '']),
    ])),
    tuplas: porTexto(Object.entries(r?.tuplas ?? {}).map(([id, t]) => [id, t.map((e) => escribir(e as Dato))])),
    // Ámbito local: existe, desaparece y vuelve al retroceder.
    dentro: porTexto(locales.map((n) => n.nombre)),
    devuelto: r?.local?.devuelto ? escribir(r.local.devuelto as Dato) : '',
    flechas: porTexto([
      ...nombres.filter((n) => esObjeto(n) && !conArreglos(c)).map((n) => [n.nombre, objetoDe(n)]),
    ]),
    salida: r?.salida.join('\n') ?? '',
    excepcion: r?.excepcion ? `${r.excepcion.clase}: ${r.excepcion.mensaje}` : '',
    metricas: conDiccionario
        ? [nombres.length, Object.keys(r?.diccionarios ?? {}).length, Object.keys(r?.tuplas ?? {}).length, r?.salida.length ?? 0]
        // Por forma: un programa de escalares no puede tener listas y no las cuenta; uno de arreglos o tablas, tampoco.
        : formaDe(c.capitulo, c.variante) === 'escalares' || conArreglos(c)
          ? [nombres.length, r?.salida.length ?? 0]
          : [nombres.length, Object.keys(r?.listas ?? {}).length, r?.salida.length ?? 0],
  };
}

/** Lee lo dibujado. Cada flecha se resuelve por geometría: en qué contenedor termina su trazo. */
const leer = (page: Page) =>
  page.evaluate(() => {
    const todos = (s: string, en: ParentNode = document) => [...en.querySelectorAll<HTMLElement>(s)];
    const texto = (e: Element | null) => e?.textContent ?? '';
    const ordenar = <T,>(filas: T[]) => [...filas].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    const flechas = [...document.querySelectorAll<SVGPathElement>('path[data-flecha]')].map((p) => {
      const fin = p.getPointAtLength(p.getTotalLength()).matrixTransform(p.getScreenCTM()!);
      const destino = todos('[data-caja]').find((c) => {
        const r = c.getBoundingClientRect();
        return fin.x >= r.left - 6 && fin.x <= r.right + 6 && fin.y >= r.top - 6 && fin.y <= r.bottom + 6;
      });
      return [p.dataset.flecha, destino?.dataset.caja ?? 'sin destino'];
    });
    return {
      linea: todos('[data-linea][aria-current="step"]').map((e) => e.dataset.linea),
      escalares: ordenar(todos('[data-nombre]')
        .filter((e) => e.querySelector('.escalar'))
        .map((e) => [e.dataset.nombre, texto(e.querySelector('.escalar code')), texto(e.querySelector('.escalar .tipo'))])),
      referencias: ordenar(todos('[data-nombre]').filter((e) => !e.querySelector('.escalar')).map((e) => e.dataset.nombre)),
      celdas: ordenar(todos('[data-ref]').map((e) => [e.dataset.ref, texto(e.querySelector('.valor'))])),
      // Las listas que un programa aún no ha creado guardan su sitio sin dibujarse.
      listas: ordenar(todos('[data-lista]').filter((l) => !l.closest('.sitio-lista.ausente')).map((l) => [
        l.dataset.lista,
        todos('[data-celda]:not([data-celda="fantasma"])', l).map((c) => [
          c.dataset.celda,
          texto(c.querySelector('.valor')),
          // El rótulo negativo puede conservar su sitio oculto: solo cuenta si se ve.
          [...c.querySelectorAll(':scope > span:not(.valor):not(.rotulo)')].slice(1)
            .filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
            .map((e) => e.textContent).join(''),
        ]),
      ])),
      tuplas: ordenar(todos('.tupla[data-caja]').map((t) => [t.dataset.caja, todos('[data-celda] .valor', t).map(texto)])),
      dentro: ordenar(todos('.ambito.dentro [data-nombre]').map((e) => e.dataset.nombre)),
      devuelto: texto(document.querySelector('.devuelto code')),
      flechas: ordenar(flechas),
      salida: texto(document.querySelector('[aria-label="Salida"] pre')),
      excepcion: texto(document.querySelector('.excepcion code')),
      metricas: todos('[data-metrica] dd').map((d) => Number(d.textContent)),
    };
  });

const OBJETOS: Record<string, string> = { list: 'lista', tuple: 'tupla', dict: 'diccionario', function: 'función', module: 'módulo', ndarray: 'arreglo', DataFrame: 'tabla', Series: 'serie' };
const SIMPLES: Record<string, string> = { int: 'entero', float: 'decimal', str: 'texto' };
/**
 * Las formas de DSP-1 muestran los nombres de tipo de Python. En las demás, los objetos van en español y un tipo
 * simple conserva su nombre de Python solo si algún término del caso lo define.
 */
function nombreDeTipo(c: Caso, tipo: string): string {
  if (!['ciclo', 'funcion', 'diccionario', 'datos'].includes(formaDe(c.capitulo, c.variante))) return tipo;
  const terminos = capitulos.find((x) => x.id === c.capitulo)!.terminos.map((t) => `${t.termino} ${t.definicion}`).join(' ');
  return OBJETOS[tipo] ?? (new RegExp(`(^|[^\\p{L}])${tipo}($|[^\\p{L}])`, 'u').test(terminos) ? tipo : (SIMPLES[tipo] ?? tipo));
}

/** Inspector: nombres de fuera, locales, devuelto y los objetos, con el ámbito y la clave en el rótulo. */
function inspectorEsperado(r: PasoReferencia, c: Caso) {
  const tuplaEscrita = (t: readonly unknown[]) => `(${(t as Dato[]).map(escribir).join(', ')})`;
  const entradas = Object.values(r.diccionarios ?? {}).flat() as { clave: string; tupla: string }[];
  const fila = (n: Nombre, dentro: string) => {
    const nombre = `${n.nombre}${dentro}`;
    if (n.lista) return [nombre, 'list', `lista ${n.lista}`];
    if (n.tupla) return [nombre, 'tuple', tuplaEscrita(r.tuplas![n.tupla]!)];
    if (n.diccionario) {
      const pares = (r.diccionarios![n.diccionario] as { clave: string; tupla: string }[]).map((e) => `'${e.clave}': ${tuplaEscrita(r.tuplas![e.tupla]!)}`);
      return [nombre, 'dict', `{${pares.join(', ')}}`];
    }
    if (n.dato) {
      // Una tabla se resume por columnas; lo demás, como lo imprime Python, con sus renglones seguidos.
      const d = (r as unknown as { datos: Datos3 }).datos.find((x) => x.id === n.dato)!;
      return [nombre, n.tipo, d.columnas ? d.columnas.map((k) => `${k.nombre}: ${k.valores.join(', ')}`).join('; ') : d.str!.replaceAll('\n', ' / ')];
    }
    return [nombre, n.tipo, escribirNombre(n)];
  };
  const dentro = r.local ? `, dentro de ${r.local.funcion}()` : '';
  const filas = [
    ...(r.nombres as Nombre[]).map((n) => fila(n, '')),
    ...((r.local?.nombres ?? []) as Nombre[]).map((n) => fila(n, dentro)),
    ...(r.local?.devuelto ? [[`devuelto${dentro}`, (r.local.devuelto as Dato).tipo, escribir(r.local.devuelto as Dato)]] : []),
    ...Object.entries(r.listas).map(([id, l]) => [`lista ${id}`, 'list', repr(l.elementos.map((e) => e.valor))]),
    ...Object.entries(r.tuplas ?? {}).map(([id, t]) => {
      const clave = entradas.find((e) => e.tupla === id)?.clave;
      return [clave === undefined ? `tupla ${id}` : `tupla de la clave '${clave}'`, 'tuple', tuplaEscrita(t)];
    }),
  ];
  return filas.map(([nombre, tipo, valor]) => [nombre, nombreDeTipo(c, tipo as string), valor]);
}

for (const base of BASES) {
  test.describe(base ? 'subruta /cursos/dsp/' : 'raíz /', () => {
    for (const caso of casos) {
      test(`${caso.nombre}: cada paso, retroceso y salto`, async ({ page }) => {
        const referencia = pasosReferencia(caso.capitulo, caso.variante);
        // Presentación no tiene compuerta. En la subruta se contrasta además el inspector, abriendo los detalles.
        await page.goto(ruta(caso.capitulo, caso.variante, 'presentacion', base));
        // Con ciclos y llamadas el total de pasos no es el número de líneas; sin excepción el deslizador llega al total.
        const maximo = await paso(page).getAttribute('max');
        expect(Number(maximo)).toBeGreaterThanOrEqual(caso.pasos);
        if (lineal(caso)) expect(maximo).toBe(String(caso.codigo.length));
        await esperarCodigo(page, caso.codigo);

        const comprobar = async (p: number) => {
          await expect(paso(page)).toHaveValue(String(p));
          // Los rótulos negativos aparecen desde que se ejecuta la primera línea que accede por índice.
          const acceso = lineaDeIndice(caso.capitulo, caso.variante);
          const indexado = acceso > 0 && caso.visitas.slice(0, p).some((x) => x.linea === acceso);
          await expect.poll(() => leer(page), { message: `paso ${p}` }).toEqual(esperado(caso, referencia[p - 1], indexado));
          await expect(paso(page)).toHaveAttribute('aria-valuetext', contadorDe(caso, p));
          const r = referencia[p - 1];
          if (base && r) {
            await abrirDetalles(page);
            const inspector = page.getByRole('region', { name: 'Inspector', exact: true });
            const filas = await inspector.locator('tbody tr').evaluateAll((fs) => fs.map((f) => [...f.children].map((c) => c.textContent)));
            expect(filas, `inspector en el paso ${p}`).toEqual(inspectorEsperado(r, caso));
            const columna = 'Valor';
            await expect(inspector.locator('thead th').nth(2)).toHaveText(columna);
          }
        };

        await comprobar(0);
        for (let p = 1; p <= caso.pasos; p += 1) {
          await avanzarA(page, caso, p);
          await comprobar(p);
        }
        await expect(avanzar(page)).toHaveCount(0);
        await expect(principal(page)).toBeEnabled();
        await expect(page.getByRole('region', { name: 'Explicación', exact: true })).toContainText(caso.excepcion ? 'El programa se detuvo' : 'Programa terminado');
        await expect(boton(page, 'Repetir')).toBeEnabled();
        if (caso.excepcion) await expect(page.getByText('Excepción del programa de ejemplo')).toBeVisible();
        for (let p = caso.pasos - 1; p >= 0; p -= 1) {
          await boton(page, 'Retroceder').click();
          await comprobar(p);
        }
        await paso(page).fill((await paso(page).getAttribute('max'))!);
        await comprobar(caso.pasos);
        await boton(page, 'Reiniciar').click();
        await comprobar(0);
      });
    }
  });
}

test('índices: comprobación de límite, n + i y celda que no existe', async ({ page }) => {
  const limite = page.locator('.limite');
  const rango = page.locator('summary').filter({ hasText: 'Ver la comprobación del rango' });
  for (const [variante, textos, fantasma] of [
    ['ultimo', ['Los índices válidos van de -3 a 2', 'se cumple', '3 + (-1) = 2'], 0],
    ['primero', ['Los índices válidos van de -3 a 2', 'se cumple'], 0],
    ['fuera', ['Los índices válidos van de -3 a 2', 'no se cumple'], 1],
    ['vacia', ['Una lista vacía no tiene índices válidos.'], 1],
  ] as const) {
    await page.goto(ruta('indices', variante));
    await paso(page).fill('2');
    await expect(limite, 'sin decisión de límite antes de leer').toHaveCount(0);
    await expect(page.locator('[data-celda="fantasma"]')).toHaveCount(0);
    await paso(page).fill('3');
    await expect(limite).toBeVisible();
    await expect(limite.getByText(textos[0]), 'la fórmula está plegada').toBeHidden();
    await rango.click();
    for (const t of textos) await expect(limite).toContainText(t);
    await expect(page.locator('[data-celda="fantasma"]')).toHaveCount(fantasma);
    if (fantasma) await expect(page.locator('[data-celda="fantasma"]')).toContainText('no existe');
  }
});

test('alias y copia: retroceder de L3 a L2 restaura el 1 sin perder las flechas', async ({ page }) => {
  for (const [variante, listas] of [['alias', ['A']], ['copia', ['A', 'B']]] as const) {
    await page.goto(ruta('referencias', variante));
    const destinos = async () => (await leer(page)).flechas;
    const celda = (id: string) => page.locator(`[data-lista="${id}"] [data-celda="1"] .valor`);
    await paso(page).fill('2');
    const antes = await destinos();
    expect(antes).toEqual([['cupos', 'A'], ['prueba', listas.at(-1)]]);
    await ejecutar(page).click();
    await expect(celda(listas.at(-1)!)).toHaveText('0');
    await expect(page.locator('.rotulo-cambio').filter({ hasText: 'cambió 1 → 0' })).toHaveCount(1);
    if (variante === 'copia') await expect(celda('A')).toHaveText('1');
    await boton(page, 'Retroceder').click();
    for (const id of listas) await expect(celda(id)).toHaveText('1');
    await expect.poll(destinos).toEqual(antes);
    await expect(page.locator('[data-lista]')).toHaveCount(listas.length);
  }
});

test('cambiar de capítulo por el índice y de variante desde el selector', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Tipos de datos', exact: true }).click();
  await page.getByRole('link', { name: 'Volver al índice' }).click();
  await page.getByRole('link', { name: 'Índices de una lista', exact: true }).click();
  await expect(page).toHaveURL(/#\/caso\/indices\?modo=presentacion&v=01$/);
  await page.getByRole('combobox', { name: 'Variante', exact: true }).selectOption({ label: 'Lista vacía, índice -1' });
  await expect(page).toHaveURL(/modo=presentacion&v=02$/);
  await expect(page.locator('[data-linea="L1"] code')).toHaveText('paradas = []');
  // El selector conserva el modo también en Estudiar.
  await ponerModo(page, 'Estudiar');
  await expect(page).toHaveURL(/modo=exploracion&v=02$/);
  await page.getByRole('combobox', { name: 'Variante', exact: true }).selectOption({ index: 0 });
  await expect(page).toHaveURL(/modo=exploracion&v=\d\d$/);
  await expect(page).not.toHaveURL(/v=02$/);
});
