// js/main.js

import { EditorCore } from './core.js';

/**
 * RichTextEditor — Public API
 *
 * Usage:
 *   const editor = new RichTextEditor({
 *     root: document.getElementById('editor-root'),
 *     placeholder: 'Start writing...'
 *   });
 *
 *   editor.getContent();   // raw text with markers
 *   editor.setContent(str); // set content
 *   editor.focus();
 *   editor.destroy();
 */
export class RichTextEditor {

  constructor(options = {}) {
    if (!options.root) {
      throw new Error('RichTextEditor: "root" option is required (DOM element).');
    }

    this._core = new EditorCore({
      root: options.root,
      placeholder: options.placeholder || ''
    });

    this._core.init();
  }

  /**
   * Return the full raw text content including all syntax markers.
   * Lines are separated by \n.
   */
  getContent() {
    return this._core.getContent();
  }

  /**
   * Replace editor content with raw text.
   * Lines should be separated by \n.
   * Returns this for chaining.
   */
  setContent(text) {
    this._core.setContent(text);
    return this;
  }

  /**
   * Focus the editing area.
   * Returns this for chaining.
   */
  focus() {
    this._core.focus();
    return this;
  }

  /**
   * Tear down the editor: remove DOM, unbind events.
   */
  destroy() {
    this._core.destroy();
  }
}