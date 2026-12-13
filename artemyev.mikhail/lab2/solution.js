// Сегментатор сохраняет целыми составные символы, например буквы с ударением.
const graphemes = new Intl.Segmenter(undefined, {granularity: 'grapheme'});

export function reverseWords(str) {
  return str.replace(/\S+/gu, (word) => {
    const characters = Array.from(
      graphemes.segment(word),
      (part) => part.segment,
    );
    return characters.reverse().join('');
  });
}
