"""Referencia independiente de DSP-3: programas con NumPy y pandas reales.

Ejecuta cada programa fijo con CPython, linea a linea, y registra el estado que deja cada una.
La procedencia no se declara: se mide. Antes de cada asignacion se repite la misma expresion con
celdas marcadas (o alteradas de una en una) y se mira a que celdas del resultado llegan.
No importa el motor, no lee la matriz y no contiene resultados esperados.
Sin argumentos ejecuta los programas de aqui; con --lote, los que genera verificar.mjs.
"""

import ast
import contextlib
import io
import json
import platform
import sys

try:
    import numpy as np
    import pandas as pd
except ImportError as error:
    sys.stderr.write(
        f"Falta NumPy o pandas en {sys.executable}: {error}\n"
        "Las versiones estan en tools/reference/requisitos.txt. Sin ellas DSP-3 no se verifica.\n"
    )
    sys.exit(3)


def vector(tercera, factor):
    return (
        "import numpy as np",
        "longitudes = [2, 4, 6]",
        f"datos = {tercera}",
        f"resultado = datos * {factor}",
        "print(resultado)",
    )


def ejes(argumento):
    return (
        "import numpy as np",
        "energia = np.array([[1, 3, 7], [2, 4, 8]])",
        f"suma = energia.sum({argumento})",
        "print(suma)",
    )


def seleccion(condicion):
    return (
        "import pandas as pd",
        'letras = ["A", "B", "C"]',
        "puntos = [78, 80, 94]",
        'becas = pd.DataFrame({"beca": letras, "puntaje": puntos})',
        f'mascara = becas["puntaje"] {condicion}',
        'elegidas = becas.loc[mascara, "beca"]',
        "print(elegidas)",
    )


PROGRAMAS = (
    ("vector", "lista-doble", vector("longitudes", 2)),
    ("vector", "arreglo-doble", vector("np.array(longitudes)", 2)),
    ("vector", "arreglo-cero", vector("np.array(longitudes)", 0)),
    ("ejes", "eje-0", ejes("axis=0")),
    ("ejes", "eje-1", ejes("axis=1")),
    ("ejes", "sin-eje", ejes("")),
    ("seleccion", "desde-80", seleccion(">= 80")),
    ("seleccion", "sobre-80", seleccion("> 80")),
    ("seleccion", "desde-95", seleccion(">= 95")),
)

MODULO = type(sys)
LETRA = {"ndarray": "N", "DataFrame": "F", "Series": "S"}


class Etiquetas:
    """Rotulos por identidad (`is`) y orden de creacion."""

    def __init__(self):
        self.creados = {}

    def de(self, objeto):
        tipo = type(objeto).__name__
        lista = self.creados.setdefault(tipo, [])
        posicion = next((p for p, otro in enumerate(lista) if otro is objeto), None)
        if posicion is None:
            posicion = len(lista)
            lista.append(objeto)
        return chr(ord("A") + posicion) if tipo == "list" else f"{LETRA[tipo]}{posicion + 1}"


def columna(serie):
    return {"nombre": serie.name, "dtype": str(serie.dtype), "valores": serie.tolist()}


def describir(objeto, rotulo):
    base = {"id": rotulo, "clase": type(objeto).__name__}
    if isinstance(objeto, np.ndarray):
        return {
            **base, "dtype": str(objeto.dtype), "forma": list(objeto.shape), "celdas": objeto.ravel().tolist(),
            "repr": repr(objeto), "str": str(objeto),
        }
    indice = {"indice": objeto.index.tolist(), "dtypeIndice": str(objeto.index.dtype)}
    if isinstance(objeto, pd.DataFrame):
        return {**base, **indice, "columnas": [columna(objeto[c]) for c in objeto.columns]}
    return {**base, **indice, **columna(objeto), "repr": repr(objeto), "str": str(objeto)}


def fotografiar(espacio, salida, etiquetas):
    nombres, listas, datos = [], {}, []
    for nombre, valor in espacio.items():
        if nombre == "__builtins__":
            continue
        ficha = {"nombre": nombre, "tipo": type(valor).__name__}
        if type(valor) is list:
            ficha["lista"] = etiquetas.de(valor)
            listas[ficha["lista"]] = [{"tipo": type(e).__name__, "valor": e} for e in valor]
        elif type(valor).__name__ in LETRA:
            ficha["dato"] = etiquetas.de(valor)
            datos.append(describir(valor, ficha["dato"]))
        elif isinstance(valor, MODULO):
            ficha["valor"] = valor.__name__
        elif isinstance(valor, np.generic):
            ficha.update(valor=valor.item(), forma=list(valor.shape), repr=repr(valor))
        else:
            raise TypeError(f"valor no previsto: {type(valor).__name__}")
        nombres.append(ficha)
    return {"nombres": nombres, "listas": listas, "datos": datos, "salida": list(salida), "excepcion": None}


# ---------- Procedencia ----------
class Marcado:
    """Un valor que recuerda de que celdas sale."""

    def __init__(self, valor, origenes):
        self.valor, self.origenes = valor, tuple(origenes)

    def __mul__(self, factor):
        return Marcado(self.valor * factor, self.origenes)

    def __add__(self, otro):
        return Marcado(self.valor + otro.valor, self.origenes + otro.origenes)


def marcar(objeto, rotulo):
    if type(objeto) is list:
        return [Marcado(v, [f"{rotulo}[{i}]"]) for i, v in enumerate(objeto)]
    if isinstance(objeto, np.ndarray):
        copia = np.empty(objeto.shape, dtype=object)
        for p in np.ndindex(objeto.shape):
            copia[p] = Marcado(int(objeto[p]), [f"{rotulo}[{','.join(map(str, p))}]"])
        return copia
    if isinstance(objeto, pd.DataFrame):
        return pd.DataFrame(
            {n: [Marcado(v, [f"{rotulo}[{f},{c}]"]) for f, v in enumerate(objeto[n])] for c, n in enumerate(objeto.columns)},
            index=objeto.index,
        )
    return objeto


def procedencia(codigo, espacio, etiquetas):
    """Origenes de cada celda que calcula `destino = expresion`."""
    nodo = ast.parse(codigo).body[0]
    if not isinstance(nodo, ast.Assign) or isinstance(nodo.value, ast.Name):
        return {}
    expresion = compile(ast.Expression(nodo.value), "<expresion>", "eval")
    usados = {n.id for n in ast.walk(nodo.value) if isinstance(n, ast.Name)}
    operandos = {n: v for n, v in espacio.items() if n in usados and (type(v) is list or type(v).__name__ in LETRA)}
    if not operandos:
        return {}
    rotulos = {n: etiquetas.de(v) for n, v in operandos.items()}
    real = eval(expresion, dict(espacio))
    tipo = type(real).__name__
    propio = {"list": "B", "int64": "total"}.get(tipo) or f"{LETRA[tipo]}{len(etiquetas.creados.get(tipo, [])) + 1}"

    if isinstance(real, pd.Series) and real.dtype == bool:
        # Un bool no se puede marcar: se lleva cada celda a los dos extremos y se mira que respuestas cambian.
        origenes = {f"{propio}[{k}]": [] for k in range(len(real))}
        (nombre, tabla), = operandos.items()
        for c, titulo in enumerate(tabla.columns):
            if tabla[titulo].dtype != np.int64:
                continue
            for f in range(len(tabla)):
                resultados = []
                for extremo in (-(10**6), 10**6):
                    copia = tabla.copy()
                    copia.iloc[f, c] = extremo
                    resultados.append(eval(expresion, {**espacio, nombre: copia}))
                for k in np.flatnonzero(resultados[0].to_numpy() != resultados[1].to_numpy()):
                    origenes[f"{propio}[{k}]"].append(f"{rotulos[nombre]}[{f},{c}]")
        return origenes

    marcados = {**espacio, **{n: marcar(v, rotulos[n]) for n, v in operandos.items()}}
    obtenido = eval(expresion, marcados)
    if isinstance(obtenido, Marcado):
        return {propio: list(obtenido.origenes)}
    if isinstance(obtenido, np.ndarray):
        return {f"{propio}[{','.join(map(str, p))}]": list(obtenido[p].origenes) for p in np.ndindex(obtenido.shape)}
    if isinstance(obtenido, pd.DataFrame):
        filas, columnas = obtenido.shape
        return {f"{propio}[{f},{c}]": list(obtenido.iloc[f, c].origenes) for f in range(filas) for c in range(columnas)}
    celdas = list(obtenido)
    origenes = [list(m.origenes) for m in celdas]
    # La mascara decide que filas quedan: al apagar una sola celda desaparece el valor que dependia de ella.
    for nombre, valor in operandos.items():
        if isinstance(valor, pd.Series):
            for n in range(len(valor)):
                apagada = valor.copy()
                apagada.iloc[n] = False
                quedan = {m.origenes for m in eval(expresion, {**marcados, nombre: apagada})}
                for m, suyos in zip(celdas, origenes):
                    if m.origenes not in quedan:
                        suyos.append(f"{rotulos[nombre]}[{n}]")
    return {f"{propio}[{k}]": suyos for k, suyos in enumerate(origenes)}


# ---------- Ejecucion ----------
def ejecutar(codigo, detallar=True):
    espacio, salida, etiquetas, pasos, lineas = {}, [], Etiquetas(), [], []
    for numero, linea in enumerate(codigo, 1):
        origenes = procedencia(linea, espacio, etiquetas) if detallar else None
        consola = io.StringIO()
        with contextlib.redirect_stdout(consola):
            exec(compile(linea, "<datos>", "exec"), espacio)
        if consola.getvalue():
            salida.append(consola.getvalue().removesuffix("\n"))  # una entrada por print, aunque ocupe varios renglones
        lineas.append(numero)
        if detallar:
            pasos.append({"linea": numero, **fotografiar(espacio, salida, etiquetas), "procedencia": origenes})
    return {"lineas": lineas, "salida": salida, "pasos": pasos}


def lote():
    informes = []
    for codigo in json.loads(sys.stdin.buffer.read().decode("utf-8")):
        try:
            r = ejecutar(codigo, detallar=False)
            informes.append({"lineas": r["lineas"], "salida": r["salida"], "excepcion": None})
        except Exception as error:
            informes.append({"error": f"{type(error).__name__}: {error}"})
    sys.stdout.buffer.write(json.dumps(informes).encode("utf-8"))


def main():
    if "--lote" in sys.argv:
        lote()
        return
    variantes = []
    for capitulo, variante, codigo in PROGRAMAS:
        r = ejecutar(codigo)
        variantes.append({"capitulo": capitulo, "variante": variante, "codigo": list(codigo), "pasos": r["pasos"], "salida": r["salida"]})
    informe = {
        "python": {
            "version": platform.python_version(),
            "implementacion": platform.python_implementation(),
            "numpy": np.__version__,
            "pandas": pd.__version__,
        },
        "variantes": variantes,
    }
    sys.stdout.buffer.write((json.dumps(informe, ensure_ascii=False, indent=1) + "\n").encode("utf-8"))


if __name__ == "__main__":
    main()
