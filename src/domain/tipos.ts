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
  | { readonly tipo: 'function'; readonly funcion: string; readonly parametros: readonly string[] }
  | { readonly tipo: 'module'; readonly modulo: Modulo }
  | { readonly tipo: 'int64'; readonly valor: number } // el total de un arreglo: np.int64, no int
  | { readonly tipo: 'ndarray' | 'DataFrame' | 'Series'; readonly dato: DatoId };
export type Modulo = 'numpy' | 'pandas';
export type DatoId = `N${number}` | `F${number}` | `S${number}`; // arreglo, tabla y serie, en orden de creación
export type Dtype = 'int64' | 'bool' | 'object';
/** `celdas` va por filas, como las guarda NumPy. */
export interface Arreglo {
  readonly id: DatoId;
  readonly clase: 'ndarray';
  readonly dtype: 'int64';
  readonly forma: readonly number[];
  readonly celdas: readonly number[];
}
export interface Columna {
  readonly nombre: string;
  readonly dtype: Dtype;
  readonly valores: readonly (string | number | boolean)[];
}
export interface Tabla {
  readonly id: DatoId;
  readonly clase: 'DataFrame';
  readonly indice: readonly number[];
  readonly columnas: readonly Columna[];
}
/** Una columna con su índice. Conserva las etiquetas de la tabla de la que sale. */
export interface Serie extends Columna {
  readonly id: DatoId;
  readonly clase: 'Series';
  readonly indice: readonly number[];
}
export type Dato = Arreglo | Tabla | Serie;
/** Un valor dentro de un objeto. `posicion` se cuenta desde 0: [i], [fila, columna], o [] si es un escalar. */
export interface Celda {
  readonly objeto: ListaId | DatoId | null; // null: el escalar que recibe el nombre
  readonly posicion: readonly number[];
}
/** De qué celdas sale cada valor de un resultado. De aquí salen el diagrama y la explicación. */
export interface Procedencia {
  readonly destino: Celda;
  readonly origenes: readonly Celda[];
}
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
  readonly datos: readonly Dato[]; // arreglos, tablas y series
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
  | { readonly clase: 'recibir'; readonly funcion: string; readonly nombre: string; readonly valor: Escalar }
  | DetalleDatos;
/** Operaciones de NumPy y pandas, y la repetición de una lista. */
export type DetalleDatos =
  | { readonly clase: 'importar'; readonly modulo: Modulo; readonly nombre: string }
  | {
      readonly clase: 'crear-arreglo';
      readonly nombre: string;
      readonly dato: DatoId;
      readonly lista: ListaId | null; // null: escrito como literal
      readonly procedencia: readonly Procedencia[];
    }
  | {
      readonly clase: 'crear-tabla';
      readonly nombre: string;
      readonly dato: DatoId;
      readonly procedencia: readonly Procedencia[]; // cada celda, del elemento de su lista
    }
  | {
      readonly clase: 'repetir-lista';
      readonly de: ListaId;
      readonly a: ListaId;
      readonly veces: number;
      readonly procedencia: readonly Procedencia[];
    }
  | {
      readonly clase: 'multiplicar-celdas';
      readonly de: DatoId;
      readonly a: DatoId;
      readonly factor: number;
      readonly procedencia: readonly Procedencia[];
    }
  | {
      readonly clase: 'reducir';
      readonly de: DatoId;
      readonly a: DatoId | null; // null: el resultado es un número suelto
      readonly eje: Eje | null;
      readonly formaDe: readonly number[];
      readonly formaA: readonly number[];
      readonly valores: readonly number[];
      readonly procedencia: readonly Procedencia[]; // cada una es un grupo de celdas que se suman
    }
  | {
      readonly clase: 'enmascarar';
      readonly de: DatoId;
      readonly a: DatoId;
      readonly columna: string;
      readonly operador: Comparador;
      readonly umbral: number;
      readonly procedencia: readonly Procedencia[];
    }
  | {
      readonly clase: 'filtrar';
      readonly de: DatoId;
      readonly mascara: DatoId;
      readonly a: DatoId;
      readonly columna: string;
      readonly conservadas: readonly number[]; // etiquetas del índice, no posiciones
      readonly descartadas: readonly number[];
      readonly procedencia: readonly Procedencia[]; // cada valor: su celda y la de la máscara
    };
export type Eje = 0 | 1;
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
  | { readonly op: 'importar'; readonly modulo: Modulo }
  | { readonly op: 'crear-arreglo'; readonly destino: string; readonly lista: string }
  | { readonly op: 'crear-matriz'; readonly nombre: string; readonly filas: readonly (readonly number[])[] }
  | {
      readonly op: 'crear-tabla';
      readonly nombre: string;
      readonly columnas: readonly { readonly nombre: string; readonly lista: string }[]; // {"nombre": lista}
    }
  /** Lo que hace `*` lo decide el valor: una lista se repite y un arreglo se multiplica celda a celda. */
  | { readonly op: 'multiplicar'; readonly destino: string; readonly origen: string; readonly factor: number }
  | { readonly op: 'sumar'; readonly destino: string; readonly arreglo: string; readonly eje: Eje | null }
  | {
      readonly op: 'comparar-columna';
      readonly destino: string;
      readonly tabla: string;
      readonly columna: string;
      readonly operador: Comparador;
      readonly umbral: number;
    }
  | { readonly op: 'filtrar'; readonly destino: string; readonly tabla: string; readonly mascara: string; readonly columna: string }
);
export type Condicion =
  | { readonly clase: 'comparar'; readonly nombre: string; readonly operador: Comparador; readonly umbral: number }
  | { readonly clase: 'vacia'; readonly nombre: string }; // if not nombre
