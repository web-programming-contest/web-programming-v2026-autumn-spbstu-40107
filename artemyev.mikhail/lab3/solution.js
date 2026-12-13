export function findMaxSubarraySum(arr, n) {
  if (!Number.isInteger(n) || n < 1 || n > arr.length) {
    return null;
  }

  let sum = 0;
  for (let index = 0; index < n; index++) {
    sum += arr[index];
  }

  let maxSum = sum;
  // На каждом шаге убираем левый элемент окна и добавляем новый справа.
  for (let index = n; index < arr.length; index++) {
    sum -= arr[index - n];
    sum += arr[index];
    maxSum = Math.max(maxSum, sum);
  }

  return maxSum;
}
