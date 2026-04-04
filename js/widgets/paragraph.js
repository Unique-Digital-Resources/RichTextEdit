// js/widgets/paragraph.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('paragraph', 0, (line, lineIndex) => {
  return {
    consumedCount: 1,
    lines: [{
      marker: '',
      content: line,
      cssClass: 'rte-block-paragraph',
      blockType: 'paragraph',
      meta: { align: 'left' }
    }]
  };
}, [
  { key: 'align', label: 'Alignment', type: 'button-group', options: [
    { value: 'left', label: 'Left', icon: 'align-left' },
    { value: 'center', label: 'Center', icon: 'align-center' },
    { value: 'right', label: 'Right', icon: 'align-right' },
    { value: 'justify', label: 'Justify', icon: 'align-justify' }
  ], defaultValue: 'left' }
]);