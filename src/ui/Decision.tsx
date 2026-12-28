import { formatear, type Decision as Datos } from '../domain';

interface Props {
  decision: Datos;
  /** La franja antes del paso: se sigue leyendo hasta que cambia el diagrama. */
  previa?: Datos | null;
  /** El paso que acaba de ejecutarse: resalta su señal. */
  clase: string | undefined;
}

const NADA = '—';

/** Lo que dice cada señal. */
function textos({ ciclo, vueltas, vuelta: v }: Datos) {
  const fuera = ciclo === 'sin-empezar' ? 'aún sin empezar' : vueltas === 0 ? 'ciclo terminado sin vueltas' : 'ciclo terminado';
  const condicion = () => {
    const c = v?.condicion;
    return c ? `${c.expresion}${c.resultado === null ? ' · sin evaluar' : ` → ${c.resultado ? 'verdadero' : 'falso'}`}` : NADA;
  };
  const agregado = () => {
    const a = v?.agregado;
    if (!a) return NADA;
    if (a.estado === 'agregado') return a.elementos.map((e) => `${formatear(e.valor, 'repr')} en ${e.lista}`).join(', ');
    return a.estado === 'sin-decidir' ? 'sin decidir' : a.estado === 'todavia-no' ? 'todavía no' : 'ninguno en esta vuelta';
  };
  return {
    leido: v ? `${v.nombre} = ${formatear(v.valor, 'repr')} · vuelta ${v.numero}` : fuera,
    condicion: condicion(),
    agregado: agregado(),
  };
}

/** Señales por separado: qué se leyó y, si el cuerpo del ciclo los tiene, qué respondió la condición y qué se agregó. */
export default function Decision({ decision, previa = null, clase }: Props) {
  const { senales } = decision;
  const ahora = textos(decision);
  const antes = previa && textos(previa);
  const senal = (tipo: 'leido' | 'condicion' | 'agregado', rotulo: string, cambia: boolean) => (
    <div className={cambia ? `senal ${tipo} cambio` : `senal ${tipo}`} data-senal={tipo}>
      <dt>{rotulo}</dt>
      <dd key={ahora[tipo]} data-antes={antes && antes[tipo] !== ahora[tipo] ? antes[tipo] : undefined}>
        <span>{ahora[tipo] === NADA ? <><span aria-hidden="true">{NADA}</span><span className="sr-only">no aplica</span></> : ahora[tipo]}</span>
      </dd>
    </div>
  );
  return (
    <dl className="decision" aria-label="Vuelta en curso">
      {senal('leido', 'Registro leído', clase === 'tomar')}
      {senales.condicion && senal('condicion', 'Condición', clase === 'comparar' || clase === 'comprobar-vacia')}
      {senales.agregado && senal('agregado', 'Elemento agregado', clase === 'agregar')}
    </dl>
  );
}
