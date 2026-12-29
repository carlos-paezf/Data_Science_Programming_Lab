const trazos = {
  reproducir: 'M7 5l12 7-12 7z',
  pausar: 'M8 5v14M16 5v14',
  avanzar: 'M6 5l9 7-9 7zM18 5v14',
  retroceder: 'M18 5l-9 7 9 7zM6 5v14',
  reiniciar: 'M5 12a7 7 0 1 0 2.100-5M7 3v4.500h4.500',
  repetir: 'M4 11a7 7 0 0 1 12-4l3 3M19 4v6h-6M20 13a7 7 0 0 1-12 4l-3-3M5 20v-6h6',
  error: 'M12 3l10 18H2zM12 10v5M12 18v.100',
  linea: 'M5 6l10 6-10 6z',
  volver: 'M14 5l-7 7 7 7',
  valido: 'M4 13l5 5L20 7',
  invalido: 'M6 6l12 12M18 6L6 18',
} as const;

export default function Icono({ nombre, oculto = false }: { nombre: keyof typeof trazos; oculto?: boolean }) {
  return (
    <svg className={oculto ? 'icono medida' : 'icono'} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={trazos[nombre]} />
    </svg>
  );
}
