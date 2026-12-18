/** Sentence case for standalone UI labels, without changing internal identifiers. */
export function displayLabel(value: string | undefined) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Result';
}
