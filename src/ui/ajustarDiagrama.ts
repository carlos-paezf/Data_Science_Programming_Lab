/**
 * Disposición y escala del diagrama. Depende de capítulo, modo, ventana, texto y fuente, nunca del paso:
 * todo lo que mide está reservado por capítulo. Varias instancias conviven (comparación).
 */
export function ajustarDiagrama(marco: HTMLElement, base: HTMLElement) {
  // Para medir se deshace la disposición: el marco guarda su alto mientras tanto. Si se encogiera, la página
  // (o el diálogo) perdería desplazamiento a mitad de la medida y subiría sola.
  marco.style.minHeight = `${marco.offsetHeight}px`;
  disponer(marco, base);
  marco.style.minHeight = '';
}

function disponer(marco: HTMLElement, base: HTMLElement) {
  base.style.setProperty('--z', '1');
  base.classList.remove('apilado', 'dos-filas', 'fantasma-abajo', 'vertical');
  const nombres = base.querySelector<HTMLElement>('.nombres');
  if (!nombres) return;
  const listas = base.querySelector<HTMLElement>('.listas');
  const ancho = base.clientWidth;
  const separacion = parseFloat(getComputedStyle(base).columnGap) || 0;
  const necesario = nombres.offsetWidth + (listas ? listas.offsetWidth + separacion : 0);
  if (necesario > ancho + 0.5) {
    base.classList.add('apilado');
    // Si los nombres no caben en una fila, se reservan dos desde el principio: lo de debajo no se mueve.
    const estiloBase = getComputedStyle(base);
    if (parseFloat(estiloBase.getPropertyValue('--fila-nombres')) * parseFloat(estiloBase.fontSize) > ancho) base.classList.add('dos-filas');
    // La celda que no existe baja a su fila; si aun así no cabe, las celdas se apilan.
    if (listas && listas.offsetWidth > ancho + 0.5) {
      base.classList.add('fantasma-abajo');
      if (listas.offsetWidth > ancho + 0.5) base.classList.add('vertical');
    }
    return;
  }
  // Solo en dos columnas y fuera de la comparación sobra sitio para ampliar.
  const rejilla = marco.parentElement;
  if (!rejilla?.classList.contains('rejilla') || getComputedStyle(marco).gridColumnStart !== '2') return;
  const caso = rejilla.closest<HTMLElement>('.caso')!;
  const pregunta = rejilla.querySelector<HTMLElement>('.zona-pregunta');
  const definicion = pregunta?.querySelector<HTMLElement>('.definicion');
  // Alto libre: la ventana menos lo que no cambia con el paso. Una definición abierta no cuenta.
  let alto =
    window.innerHeight -
    (rejilla.getBoundingClientRect().top + window.scrollY) -
    ((pregunta?.offsetHeight ?? 0) - (definicion?.offsetHeight ?? 0)) -
    (caso.querySelector<HTMLElement>('.pie-controles')?.offsetHeight ?? 0) -
    3 * (parseFloat(getComputedStyle(rejilla).rowGap) || 0);
  const estilo = getComputedStyle(marco);
  alto -= parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom);
  for (const hijo of marco.children) {
    if (!(hijo instanceof HTMLElement) || hijo === base || getComputedStyle(hijo).position === 'absolute') continue;
    // Las notas cuentan por lo reservado, no por lo que muestre el paso.
    alto -= (hijo.classList.contains('notas') ? parseFloat(getComputedStyle(hijo).minHeight) || 0 : hijo.offsetHeight) + (parseFloat(estilo.rowGap) || 0);
  }
  const z = Math.max(1, Math.min(1.8, (ancho - 4) / necesario, alto / base.offsetHeight));
  base.style.setProperty('--z', (Math.floor(z * 100) / 100).toFixed(2));
}
