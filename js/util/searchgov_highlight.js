const START = '';
const END = '';

/**
 * Split SearchGov text into plain and highlighted parts.
 *
 * SearchGov wraps matched words in U+E000 ... U+E001.
 *
 * @param {string} text
 * @returns {{ text: string, highlighted: boolean }[]}
 */
export default function splitHighlights(text) {
  const parts = [];
  if (!text) {
    return parts;
  }

  const addPlain = (value) => {
    const clean = value.split(START).join('').split(END).join('');
    if (clean) {
      parts.push({ text: clean, highlighted: false });
    }
  };

  const marked = /([^]*)/g;
  let lastIndex = 0;
  let match = marked.exec(text);
  while (match) {
    addPlain(text.slice(lastIndex, match.index));
    if (match[1]) {
      parts.push({ text: match[1], highlighted: true });
    }
    lastIndex = marked.lastIndex;
    match = marked.exec(text);
  }
  addPlain(text.slice(lastIndex));

  return parts;
}
