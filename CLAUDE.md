# Data Science Programming Lab

Web estática (React, TypeScript, Vite) para estudiar sin docente cómo cambia un dato al ejecutar un programa corto en Python.
El navegador no ejecuta Python: lo simula un motor determinista (`src/domain/`) que se contrasta con CPython.

## Antes de tocar la interfaz

Antes de crear o modificar una interacción, lee [DESIGN.md](DESIGN.md). Reutiliza los componentes y los estados de estudio existentes.
Verifica que una persona sin docente pueda comprender la consigna, actuar, recibir una explicación, reintentar y salir.
Comprueba el cambio en móvil y escritorio con texto ampliado. Si necesitas un patrón nuevo, documenta el motivo y añade una prueba reutilizable.

DSP-2 ([docs/diseno-2.md](docs/diseno-2.md)):

- Paso no es línea: usa la traza (`siguienteDe`), nunca `cursor + 1`.
- Dos fuentes independientes del motor: CPython (`tools/reference/`) y la matriz escrita a mano (`tests/fixtures/`).
- Sin ramas ni selectores por id de caso: la forma sale de las operaciones del programa.

Para añadir un caso, sigue [docs/guia-caso.md](docs/guia-caso.md): solo datos, sin CSS ni ramas por capítulo.

DSP-2.1 ([docs/diseno-2.1.md](docs/diseno-2.1.md)):

- Presentación es el modo por defecto (`MODO_POR_DEFECTO`): explica cada paso y nunca monta preguntas, pistas ni retos. Estudiar y Autoevaluarme sí.
- Presentación no guarda ni borra intentos, y ver la demostración nunca cuenta como respuesta.
- La explicación sale de la traza (`explicacionDe`), no de textos por caso.

DSP-2.2 ([docs/diseno-2.2.md](docs/diseno-2.2.md)):

- Color, letra y radio salen de las variables de `estilos.css`; el índice y el simulador comparten `src/ui/comunes.tsx`.
- La tarjeta del índice es un solo enlace y la barra nunca tapa contenido ni foco (`e2e/dsp22.spec.ts`).

DSP-3 ([docs/diseno-3.md](docs/diseno-3.md)):

- El navegador no ejecuta NumPy ni pandas: solo los usan las pruebas locales y CI (`tools/reference/requisitos.txt`).
- Cada enlace dibujado sale de `procedencia` en la traza; el diagrama se elige por `detalle.clase`, nunca por caso.
- Lo que el motor no modela falla de forma explícita.

## Verificar

```sh
npm run typecheck
npm test                                 # necesita Python 3 con NumPy y pandas (tools/reference/requisitos.txt)
npm run verify:python                    # necesita Python 3 con NumPy y pandas (tools/reference/requisitos.txt)
npm run build
npm run e2e                              # compila y ejecuta todos los recorridos
npx playwright test --grep @critico      # lo que exige la publicación; requiere build previo
```

Un push a `main` publica el sitio si el flujo `.github/workflows/pages.yml` pasa.
No subas una tolerancia ni retires una prueba sin sustituir la garantía que daba.
