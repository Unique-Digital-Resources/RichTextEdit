// js/widgets/heading.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('heading', 80, (line, lineIndex) => {
  const match = line.match(/^(#{1,6})\s+(.*)/);
  if (!match) return null;
  const level = match[1].length;
  return {
    consumedCount: 1,
    lines: [{
      marker: match[1] + ' ',
      content: match[2],
      cssClass: `rte-block-heading rte-block-h${level}`,
      blockType: 'heading',
      meta: { level }
    }]
  };
}, [
  { key: 'level', label: 'Level', type: 'select', options: [
    { value: 1, label: 'Heading 1' },
    { value: 2, label: 'Heading 2' },
    { value: 3, label: 'Heading 3' },
    { value: 4, label: 'Heading 4' },
    { value: 5, label: 'Heading 5' },
    { value: 6, label: 'Heading 6' }
  ], defaultValue: 2 }
]);