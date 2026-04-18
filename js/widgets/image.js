// js/widgets/image.js
import { createBlockWidget } from './helpers.js';

const widget = createBlockWidget('image', 40, (line, lineIndex) => {
  const match = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
  if (!match) return null;
  const result = {
    consumedCount: 1,
    lines: [{
      marker: line,
      content: '',
      cssClass: 'rte-block-image',
      blockType: 'image',
      meta: { alt: match[1], src: match[2] }
    }]
  };
  result.renderBlock = (lineData) => {
    const { alt, src } = lineData.meta;
    return `<span class="rte-block-marker">${lineData.marker}</span><img src="${src}" alt="${alt}" class="rte-image-preview" contenteditable="false" onerror="this.style.display='none'">`;
  };
  return result;
}, [
  { key: 'src', label: 'Image URL', type: 'text' },
  { key: 'alt', label: 'Alt Text', type: 'text' }
]);

// Add event handling for image editing and activation
widget.handleEvent = function(event, element, editor) {
  if (event.type === 'click') {
    // Make sure the image line gets the active state
    editor._clearActiveStates();
    element.classList.add('rte-active');
    return true; // Event handled
  }

  if (event.type === 'keydown' && (event.key === 'Enter' || event.key === ' ')) {
    // Allow keyboard activation of image widgets
    editor._clearActiveStates();
    element.classList.add('rte-active');
    event.preventDefault();
    return true;
  }

  if (event.type === 'dblclick') {
    // Check if double-clicked on the marker
    const markerEl = element.querySelector('.rte-block-marker');
    if (markerEl && markerEl.contains(event.target)) {
      markerEl.style.background = '#f1f5f9';
      markerEl.style.padding = '2px 4px';
      markerEl.style.borderRadius = '4px';
      markerEl.style.border = '1px solid #e2e8f0';
      markerEl.style.cursor = 'text';

      // Make the marker editable
      const currentText = markerEl.textContent;
      const input = document.createElement('input');
      input.type = 'text';
      input.value = currentText;
      input.className = 'rte-image-edit-input';
      input.style.cssText = `
        font-family: inherit;
        font-size: inherit;
        border: 1px solid #6366f1;
        border-radius: 4px;
        padding: 2px 4px;
        background: #f8fafc;
        color: #1e293b;
        outline: none;
        width: 100%;
      `;

      // Replace marker with input
      markerEl.innerHTML = '';
      markerEl.appendChild(input);
      input.focus();
      input.select();

      const finishEdit = () => {
        const newText = input.value.trim();
        if (newText && newText !== currentText) {
          // Update the line in editor
          const lineIndex = Array.from(editor.editorEl.children).indexOf(element);
          if (lineIndex >= 0) {
            editor._lines[lineIndex] = newText;
            editor._render();
          }
        } else {
          // Restore original
          markerEl.textContent = currentText;
          markerEl.style.removeProperty('background');
          markerEl.style.removeProperty('padding');
          markerEl.style.removeProperty('border-radius');
          markerEl.style.removeProperty('border');
          markerEl.style.removeProperty('cursor');
        }
      };

      input.addEventListener('blur', finishEdit);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          finishEdit();
        } else if (e.key === 'Escape') {
          markerEl.textContent = currentText;
          markerEl.style.removeProperty('background');
          markerEl.style.removeProperty('padding');
          markerEl.style.removeProperty('border-radius');
          markerEl.style.removeProperty('border');
          markerEl.style.removeProperty('cursor');
          input.remove();
        }
      });

      return true; // Event handled
    }
  }
  return false;
};

export default widget;