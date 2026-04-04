// js/widgets/table.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('table', 85, (line, lineIndex, allLines) => {
  if (!line.match(/^\|/)) return null;
  const rawLines = [];
  let i = lineIndex;
  while (i < allLines.length && allLines[i].match(/^\|/)) {
    rawLines.push(allLines[i]);
    i++;
  }
  if (rawLines.length < 2) return null;

  const parseRow = (raw) => {
    return raw.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
  };

  const headerRow = parseRow(rawLines[0]);
  const sepRow = parseRow(rawLines[1]);
  const isSepRow = sepRow.every(c => /^[-:]+$/.test(c));
  if (!isSepRow) return null;

  const colAligns = sepRow.map(c => {
    if (c.startsWith(':') && c.endsWith(':')) return 'center';
    if (c.endsWith(':')) return 'right';
    return 'left';
  });

  const bodyRows = rawLines.slice(2).map(parseRow);
  const lines = rawLines.map((raw, idx) => ({
    marker: '',
    content: raw,
    cssClass: 'rte-block-table' + (idx === 1 ? ' rte-block-table-sep' : ''),
    blockType: 'table',
    meta: { columns: headerRow.length, colAligns, isSep: idx === 1 }
  }));

  return { consumedCount: lines.length, lines, meta: { columns: headerRow.length, colAligns } };
}, [
  { key: 'columns', label: 'Columns', type: 'number', min: 1, max: 10, defaultValue: 3 },
  { key: 'alignHeader', label: 'Header Align', type: 'select', options: [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' }
  ], defaultValue: 'left' }
]);