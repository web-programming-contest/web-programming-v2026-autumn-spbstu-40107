# Лабораторная работа 2

## Задание

Вариант 29. Написать функцию `convertBase(num, fromBase, toBase)`, преобразующую
число между системами счисления (основания 2, 8, 10, 16; регистр цифр не важен).

## Реализация

- В `solution.js` реализован именованный экспорт функции
  `convertBase(num, fromBase, toBase)` в формате ES module.
- Входное значение `num` приводится к строке с удалением крайних пробелов, при
  необходимости учитывается знак `-`.
- Перевод из исходной системы счисления `fromBase` в десятичное представление
  выполняется через `parseInt(digits, fromBase)`, а перевод в целевую систему
  `toBase` — через `toString(toBase).toUpperCase()`.

## Запуск

Импортируйте функцию в ES module и вызовите с нужными аргументами:

```js
import {convertBase} from './solution.js';

console.log(convertBase('1010', 2, 10)); // '10'
console.log(convertBase('ff', 16, 2)); // '11111111'
console.log(convertBase(255, 10, 16)); // 'FF'
```
