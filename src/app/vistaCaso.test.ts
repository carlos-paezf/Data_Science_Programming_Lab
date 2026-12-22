import { createElement, Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { crearCargador } from './vistaCaso';

const Vista = () => createElement('p', null, 'cargada');
const asentar = () => new Promise((r) => setTimeout(r, 0));

describe('crearCargador', () => {
  it('reintenta tras un fallo que nadie llegó a ver (R3b-2)', async () => {
    const importar = vi.fn().mockRejectedValueOnce(new Error('red')).mockResolvedValue({ default: Vista });
    const cargador = crearCargador(importar);
    const pintar = () =>
      renderToString(createElement(Suspense, { fallback: 'cargando' }, createElement(cargador.vista())));

    pintar(); // pide la vista; el usuario se va antes de que la carga falle
    await asentar();
    cargador.renovar();
    pintar();
    await asentar();

    expect(importar).toHaveBeenCalledTimes(2);
    expect(pintar()).toContain('cargada');
  });

  it('no cambia de componente si la carga no ha fallado', () => {
    const cargador = crearCargador(() => Promise.resolve({ default: Vista }));
    const antes = cargador.vista();
    cargador.renovar();
    expect(cargador.vista()).toBe(antes);
  });
});
