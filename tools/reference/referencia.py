"""Referencia independiente de DSP-1.

Ejecuta, sentencia a sentencia y con CPython real, los once programas didacticos
escritos en este archivo (apartado 4 del encargo) y emite JSON UTF-8 por stdout.
No importa el motor, no lee la matriz y no contiene resultados esperados.
Solo usa la biblioteca estandar. Solo ejecuta el codigo fijo definido aqui.
"""

import contextlib
import copy
import io
import json
import platform
import sys

TIPOS = ('unidades = "7"', "resultado = unidades * 3", "print(resultado)")
INDICES = ('paradas = ["Tunja", "Paipa", "Duitama"]', "i = -1", "destino = paradas[i]", "print(destino)")
REFERENCIAS = ("cupos = [2, 1, 3]", "prueba = cupos", "prueba[1] = 0", "print(cupos)")


def variar(base, **cambios):
    """Devuelve el programa base con las lineas indicadas (L1, L2...) sustituidas."""
    lineas = list(base)
    for etiqueta, texto in cambios.items():
        lineas[int(etiqueta[1:]) - 1] = texto
    return tuple(lineas)


PROGRAMAS = (
    ("tipos", "texto", TIPOS),
    ("tipos", "entero", variar(TIPOS, L2="resultado = int(unidades) * 3")),
    ("tipos", "invalido", variar(TIPOS, L1='unidades = "7x"', L2="resultado = int(unidades) * 3")),
    ("indices", "ultimo", INDICES),
    ("indices", "primero", variar(INDICES, L2="i = 0")),
    ("indices", "fuera", variar(INDICES, L2="i = 3")),
    ("indices", "vacia", variar(INDICES, L1="paradas = []")),
    ("referencias", "alias", REFERENCIAS),
    ("referencias", "copia", variar(REFERENCIAS, L2="prueba = cupos.copy()")),
    ("referencias", "alias-fuera", variar(REFERENCIAS, L3="prueba[3] = 0")),
    ("referencias", "copia-fuera", variar(REFERENCIAS, L2="prueba = cupos.copy()", L3="prueba[3] = 0")),
)


def nombres_de(espacio):
    # exec inserta __builtins__ en el espacio; no es un nombre del programa.
    return [(n, v) for n, v in espacio.items() if n != "__builtins__"]


def etiqueta_de(objeto, creadas):
    """Rotulo de una lista segun su identidad (`is`) y su orden de creacion."""
    for posicion, otra in enumerate(creadas):
        if otra is objeto:
            return chr(ord("A") + posicion)
    creadas.append(objeto)
    return chr(ord("A") + len(creadas) - 1)


def describir(espacio, creadas):
    nombres, grupos, listas = [], {}, {}
    for nombre, valor in nombres_de(espacio):
        ficha = {"nombre": nombre, "tipo": type(valor).__name__}
        if type(valor) is list:
            rotulo = etiqueta_de(valor, creadas)
            ficha["lista"] = rotulo
            ficha["valor"] = list(valor)
            grupos.setdefault(rotulo, []).append(nombre)
            listas[rotulo] = {
                "elementos": [{"tipo": type(e).__name__, "valor": e} for e in valor]
            }
        else:
            ficha["valor"] = valor
        nombres.append(ficha)
    return {"nombres": nombres, "grupos": grupos, "listas": listas}


def foto(espacio):
    """Copia de nombres, identidades y contenidos para detectar cambios."""
    pares = nombres_de(espacio)
    return (
        [(n, id(v)) for n, v in pares],
        copy.deepcopy([(n, type(v).__name__, v) for n, v in pares]),
    )


def ejecutar(capitulo, variante, codigo):
    espacio, creadas, pasos, salida = {}, [], [], io.StringIO()
    excepcion = None
    for numero, linea in enumerate(codigo, start=1):
        antes, salida_antes = foto(espacio), salida.getvalue()
        intacto = None
        try:
            with contextlib.redirect_stdout(salida):
                exec(compile(linea, f"<{capitulo}/{variante} L{numero}>", "exec"), espacio)
        except (ValueError, IndexError) as error:
            excepcion = {"clase": type(error).__name__, "linea": numero, "mensaje": str(error)}
            intacto = foto(espacio) == antes and salida.getvalue() == salida_antes
        paso = {"linea": numero}
        paso.update(describir(espacio, creadas))
        paso["salida"] = salida.getvalue().splitlines()
        paso["excepcion"] = excepcion
        paso["estadoIntacto"] = intacto
        pasos.append(paso)
        if excepcion:
            break
    return {
        "capitulo": capitulo,
        "variante": variante,
        "codigo": list(codigo),
        "pasos": pasos,
        "salida": salida.getvalue().splitlines(),
        "excepcion": excepcion,
    }


def intentar(accion):
    try:
        return {"valido": True, "valor": accion(), "excepcion": None}
    except IndexError as error:
        return {"valido": False, "valor": None,
                "excepcion": {"clase": type(error).__name__, "mensaje": str(error)}}


def limites():
    casos = []
    for lista, indices in ((["Tunja", "Paipa", "Duitama"], (-4, -3, -1, 0, 2, 3)), ([], (-1, 0))):
        for indice in indices:
            lectura = intentar(lambda: lista[indice])
            posicion = None
            if lectura["valido"]:
                # La posicion la decide CPython: se busca por identidad el elemento devuelto.
                posicion = next(p for p, e in enumerate(lista) if e is lista[indice])

            destino = list(lista)

            def escribir():
                destino[indice] = "x"

            escritura = intentar(escribir)
            casos.append({
                "longitud": len(lista),
                "indice": indice,
                "posicion": posicion,
                "lectura": lectura,
                "escritura": {
                    "valido": escritura["valido"],
                    "excepcion": escritura["excepcion"],
                    "posicion": destino.index("x") if escritura["valido"] else None,
                    "intacta": destino == lista if not escritura["valido"] else None,
                },
            })
    return casos


def main():
    informe = {
        "python": {
            "version": platform.python_version(),
            "implementacion": platform.python_implementation(),
        },
        "variantes": [ejecutar(*programa) for programa in PROGRAMAS],
        "limites": limites(),
    }
    texto = json.dumps(informe, ensure_ascii=False, indent=1)
    sys.stdout.buffer.write((texto + "\n").encode("utf-8"))


if __name__ == "__main__":
    main()
