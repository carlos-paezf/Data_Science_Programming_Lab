import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  nombre: string;
  onCerrar(): void;
  children: ReactNode;
  clase?: string;
  cerrarTexto?: string;
  /** Controles fijos sobre el contenido, en la misma fila que «Cerrar». */
  barra?: ReactNode;
  onTecla?(e: React.KeyboardEvent): void;
}

/** Panel modal nativo: el navegador contiene el foco y la escena de debajo no cambia. */
export default function Dialogo({ nombre, onCerrar, children, clase, cerrarTexto = 'Cerrar panel', barra, onTecla }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cerrar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    d.showModal();
    (d.querySelector<HTMLElement>('[data-foco]') ?? cerrar.current)?.focus();
    return () => d.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className={clase ? `cajon ${clase}` : 'cajon'}
      onKeyDown={onTecla}
      aria-label={nombre}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      // El navegador puede cerrarlo sin «cancel»; si sigue abierto, el aviso era de un cierre anterior.
      onClose={() => !dialogo.current?.open && onCerrar()}
    >
      <div className="fila-dialogo">
        {barra}
        <button type="button" className="cerrar" ref={cerrar} onClick={onCerrar}>{cerrarTexto}</button>
      </div>
      <div className="cuerpo" tabIndex={0} role="group" aria-label="Contenido del panel">
        {children}
      </div>
    </dialog>
  );
}
