// js/renderer.js
import { parseDocument } from './parser.js';

export function renderDocument(lines) {
  const parsed = parseDocument(lines);
  return parsed.map(renderLine).join('');
}

function renderLine(lineData) {
  if (lineData.renderBlock) {
    const blockHtml = lineData.renderBlock(lineData);
    const metaStr = JSON.stringify(lineData.meta || {});
    return `<div class="rte-line ${lineData.cssClass}" data-rte-block="${lineData.blockType}" data-rte-meta='${metaStr}'>${blockHtml}</div>`;
  }

  const contentHtml = lineData.inlineNodes
    ? renderInlineNodes(lineData.inlineNodes)
    : escapeHtml(lineData.content || '');

  const markerHtml = lineData.marker
    ? `<span class="rte-block-marker">${escapeHtml(lineData.marker)}</span>`
    : '';

  const needsBr = !contentHtml && !lineData.marker;
  const metaStr = JSON.stringify(lineData.meta || {});

  // Add meta attributes for ordered lists to the content element
  let contentExtraAttrs = '';
  if (lineData.blockType === 'ordered-list' && lineData.meta) {
    contentExtraAttrs = ` data-num="${lineData.meta.num || 1}" data-separator="${lineData.meta.separator || '.'}"`;
  }

  return `<div class="rte-line ${lineData.cssClass}" data-rte-block="${lineData.blockType}" data-rte-meta='${metaStr}'>${markerHtml}<span class="rte-block-content"${contentExtraAttrs}>${contentHtml}</span>${needsBr ? '<br>' : ''}</div>`;
}

function renderInlineNodes(nodes) {
  return nodes.map(node => {
    if (node.type === 'text') return escapeHtml(node.content);
    const innerHtml = renderInlineNodes(node.children);
    return node.widget.render(innerHtml, node.matchData);
  }).join('');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}