// js/parser.js
import { inlineWidgets, blockWidgets } from './widgets/index.js';

/**
 * Parse the full document (array of raw-text lines)
 * into an array of per-line parsed data.
 */
export function parseDocument(lines) {
  const result = [];
  let i = 0;
  while (i < lines.length) {
    let matched = false;
    for (const widget of blockWidgets) {
      const parsed = widget.parse(lines[i], i, lines);
      if (parsed && parsed.lines) {
        for (const lineData of parsed.lines) {
          const inlineNodes = lineData.content !== undefined
            ? parseInline(lineData.content, inlineWidgets)
            : null;
          result.push({ ...lineData, inlineNodes, renderBlock: parsed.renderBlock || null });
        }
        i += parsed.consumedCount;
        matched = true;
        break;
      }
    }
    if (!matched) {
      const inlineNodes = parseInline(lines[i], inlineWidgets);
      result.push({
        marker: '',
        content: lines[i],
        cssClass: 'rte-block-paragraph',
        blockType: 'paragraph',
        meta: { align: 'left' },
        inlineNodes,
        renderBlock: null
      });
      i++;
    }
  }
  return result;
}

/**
 * Parse inline markers in a single text string.
 * Returns an array of nodes: { type: 'text', content }
 * or { type: widgetName, widget, children, matchData }.
 */
export function parseInline(text, widgets, depth) {
  if (depth === undefined) depth = 0;
  if (depth > 30) return [{ type: 'text', content: text }];

  let earliest = null;

  for (const widget of widgets) {
    if (widget.subtype === 'marker') {
      const idx = text.indexOf(widget.openMarker);
      if (idx < 0) continue;
      const searchFrom = idx + widget.openMarker.length;
      const closeIdx = text.indexOf(widget.closeMarker, searchFrom);
      if (closeIdx < 0) continue;
      if (!earliest || idx < earliest.start) {
        earliest = {
          widget,
          start: idx,
          end: closeIdx + widget.closeMarker.length,
          innerStart: idx + widget.openMarker.length,
          innerEnd: closeIdx,
          innerText: text.substring(idx + widget.openMarker.length, closeIdx),
          openMarker: widget.openMarker,
          closeMarker: widget.closeMarker,
          match: null
        };
      }
    } else if (widget.subtype === 'pattern') {
      widget.pattern.lastIndex = 0;
      const m = widget.pattern.exec(text);
      if (!m) continue;
      const innerGroup = widget.innerGroup || 1;
      const innerText = m[innerGroup] || '';
      const innerStartInMatch = m[0].indexOf(innerText);
      const innerEndInMatch = innerStartInMatch + innerText.length;
      if (!earliest || m.index < earliest.start) {
        earliest = {
          widget,
          start: m.index,
          end: m.index + m[0].length,
          innerStart: m.index + innerStartInMatch,
          innerEnd: m.index + innerEndInMatch,
          innerText,
          match: m,
          openMarker: m[0].substring(0, innerStartInMatch),
          closeMarker: m[0].substring(innerEndInMatch)
        };
      }
    }
  }

  if (!earliest) return [{ type: 'text', content: text }];

  const before = text.substring(0, earliest.start);
  const after = text.substring(earliest.end);

  const beforeNodes = before ? parseInline(before, widgets, depth + 1) : [];
  const afterNodes = after ? parseInline(after, widgets, depth + 1) : [];
  const innerNodes = parseInline(earliest.innerText, widgets, depth + 1);

  return [
    ...beforeNodes,
    { type: earliest.widget.name, widget: earliest.widget, children: innerNodes, matchData: earliest },
    ...afterNodes
  ];
}