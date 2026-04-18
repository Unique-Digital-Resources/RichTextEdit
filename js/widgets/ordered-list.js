// js/widgets/ordered-list.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('ordered-list', 55, (line, lineIndex, allLines) => {
  const match = line.match(/^(\s*)(\d+)[.)]\s+(.*)/);
  if (!match) return null;
  const baseIndent = match[1].length;
  const lines = [];
  let i = lineIndex;
  while (i < allLines.length) {
    const m = allLines[i].match(/^(\s*)(\d+)[.)]\s+(.*)/);
    if (!m || m[1].length < baseIndent) break;
    const numStr = m[2];
    const sep = allLines[i][m[1].length + numStr.length];
    const indent = m[1].length;
    lines.push({
      marker: allLines[i].substring(0, allLines[i].length - m[3].length),
      content: m[3],
      cssClass: 'rte-block-ol' + (indent > baseIndent ? ' rte-list-indented' : ''),
      blockType: 'ordered-list',
      meta: { num: parseInt(numStr, 10), separator: sep, indent: indent - baseIndent }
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