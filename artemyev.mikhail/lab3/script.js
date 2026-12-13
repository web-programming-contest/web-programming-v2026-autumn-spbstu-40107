import {findMaxSubarraySum} from './solution.js';

const form = document.querySelector('#sum-form');
const arrayInput = document.querySelector('#array');
const lengthInput = document.querySelector('#length');
const result = document.querySelector('#result');

function showResult() {
  const arr = arrayInput.value
    .split(/[\s,]+/u)
    .filter(Boolean)
    .map(Number);
  const n = lengthInput.valueAsNumber;
  let errorMessage = '';

  if (arr.length === 0 || !arr.every(Number.isFinite)) {
    errorMessage = 'Введите массив чисел.';
  } else if (!Number.isInteger(n) || n < 1 || n > arr.length) {
    errorMessage = `Длина подмассива должна быть целым числом от 1 до ${arr.length}.`;
  }

  result.toggleAttribute('data-error', errorMessage !== '');
  result.textContent = errorMessage || String(findMaxSubarraySum(arr, n));
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  showResult();
});

showResult();
