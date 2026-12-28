// R16.9 (b): los textos escritos a mano dentro de src/ui se leen del propio código, para no depender de copias.
import { readdirSync, readFileSync } from 'node:fs';
import { parseAst } from 'vite';

/** Atributos que no se ven ni se leen en voz alta. */
const ATRIBUTO_TECNICO = /^(className|type|id|role|href|key|htmlFor|name|nombre|rel|target|lang|d|viewBox|fill|stroke\w*|tabIndex|autoComplete|xmlns|method|data-(?!hueco).*|aria-(?!label$|valuetext$|roledescription$).*)$/;
/** Llamadas cuyos textos son selectores, clases o nombres de sucesos. */
const LLAMADA_TECNICA = /^(querySelector(All)?|closest|matches|matchMedia|addEventListener|removeEventListener|setProperty|getPropertyValue|removeProperty|getElementById|setAttribute|getAttribute|hasAttribute|removeAttribute|add|remove|toggle|contains|startsWith|endsWith|split|test|has|RegExp)$/;

type Nodo = { type: string; [campo: string]: unknown };

function literalesDe(codigo: string, jsx: boolean): string[] {
  const hallados: string[] = [];
  const ver = (n: unknown): void => {
    if (Array.isArray(n)) return n.forEach(ver);
    if (!n || typeof n !== 'object') return;
    const nodo = n as Nodo & { value?: unknown; name?: { name?: string }; callee?: { name?: string; property?: { name?: string } }; operator?: string };
    if (/^(ImportDeclaration|ExportAllDeclaration|TSType|TSLiteralType|TSInterface|TSUnionType)/.test(nodo.type ?? '')) return;
    if (nodo.type === 'JSXAttribute' && ATRIBUTO_TECNICO.test(String(nodo.name?.name))) return;
    if ((nodo.type === 'CallExpression' || nodo.type === 'NewExpression') && LLAMADA_TECNICA.test(nodo.callee?.property?.name ?? nodo.callee?.name ?? '')) {
      ver(nodo.callee);
      return;
    }
    // Lo que se compara es un identificador, no un texto que se muestre.
    if (nodo.type === 'BinaryExpression' && /^[!=]==$/.test(nodo.operator ?? '')) return;
    const texto =
      nodo.type === 'JSXText' || (nodo.type === 'Literal' && typeof nodo.value === 'string')
        ? (nodo.value as string)
        : nodo.type === 'TemplateElement'
          ? (nodo.value as { cooked: string }).cooked
          : null;
    if (texto !== null) {
      const limpio = texto.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&\w+;/g, ' ').replace(/\s+/g, ' ').trim();
      // También los signos sueltos: un «<=» que se ve necesita término aunque no lleve ninguna palabra.
      if (/\p{L}{2}|<=|>=|!=|^[<>=+−]|\s[<>=+−]\s/u.test(limpio)) hallados.push(limpio);
    }
    for (const [campo, hijo] of Object.entries(nodo)) if (campo !== 'key' && campo !== 'test' && typeof hijo === 'object') ver(hijo);
    // `test` de un condicional puede llevar texto visible dentro; el de un `case`, no.
    if (nodo.type !== 'SwitchCase') ver(nodo.test);
    if (nodo.type === 'JSXAttribute') return;
  };
  ver(parseAst(codigo, { lang: jsx ? 'tsx' : 'ts' }));
  return hallados;
}

export function literalesDeLaInterfaz(): { archivo: string; texto: string }[] {
  const carpeta = new URL('../src/ui/', import.meta.url);
  return readdirSync(carpeta)
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))
    .flatMap((archivo) =>
      literalesDe(readFileSync(new URL(archivo, carpeta), 'utf8'), archivo.endsWith('x')).map((texto) => ({ archivo, texto })),
    );
}
