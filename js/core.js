// js/core.js
import { parseDocument } from './parser.js';
import { renderDocument } from './renderer.js';
import { getWidgetByName, getInlineWidgets, getBlockWidgets } from './widgets/index.js';

export class EditorCore {

  constructor(options) {
    this.root = options.root;
    this.placeholder = options.placeholder || '';
    this._lines = [''];
    this._caretLine = 0;
    this._caretOffset = 0;
    this._isFocused = false;
    this._renderScheduled = false;
    this._h = {};
    this._onChange = options.onChange || null;
  }

  init() {
    this._createDOM();
    this._bindEvents();
    this._render();
  }

  _createDOM() {
    this.root.classList.add('rte-container');
    this.placeholderEl = document.createElement('div');
    this.placeholderEl.className = 'rte-placeholder';
    this.placeholderEl.dataset.placeholder = this.placeholder;
    this.editorEl = document.createElement('div');
    this.editorEl.className = 'rte-content';
    this.editorEl.contentEditable = 'true';
    this.editorEl.setAttribute('spellcheck', 'false');
    this.editorEl.setAttribute('autocorrect', 'off');
    this.editorEl.setAttribute('autocomplete', 'off');
    this.editorEl.setAttribute('autocapitalize', 'off');
    this.editorEl.setAttribute('data-gramm', 'false');
    this.root.appendChild(this.placeholderEl);
    this.root.appendChild(this.editorEl);
  }

  _bindEvents() {
    this._h.keyDown = (e) => this._onKeyDown(e);
    this._h.beforeInput = (e) => this._onBeforeInput(e);
    this._h.input = () => this._onInput();
    this._h.selectionChange = () => this._onSelectionChange();
    this._h.focus = () => this._onFocus();
    this._h.blur = () => this._onBlur();
    this._h.click = (e) => this._onClick(e);
    this.editorEl.addEventListener('keydown', this._h.keyDown);
    this.editorEl.addEventListener('beforeinput', this._h.beforeInput);
    this.editorEl.addEventListener('input', this._h.input);
    this.editorEl.addEventListener('click', this._h.click);
    this.editorEl.addEventListener('focus', this._h.focus);
    this.editorEl.addEventListener('blur', this._h.blur);
    document.addEventListener('selectionchange', this._h.selectionChange);
  }

  _onFocus() {
    this._isFocused = true;
    this.root.classList.add('is-focused');
    this._updatePlaceholder();
  }

  _onBlur() {
    this._isFocused = false;
    this.root.classList.remove('is-focused');
    this._updatePlaceholder();
    this._clearActiveStates();
  }

  _onClick(e) {
    // Check if click is on a widget element that needs special handling
    let el = e.target;
    while (el && el !== this.editorEl) {
      const inlineType = el.getAttribute && el.getAttribute('data-rte-inline');
      const blockType = el.parentElement && el.parentElement.getAttribute && el.parentElement.getAttribute('data-rte-block');

      if (inlineType) {
        const widget = getWidgetByName(inlineType);
        if (widget && widget.handleEvent) {
          if (widget.handleEvent(e, el, this)) {
            e.preventDefault();
            return;
          }
        }
      }

      if (blockType) {
        const widget = getWidgetByName(blockType);
        if (widget && widget.handleEvent) {
          if (widget.handleEvent(e, el.parentElement, this)) {
            e.preventDefault();
            return;
          }
        }
      }

      el = el.parentElement;
    }
  }

  _onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this._insertNewLine();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertText', false, '  ');
      return;
    }

    // Handle arrow key navigation around image widgets
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      this._handleArrowNavigation(e);
    }
  }

  _handleArrowNavigation(e) {
    const sel = window.getSelection();
    if (!sel.rangeCount) return;

    const range = sel.getRangeAt(0);
    let node = range.startContainer;

    // Find if we're near an image widget
    let lineEl = node;
    if (node.nodeType === Node.TEXT_NODE) lineEl = node.parentElement;
    while (lineEl && lineEl.parentElement !== this.editorEl) {
      lineEl = lineEl.parentElement;
    }

    if (lineEl && lineEl.classList.contains('rte-block-image')) {
      // We're in an image line, handle navigation
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        this._navigateAroundImage(lineEl, e.key === 'ArrowUp' ? -1 : 1);
      }
    } else {
      // Check if we're adjacent to an image line
      const children = Array.from(this.editorEl.children);
      const currentIndex = children.indexOf(lineEl);
      if (currentIndex >= 0) {
        const nextLine = children[currentIndex + 1];
        const prevLine = children[currentIndex - 1];

        if ((e.key === 'ArrowDown' && nextLine && nextLine.classList.contains('rte-block-image')) ||
            (e.key === 'ArrowUp' && prevLine && prevLine.classList.contains('rte-block-image'))) {
          // Let browser handle it, but we might need to adjust cursor position
          // The browser should handle this correctly now
        }
      }
    }
  }

  _navigateAroundImage(imageLine, direction) {
    const children = Array.from(this.editorEl.children);
    const currentIndex = children.indexOf(imageLine);
    const targetIndex = currentIndex + direction;

    if (targetIndex >= 0 && targetIndex < children.length) {
      const targetLine = children[targetIndex];
      const sel = window.getSelection();
      const range = document.createRange();

      // Find a text node in the target line to place cursor
      const textNode = this._findTextNodeInLine(targetLine);
      if (textNode) {
        if (direction > 0) {
          // Moving down, place cursor at start of next line
          range.setStart(textNode, 0);
        } else {
          // Moving up, place cursor at end of previous line
          range.setStart(textNode, textNode.textContent.length);
        }
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  }

  _findTextNodeInLine(lineEl) {
    // Find the first text node in a line element
    for (const child of lineEl.childNodes) {
      if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
        return child;
      }
      if (child.nodeType === Node.ELEMENT_NODE) {
        // Look inside elements like spans
        const textNode = this._findTextNodeRecursive(child);
        if (textNode) return textNode;
      }
    }
    return null;
  }

  _findTextNodeRecursive(element) {
    for (const child of element.childNodes) {
      if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
        return child;
      }
      if (child.nodeType === Node.ELEMENT_NODE) {
        const found = this._findTextNodeRecursive(child);
        if (found) return found;
      }
    }
    return null;
  }

  _onBeforeInput(e) { /* reserved */ }

  _onInput() {
    this._syncModel();
    this._saveCaretPosition();
    this._scheduleRender();
    if (this._onChange) this._onChange();
  }

  _onSelectionChange() {
    if (!this._isFocused) return;
    this._updateActiveStates();
  }

  _syncModel() {
    this._lines = this._extractLines();
    if (this._lines.length === 0) this._lines = [''];
    this._updatePlaceholder();
  }

  _extractLines() {
    const lines = [];
    for (const child of this.editorEl.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        lines.push(child.textContent);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName === 'BR') {
          lines.push('');
        } else {
          lines.push(child.textContent || '');
        }
      }
    }
    return lines;
  }

  _saveCaretPosition() {
    const sel = window.getSelection();
    if (!sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    let node = range.startContainer;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    let lineEl = node;
    while (lineEl && lineEl.parentElement !== this.editorEl) {
      lineEl = lineEl.parentElement;
    }
    if (!lineEl || lineEl === this.editorEl) {
      this._caretLine = 0;
      this._caretOffset = 0;
      return;
    }
    const children = Array.from(this.editorEl.children);
    let idx = children.indexOf(lineEl);
    if (idx < 0) idx = Math.max(0, children.length - 1);
    this._caretLine = idx;
    const measure = document.createRange();
    measure.setStart(lineEl, 0);
    measure.setEnd(range.startContainer, range.startOffset);
    this._caretOffset = measure.toString().length;
  }

  _restoreCaret() {
    const maxLine = this.editorEl.children.length - 1;
    this._caretLine = Math.max(0, Math.min(this._caretLine, maxLine));
    const lineEl = this.editorEl.children[this._caretLine];
    if (!lineEl) return;
    const pos = this._findDOMPosition(lineEl, this._caretOffset);
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    if (pos) {
      range.setStart(pos.node, pos.offset);
    } else {
      const br = lineEl.querySelector('br');
      if (br) range.setStartBefore(br);
      else range.setStart(lineEl, 0);
    }
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  _findDOMPosition(container, targetOffset) {
    let accumulated = 0;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let textNode = walker.nextNode();
    while (textNode) {
      const len = textNode.textContent.length;
      if (accumulated + len >= targetOffset) {
        return { node: textNode, offset: Math.min(targetOffset - accumulated, len) };
      }
      accumulated += len;
      textNode = walker.nextNode();
    }
    walker.currentNode = container;
    let last = null;
    let n;
    while ((n = walker.nextNode())) last = n;
    if (last) return { node: last, offset: last.textContent.length };
    return null;
  }

  _updateActiveStates() {
    this._clearActiveStates();
    const sel = window.getSelection();
    if (!sel.rangeCount) return;
    let node = sel.getRangeAt(0).startContainer;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    let el = node;
    while (el && el !== this.editorEl) {
      if (el.hasAttribute && el.hasAttribute('data-rte-inline')) {
        el.classList.add('rte-active');
        break;
      }
      el = el.parentElement;
    }
    let lineEl = node;
    while (lineEl && lineEl.parentElement !== this.editorEl) {
      lineEl = lineEl.parentElement;
    }
    if (lineEl && lineEl.parentElement === this.editorEl) {
      lineEl.classList.add('rte-active');
    }
  }

  _clearActiveStates() {
    const list = this.editorEl.querySelectorAll('.rte-active');
    for (let i = 0; i < list.length; i++) list[i].classList.remove('rte-active');
  }

  _scheduleRender() {
    if (this._renderScheduled) return;
    this._renderScheduled = true;
    requestAnimationFrame(() => {
      this._renderScheduled = false;
      this._render();
    });
  }

  _render() {
    try {
      const html = renderDocument(this._lines);
      this.editorEl.innerHTML = html;
    } catch (err) {
      console.error('[RichTextEditor] render error:', err);
      this.editorEl.innerHTML = this._lines.map(l => `<div>${l || '<br>'}</div>`).join('');
    }
    if (this._isFocused) {
      this._restoreCaret();
      this._updateActiveStates();
    }
    this._updatePlaceholder();
  }

  _insertNewLine() {
    this._syncModel();
    this._saveCaretPosition();
    const line = this._lines[this._caretLine] || '';
    const before = line.substring(0, this._caretOffset);
    const after = line.substring(this._caretOffset);
    this._lines[this._caretLine] = before;
    this._lines.splice(this._caretLine + 1, 0, after);
    this._caretLine += 1;
    this._caretOffset = 0;
    this._render();
  }

  _updatePlaceholder() {
    const hasContent = this._lines.some(l => l.length > 0);
    this.root.classList.toggle('has-content', hasContent);
  }

  /* ─── Format Query API ─── */

  getActiveFormats() {
    this._syncModel();
    this._saveCaretPosition();
    const inline = new Set();
    let blockType = 'paragraph';
    let blockMeta = {};

    const sel = window.getSelection();
    if (sel.rangeCount) {
      let node = sel.getRangeAt(0).startContainer;
      if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      let el = node;
      while (el && el !== this.editorEl) {
        if (el.hasAttribute && el.hasAttribute('data-rte-inline')) {
          inline.add(el.getAttribute('data-rte-inline'));
        }
        el = el.parentElement;
      }
      let lineEl = node;
      while (lineEl && lineEl.parentElement !== this.editorEl) lineEl = lineEl.parentElement;
      if (lineEl && lineEl.parentElement === this.editorEl) {
        blockType = lineEl.getAttribute('data-rte-block') || 'paragraph';
        try { blockMeta = JSON.parse(lineEl.getAttribute('data-rte-meta') || '{}'); } catch(e) { blockMeta = {}; }
      }
    }

    return { inline, block: { type: blockType, meta: blockMeta } };
  }

  /* ─── Inline Toggle ─── */

  toggleInline(widgetName) {
    const widget = getWidgetByName(widgetName);
    if (!widget || widget.type !== 'inline') return;
    this._syncModel();
    this._saveCaretPosition();

    const line = this._lines[this._caretLine] || '';
    const sel = window.getSelection();
    let selStart = this._caretOffset;
    let selEnd = this._caretOffset;

    if (sel.rangeCount) {
      const range = sel.getRangeAt(0);
      if (range.collapsed) {
        selStart = this._caretOffset;
        selEnd = this._caretOffset;
      } else {
        const lineEl = this._getLineElement();
        if (lineEl) {
          const measureStart = document.createRange();
          measureStart.setStart(lineEl, 0);
          measureStart.setEnd(range.startContainer, range.startOffset);
          selStart = measureStart.toString().length;
          const measureEnd = document.createRange();
          measureEnd.setStart(lineEl, 0);
          measureEnd.setEnd(range.endContainer, range.endOffset);
          selEnd = measureEnd.toString().length;
        }
      }
    }

    let newLine = line;

    if (widget.subtype === 'marker') {
      const open = widget.openMarker;
      const close = widget.closeMarker;
      const beforeSel = line.substring(0, selStart);
      const selected = line.substring(selStart, selEnd);
      const afterSel = line.substring(selEnd);

      if (selected.length > 0) {
        if (beforeSel.endsWith(open) && afterSel.startsWith(close)) {
          newLine = beforeSel.substring(0, beforeSel.length - open.length)
            + selected
            + afterSel.substring(close.length);
          this._caretOffset = selStart - open.length;
        } else {
          newLine = beforeSel + open + selected + close + afterSel;
          this._caretOffset = selStart + open.length;
        }
      } else {
        newLine = beforeSel + open + close + afterSel;
        this._caretOffset = selStart + open.length;
      }
    } else if (widget.subtype === 'pattern' && widgetName === 'link') {
      const beforeSel = line.substring(0, selStart);
      const selected = line.substring(selStart, selEnd);
      const afterSel = line.substring(selEnd);
      const text = selected || 'link text';
      const url = 'https://example.com';
      newLine = beforeSel + `[${text}](${url})` + afterSel;
      this._caretOffset = selStart + 1;
    }

    this._lines[this._caretLine] = newLine;
    this._render();
  }

  /* ─── Block Format ─── */

  setBlock(widgetName, meta) {
    this._syncModel();
    this._saveCaretPosition();
    const line = this._lines[this._caretLine] || '';

    const stripBlockMarker = (text) => {
      return text
        .replace(/^#{1,6}\s+/, '')
        .replace(/^>\s?/, '')
        .replace(/^[-*+]\s+\[[ xX]\]\s+/, '')
        .replace(/^[-*+]\s+/, '')
        .replace(/^\d+[.)]\s+/, '')
        .replace(/^(!?>|!\[[^\]]+\]\s)/, '')
        .replace(/^```\w*/, '')
        .replace(/^(-{3,}|\*{3,}|_{3,})$/, '')
        .replace(/^!\[[^\]]*\]\([^)]+\)$/, '');
    };

    const content = stripBlockMarker(line);
    let newLine = content;
    let offsetDelta = 0;

    switch (widgetName) {
      case 'paragraph':
        newLine = content;
        break;
      case 'heading': {
        const level = (meta && meta.level) || 2;
        const prefix = '#'.repeat(level) + ' ';
        newLine = prefix + content;
        offsetDelta = prefix.length;
        break;
      }
      case 'blockquote':
        newLine = '> ' + content;
        offsetDelta = 2;
        break;
      case 'unordered-list':
        newLine = '- ' + content;
        offsetDelta = 2;
        break;
      case 'ordered-list':
        newLine = '1. ' + content;
        offsetDelta = 3;
        break;
      case 'task-list': {
        const checked = (meta && meta.checked) ? 'x' : ' ';
        newLine = `- [${checked}] ${content}`;
        offsetDelta = 6;
        break;
      }
      case 'code-block': {
        const lang = (meta && meta.language) || 'text';
        this._lines[this._caretLine] = '```' + lang;
        this._lines.splice(this._caretLine + 1, 0, content, '```');
        this._caretLine += 1;
        this._caretOffset = 0;
        this._render();
        return;
      }
      case 'horizontal-rule':
        newLine = '---';
        this._caretOffset = 0;
        break;
      case 'table': {
        const cols = (meta && meta.columns) || 3;
        const header = '|' + ' Header '.repeat(cols) + '|';
        const sep = '|' + '------'.repeat(cols) + '|';
        const body = '|' + ' Cell   '.repeat(cols) + '|';
        this._lines[this._caretLine] = header;
        this._lines.splice(this._caretLine + 1, 0, sep, body);
        this._caretLine += 2;
        this._caretOffset = 2;
        this._render();
        return;
      }
      case 'callout': {
        const ctype = (meta && meta.calloutType) || 'note';
        newLine = `![${ctype.toUpperCase()}] ${content}`;
        offsetDelta = ctype.length + 4;
        break;
      }
      case 'image': {
        const alt = (meta && meta.alt) || 'Image';
        const src = (meta && meta.src) || 'https://picsum.photos/seed/editor/600/300';
        newLine = `![${alt}](${src})`;
        this._caretOffset = 0;
        break;
      }
    }

    this._lines[this._caretLine] = newLine;
    if (offsetDelta) this._caretOffset += offsetDelta;
    this._render();
  }

  /* ─── Setting Changes ─── */

  setLineStyle(key, value) {
    const lineEl = this._getLineElement();
    if (!lineEl) return;
    if (key === 'align') {
      lineEl.style.textAlign = value;
    }
  }

  setInlineStyle(key, value) {
    const sel = window.getSelection();
    if (!sel.rangeCount) return;
    let node = sel.getRangeAt(0).startContainer;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    let el = node;
    while (el && el !== this.editorEl) {
      if (el.hasAttribute && el.hasAttribute('data-rte-inline')) {
        if (el.getAttribute('data-rte-inline') === 'highlight' && key === 'color') {
          el.setAttribute('data-highlight-color', value);
        }
        if (el.getAttribute('data-rte-inline') === 'link' && key === 'url') {
          el.setAttribute('data-url', value);
          const a = el.querySelector('a');
          if (a) a.setAttribute('href', value);
          const closeMarker = el.querySelector('.rte-marker:last-child');
          if (closeMarker) closeMarker.textContent = `](${value})`;
        }
        break;
      }
      el = el.parentElement;
    }
  }

  setBlockSetting(key, value) {
    this._syncModel();
    this._saveCaretPosition();
    const line = this._lines[this._caretLine] || '';
    const formats = this.getActiveFormats();
    const bt = formats.block.type;

    if (bt === 'heading' && key === 'level') {
      const content = line.replace(/^#{1,6}\s+/, '');
      this._lines[this._caretLine] = '#'.repeat(value) + ' ' + content;

      const prefix = '#'.repeat(value) + ' ';
      const delta = prefix.length - (line.match(/^#{1,6}\s+/)?.[0].length || 0);
      this._caretOffset += delta;
      this._render();
      return;
    }

    if (bt === 'unordered-list' && key === 'bullet') {
      const content = line.replace(/^[-*+]\s+/, '');
      this._lines[this._caretLine] = value + ' ' + content;
      this._render();
      return;
    }

    if (bt === 'ordered-list' && key === 'separator') {
      const m = line.match(/^(\d+)[.)]\s+(.*)/);
      if (m) {
        this._lines[this._caretLine] = m[1] + value + ' ' + m[2];
        this._render();
      }
      return;
    }

    if (bt === 'task-list' && key === 'checked') {
      const m = line.match(/^[-*+]\s+\[([ xX])\]\s+(.*)/);
      if (m) {
        const ch = value ? 'x' : ' ';
        this._lines[this._caretLine] = line.replace(/^[-*+]\s+\[([ xX])\]/, `[-*+] [${ch}]`);
        // Preserve original bullet char
        const bullet = line[0];
        this._lines[this._caretLine] = bullet + ' [' + ch + '] ' + m[2];
        this._render();
      }
      return;
    }

    if (bt === 'code-block' && key === 'language') {
      this._lines[this._caretLine] = '```' + value;
      this._render();
      return;
    }

    if (bt === 'callout' && key === 'calloutType') {
      const m = line.match(/^(!?>|!\[[^\]]+\]\s)(.*)/);
      if (m) {
        const content = m[2];
        this._lines[this._caretLine] = `![${value.toUpperCase()}] ${content}`;
        this._render();
      }
      return;
    }

    if (bt === 'image' && key === 'src') {
      const m = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (m) {
        this._lines[this._caretLine] = `![${m[1]}](${value})`;
        this._render();
      }
      return;
    }

    if (bt === 'image' && key === 'alt') {
      const m = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (m) {
        this._lines[this._caretLine] = `![${value}](${m[2]})`;
        this._render();
      }
      return;
    }
  }

  _getLineElement() {
    const sel = window.getSelection();
    if (!sel.rangeCount) return null;
    let node = sel.getRangeAt(0).startContainer;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    let lineEl = node;
    while (lineEl && lineEl.parentElement !== this.editorEl) {
      lineEl = lineEl.parentElement;
    }
    return (lineEl && lineEl.parentElement === this.editorEl) ? lineEl : null;
  }

  /* ─── Public API ─── */

  getContent() {
    this._syncModel();
    return this._lines.join('\n');
  }

  setContent(text) {
    this._lines = (text || '').split('\n');
    if (this._lines.length === 0) this._lines = [''];
    this._caretLine = this._lines.length - 1;
    this._caretOffset = this._lines[this._caretLine].length;
    this._render();
  }

  getActiveFormats() {
    this._syncModel();
    this._saveCaretPosition();
    const inline = new Set();
    let blockType = 'paragraph';
    let blockMeta = {};

    const sel = window.getSelection();
    if (sel.rangeCount) {
      let node = sel.getRangeAt(0).startContainer;
      if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      let el = node;
      while (el && el !== this.editorEl) {
        if (el.hasAttribute && el.hasAttribute('data-rte-inline')) {
          inline.add(el.getAttribute('data-rte-inline'));
        }
        el = el.parentElement;
      }
      let lineEl = node;
      while (lineEl && lineEl.parentElement !== this.editorEl) lineEl = lineEl.parentElement;
      if (lineEl && lineEl.parentElement === this.editorEl) {
        blockType = lineEl.getAttribute('data-rte-block') || 'paragraph';
        try { blockMeta = JSON.parse(lineEl.getAttribute('data-rte-meta') || '{}'); } catch(e) { blockMeta = {}; }
      }
    }

    return { inline, block: { type: blockType, meta: blockMeta } };
  }

  focus() {
    this.editorEl.focus();
  }

  destroy() {
    this.editorEl.removeEventListener('keydown', this._h.keyDown);
    this.editorEl.removeEventListener('beforeinput', this._h.beforeInput);
    this.editorEl.removeEventListener('input', this._h.input);
    this.editorEl.removeEventListener('focus', this._h.focus);
    this.editorEl.removeEventListener('blur', this._h.blur);
    document.removeEventListener('selectionchange', this._h.selectionChange);
    this.root.innerHTML = '';
    this.root.classList.remove('rte-container', 'is-focused', 'has-content');
  }
}