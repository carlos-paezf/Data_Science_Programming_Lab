import { Component, type ReactNode } from 'react';
import { enfocarTitulo } from './foco';
import { ErrorDeCarga } from './vistaCaso';

type Fallo = 'carga' | 'simulador' | null;

interface Props {
  children: ReactNode;
  /** Prepara un nuevo intento antes de volver a mostrar la aplicación. */
  alRecuperar(): void;
}

export default class LimiteError extends Component<Props, { fallo: Fallo }> {
  override state: { fallo: Fallo } = { fallo: null };

  static getDerivedStateFromError(error: unknown): { fallo: Fallo } {
    return { fallo: error instanceof ErrorDeCarga ? 'carga' : 'simulador' };
  }

  private readonly recuperar = () => {
    if (!this.state.fallo) return;
    this.props.alRecuperar();
    this.setState({ fallo: null });
  };

  override componentDidMount() {
    window.addEventListener('hashchange', this.recuperar);
  }

  override componentDidUpdate(_: Props, previo: { fallo: Fallo }) {
    if (this.state.fallo && !previo.fallo) enfocarTitulo();
  }

  override componentWillUnmount() {
    window.removeEventListener('hashchange', this.recuperar);
  }

  override render() {
    const { fallo } = this.state;
    if (!fallo) return this.props.children;
    const carga = fallo === 'carga';
    return (
      <main className="dspl indice t-100">
        <h1 tabIndex={-1}>{carga ? 'No se pudo cargar el caso' : 'Error del simulador'}</h1>
        <p role="alert">
          {carga
            ? 'Falta un archivo de la aplicación, quizá por un corte de red o una versión nueva del sitio. Si reintentar no basta, recarga la página.'
            : 'La aplicación no pudo mostrar esta vista. No es una excepción del programa de ejemplo.'}
        </p>
        {carga && (
          <p className="botones">
            <button type="button" className="principal" onClick={this.recuperar}>
              Reintentar
            </button>
            <button type="button" onClick={() => window.location.reload()}>
              Recargar la página
            </button>
          </p>
        )}
        <p>
          <a href="#/">Volver al índice</a>
        </p>
      </main>
    );
  }
}
