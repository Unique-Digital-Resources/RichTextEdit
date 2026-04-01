// js/core.js

import { parseLine } from './parser.js';
import { renderDocument } from './renderer.js';

/**
 * EditorCore — Internal engine
 *
 * Manages the contenteditable div, caret tracking,
 * model sync, and delegates parsing / rendering.
 */
export class EditorCore {

  constructor(options) {
    this.root = options.root;
    this.placeholder = options.placeholder || '';

    // Document model — each entry is a raw-text line (markers included)
    this._lines = [''];

    // Caret position in source-text coordinates
    this._caretLine = 0;
    this._caretOffset = 0;

    // UI flags
    this._isFocused = false;
    this._renderScheduled = false;

    // Bound handlers (stored for cleanup)
    this._h = {};
  }

  /* -------------------------------------------------
     Init
     ------------------------------------------------- */

  init() {
    this._createDOM();
    this._bindEvents();
    this._render();
  }

  /* -------------------------------------------------
     DOM creation
     ------------------------------------------------- */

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

  /* -------------------------------------------------
     Events
     ------------------------------------------------- */

  _bindEvents() {
    this._h.keyDown       = (e) => this._onKeyDown(e);
    this._h.beforeInput   = (e) => this._onBeforeInput(e);
    this._h.input         = ()  => this._onInput();
    this._h.selectionChange = () => this._onSelectionChange();
    this._h.focus         = ()  => this._onFocus();
    this._h.blur          = ()  => this._onBlur();

    this.editorEl.addEventListener('keydown', this._h.keyDown);
    this.editorEl.addEventListener('beforeinput', this._h.beforeInput);
    this.editorEl.addEventListener('input', this._h.input);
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

  _onKeyDown(e) {
    // Enter — insert a new line in the model directly
    // so the browser never touches the DOM structure.
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this._insertNewLine();
      return;
    }
  }

  _onBeforeInput(e) {
    // Reserved for future intercepts (paste normalisation, etc.)
    // Enter is already handled in keyDown.
  }

  _onInput() {
    // The browser has already mutated the DOM.
    // Read it back into the model, save caret, then schedule a re-render.
    this._syncModel();
    this._saveCaretPosition();
    this._scheduleRender();
  }

  _onSelectionChange() {
    if (!this._isFocused) return;
    // Only update marker visibility — no full render needed.
    this._updateActiveStates();
  }

  /* -------------------------------------------------
     Model sync  (DOM → _lines)
     ------------------------------------------------- */

  _syncModel() {
    this._lines = this._extractLines();
    if (this._lines.length === 0) this._lines = [''];
    this._updatePlaceholder();
  }

  /**
   * Walk the top-level children of the editor element
   * and return an array of raw-text strings (one per line).
   */
  _extractLines() {
    const lines = [];
    for (const child of this.editorEl.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        lines.push(child.textContent);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName === 'BR') {
          lines.push('');
        } else {
          // Any block-level element (our .rte-line divs, or whatever
          // the browser may have created). textContent includes marker
          // text which is exactly what we want — it IS the source.
          lines.push(child.textContent || '');
        }
      }
    }
    return lines;
  }

  /* -------------------------------------------------
     Caret management
     ------------------------------------------------- */

  /**
   * Save current caret position as (lineIndex, sourceOffset).
   *
   * Strategy: create a Range from the start of the containing line
   * element to the caret, then use Range.toString() length as the
   * source-text offset. This counts ALL characters including marker
   * text, which matches our model.
   */
  _saveCaretPosition() {
    const sel = window.getSelection();
    if (!sel.rangeCount) return;

    const range = sel.getRangeAt(0);

    // Walk up to find the top-level line element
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

    // Measure text from start of line element to caret
    const measure = document.createRange();
    measure.setStart(lineEl, 0);
    measure.setEnd(range.startContainer, range.startOffset);
    this._caretOffset = measure.toString().length;
  }

  /**
   * Restore caret from (_caretLine, _caretOffset) into the
   * freshly-rendered DOM.
   *
   * Walks all text nodes inside the target line element in document
   * order, accumulating their lengths (markers included). When the
   * accumulated count reaches the target offset, places the caret
   * inside that text node.
   */
  _restoreCaret() {
    // Clamp to valid range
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
      // Empty line — place before <br> or at start of div
      const br = lineEl.querySelector('br');
      if (br) {
        range.setStartBefore(br);
      } else {
        range.setStart(lineEl, 0);
      }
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
        return {
          node: textNode,
          offset: Math.min(targetOffset - accumulated, len)
        };
      }
      accumulated += len;
      textNode = walker.nextNode();
    }

    // Target is at or past the end — return end of last text node
    walker.currentNode = container;
    let last = null;
    let n;
    while ((n = walker.nextNode())) last = n;
    if (last) {
      return { node: last, offset: last.textContent.length };
    }
    return null;
  }

  /* -------------------------------------------------
     Active states  (marker visibility)
     ------------------------------------------------- */

  /**
   * Walk UP from the caret node to find:
   *  1. The containing inline widget → add .rte-active
   *  2. The containing line element    → add .rte-active
   *
   * Only the innermost inline widget is activated,
   * so its markers appear but siblings' markers stay hidden.
   */
  _updateActiveStates() {
    this._clearActiveStates();

    const sel = window.getSelection();
    if (!sel.rangeCount) return;

    let node = sel.getRangeAt(0).startContainer;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;

    // Activate containing inline widget (innermost only)
    let el = node;
    while (el && el !== this.editorEl) {
      if (el.classList.contains('rte-inline-bold') ||
          el.classList.contains('rte-inline-highlight')) {
        el.classList.add('rte-active');
        break;
      }
      el = el.parentElement;
    }

    // Activate containing line element (for block widget markers)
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
    for (let i = 0; i < list.length; i++) {
      list[i].classList.remove('rte-active');
    }
  }

  /* -------------------------------------------------
     Render
     ------------------------------------------------- */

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
      // Graceful fallback: show raw text
      console.error('[RichTextEditor] render error:', err);
      this.editorEl.innerHTML = this._lines
        .map(l => `<div>${l || '<br>'}</div>`)
        .join('');
    }

    if (this._isFocused) {
      this._restoreCaret();
      this._updateActiveStates();
    }

    this._updatePlaceholder();
  }

  /* -------------------------------------------------
     Line operations (model-level, no DOM mutation)
     ------------------------------------------------- */

  _insertNewLine() {
    // Read current state from DOM before we modify the model
    this._syncModel();
    this._saveCaretPosition();

    const line = this._lines[this._caretLine] || '';
    const before = line.substring(0, this._caretOffset);
    const after  = line.substring(this._caretOffset);

    this._lines[this._caretLine] = before;
    this._lines.splice(this._caretLine + 1, 0, after);

    this._caretLine += 1;
    this._caretOffset = 0;

    this._render();
  }

  /* -------------------------------------------------
     Placeholder
     ------------------------------------------------- */

  _updatePlaceholder() {
    const hasContent = this._lines.some(l => l.length > 0);
    this.root.classList.toggle('has-content', hasContent);
  }

  /* -------------------------------------------------
     Public API
     ------------------------------------------------- */

  getContent() {
    this._syncModel();
    return this._lines.join('\n');
  }

  setContent(text) {
    this._lines = (text || '').split('\n');
    if (this._lines.length === 0) this._lines = [''];

    // Place caret at end of last line
    this._caretLine = this._lines.length - 1;
    this._caretOffset = this._lines[this._caretLine].length;

    this._render();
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