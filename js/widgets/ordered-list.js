// js/widgets/ordered-list.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('ordered-list', 55, (line, lineIndex, allLines) => {
  const match = line.match(/^(\d+)[.)]\s+(.*)/);
  if (!match) return null;
  const lines = [];
  let i = lineIndex;
  while (i < allLines.length) {
    const m = allLines[i].match(/^(\d+)[.)]\s+(.*)/);
    if (!m) break;
    const numStr = m[1];
    const sep = allLines[i][numStr.length];
    lines.push({
      marker: numStr + sep + ' ',
      content: m[2],
      cssClass: 'rte-block-ol',
      blockType: 'ordered-list',
      meta: { num: parseInt(numStr, 10), separator: sep }
    });
    i++;
  }
  return { consumedCount: lines.length, lines };
}, [
  { key: 'separator', label: 'Numbering Style', type: 'select', options: [
    { value: '.', label: '1.' },
    { value: ')', label: '1)' }
  ], defaultValue: '.' }
]);