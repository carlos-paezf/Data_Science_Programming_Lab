import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  nombre: string;
  onCerrar(): void;
  children: ReactNode;
}

/** Panel modal nativo: el navegador contiene el foco y la escena de debajo no cambia. */
export default function Dialogo({ nombre, onCerrar, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cerrar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    d.showModal();
    cerrar.current?.focus();
    return () => d.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="cajon"
      aria-label={nombre}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      // El navegador puede cerrarlo sin «cancel»; si sigue abierto, el aviso era de un cierre anterior.
      onClose={() => !dialogo.current?.open && onCerrar()}
    >
      <button type="button" ref={cerrar} onClick={onCerrar}>Cerrar panel</button>
      <div className="cuerpo" tabIndex={0} role="group" aria-label="Contenido del panel">
        {children}
      </div>
    </dialog>
  );
}
