export function countOccurrences(arr) {
  const result = Object.create(null);

  for (const element of arr) {
    if (Object.hasOwn(result, element)) {
      result[element]++;
    } else {
      result[element] = 1;
    }
  }

  return {...result};
}
