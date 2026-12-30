// R16.9 (b): cada palabra que ve el estudiante está aquí o sale del propio caso (nombres y literales del programa).
// Quien añade un texto decide: COMUNES (la entiende quien nunca programó) o TECNICAS (la define un término del caso).
// Se comparan formas exactas en minúsculas, sin recortar plurales ni conjugaciones. Ante la duda, técnica.
export interface Grupo {
  readonly formas: readonly string[];
  /** Cualquiera de estos términos la define, si su nombre o su definición usa una de las formas. */
  readonly terminos: readonly string[];
}

const g = (formas: string, ...terminos: string[]): Grupo => ({ formas: formas.split(' '), terminos });

export const TECNICAS: readonly Grupo[] = [
  g('memoria', 'memoria'),
  g('ejecutar ejecuta ejecutamos ejecutan ejecutará ejecute ejecutarlas ejecución ejecuciones ejecutado ejecutas ejecutó', 'ejecutar'),
  g('salida imprime imprima imprimir imprimirá impresiones print', 'print()'),
  g('lista listas', 'lista'),
  g('elemento elementos', 'lista'),
  g('celda celdas', 'lista', 'tupla', 'arreglo'),
  g('list', 'list'),
  g('índice índices', 'índice', 'lista'),
  g('longitud', 'longitud'),
  g('variable variables', 'variable'),
  g('asigna asignación asignar asignará asignó', '='),
  g('apunta apuntan apuntando', 'variable', '='),
  g('referencia referencias', 'referencia'),
  g('tipo tipos', 'tipo'),
  g('dígito dígitos', 'texto (str)', 'entero (int)', 'cadena (str)', 'int', 'str'),
  g('cadena cadenas carácter caracteres', 'cadena', 'cadena (str)', 'texto (str)', 'str'),
  g('str', 'str', 'texto (str)', 'cadena (str)'),
  g('int', 'int', 'entero (int)'),
  g('float', 'float'),
  g('none nonetype', 'None'),
  g('excepción excepciones lanza lanzan lanzar lanzó', 'excepción'),
  g('indexerror', 'IndexError'),
  g('keyerror', 'KeyError'),
  g('valueerror', 'ValueError'),
  g('función funciones', 'función'),
  g('def define definir definirla definió', 'def'),
  g('parámetro', 'parámetro'),
  g('local locales', 'nombre local'),
  g('llamada llama llamar llamarlas llamarse llamó llamados', 'llamada'),
  g('return devolver devolverá devolvió devuelve devuelto', 'return'),
  g('sum', 'sum()'),
  g('len', 'len()'),
  g('append', 'append'),
  g('copy', 'copy()'),
  g('if', 'if'),
  g('not', 'not'),
  g('for', 'for … in'),
  g('ciclo', 'ciclo'),
  g('vuelta vueltas', 'vuelta'),
  g('recorre recorrerlos recorrido', 'for … in', 'ciclo'),
  g('bloque', 'bloque'),
  g('sangría', 'sangría'),
  g('condición', 'condición'),
  g('diccionario diccionarios', 'diccionario'),
  g('clave claves', 'clave'),
  g('tupla tuplas', 'tupla'),
  g('conversión convertir convertido convertirlo convierte convirtió', 'conversión explícita', 'int()'),
  g('explícita', 'conversión explícita'),
  g('superficial contenedor anidados', 'copia superficial'),
  // DSP-3
  g('import importar importó as módulo numpy pandas', 'import'),
  g('arreglo arreglos matriz ndarray', 'arreglo'),
  g('int64', 'int64'),
  g('axis eje ejes', 'axis'),
  g('serie series', 'serie'),
  g('máscara', 'máscara'),
  g('true false bool', 'True y False'),
  g('dtype object', 'dtype: object'),
  g('objeto objetos', 'copia superficial', 'objeto'),
  g('delimitan', 'comillas'),
  g('expresión', 'expresión'),
  g('alias', 'alias'),
  // Sin término posible: si vuelven a aparecer, se sustituyen por lenguaje común.
  g('sentencia operador opera operan método vincula vínculo'),
];

/** La columna «inglés» del glosario general: es el nombre en otro idioma, no texto que haya que entender. */
export const EN_INGLES = new Set('alias int list str assignment conversion copy exception index integer length output reference shallow string type'.split(' '));

export const COMUNES: ReadonlySet<string> = new Set(
  `
a ab abrir acaba acepta acerca activa actúa adelantan además admite afecta agenda agrega agregado agregar agregó ahora ahí
ajusta ajustan ajustar ajuste al alcanzan algo alguna algunos alguno algún allí alta altura alturas ambas ambos buzón recado anota
anotadas anotado ante anterior antes aparece aparecen aparecerá aparecerán aparecido aparezca aparta apartan
aplica aplicado aplicar aporta aprobados aquí archivo arriba asterisco así atajos aunque ausencia ausente
autoevaluación autoevaluarme autoevaluaste avanzando aviso ayuda añade años aún b bajo bandeja basta bodega busca buscado
buscar búscala c cada caja cajas calcula calculado calcular calculó calificaciones cambia cambiar cambiarla
cambiará cambias cambio cambios cambió camino cantidad capítulo casilla caso casos centímetros cerca cercana cercano
cero cerrar cierto cifras cinco ciudad clase clima color colores comas comenta comienzo comillas como compara
comparaciones comparación comparan comparar compartan comparten compartida compartir completa completo completó
comprobación comprobar comprobarla comprueba comunitario con confunde confundir conjunto conserva conservan
contrario consulta consultada consultado consultan consultar consultarlo consultarlos consultas contada contadores
contando contar contener contenga contenido conteo contiene continuación continúa contrastan coordenadas copia
copiado copiar copiarla copias copió corchetes correcta corregir corresponda corresponde corrige cortas corte
cosa cosas cpython crea crean crear creer creó cuaderno cuadro cualquier cualquiera cuando cuarta cuatro cuenta
cuentan cumpla cumple cumplen cumplir cuotas cupos curso cuál cuáles cuántas cuántos cálculo código cómo cópialo
d da dado dan dar data dato datos de debe decide decidir decimal decimales decir decisiones deja dejan dejaste del
delante demora dentro depende dependen derecha descarta desde después destino detalles detendrá detiene detrás
detuvo diagrama dibujo dice diez dio directa disponible disponibles dispositivo distingue distinguir distinta
distintas distinto divide dividida dividir división doble dobles docente documento donde dos duplica duplican
duraron día días dónde e edad edades ejemplo el elegidas elegir elegiste elige ella ellas ellos empezando
empezar empieza empiezan empiezas en encargo encargos encuentra encuentre encuesta enlace ensaya ensayar entero
enteros entiende entonces entra entrada entran entrar entre entrega entregas entregó equipo error es esa esc
escribe escriben escribiendo escribir escrita escritas escrito escritos escritura ese eso esos espacio espacios
español especial espera esperada esta estación estante este estructuras estudiar está están esté etiquetas
evaluar exacta examina exige exista existe existen existiendo existir explica explicación extremo f falla fallo
falsa falso falta faltan festivos fichas fila filas final flecha flechas forma formar formulario frecuente fue
fuera funciona fundamentos fíjate gira glosario grandes gris grupo grupos guarda guardadas guardados guardó ha
haber habrá hace hacer hacia hará hasta hay haya haz hecha hecho historial hojas horizontal hornear hueco i idea
ignora igual igualdad iguales impide implica imposible impresión impresora in incluir incluye independiente
indica indican inexistente informe inspector instrucción intenta intentar intentarlo interior interrumpe intérprete inventario
invierte ir izquierda juntas junto l la lab laboratorio lado las le lectura lecturas lee leer leerá lees letra
letras leyó leído llaves llega llegada llegan llegando llegar llegará llegarán llegó lleva lluvia lo lograr los
lote lotes luego lugar lugares límite línea líneas marcan mayor mayores media media_dia mediante mediciones
medición medida medidas medidos medir menor menos mesas mi mide miden mientras mil milímetros min minuto minutos
mira mirar misma mismas mismo mismos modificar modo mostrará mostró muestra muestran multiplica multiplicado
multiplicar municipio más mírala n nada naranja navegador necesaria negativo negativos ni ninguna ninguno ningún
nivel no nocturno nombra nombran nombre nombres nombró nota notas nueva nuevo nunca número números o objetivo
observar obtiene obtuvo ocupa oficial ocurre ocurrirá ocurrió omite opciones opción operaciones operación orden ordena
ordenada ordenado original otra otro otros palabra palabras pan panadería panel panes pantalla papelería par
para parada paradas parecida pares parte partes partir paréntesis pasa pasada pasan pasarse pasará paso pasó
pausar pedidas pedido pedidos pedir penúltima penúltimo permite pero persona pide piden piensa pieza piezas
pista plano plántula plántulas por porque portería posiciones posición positivo precios predecir predicción
predice predices pregunta prepara preparados presentación prevea primer primera primero probar problema produce
producto productos programa programas programming promediar promedio propia propio proyectar proyecto prueba
pruebas próxima pudo puede pueden puedes pues punto puntos python página páginas que queda quedan quedaron quedará
quiere qué r rango razón recibe recibir recibirá recibió reduce reemplaza reemplazar reemplazo registra
registrada registrado registro registros registró regla reglas reiniciar relaciona relacionar repeticiones
repetidas repetido repetidos repetir repetirse repetiría repite repitió representa represente reproduce
reproducir resalta reserva resma resmas responde responder respuesta respuestas resulta resultado resultados
resumen reto retraso retrasos retroceder revisa revés ruta rótulo s sabes sala saldo saldos sale salen salido
salta salvo salón science se sea seco secuencia sede seguidos seguir seguirá segunda segundo según selecciona
seleccionar sensor sensores separa separado ser sesión señala si siempre siendo siete significa significado
signo signos sigue sigues siguiente sillas simples simulación simulador sin sino sirve sitio situación sobre sola solo son su
sucede suelto suma suman sumar superan supone sus sí tabla tal taller tamaño también tampoco tardanza tarde
tareas te tecla teclado temperatura temperaturas tendrá tener tenga tercer tercera tercero termina terminado
terminan terminar terminaron terminó texto textos tiene tienen toda todas todavía todo toma tomar tomaron tomó
trabaja trae tras trasplantarlas trasplantarse trasplante tratar través tres tu turno turnos términos un una une
unidades universidad unión uno usa usado usan usar va vacía vacío vacíos vale valen valor valores van variante
vas ve veces veinte veleta velocidad velocidades ver verdad verdadera verdadero verde versión vertical verás ves
vez visita viste visto vivero volver voz vuelve válido válidos x y ya él última último único inicio alguno buzón recado incluidos pasos resta cambian observa practicar
abajo avanza básico carga cincos columna columnas corto creado cuánto desaparece desaparecen energía equipos forman guardará
hechas herramientas indicar junta juntan midieron seis separados sumado todos usarlo vienen ceros entera metros multiplicarlo
multiplicó pasaría repitieron seguidas teniendo total alto ayudas borde comparó conservó dicen esas estaba identifican
indicadas llena menores algunas bien cumplan etiqueta libreta mapa otras personas planta quiénes sumadas numera numeran quedarán relleno selección tenía pasan
`.trim().split(/\s+/),
);
