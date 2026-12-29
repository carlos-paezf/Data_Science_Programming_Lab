import type { MouseEvent } from 'react';
import type { AccionSesion, Sesion } from '../domain';
import type { Capitulo, Variante } from '../content';
import { CabeceraApp, Marca } from './comunes';
import Icono from './iconos';

export type Cajon = 'ayuda' | 'docente' | 'opciones';

interface Props {
  capitulo: Capitulo;
  variante: Variante;
  sesion: Sesion;
  cajon: Cajon | null;
  abrir(cual: Cajon): (e: MouseEvent<HTMLButtonElement>) => void;
  despachar(a: AccionSesion): void;
  onVolverAEstudiar(): void;
}

export default function Cabecera({ capitulo, variante, sesion, cajon, abrir, despachar, onVolverAEstudiar }: Props) {
  const evaluacion = sesion.modo === 'evaluacion';
  // Sin resolver la autoevaluación, ni la etiqueta ni el orden delatan el caso.
  const neutras = evaluacion && sesion.resolucion === 'pendiente';
  const opciones = evaluacion ? [...capitulo.variantes].sort((a, b) => a.version.localeCompare(b.version)) : capitulo.variantes;
  const boton = (cual: Cajon, texto: string) => (
    <button type="button" aria-haspopup="dialog" aria-expanded={cajon === cual} onClick={abrir(cual)}>
      {texto}
    </button>
  );
  return (
    <CabeceraApp className="cabecera">
      <Marca />
      <a className="volver enlace-toque" href="#/">
        <Icono nombre="volver" />
        Volver al índice
      </a>
      <h1 tabIndex={-1}>{capitulo.titulo}</h1>
      {evaluacion && <p className="rotulo-evaluacion">Autoevaluación · Versión {Number(variante.version)}</p>}
      <label className="selector-variante">
        <span>Variante</span>
        {/* El valor es el ordinal: ningún atributo delata la variante. */}
        <select
          value={opciones.indexOf(variante)}
          onChange={(e) => {
            const elegida = opciones[Number(e.target.value)];
            if (elegida) despachar({ tipo: 'variante', id: elegida.id });
          }}
        >
          {opciones.map((v, i) => (
            <option key={i} value={i}>{neutras ? v.etiquetaNeutra : v.etiqueta}</option>
          ))}
        </select>
      </label>
      <div className="acciones-cabecera">
        {evaluacion && <button type="button" onClick={onVolverAEstudiar}>Volver a estudiar</button>}
        {boton('ayuda', 'Ayuda')}
        {sesion.modo === 'presentacion' && boton('docente', 'Ayuda docente')}
        {boton('opciones', 'Opciones')}
      </div>
    </CabeceraApp>
  );
}
