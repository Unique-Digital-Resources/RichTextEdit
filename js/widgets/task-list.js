// js/widgets/task-list.js
import { createBlockWidget } from './helpers.js';

const widget = createBlockWidget('task-list', 60, (line, lineIndex, allLines) => {
  const match = line.match(/^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)/);
  if (!match) return null;
  const lines = [];
  const baseIndent = match[1].length;
  let i = lineIndex;
  while (i < allLines.length) {
    const m = allLines[i].match(/^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)/);
    if (!m || m[1].length < baseIndent) break;
    const checked = m[2] !== ' ';
    const indent = m[1].length;
    const fullMarker = allLines[i].substring(0, allLines[i].length - m[3].length);
    lines.push({
      marker: fullMarker,
      content: m[3],
      cssClass: 'rte-block-task' + (checked ? ' rte-task-checked' : '') + (indent > baseIndent ? ' rte-task-indented' : ''),
      blockType: 'task-list',
      meta: { checked, indent: indent - baseIndent }
    });
    i++;
  }
  return { consumedCount: lines.length, lines };
}, [
  { key: 'checked', label: 'Checked', type: 'toggle', defaultValue: false }
]);

// Add custom event handling for task list interactions
widget.handleEvent = function(event, element, editor) {
  if (event.type === 'click') {
    // Check if clicked on the checkbox visual element
    const contentEl = element.querySelector('.rte-block-content');
    if (contentEl && contentEl.contains(event.target)) {
      // Check if clicked specifically on the checkbox area (first 30px)
      const contentRect = contentEl.getBoundingClientRect();
      const clickX = event.clientX - contentRect.left;
      const checkboxWidth = 30; // checkbox area width

      if (clickX >= 0 && clickX <= checkboxWidth) {
        // Toggle the task
        const isChecked = element.classList.contains('rte-task-checked');
        const newChecked = !isChecked;

        // Update the line in the editor
        const lineIndex = Array.from(editor.editorEl.children).indexOf(element);
        if (lineIndex >= 0) {
          const line = editor._lines[lineIndex];
          const match = line.match(/^(\s*)([-*+])\s+\[([ xX])\]\s+(.*)/);
          if (match) {
            const indent = match[1];
            const bullet = match[2];
            const content = match[4];
            const newLine = `${indent}${bullet} [${newChecked ? 'x' : ' '}] ${content}`;
            editor._lines[lineIndex] = newLine;

            // Check if this is a parent task and we need to update children
            const indentLevel = indent.length;
            if (newChecked && indentLevel === 0) {
              // This is a main task being checked - check all sub-tasks
              this._updateChildTasks(editor, lineIndex, true);
            } else if (!newChecked && indentLevel === 0) {
              // This is a main task being unchecked - uncheck all sub-tasks
              this._updateChildTasks(editor, lineIndex, false);
            }

            editor._render();
            return true; // Event handled
          }
        }
      }
    }
  }
  return false;
};

widget._getIndentLevel = function(line) {
  const match = line.match(/^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)/);
  return match ? match[1].length : 0;
};

widget._updateChildTasks = function(editor, parentIndex, checked) {
  const parentLine = editor._lines[parentIndex];
  const parentMatch = parentLine.match(/^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)/);
  if (!parentMatch) return;

  const parentIndent = parentMatch[1].length;
  let i = parentIndex + 1;

  while (i < editor._lines.length) {
    const line = editor._lines[i];
    const match = line.match(/^(\s*)([-*+])\s+\[([ xX])\]\s+(.*)/);

    if (!match) break;

    const indent = match[1].length;
    if (indent <= parentIndent) break;

    // This is a child task - update it
    const spaces = match[1];
    const bullet = match[2];
    const content = match[4];
    editor._lines[i] = `${spaces}${bullet} [${checked ? 'x' : ' '}] ${content}`;

    i++;
  }
};

export default widget;