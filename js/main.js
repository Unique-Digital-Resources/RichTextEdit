// js/main.js
import { EditorCore } from './core.js';

/**
 * RichTextEditor — Public API
 *
 * Usage:
 *   const editor = new RichTextEditor({
 *     root: document.getElementById('editor-root'),
 *     placeholder: 'Start writing...',
 *     onChange: () => console.log('changed')
 *   });
 *
 *   editor.getContent();
 *   editor.setContent(str);
 *   editor.getActiveFormats();
 *   editor.toggleInline('bold');
 *   editor.setBlock('heading', { level: 2 });
 *   editor.setInlineStyle('color', 'red');
 *   editor.setBlockSetting('level', 3);
 *   editor.setLineStyle('align', 'center');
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
      placeholder: options.placeholder || '',
      onChange: options.onChange || null
    });

    this._core.init();
  }

  getContent() {
    return this._core.getContent();
  }

  setContent(text) {
    this._core.setContent(text);
    return this;
  }

  getActiveFormats() {
    return this._core.getActiveFormats();
  }

  toggleInline(widgetName) {
    this._core.toggleInline(widgetName);
    return this;
  }

  setBlock(widgetName, meta) {
    this._core.setBlock(widgetName, meta);
    return this;
  }

  setInlineStyle(key, value) {
    this._core.setInlineStyle(key, value);
    return this;
  }

  setBlockSetting(key, value) {
    this._core.setBlockSetting(key, value);
    return this;
  }

  setLineStyle(key, value) {
    this._core.setLineStyle(key, value);
    return this;
  }

  focus() {
    this._core.focus();
    return this;
  }

  destroy() {
    this._core.destroy();
  }
}