export function findPairsWithSum(arr, sum) {
  if (!Array.isArray(arr) || typeof sum !== 'number') {
    return [];
  }

  const seenNumbers = new Set();
  const seenPairs = new Set();
  const pairs = [];

  for (const num of arr) {
    const complement = sum - num;

    if (seenNumbers.has(complement)) {
      const pair = [complement, num];
      const normalizedKey = JSON.stringify([...pair].sort((a, b) => a - b));

      if (!seenPairs.has(normalizedKey)) {
        seenPairs.add(normalizedKey);
        pairs.push(pair);
      }
    }

    seenNumbers.add(num);
  }

  return pairs;
}
