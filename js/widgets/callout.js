// js/widgets/callout.js
import { createBlockWidget } from './helpers.js';

const CALLOUT_TYPES = [
  { value: 'note', label: 'Note', icon: 'i', color: '#3b82f6' },
  { value: 'tip', label: 'Tip', icon: '✦', color: '#22c55e' },
  { value: 'warning', label: 'Warning', icon: '!', color: '#f59e0b' },
  { value: 'danger', label: 'Danger', icon: '✕', color: '#ef4444' },
  { value: 'info', label: 'Info', icon: 'i', color: '#6366f1' }
];

export default createBlockWidget('callout', 75, (line, lineIndex, allLines) => {
  const match = line.match(/^(!?>|!\[([^\]]+)\]\s)(.*)/);
  if (!match) return null;

  let calloutType = 'note';
  let markerPrefix = match[1];
  if (match[2]) {
    calloutType = match[2].toLowerCase();
  } else if (match[1] === '!>') {
    calloutType = 'warning';
  }

  const lines = [];
  let i = lineIndex;
  while (i < allLines.length) {
    const m = allLines[i].match(/^(!?>|!\[([^\]]+)\]\s)(.*)/);
    if (!m && i !== lineIndex) break;
    if (m) {
      lines.push({
        marker: m[1],
        content: m[3],
        cssClass: `rte-block-callout rte-callout-${calloutType}`,
        blockType: 'callout',
        meta: { calloutType }
      });
    }
    i++;
  }
  return { consumedCount: lines.length, lines };
}, [
  { key: 'calloutType', label: 'Type', type: 'select', options: CALLOUT_TYPES.map(t => ({ value: t.value, label: t.label })), defaultValue: 'note' }
]);