import type { Instruccion, SentenciaId } from '../domain/tipos';

export interface Opcion {
  readonly id: string;
  readonly texto: string;
  readonly correcta: boolean;
  readonly explicacion: string; // de la respuesta o del distractor
}
export interface Prediccion {
  readonly pausaTras: SentenciaId;
  readonly pregunta: string;
  readonly pistas: readonly string[];
  readonly evidenciaVisible: string;
  readonly opciones: readonly Opcion[];
  readonly respuesta: string;
  readonly justificacion: string;
  readonly esperado: {
    readonly salida: string | null;
    readonly excepcion: 'ValueError' | 'IndexError' | null;
    readonly listas: number;
  };
}
export interface Variante {
  readonly id: string;
  readonly etiqueta: string;
  readonly etiquetaNeutra: string;
  readonly proposito: string;
  readonly instrucciones: readonly Instruccion[];
  readonly anotaciones: Readonly<Partial<Record<SentenciaId, string>>>;
  readonly datosPrevistos: readonly { readonly nombre: string; readonly texto: string }[];
  readonly prediccion: Prediccion;
}
export interface Ampliacion {
  readonly regla: string;
  readonly errorFrecuente: string;
  readonly ejemplo: string;
}
export interface Capitulo {
  readonly id: string;
  readonly titulo: string;
  readonly pregunta: string;
  readonly conceptos: readonly string[];
  readonly objetivo: string;
  readonly variantePredeterminada: string;
  readonly variantes: readonly Variante[];
  readonly ampliacion: Ampliacion;
  readonly ayudaDocente: readonly string[];
}
