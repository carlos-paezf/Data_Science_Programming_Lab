"""Referencia independiente de DSP-2 (diccionario y tuplas, ciclo, funcion).

Compila cada programa fijo COMPLETO con CPython real, lo ejecuta una sola vez con
sys.settrace y registra una visita por cada evento 'line', con el estado que queda
DESPUES de ejecutarla (el del siguiente evento line, call, return o exception).
Emite JSON UTF-8 por stdout.
No importa el motor, no lee la matriz y no contiene resultados esperados.
Solo usa la biblioteca estandar. Sin argumentos ejecuta el codigo fijo definido aqui;
con --lote, el que genera verificar.mjs.
"""

import ast
import contextlib
import io
import json
import platform
import sys

ARCHIVO = "<bloques>"


def coordenadas(sede, posicion):
    return (
        'sedes = {"N": (4, 7), "S": (2, 9)}',
        f'punto = sedes["{sede}"]',
        f"valor = punto[{posicion}]",
        "print(valor)",
    )


def demoras(retrasos, operador, umbral=10):
    return (
        f"retrasos = {retrasos!r}",
        "aceptados = []",
        "for minutos in retrasos:",
        f"    if minutos {operador} {umbral}:",
        "        aceptados.append(minutos)",
        "print(aceptados)",
    )


def promedio(notas):
    return (
        "def promedio(datos):",
        "    if not datos:",
        "        return None",
        "    return sum(datos) / len(datos)",
        f"notas = {notas!r}",
        "media = promedio(notas)",
        "print(media)",
    )


PROGRAMAS = (
    ("coordenadas", "sur-vertical", coordenadas("S", 1)),
    ("coordenadas", "norte-vertical", coordenadas("N", 1)),
    ("coordenadas", "sur-horizontal", coordenadas("S", 0)),
    ("coordenadas", "sede-ausente", coordenadas("E", 1)),
    ("coordenadas", "posicion-ausente", coordenadas("S", 2)),
    ("demoras", "mayor", demoras([12, 8, 10, 15], ">")),
    ("demoras", "mayor-igual", demoras([12, 8, 10, 15], ">=")),
    ("demoras", "sin-datos", demoras([], ">")),
    ("promedio", "varias", promedio([3, 4, 5])),
    ("promedio", "ninguna", promedio([])),
    ("promedio", "un-cero", promedio([0])),
)


class Etiquetas:
    """Rotulos por identidad (`is`) y orden de creacion."""

    def __init__(self):
        self.creados = {"list": [], "tuple": [], "dict": []}

    def de(self, objeto):
        tipo = type(objeto).__name__
        lista = self.creados[tipo]
        posicion = next((p for p, otro in enumerate(lista) if otro is objeto), None)
        if posicion is None:
            posicion = len(lista)
            lista.append(objeto)
        if tipo == "list":
            return chr(ord("A") + posicion)
        if tipo == "tuple":
            return f"T{posicion + 1}"
        return "D" if posicion == 0 else f"D{posicion + 1}"


def escalar(valor):
    return {"tipo": type(valor).__name__, "valor": valor}


def fotografiar(globales, local, salida, etiquetas):
    """Describe el estado vivo. Solo produce datos nuevos: no conserva referencias."""
    listas, tuplas, diccionarios = {}, {}, {}

    def ficha(nombre, valor):
        base = {"nombre": nombre, "tipo": type(valor).__name__}
        if type(valor) is list:
            base["lista"] = etiquetas.de(valor)
            listas[base["lista"]] = [escalar(e) for e in valor]
        elif type(valor) is tuple:
            base["tupla"] = etiquetas.de(valor)
            tuplas[base["tupla"]] = [escalar(e) for e in valor]
        elif type(valor) is dict:
            base["diccionario"] = etiquetas.de(valor)
            entradas = []
            for clave, contenido in valor.items():
                rotulo = etiquetas.de(contenido)
                tuplas[rotulo] = [escalar(e) for e in contenido]
                entradas.append({"clave": clave, "tupla": rotulo})
            diccionarios[base["diccionario"]] = entradas
        elif callable(valor):
            codigo = valor.__code__
            base["funcion"] = valor.__name__
            base["parametros"] = list(codigo.co_varnames[: codigo.co_argcount])
        else:
            base["valor"] = valor
        return base

    nombres = [ficha(n, v) for n, v in globales.items() if n != "__builtins__"]
    marco = None
    if local is not None:
        marco = {
            "funcion": local["funcion"],
            "nombres": [ficha(n, v) for n, v in local["espacio"].items()],
            "devuelto": local["devuelto"],
        }
    return {
        "nombres": nombres,
        "listas": {k: listas[k] for k in sorted(listas)},
        "tuplas": {k: tuplas[k] for k in sorted(tuplas)},
        "diccionarios": diccionarios,
        "local": marco,
        "salida": salida.getvalue().splitlines(),
    }


def ejecutar(codigo, observar=None):
    """Ejecuta el programa completo y devuelve visitas, estado al volver y espacio global."""
    texto = "\n".join(codigo) + "\n"
    programa = compile(texto, ARCHIVO, "exec")
    ciclos = [(n.lineno, n.body[0].lineno, n.end_lineno) for n in ast.walk(ast.parse(texto)) if isinstance(n, ast.For)]
    espacio, salida, etiquetas = {}, io.StringIO(), Etiquetas()
    visitas, fallos_traza = [], []
    contexto = {"abierta": None, "antes": None, "volviendo": False, "al_volver": None}

    def marco_de(frame, devuelto=None):
        if frame.f_code.co_name == "<module>":
            return None
        return {"funcion": frame.f_code.co_name, "espacio": dict(frame.f_locals), "devuelto": devuelto}

    def cerrar(estado, excepcion=None):
        visita = contexto["abierta"]
        if visita is None:
            return
        intacto = None
        if excepcion:
            intacto = estado == contexto["antes"]
        visita.update(estado)
        visita["excepcion"] = excepcion
        visita["estadoIntacto"] = intacto
        contexto["abierta"] = None

    def registrar(frame, evento, argumento):
        if observar:
            observar(frame, evento)
        if evento == "line":
            estado = fotografiar(espacio, marco_de(frame), salida, etiquetas)
            cerrar(estado)
            if contexto["volviendo"] and frame.f_code.co_name == "<module>":
                contexto["al_volver"] = {"siguiente": frame.f_lineno, **estado}
                contexto["volviendo"] = False
            contexto["abierta"] = {"linea": frame.f_lineno}
            contexto["antes"] = estado
            visitas.append(contexto["abierta"])
        elif evento == "call":
            cerrar(fotografiar(espacio, marco_de(frame), salida, etiquetas))
        elif evento == "exception":
            clase, error, _ = argumento
            if contexto["abierta"] is not None:
                cerrar(
                    fotografiar(espacio, marco_de(frame), salida, etiquetas),
                    {"clase": clase.__name__, "mensaje": str(error), "linea": frame.f_lineno},
                )
        elif evento == "return":
            devuelto = None
            if frame.f_code.co_name != "<module>":
                devuelto = escalar(argumento)
                contexto["volviendo"] = True
            cerrar(fotografiar(espacio, marco_de(frame, devuelto), salida, etiquetas))

    def rastrear(frame, evento, argumento):
        if frame.f_code.co_filename != ARCHIVO:
            return None
        try:
            registrar(frame, evento, argumento)
        except BaseException as error:  # settrace se desactiva en silencio: se conserva y se relanza
            fallos_traza.append(error)
            raise
        return rastrear

    excepcion = None
    anterior = sys.gettrace()
    with contextlib.redirect_stdout(salida):
        sys.settrace(rastrear)
        try:
            exec(programa, espacio)
        except (KeyError, IndexError, ValueError) as error:
            excepcion = {
                "clase": type(error).__name__,
                "mensaje": str(error),
                "linea": visitas[-1]["linea"],
            }
        finally:
            sys.settrace(anterior)
    if fallos_traza:
        raise fallos_traza[0]

    # Vuelta: cuenta las entradas al cuerpo; la visita del `for` que lo agota queda en null.
    for visita in visitas:
        visita["vuelta"] = None
    for cabecera, primera, ultima in ciclos:
        vuelta = 0
        for i, visita in enumerate(visitas):
            siguiente = visitas[i + 1]["linea"] if i + 1 < len(visitas) else None
            if visita["linea"] == cabecera:
                if siguiente == primera:
                    vuelta += 1
                    visita["vuelta"] = vuelta
            elif primera <= visita["linea"] <= ultima:
                visita["vuelta"] = vuelta

    return {
        "visitas": visitas,
        "alVolver": contexto["al_volver"],
        "salida": salida.getvalue().splitlines(),
        "excepcion": excepcion,
        "espacio": espacio,
    }


def informe_de(capitulo, variante, codigo):
    r = ejecutar(codigo)
    return {
        "capitulo": capitulo,
        "variante": variante,
        "codigo": list(codigo),
        "pasos": r["visitas"],
        "alVolver": r["alVolver"],
        "salida": r["salida"],
        "excepcion": r["excepcion"],
    }


def limite_decisiones(retrasos, operador, umbral):
    codigo = demoras(retrasos, operador, umbral)
    r = ejecutar(codigo)
    lineas = [v["linea"] for v in r["visitas"]]
    decisiones = []
    for i, visita in enumerate(r["visitas"]):
        if visita["linea"] == 4:
            minutos = next(n["valor"] for n in visita["nombres"] if n["nombre"] == "minutos")
            decisiones.append({"vuelta": visita["vuelta"], "valor": minutos, "agregado": lineas[i + 1] == 5})
    return {
        "entrada": retrasos,
        "operador": operador,
        "umbral": umbral,
        "decisiones": decisiones,
        "aceptados": r["espacio"]["aceptados"],
    }


def limite_identidad_append():
    ids = []

    def observar(frame, evento):
        if evento == "line" and "aceptados" in frame.f_globals:
            ids.append(id(frame.f_globals["aceptados"]))

    r = ejecutar(demoras([12, 8, 10, 15], ">"), observar)
    return {"observaciones": len(ids), "mismaLista": len(set(ids)) == 1, "elementos": len(r["espacio"]["aceptados"])}


def limite_punto():
    espacio = ejecutar(coordenadas("S", 1))["espacio"]
    return {
        "puntoEsLaTupla": espacio["punto"] is espacio["sedes"]["S"],
        "puntoEsOtraTupla": espacio["punto"] is espacio["sedes"]["N"],
    }


def limite_funcion(notas):
    observado = {"datosEsNotas": None, "datosEnGlobal": False}

    def observar(frame, evento):
        if "datos" in frame.f_globals:
            observado["datosEnGlobal"] = True
        if evento == "call" and frame.f_code.co_name == "promedio":
            observado["datosEsNotas"] = frame.f_locals["datos"] is frame.f_globals["notas"]

    r = ejecutar(promedio(notas), observar)
    media = r["espacio"]["media"]
    return {
        "entrada": notas,
        "tipo": type(media).__name__,
        "repr": repr(media),
        "salida": r["salida"],
        "datosEnGlobalAlFinal": "datos" in r["espacio"],
        **observado,
    }


def limites():
    return {
        "decisiones": [
            limite_decisiones([10, 10, 11], ">", 10),
            limite_decisiones([10, 10, 11], ">=", 10),
            limite_decisiones([7, 8, 7, 9], ">", 7),
        ],
        "append": limite_identidad_append(),
        "punto": limite_punto(),
        "funcion": [limite_funcion(n) for n in ([3, 4], [3, 4, 5], [0], [])],
    }


def lote():
    """Modo por lotes (--lote): ejecuta los programas que llegan por stdin y resume cada ejecucion.

    Los escribe verificar.mjs a partir de las formas admitidas. Un fallo imprevisto se informa
    en su programa, sin detener el lote.
    """
    informes = []
    for codigo in json.loads(sys.stdin.buffer.read().decode("utf-8")):
        try:
            r = ejecutar(codigo)
            informes.append({
                "lineas": [v["linea"] for v in r["visitas"]],
                "salida": r["salida"],
                "excepcion": r["excepcion"],
            })
        except BaseException as error:
            informes.append({"error": f"{type(error).__name__}: {error}"})
    sys.stdout.buffer.write(json.dumps(informes).encode("utf-8"))


def main():
    if "--lote" in sys.argv:
        lote()
        return
    informe = {
        "python": {
            "version": platform.python_version(),
            "implementacion": platform.python_implementation(),
        },
        "variantes": [informe_de(*programa) for programa in PROGRAMAS],
        "limites": limites(),
    }
    texto = json.dumps(informe, ensure_ascii=False, indent=1)
    sys.stdout.buffer.write((texto + "\n").encode("utf-8"))


if __name__ == "__main__":
    main()
