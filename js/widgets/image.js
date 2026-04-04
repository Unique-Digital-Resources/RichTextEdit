// js/widgets/image.js
import { createBlockWidget } from './helpers.js';

export default createBlockWidget('image', 40, (line, lineIndex) => {
  const match = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
  if (!match) return null;
  const widget = {
    consumedCount: 1,
    lines: [{
      marker: line,
      content: '',
      cssClass: 'rte-block-image',
      blockType: 'image',
      meta: { alt: match[1], src: match[2] }
    }]
  };
  widget.renderBlock = (lineData) => {
    const { alt, src } = lineData.meta;
    return `<span class="rte-block-marker">${lineData.marker}</span><img src="${src}" alt="${alt}" class="rte-image-preview" contenteditable="false" onerror="this.style.display='none'">`;
  };
  return widget;
}, [
  { key: 'src', label: 'Image URL', type: 'text' },
  { key: 'alt', label: 'Alt Text', type: 'text' }
]);