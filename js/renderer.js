// js/renderer.js

import { parseLine } from './parser.js';
import { blockWidgets, inlineWidgets } from './widgets.js';

/**
 * Renderer — converts the document model (array of raw-text lines)
 * into a single HTML string ready for innerHTML assignment.
 *
 * Exported:
 *   renderDocument(lines) → HTML string
 */

export function renderDocument(lines) {
  return lines.map(raw => renderLine(raw)).join('');
}

/* -------------------------------------------------
   Line rendering
   ------------------------------------------------- */

function renderLine(rawLine) {
  const parsed = parseLine(rawLine);

  if (parsed.block) {
    const w = blockWidgets[parsed.block.type];
    const markerText = rawLine.slice(0, parsed.contentStart);
    const attrs      = w.attrs(parsed.block);
    const markerHTML = w.markerHTML(esc(markerText));
    const contentHTML = renderSegments(parsed.segments);

    return `<div class="rte-line ${w.className}"${attrs}>`
         + markerHTML
         + contentHTML
         + '</div>';
  }

  // Plain line — no block widget
  const contentHTML = renderSegments(parsed.segments);

  // <br> guarantees the div has height and accepts the caret
  return `<div class="rte-line">${contentHTML || '<br>'}</div>`;
}

/* -------------------------------------------------
   Inline segment rendering (recursive)
   ------------------------------------------------- */

function renderSegments(segments) {
  return segments.map(s => renderSegment(s)).join('');
}

function renderSegment(seg) {
  // Plain text — just escape and emit
  if (seg.type === 'text') {
    return esc(seg.text);
  }

  // Look up widget definition
  const w = inlineWidgets[seg.type];
  if (!w) return '';

  const innerHTML = renderSegments(seg.segments);

  return '<span class="' + w.className + '">'
       + '<span class="rte-marker">' + esc(w.marker) + '</span>'
       + innerHTML
       + '<span class="rte-marker">' + esc(w.marker) + '</span>'
       + '</span>';
}

/* -------------------------------------------------
   HTML entity escaping
   ------------------------------------------------- */

function esc(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}