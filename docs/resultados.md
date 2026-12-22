# Resultados de la verificación · DSP-1 · candidato 4

Ejecutado el 2026-12-22 sobre la raíz del proyecto, con los autores ya detenidos. Solo se recoge lo ejecutado.
La huella del candidato se calcula con `node tools/inventario.mjs` y no se cita aquí, porque este archivo forma parte de ella.

## Entorno

| Elemento | Versión |
|---|---|
| Sistema | Windows 11 Home Single Language 10.0.26300, Intel i5-12450HX (12 hilos) |
| Node / npm | 22.15.0 / 10.9.2 |
| Python | CPython 3.13.3 (`py -3`) |
| React / React DOM | 19.3.1 |
| Vite / Vitest / TypeScript | 8.4.5 / 5.1.2 / 7.1.2 |
| Playwright | 1.65.2 |
| Navegador | Chromium 159.0.8154.6 (revisión 1255 de Playwright), sin interfaz |

## Comandos en la raíz

`typecheck`, `test` y `verify:python` se lanzaron en paralelo; `e2e` después.

| Comando | Código | Conteo |
|---|---|---|
| `npm run typecheck` | 0 | sin errores |
| `npm test` | 0 | 382 de 382 pruebas, 15 archivos |
| `npm run verify:python` | 0 | 420 de 420 comprobaciones; 11 variantes; 8 límites de índice |
| `npm run e2e` con `DSP_EVIDENCIA=1` (compila antes) | 0 | 45 módulos; 278 de 278 pruebas, 8 procesos, 1,1 min |

Pruebas E2E por archivo: `ronda2` 61, `visual` 38, `regresiones` 34, `ronda3` 27, `variantes` 25, `desplazamiento` 22,
`detalle` 21, `rutas` 20, `evaluacion` 19, `controles` 11.

## Las 11 variantes

«Esperado» es `tests/fixtures/matriz-dsp1.json`. «Observado» es la ejecución con CPython. El motor coincide con ambos en cada
línea (`verify:python`) y el diagrama del navegador coincide con CPython en cada paso, en la raíz y en `/cursos/dsp/` (`variantes.spec.ts`).

| Variante | Esperado | Observado | Estado |
|---|---|---|---|
| tipos/texto | 3 pasos; salida `777`; sin excepción | 3 pasos; salida `777`; sin excepción | correcto |
| tipos/entero | 3 pasos; salida `21`; sin excepción | 3 pasos; salida `21`; sin excepción | correcto |
| tipos/invalido | 2 pasos; salida vacía; ValueError en L2 | 2 pasos; salida vacía; ValueError en L2 | correcto |
| indices/ultimo | 4 pasos; salida `Duitama`; sin excepción | 4 pasos; salida `Duitama`; sin excepción | correcto |
| indices/primero | 4 pasos; salida `Tunja`; sin excepción | 4 pasos; salida `Tunja`; sin excepción | correcto |
| indices/fuera | 3 pasos; salida vacía; IndexError en L3 | 3 pasos; salida vacía; IndexError en L3 | correcto |
| indices/vacia | 3 pasos; salida vacía; IndexError en L3 | 3 pasos; salida vacía; IndexError en L3 | correcto |
| referencias/alias | 4 pasos; salida `[2, 0, 3]`; sin excepción | 4 pasos; salida `[2, 0, 3]`; sin excepción | correcto |
| referencias/copia | 4 pasos; salida `[2, 1, 3]`; sin excepción | 4 pasos; salida `[2, 1, 3]`; sin excepción | correcto |
| referencias/alias-fuera | 3 pasos; salida vacía; IndexError en L3 | 3 pasos; salida vacía; IndexError en L3 | correcto |
| referencias/copia-fuera | 3 pasos; salida vacía; IndexError en L3 | 3 pasos; salida vacía; IndexError en L3 | correcto |

## Regresiones de la revisión adversarial

**Ronda 1** (`e2e/regresiones.spec.ts`). Fallaron contra una copia del candidato 1 antes de corregirse: R1-1, R1-2, R1-3/R2-8,
R1-4, R1-5/R2-1, R1-6, R2-2, R2-3 (solo `alias-fuera`), R2-4, R2-5, R2-6, R2-7, R2-9 y R3-1. R1-1, R1-2, R1-6, R2-6 y R3-1 se
actualizaron después a las decisiones 7 y 8 o se hicieron más estrictas.

**Ronda 2** (`e2e/ronda2.spec.ts` y las adaptadas). Antes se ejecutaron contra una copia del candidato 2; en la raíz pasan todas.

| Hallazgo | Fallaban en el candidato 2 | Lo observado allí |
|---|---|---|
| R1b-1 | 11 (las 11 variantes) | La pausa añadía narración |
| R1b-2 (y R1-1) | 5 | La razón del entero no exigía solo dígitos |
| R2b-1, R2b-6 | 8 | El panel reorganizaba la escena |
| R2b-2 | 4 | Con panel abierto, la flecha de cupos entraba en B (1280 y 1100 px) |
| R2-6 (decisión 7) | 4 | No había diálogo modal |
| Atajos y reproducción con panel abierto | 4 | Espacio, flechas y R actuaban; abrir no pausaba |
| R2b-3 | 4 | Foco en el cuerpo |
| R2b-4 | 2 (solo con la predicción revelada) | El selector perdía el foco |
| R2b-5 | 3 | Repetía «Se reveló la respuesta.» |
| R2b-7 | 5 de 8 combinaciones | El aviso cubría controles |
| R3b-1 | 2 | El selector de capítulo perdía el foco |
| R3b-2 | 2 | No se reintentaba |
| R1-6 (decisión 8) | 1 | L3 no explicaba que `copy()` es superficial |

Son guardas sin fallo previo: la explicación dentro de la pantalla con panel abierto, el doble y triple clic sobre «Revelar
respuesta», «Cerrar enlace», «Volver al índice» desde el error de carga, la flecha a 390 px y la tecla F.

**Ronda 3** (`e2e/ronda3.spec.ts`). Antes se ejecutaron contra una copia del candidato 3 (23 fallan, 4 pasan); en la raíz
pasan las 27.

| Hallazgo | Fallaban en el candidato 3 | Lo observado allí |
|---|---|---|
| R1c-1 / R2c-1 | 13 de 16 | La flecha de `paradas` terminaba en la columna de una celda o de `i` |
| R2c-2 | 6 | El aviso de pantalla completa no se veía con el enlace manual abierto |
| R2c-3 | 3 | Atrás con un panel abierto dejaba el foco en el cuerpo |
| R3c-1 | 1 | Lo mismo con el enlace manual |

R3c-2 y R3c-3 son instrucciones del `README.md` y no tienen prueba automática.

En la pausa se admite, además de la pregunta y el encabezado, solo el literal «Se ejecutó Ln. Observa el diagrama.».

R3b-3: el servidor de prueba ya no compara fechas; `npm run e2e` compila antes.

## Mutaciones

Cada mutación se aplicó a una copia temporal de la raíz, de una en una, con la suite completa y 4 procesos en E2E. En el
candidato 4 no cambiaron el dominio ni las pruebas de detalle: se repitieron dos de las cuatro que viven en `Escenario.tsx`. Las
otras seis son del candidato 3, con su suite (382 unitarias y 251 E2E), y no se repitieron.

| Mutación | Candidato | `vitest run` (382) | `verify:python` (420) | E2E |
|---|---|---|---|---|
| Celda resaltada en `posicion === i + 1` | 4 | pasa | pasa | 6 fallos de 278 |
| «mismo objeto» en la lista equivocada | 4 | pasa | pasa | 2 fallos de 278 |
| Índice con módulo | 3 | 35 fallos | 14 fallos | 14 fallos de 251 |
| `copy()` comparte la lista | 3 | 12 fallos | 11 fallos | 11 fallos de 251 |
| Repeticiones +1 solo en `detalle` | 3 | 1 fallo | pasa | 1 fallo de 251 |
| Resultado -1 solo en `detalle` | 3 | 1 fallo | pasa | 1 fallo de 251 |
| «copia de A» nombra la lista equivocada | 3 | pasa | pasa | 2 fallos de 251 |
| Sin «lee» en la celda | 3 | pasa | pasa | 2 fallos de 251 |

Las ocho se detectaron. Las que solo afectan a la interfaz no pueden verse fuera del navegador.

## Resoluciones y revisión visual

Auditoría automática (recortes, solapes, tamaños mínimos de 14 y 12 px, contraste 4,5:1 en texto y 3:1 en gráficos, sin
desplazamiento horizontal) en 1280×720, 1366×768, 1920×1080, 2560×1440, 3840×2160 y 390×844, con las 11 variantes en
Presentación a 1280×720 sin desplazamiento, texto al 85, 100, 115 y 140 % y evaluación revelada.

Paneles:

- Escena sin cambios de geometría y auditada con cada panel abierto y tras cerrarlo: `indices/fuera` y `referencias/copia`,
  a 1280 px (100, 115 y 140 %) y 390 px (140 %).
- Foco contenido y devuelto al botón: `referencias/alias`, a 1280 y 390 px, al 100 y 140 %.
- Atajos sin efecto y pausa al abrir: `referencias/alias` e `indices/ultimo`, a 1280 px.
- Flecha de cupos fuera de la caja B: `copia` y `copia-fuera`, 85 a 140 %, a 1280, 1100 y 390 px.

Desplazamiento en evaluación con texto al 100 % (11 variantes; bloqueada, en confirmación y revelada; 1280×720 y 1366×768):
0 px de exceso de alto y de ancho. Con texto ampliado sí hay desplazamiento vertical (ver «Riesgos conocidos»). En Exploración
y Evaluación queda una franja vacía de 15 px a la derecha por `scrollbar-gutter: stable`; la prueba la acota a 17 px.

La flecha de `paradas` se comprueba en las cuatro variantes de `indices`, en p2, en Presentación y evaluación bloqueada, del 85
al 140 %, a 1280, 1366, 1100 y 390 px.

Las solicitudes externas, los errores de consola y las infracciones de CSP se vigilan en todas las pruebas, incluido el contexto
propio de movimiento reducido. Las pruebas que abortan a propósito la descarga de la vista (R3-1 y R3b-2) solo toleran los tres
registros que deja ese aborto.

Capturas regeneradas en `docs/evidencia/`, incluidas `indices-ultimo-bloqueada-1280-115.png` e
`indices-ultimo-bloqueada-390.png`. La revisión R2 miró a ojo diez capturas de este candidato, incluidas
esas dos; las demás solo pasaron la auditoría automática o no se revisaron. `docs/evidencia/cpython.json` coincide con `tests/fixtures/referencia-cpython.json`.

## Rendimiento

| Medida | Mediana | p95 |
|---|---|---|
| Generar una traza (2200 muestras, Node) | 0,024 ms | 0,045 ms |
| Saltar y leer el estado (2200 muestras, Node) | 0,016 ms | 0,038 ms |
| Salto en el navegador hasta el fotograma siguiente (60 muestras) | 16,6 ms | 36,3 ms |

## Instalación limpia

Carpeta temporal nueva sin `node_modules`, `dist`, `docs`, `.claude`, el encargo ni `INICIO_DSP.md`, en el puerto 4617.

| Comando | Código | Conteo |
|---|---|---|
| `npm ci` | 0 | 50 paquetes |
| `npm run typecheck` | 0 | sin errores |
| `npm test` | 0 | 382 de 382 |
| `npm run verify:python` | 0 | 420 de 420 |
| `npm run build` | 0 | 45 módulos |
| `npm run e2e` | 0 | 278 de 278, 8 procesos, 1,0 min |

En el candidato 3 la suite de entonces (251) pasó además con `--workers=2`; en el candidato 4 no se repitió.

Se usaron la caché local de npm y el Chromium ya instalado en el perfil del usuario: no se probó una descarga desde cero.

## Uso de `DSP_EVIDENCIA`

Por defecto las capturas van a `test-results/capturas` y la raíz no cambia al probar. Para regenerar `docs/evidencia`:

```powershell
$env:DSP_EVIDENCIA = '1'; npm run e2e; Remove-Item Env:DSP_EVIDENCIA
```

En Git Bash: `DSP_EVIDENCIA=1 npm run e2e`. En un equipo nuevo hay que instalar antes el navegador con
`npx playwright install chromium`.

## Riesgos conocidos y límites no cubiertos

- **320 px de ancho** (por debajo de los 390 px de la matriz; medido aparte en 320×640, sin prueba en la suite). Al 140 %, las
  11 variantes tienen hasta 30 px de desplazamiento horizontal y los botones de la barra inferior se solapan, en los tres modos.
  Con el diagrama apilado, la flecha también puede quedar cortada por la izquierda (deducido, sin medir).
  Al 100 %, 4 variantes en Presentación desbordan hasta 4 px y 1 en Exploración recorta texto en un panel. Responsable: interfaz.
- **Desplazamiento vertical en evaluación con texto ampliado** (medido aparte, sin prueba en la suite; sin exceso de ancho). Al
  115 %, 8 de 11 variantes, hasta 138 px; al 140 %, las 11, hasta 391 px bloqueada y 530 px revelada (máximos entre 1280×720 y
  1366×768). En proyección hay que desplazarse para ver todo. Responsable: interfaz.
- Firefox y WebKit sin probar.
- Lector de pantalla real sin probar; solo se examinó el árbol de accesibilidad de Chromium.
- Proyector o pantalla de aula; las resoluciones son emuladas.
- macOS, Linux y otras versiones de Python o Node.
- Navegador con interfaz y barras de desplazamiento clásicas.
- El bloqueo de evaluación es por pestaña: una pestaña nueva con un enlace de Presentación no lo hereda.
- La celda «no existe» se trata como etiqueta secundaria (mínimo 12 px), no como principal (14 px).
- Con el equipo muy cargado por otros procesos se observaron antes tiempos agotados en E2E que no se repitieron con el equipo libre.
- Con un panel abierto, cambiar a mano la variante en la URL dentro del mismo capítulo podría dejar el foco en `body` (deducido por R2 y R3, sin ejecutar).
- El índice puede mostrar una barra de desplazamiento vertical innecesaria a 1280×720 (observado por el director; estético).
