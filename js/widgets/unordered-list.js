// js/widgets/unordered-list.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('unordered-list', 50, (line, lineIndex, allLines) => {
  const match = line.match(/^(\s*)[-*+]\s+(.*)/);
  if (!match) return null;
  const baseIndent = match[1].length;
  const lines = [];
  let i = lineIndex;
  while (i < allLines.length) {
    const m = allLines[i].match(/^(\s*)[-*+]\s+(.*)/);
    if (!m || m[1].length < baseIndent) break;
    const indent = m[1].length;
    lines.push({
      marker: allLines[i].substring(0, allLines[i].length - m[2].length),
      content: m[2],
      cssClass: 'rte-block-ul' + (indent > baseIndent ? ' rte-list-indented' : ''),
      blockType: 'unordered-list',
      meta: { bullet: allLines[i].trim()[0], indent: indent - baseIndent }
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