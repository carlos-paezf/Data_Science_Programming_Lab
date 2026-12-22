export function congelar<T>(x: T): T {
  if (typeof x === 'object' && x !== null && !Object.isFrozen(x)) {
    Object.values(x).forEach(congelar);
    Object.freeze(x);
  }
  return x;
}
