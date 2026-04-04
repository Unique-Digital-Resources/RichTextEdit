// js/widgets/blockquote.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('blockquote', 70, (line, lineIndex, allLines) => {
  const match = line.match(/^>\s?(.*)/);
  if (!match) return null;
  const lines = [];
  let i = lineIndex;
  while (i < allLines.length) {
    const m = allLines[i].match(/^>\s?(.*)/);
    if (!m) break;
    lines.push({
      marker: allLines[i].substring(0, allLines[i].length - m[1].length),
      content: m[1],
      cssClass: 'rte-block-blockquote',
      blockType: 'blockquote',
      meta: {}
    });
    i++;
  }
  return { consumedCount: lines.length, lines };
});