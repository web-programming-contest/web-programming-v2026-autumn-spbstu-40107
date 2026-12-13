export function runLengthEncode(str) {
  if (typeof str !== 'string' || str.length === 0) {
    return '';
  }

  let result = '';
  let count = 1;

  for (let i = 1; i <= str.length; i += 1) {
    if (i < str.length && str[i] === str[i - 1]) {
      count += 1;
    } else {
      result += `${count}${str[i - 1]}`;
      count = 1;
    }
  }

  return result;
}
