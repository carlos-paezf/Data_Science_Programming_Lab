import type { Excepcion, Instruccion, PuntoTraza, SentenciaId } from '../domain/tipos';

export interface Opcion {
  readonly id: string;
  readonly texto: string;
  readonly correcta: boolean;
  readonly explicacion: string; // de la respuesta o del distractor
}
export interface Prediccion {
  readonly pausaTras: PuntoTraza; // resuelve exactamente un paso de la traza
  readonly pregunta: string;
  readonly pistas: readonly string[];
  readonly evidenciaVisible: string;
  readonly comprobacion: string; // cómo comprobar la respuesta en el simulador
  readonly opciones: readonly Opcion[];
  readonly respuesta: string;
  readonly justificacion: string;
  readonly esperado: {
    readonly salida: string | null;
    readonly excepcion: Excepcion['clase'] | null;
    readonly listas: number;
    /** Lo que vale un nombre en un momento posterior a la pausa, si la pregunta no trata de la salida final. */
    readonly en?: { readonly punto: PuntoTraza; readonly nombre: string; readonly texto: string };
  };
}
export interface Cierre {
  readonly idea: string;
  /** Siguiente paso de la cadena del capítulo; null en la última. */
  readonly siguiente: { readonly varianteId: string; readonly texto: string } | null;
}
/** Reto conceptual: la misma idea en otra situación. */
export interface Transferencia {
  readonly situacion: string;
  readonly codigo: readonly string[];
  readonly pregunta: string;
  readonly opciones: readonly Opcion[];
  /** Salida de CPython del programa `codigo` (con la opción correcta si es una expresión). */
  readonly esperado: string;
}
/** Definición neutral. Con `enCodigo`, solo se ofrece si ese texto está en el programa. */
export interface Termino {
  readonly termino: string;
  readonly definicion: string;
  readonly enCodigo?: string;
  /** Líneas en las que conviene ofrecerlo primero. Sin ellas, queda tras «Más términos» si no caben todos. */
  readonly lineas?: readonly SentenciaId[];
}
/** Dos lecturas en una sola expresión. Se ofrece después de resolver. */
export interface Expresion {
  readonly intro: string;
  readonly tramos: readonly { readonly codigo: string; readonly selecciona: string }[];
}
/** Contraste entre dos variantes del capítulo, alineado por momento. */
export interface ComparacionDef {
  readonly variantes: readonly [izquierda: string, derecha: string];
  readonly rotulos: readonly [string, string];
  readonly rotulosCodigo: readonly [string, string]; // junto a la línea que difiere
  readonly nombre: string; // título del diálogo
  readonly filas: readonly string[]; // nombres del programa cuyos valores se tabulan
  readonly desde: PuntoTraza; // disponible a partir de aquí, en ambas variantes
  readonly retorno: PuntoTraza;
  readonly textoRetorno: string;
}
export interface Variante {
  readonly id: string;
  readonly version: string; // '01'…; estable, escrito a mano, único en su capítulo
  readonly etiqueta: string;
  readonly etiquetaNeutra: string;
  readonly proposito: string;
  readonly consigna: string; // pregunta inicial, generada desde `instrucciones`
  readonly comparacion?: { readonly con: string; readonly texto: string };
  readonly instrucciones: readonly Instruccion[];
  readonly anotaciones: Readonly<Partial<Record<SentenciaId, string>>>;
  readonly datosPrevistos: readonly { readonly nombre: string; readonly texto: string }[];
  readonly prediccion: Prediccion;
  readonly cierre: Cierre;
  readonly transferencia: Transferencia;
  readonly expresion?: Expresion;
  /** Lo que Presentación añade en un paso posterior a la pausa y la narración no puede deducir. */
  readonly demostracion?: { readonly tras: PuntoTraza; readonly texto: string };
}
export interface Ampliacion {
  readonly regla: string;
  readonly errorFrecuente: string;
  readonly ejemplo: string;
}
export interface Capitulo {
  readonly id: string;
  readonly titulo: string;
  readonly tema: string; // agrupa el índice solo si hay más de un tema
  readonly situacion: string; // 1–2 frases, cierta en todas sus variantes
  readonly terminos: readonly Termino[];
  readonly invitacion: string; // solo se usa en el índice
  readonly conceptos: readonly string[];
  readonly objetivo: string;
  readonly variantePredeterminada: string;
  readonly variantes: readonly Variante[];
  readonly ampliacion: Ampliacion;
  readonly ayudaDocente: readonly string[];
  readonly comparaciones?: readonly ComparacionDef[];
}
