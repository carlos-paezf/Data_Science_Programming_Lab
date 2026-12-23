export type ModoId = 'presentacion' | 'exploracion' | 'evaluacion';
export type ListaId = 'A' | 'B';
export type SentenciaId = 'L1' | 'L2' | 'L3' | 'L4';
export type Escalar =
  | { readonly tipo: 'str'; readonly valor: string }
  | { readonly tipo: 'int'; readonly valor: number };
export type Valor = Escalar | { readonly tipo: 'ref'; readonly lista: ListaId };
export interface Lista {
  readonly id: ListaId;
  readonly elementos: readonly Escalar[];
}
export interface Vinculo {
  readonly nombre: string;
  readonly valor: Valor;
}
export interface Excepcion {
  readonly clase: 'ValueError' | 'IndexError';
  readonly mensaje: string;
  readonly sentencia: SentenciaId;
}
export interface Estado {
  readonly nombres: readonly Vinculo[]; // orden de creación
  readonly listas: readonly Lista[]; // cada lista, una sola vez
  readonly salida: readonly string[]; // una entrada por print, sin comillas de repr
  readonly excepcion: Excepcion | null;
}
export interface Narracion {
  readonly ocurrio: string;
  readonly porque: string;
  readonly cambio: string;
  readonly siguiente: string;
  readonly frase: string; // una sola frase causal de la línea ejecutada
}
// Detalle para dibujar la transformación; unión discriminada por `clase`
export type Detalle =
  | { readonly clase: 'asignar-escalar'; readonly nombre: string; readonly valor: Escalar }
  | { readonly clase: 'crear-lista'; readonly nombre: string; readonly lista: ListaId }
  | { readonly clase: 'repetir-texto'; readonly texto: string; readonly veces: number; readonly resultado: string }
  | {
      readonly clase: 'convertir-multiplicar';
      readonly texto: string;
      readonly entero: number | null;
      readonly factor: number;
      readonly resultado: number | null;
      /** Tramo [desde, hasta) del texto que impide convertirlo; null si se convierte. */
      readonly invalido: { readonly desde: number; readonly hasta: number } | null;
    }
  | {
      readonly clase: 'leer-indice';
      readonly lista: ListaId;
      readonly longitud: number;
      readonly indice: number;
      readonly posicion: number | null;
    }
  | { readonly clase: 'compartir'; readonly origen: string; readonly destino: string; readonly lista: ListaId }
  | {
      readonly clase: 'copiar';
      readonly origen: string;
      readonly destino: string;
      readonly de: ListaId;
      readonly a: ListaId;
    }
  | {
      readonly clase: 'escribir-indice';
      readonly lista: ListaId;
      readonly longitud: number;
      readonly indice: number;
      readonly posicion: number | null;
      readonly antes: Escalar | null;
      readonly despues: Escalar;
    }
  | { readonly clase: 'imprimir'; readonly nombre: string; readonly texto: string };
export interface Operacion {
  readonly ordinal: number;
  readonly sentencia: SentenciaId;
  readonly accion: string;
  readonly lecturas: readonly string[];
  readonly destino: string | null;
  readonly cambio: string | null;
  readonly desenlace: 'completada' | 'excepcion';
  readonly detalle: Detalle;
  readonly narracion: Narracion;
}
export interface Paso {
  readonly operacion: Operacion;
  readonly estado: Estado;
}
export interface Traza {
  readonly capituloId: string;
  readonly varianteId: string;
  readonly inicial: Estado;
  readonly pasos: readonly Paso[];
}

/** Sentencias declarativas. De ellas salen el texto Python y la ejecución. */
export type Instruccion = { readonly id: SentenciaId } & (
  | { readonly op: 'asignar-literal'; readonly nombre: string; readonly valor: string | number }
  | { readonly op: 'asignar-lista'; readonly nombre: string; readonly elementos: readonly (string | number)[] }
  | { readonly op: 'repetir'; readonly destino: string; readonly origen: string; readonly veces: number }
  | { readonly op: 'convertir-multiplicar'; readonly destino: string; readonly origen: string; readonly factor: number }
  | { readonly op: 'leer-indice'; readonly destino: string; readonly lista: string; readonly indice: string }
  | { readonly op: 'compartir'; readonly destino: string; readonly origen: string }
  | { readonly op: 'copiar'; readonly destino: string; readonly origen: string }
  | { readonly op: 'escribir-indice'; readonly lista: string; readonly indice: number; readonly valor: number }
  | { readonly op: 'imprimir'; readonly nombre: string }
);
