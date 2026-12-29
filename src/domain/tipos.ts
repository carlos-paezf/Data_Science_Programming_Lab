export type ModoId = 'presentacion' | 'exploracion' | 'evaluacion';
export type ListaId = 'A' | 'B';
export type SentenciaId = `L${number}`; // la línea fuente: L1, L2…
/** Una visita concreta: la forma corta exige que la línea se visite una sola vez. */
export type PuntoTraza = SentenciaId | { readonly linea: SentenciaId; readonly visita: number };
export type TuplaId = `T${number}`;
export type DiccionarioId = 'D';
export type Comparador = '>' | '>=';
export type Escalar =
  | { readonly tipo: 'str'; readonly valor: string }
  | { readonly tipo: 'int'; readonly valor: number }
  | { readonly tipo: 'float'; readonly valor: number } // el tipo manda: 4 se escribe 4.0
  | { readonly tipo: 'NoneType'; readonly valor: null };
export type Valor =
  | Escalar
  | { readonly tipo: 'ref'; readonly lista: ListaId }
  | { readonly tipo: 'tuple'; readonly tupla: TuplaId }
  | { readonly tipo: 'dict'; readonly diccionario: DiccionarioId }
  | { readonly tipo: 'function'; readonly funcion: string; readonly parametros: readonly string[] };
export interface Lista {
  readonly id: ListaId;
  readonly elementos: readonly Escalar[];
}
export interface Tupla {
  readonly id: TuplaId;
  readonly elementos: readonly Escalar[];
}
export interface Diccionario {
  readonly id: DiccionarioId;
  readonly entradas: readonly { readonly clave: string; readonly tupla: TuplaId }[];
}
/** Ámbito local de la llamada en curso. */
export interface Marco {
  readonly funcion: string;
  readonly nombres: readonly Vinculo[];
  readonly devuelto: Escalar | null; // puesto al ejecutar return
}
export interface Vinculo {
  readonly nombre: string;
  readonly valor: Valor;
}
export interface Excepcion {
  readonly clase: 'ValueError' | 'IndexError' | 'KeyError';
  readonly mensaje: string;
  readonly sentencia: SentenciaId;
}
export interface Estado {
  readonly nombres: readonly Vinculo[]; // orden de creación
  readonly listas: readonly Lista[]; // cada lista, una sola vez
  readonly tuplas: readonly Tupla[];
  readonly diccionarios: readonly Diccionario[];
  readonly marco: Marco | null;
  readonly salida: readonly string[]; // una entrada por print, sin comillas de repr
  readonly excepcion: Excepcion | null;
}
export interface Narracion {
  readonly ocurrio: string;
  readonly porque: string;
  readonly cambio: string;
  readonly siguiente: string;
  readonly frase: string; // una sola frase causal de la línea ejecutada
  readonly razon: string | null; // el porqué que `frase` no dice; null si ya lo dice
  readonly memoria: string; // qué cambió o se mantuvo en memoria
  readonly consola: string; // qué cambió o se mantuvo en la salida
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
  | { readonly clase: 'imprimir'; readonly nombre: string; readonly texto: string }
  | { readonly clase: 'crear-diccionario'; readonly nombre: string; readonly diccionario: DiccionarioId }
  | {
      readonly clase: 'leer-clave';
      readonly diccionario: DiccionarioId;
      readonly clave: string;
      readonly tupla: TuplaId | null; // null: la clave no existe
      readonly claves: readonly string[];
    }
  | {
      readonly clase: 'leer-posicion';
      readonly tupla: TuplaId;
      readonly longitud: number;
      readonly indice: number;
      readonly posicion: number | null;
    }
  | {
      readonly clase: 'tomar';
      readonly nombre: string;
      readonly lista: ListaId;
      readonly posicion: number;
      readonly vuelta: number;
      readonly valor: Escalar;
    }
  | { readonly clase: 'agotar'; readonly nombre: string; readonly lista: ListaId; readonly vueltas: number }
  | {
      readonly clase: 'comparar';
      readonly nombre: string;
      readonly valor: Escalar;
      readonly operador: Comparador;
      readonly umbral: number;
      readonly resultado: boolean;
    }
  | { readonly clase: 'comprobar-vacia'; readonly nombre: string; readonly lista: ListaId; readonly resultado: boolean }
  | {
      readonly clase: 'agregar';
      readonly nombre: string;
      readonly lista: ListaId;
      readonly posicion: number;
      readonly valor: Escalar;
    }
  | { readonly clase: 'definir'; readonly funcion: string }
  | { readonly clase: 'llamar'; readonly funcion: string; readonly parametro: string; readonly argumento: string; readonly lista: ListaId }
  | {
      readonly clase: 'devolver';
      readonly funcion: string;
      readonly valor: Escalar;
      readonly media: { readonly suma: number; readonly cantidad: number } | null; // null: return None
    }
  | { readonly clase: 'recibir'; readonly funcion: string; readonly nombre: string; readonly valor: Escalar };
export interface Operacion {
  readonly ordinal: number; // paso de la traza
  readonly sentencia: SentenciaId; // línea fuente visitada
  readonly vuelta: number | null; // vuelta del ciclo; null fuera de él y al agotarse
  readonly didactico: boolean; // CPython no lo emite como línea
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
  /** El programa trazado: de él sale qué señales tiene un ciclo. */
  readonly programa: readonly Instruccion[];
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
  | {
      readonly op: 'asignar-diccionario';
      readonly nombre: string;
      readonly entradas: readonly { readonly clave: string; readonly valores: readonly number[] }[];
    }
  | { readonly op: 'leer-clave'; readonly destino: string; readonly diccionario: string; readonly clave: string }
  | { readonly op: 'leer-posicion'; readonly destino: string; readonly tupla: string; readonly indice: number }
  | { readonly op: 'para'; readonly variable: string; readonly lista: string; readonly cuerpo: readonly Instruccion[] }
  | { readonly op: 'si'; readonly condicion: Condicion; readonly cuerpo: readonly Instruccion[] }
  | { readonly op: 'agregar'; readonly lista: string; readonly elemento: string }
  | { readonly op: 'definir'; readonly funcion: string; readonly parametro: string; readonly cuerpo: readonly Instruccion[] }
  | { readonly op: 'devolver-none' }
  | { readonly op: 'devolver-media'; readonly lista: string }
  | { readonly op: 'llamar'; readonly destino: string; readonly funcion: string; readonly argumento: string }
);
export type Condicion =
  | { readonly clase: 'comparar'; readonly nombre: string; readonly operador: Comparador; readonly umbral: number }
  | { readonly clase: 'vacia'; readonly nombre: string }; // if not nombre
