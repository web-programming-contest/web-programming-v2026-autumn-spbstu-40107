export function convertBase(num, fromBase, toBase) {
  const normalized = String(num).trim();
  const isNegative = normalized.startsWith('-');
  const digits = isNegative ? normalized.slice(1) : normalized;
  const decimalValue = parseInt(digits, fromBase);

  if (Number.isNaN(decimalValue)) {
    return '';
  }

  const converted = decimalValue.toString(toBase).toUpperCase();

  return isNegative && decimalValue !== 0 ? `-${converted}` : converted;
}
