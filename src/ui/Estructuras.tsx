import type { ReactNode } from 'react';
import type { Estado, Lista as DatosLista, ListaId, Operacion, Vinculo } from '../domain';
import Diccionario from './Diccionario';
import Lista from './Lista';
import Devuelto from './Marco';
import type { Estructura, Forma } from './medidas';

interface Props {
  forma: Forma;
  sitios: Estructura;
  estado: Estado;
  operacion: Operacion | null;
  nombre(v: Vinculo): ReactNode;
}

/**
 * Las formas compuestas. Cada nombre, lista y ámbito tiene su sitio desde el principio, igual en todas las
 * variantes: ejecutar solo lo rellena.
 */
export default function Estructuras({ forma, sitios, estado, operacion, nombre }: Props) {
  const d = operacion?.detalle;
  const sitio = (clave: string, nombres: readonly Vinculo[]) => {
    const v = nombres.find((x) => x.nombre === clave);
    return (
      <ul key={clave} className="sitio-nombre">
        {v && nombre(v)}
        {!v && clave === sitios.funcion && sitios.declaracion !== null && (
          // Misma etiqueta sin texto en el documento: el recuadro mide desde el principio lo que medirá.
          <li className="nombre de-funcion medida" aria-hidden="true">
            <code className="identificador" data-hueco={clave} />
            <span className="escalar">
              <code data-hueco={sitios.declaracion} />
            </span>
          </li>
        )}
      </ul>
    );
  };
  const lista = (id: ListaId, tomada: number | null = null, enCurso: number | null = null) => {
    const actual = estado.listas.find((l) => l.id === id);
    const datos: DatosLista = actual ?? { id, elementos: [] };
    return (
      <ul key={id} className={actual ? 'sitio-lista' : 'sitio-lista ausente'}>
        <Lista
          lista={datos}
          operacion={operacion}
          negativos={false}
          neutra
          capacidad={sitios.capacidad}
          tomada={tomada}
          enCurso={enCurso}
          agregada={d?.clase === 'agregar' && d.lista === id ? d.posicion : null}
        />
      </ul>
    );
  };

  if (forma === 'ciclo') {
    // La celda se lee solo al tomarla; el resto de su vuelta queda «en curso».
    const recorrida = estado.nombres.find((v) => v.nombre === sitios.recorrida)?.valor;
    const vuelta = operacion?.vuelta ?? null;
    const enVuelta = (id: ListaId) => (vuelta !== null && recorrida?.tipo === 'ref' && recorrida.lista === id ? vuelta - 1 : null);
    return (
      <div className="estructura">
        {sitios.nombres.map(({ nombre: n, lista: id }) => (
          <div key={n} className="par">
            {sitio(n, estado.nombres)}
            {id && lista(id, d?.clase === 'tomar' ? enVuelta(id) : null, d?.clase === 'tomar' ? null : enVuelta(id))}
          </div>
        ))}
      </div>
    );
  }

  if (forma === 'funcion') {
    const marco = estado.marco;
    const listas = [...new Set(sitios.nombres.flatMap((x) => (x.lista ? [x.lista] : [])))];
    return (
      <div className="estructura">
        <div className="ambito fuera">
          <p className="titulo-lista">Fuera</p>
          {sitios.nombres.map((x) => sitio(x.nombre, estado.nombres))}
        </div>
        <div className="objetos">{listas.map((id) => lista(id))}</div>
        <div className={marco ? 'ambito dentro' : 'ambito dentro ausente'}>
          <p className="titulo-lista">{marco ? `Dentro de ${marco.funcion}()` : ''}</p>
          {sitios.locales.map((n) => sitio(n, marco?.nombres ?? []))}
          <Devuelto valor={marco?.devuelto ?? null} reciente={d?.clase === 'devolver'} />
        </div>
      </div>
    );
  }

  return (
    <div className="estructura">
      {/* El nombre del diccionario a la altura de su cabecera; los demás, debajo, a la de las tuplas. */}
      <div className="columna raiz">{sitios.nombres.filter((x) => x.diccionario).map((x) => sitio(x.nombre, estado.nombres))}</div>
      <Diccionario estado={estado} operacion={operacion} sitios={sitios} />
      <div className="columna resto">{sitios.nombres.filter((x) => !x.diccionario).map((x) => sitio(x.nombre, estado.nombres))}</div>
    </div>
  );
}
