// js/widgets/horizontal-rule.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('horizontal-rule', 90, (line, lineIndex) => {
  const match = line.match(/^(-{3,}|\*{3,}|_{3,})$/);
  if (!match) return null;
  const widget = {
    consumedCount: 1,
    lines: [{
      marker: line,
      content: '',
      cssClass: 'rte-block-hr',
      blockType: 'horizontal-rule',
      meta: { char: line[0] }
    }]
  };
  widget.renderBlock = (lineData) => {
    return `<span class="rte-block-marker">${lineData.marker}</span><hr class="rte-hr-element" contenteditable="false">`;
  };
  return widget;
}, [
  { key: 'style', label: 'Style', type: 'select', options: [
    { value: 'solid', label: 'Solid' },
    { value: 'dashed', label: 'Dashed' },
    { value: 'dotted', label: 'Dotted' }
  ], defaultValue: 'solid' },
  { key: 'color', label: 'Color', type: 'color', defaultValue: '#444' }
]);