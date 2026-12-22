import { lazy, type ComponentType } from 'react';

export class ErrorDeCarga extends Error {}

/**
 * `lazy` memoriza el rechazo, así que tras un fallo hace falta un componente nuevo.
 * `renovar` lo crea solo si la carga anterior falló, se haya llegado a mostrar el error o no.
 */
export function crearCargador<P>(importar: () => Promise<{ default: ComponentType<P> }>) {
  let fallida = false;
  const nuevo = () =>
    lazy(() =>
      importar().catch((causa: unknown) => {
        fallida = true;
        throw new ErrorDeCarga('No se pudo cargar la vista del caso', { cause: causa });
      }),
    );
  let actual = nuevo();
  return {
    vista: () => actual,
    renovar() {
      if (!fallida) return;
      fallida = false;
      actual = nuevo();
    },
  };
}

export const cargadorVistaCaso = crearCargador(() => import('../ui/VistaCaso'));
