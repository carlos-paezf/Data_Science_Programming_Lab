import { capitulos } from '../content';
import { ACERCA } from './acerca';
import { CabeceraApp, EncabezadoTema, Marca } from './comunes';
import TarjetaCaso from './TarjetaCaso';

export default function VistaIndice() {
  const temas = [...new Set(capitulos.map((c) => c.tema))];
  return (
    <div className="dspl biblioteca t-100">
      <CabeceraApp className="cabecera-indice">
        <Marca />
        <h1 tabIndex={-1}>Data Science Programming Lab</h1>
        <p className="subtitulo">Sigue el programa paso a paso y observa cómo cambian los datos.</p>
        {/* El botón queda fuera del flujo para no moverse al abrir; esto le guarda el ancho. */}
        <span className="hueco-acerca medida" data-hueco="Acerca del simulador" aria-hidden="true" />
        <details className="acerca">
          <summary>Acerca<span className="resto"> del simulador</span></summary>
          <p>{ACERCA}</p>
        </details>
      </CabeceraApp>
      <main>
        <p className="orientacion">Cada caso es independiente. Si empiezas con Python, prueba primero «Tipos de datos». Para practicar, elige Estudiar en Opciones.</p>
        {temas.map((tema, i) => {
          const lista = capitulos.filter((c) => c.tema === tema);
          return (
            <section key={tema} className="tema" aria-labelledby={`tema-${i}`}>
              <EncabezadoTema id={`tema-${i}`} titulo={tema} cuantos={lista.length} />
              <ul className="tarjetas">
                {lista.map((c) => (
                  <li key={c.id}><TarjetaCaso capitulo={c} /></li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>
    </div>
  );
}
