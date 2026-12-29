// Piezas que comparten el índice y el simulador. Sus reglas están en DESIGN.md, «Identidad visual».
import type { ReactNode } from 'react';

/** Franja superior de cualquier vista. El contenido decide el orden; la franja, el fondo, el borde y el aire. */
export function CabeceraApp({ className, children }: { className: string; children: ReactNode }) {
  return <header className={`cabecera-app ${className}`}>{children}</header>;
}

/** El símbolo de `public/favicon.svg`. Es decorativo: el nombre va siempre al lado o en la página. */
export function Marca() {
  return (
    <svg className="marca-app" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="7" />
      <path d="M12 9 6 16l6 7M20 9l6 7-6 7" />
    </svg>
  );
}

/** Píldora de una o pocas palabras. No es un control. */
export function Etiqueta({ activa = false, children }: { /** La marca de lo vigente: en color de acción y sin caja. Quien la usa ya lo anuncia con `aria-current`. */ activa?: boolean; children: ReactNode }) {
  return <span className={activa ? 'etiqueta activa' : 'etiqueta'} aria-hidden={activa || undefined}>{children}</span>;
}

/** Encabezado pequeño de un tema o de un panel: dice qué es la caja, no compite con su contenido. */
export function Rotulo({ nivel = 2, id, soloLector = false, children }: { nivel?: 2 | 3; id?: string; soloLector?: boolean; children: ReactNode }) {
  const Titulo = nivel === 2 ? 'h2' : 'h3';
  return <Titulo id={id} className={soloLector ? 'rotulo-seccion sr-only' : 'rotulo-seccion'}>{children}</Titulo>;
}

/** Título de un grupo con cuántos elementos tiene. */
export function EncabezadoTema({ id, titulo, cuantos }: { id: string; titulo: string; cuantos: number }) {
  return (
    <div className="encabezado-tema">
      <Rotulo id={id}>{titulo}</Rotulo>
      <Etiqueta>
        {cuantos}
        <span className="sr-only">{cuantos === 1 ? ' caso' : ' casos'}</span>
      </Etiqueta>
    </div>
  );
}
