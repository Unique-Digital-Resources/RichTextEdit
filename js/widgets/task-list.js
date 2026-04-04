// js/widgets/task-list.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('task-list', 60, (line, lineIndex, allLines) => {
  const match = line.match(/^[-*+]\s+\[([ xX])\]\s+(.*)/);
  if (!match) return null;
  const lines = [];
  let i = lineIndex;
  while (i < allLines.length) {
    const m = allLines[i].match(/^[-*+]\s+\[([ xX])\]\s+(.*)/);
    if (!m) break;
    const checked = m[1] !== ' ';
    const fullMarker = allLines[i].substring(0, allLines[i].length - m[2].length);
    lines.push({
      marker: fullMarker,
      content: m[2],
      cssClass: 'rte-block-task' + (checked ? ' rte-task-checked' : ''),
      blockType: 'task-list',
      meta: { checked }
    });
    i++;
  }
  return { consumedCount: lines.length, lines };
}, [
  { key: 'checked', label: 'Checked', type: 'toggle', defaultValue: false }
]);