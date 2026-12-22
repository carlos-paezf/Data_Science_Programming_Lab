import { capitulos } from '../content';

export default function VistaIndice() {
  return (
    <main className="dspl indice t-100">
      <h1 tabIndex={-1}>Data Science Programming Lab</h1>
      <p className="entrada">Predice qué hará cada línea, mírala cambiar los datos y explica por qué.</p>
      <ul>
        {capitulos.map((c) => (
          <li key={c.id}>
            <h2>
              <a href={`#/caso/${c.id}`}>{c.titulo}</a>
            </h2>
            <p className="pregunta">{c.pregunta}</p>
            <p className="secundario">{c.conceptos.join(' · ')}</p>
          </li>
        ))}
      </ul>
      <p className="simulacion">Simulación de Python; los 11 programas se contrastaron con CPython</p>
    </main>
  );
}
