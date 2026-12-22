/** Capítulo, variante o programa mal definidos. No es una excepción didáctica. */
export class ConfiguracionInvalida extends Error {
  override readonly name = 'ConfiguracionInvalida';
}
