// js/widgets/index.js
import bold from './bold.js';
import italic from './italic.js';
import underline from './underline.js';
import strikethrough from './strikethrough.js';
import highlight from './highlight.js';
import codeInline from './code-inline.js';
import link from './link.js';
import subscript from './subscript.js';
import superscript from './superscript.js';

import paragraph from './paragraph.js';
import heading from './heading.js';
import blockquote from './blockquote.js';
import unorderedList from './unordered-list.js';
import orderedList from './ordered-list.js';
import taskList from './task-list.js';
import codeBlock from './code-block.js';
import horizontalRule from './horizontal-rule.js';
import table from './table.js';
import callout from './callout.js';
import image from './image.js';

const allInline = [bold, italic, underline, strikethrough, highlight, codeInline, link, subscript, superscript];
const allBlock = [codeBlock, horizontalRule, table, heading, callout, blockquote, taskList, orderedList, unorderedList, image, paragraph];

const inlineWidgets = [...allInline].sort((a, b) => {
  const aLen = (a.openMarker || '').length;
  const bLen = (b.openMarker || '').length;
  return bLen - aLen;
});

const blockWidgets = [...allBlock].sort((a, b) => (b.priority || 0) - (a.priority || 0));

const widgetMap = new Map();
[...allInline, ...allBlock].forEach(w => widgetMap.set(w.name, w));

export { inlineWidgets, blockWidgets, allInline, allBlock };
export function getWidgetByName(name) { return widgetMap.get(name) || null; }
export function getInlineWidgets() { return inlineWidgets; }
export function getBlockWidgets() { return blockWidgets; }
export function getAllWidgets() { return [...allInline, ...allBlock]; }