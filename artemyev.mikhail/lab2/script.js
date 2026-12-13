import {reverseWords} from './solution.js';

const form = document.querySelector('#reverse-form');
const source = document.querySelector('#source');
const result = document.querySelector('#result');

function showResult() {
  result.textContent = reverseWords(source.value);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  showResult();
});

showResult();
