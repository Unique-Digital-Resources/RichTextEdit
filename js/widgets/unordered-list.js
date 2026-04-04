// js/widgets/unordered-list.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('unordered-list', 50, (line, lineIndex, allLines) => {
  const match = line.match(/^[-*+]\s+(.*)/);
  if (!match) return null;
  const bulletChar = line[0];
  const lines = [];
  let i = lineIndex;
  while (i < allLines.length) {
    const m = allLines[i].match(/^[-*+]\s+(.*)/);
    if (!m) break;
    lines.push({
      marker: allLines[i][0] + ' ',
      content: m[1],
      cssClass: 'rte-block-ul',
      blockType: 'unordered-list',
      meta: { bullet: allLines[i][0] }
    });
    i++;
  }
  return { consumedCount: lines.length, lines };
}, [
  { key: 'bullet', label: 'Bullet Style', type: 'select', options: [
    { value: '-', label: 'Dash' },
    { value: '*', label: 'Asterisk' },
    { value: '+', label: 'Plus' }
  ], defaultValue: '-' }
]);