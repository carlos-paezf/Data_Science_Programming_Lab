"""Ejecuta con CPython los programas de los retos de transferencia.

Lee por stdin una lista JSON de programas (texto) y emite, en el mismo orden,
lo que imprime cada uno y la clase de la excepcion si la hay. Los programas
salen de src/content/: son codigo fijo del propio repositorio.
"""

import contextlib
import io
import json
import sys


def ejecutar(programa):
    salida, excepcion = io.StringIO(), None
    try:
        with contextlib.redirect_stdout(salida):
            exec(compile(programa, "<reto>", "exec"), {})
    except Exception as error:
        excepcion = type(error).__name__
    return {"salida": salida.getvalue().rstrip("\n"), "excepcion": excepcion}


programas = json.loads(sys.stdin.buffer.read().decode("utf-8"))
sys.stdout.buffer.write(json.dumps([ejecutar(p) for p in programas]).encode("utf-8"))
