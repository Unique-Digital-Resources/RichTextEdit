// js/parser.js

/**
 * Line-level and inline-level syntax parser.
 *
 * Exports:
 *   parseLine(rawLine) → ParsedLine
 *
 * ParsedLine:
 *   {
 *     block:        BlockWidget | null,
 *     contentStart: number,        // offset in rawLine where content begins
 *     segments:     Segment[]      // parsed inline segments of the content
 *   }
 *
 * BlockWidget:
 *   { type: 'header', level: 1|2|3, markerLength: number }
 *   { type: 'list',   markerLength: number }
 *   { type: 'break' }
 *
 * Segment (recursive):
 *   { type: 'text',      text: string }
 *   { type: 'bold',      segments: Segment[] }
 *   { type: 'highlight', segments: Segment[] }
 */

/* -------------------------------------------------
   Inline marker definitions
   ------------------------------------------------- */

const INLINE_MARKERS = [
  { type: 'bold',      open: '**', close: '**' },
  { type: 'highlight', open: '==', close: '==' },
];

/* -------------------------------------------------
   Public API
   ------------------------------------------------- */

/**
 * Parse a single raw-text line (including any block markers)
 * into a structured representation for the renderer.
 */
export function parseLine(rawLine) {
  const block = detectBlock(rawLine);

  // Break lines consume the entire line — no content, no inline segments.
  if (block && block.type === 'break') {
    return { block, contentStart: 0, segments: [] };
  }

  const contentStart = block ? block.markerLength : 0;
  const content = rawLine.slice(contentStart);
  const segments = parseInline(content);

  return { block, contentStart, segments };
}

/* -------------------------------------------------
   Block detection
   ------------------------------------------------- */

function detectBlock(line) {
  // Header: 1–3 hash characters followed by a space
  const headerMatch = line.match(/^(#{1,3})\s/);
  if (headerMatch) {
    return {
      type: 'header',
      level: headerMatch[1].length,
      markerLength: headerMatch[0].length,   // includes trailing space
    };
  }

  // List: dash followed by a space
  if (line.startsWith('- ')) {
    return {
      type: 'list',
      markerLength: 2,
    };
  }

  // Break: exactly "---" (trailing whitespace ignored)
  if (line.trimEnd() === '---') {
    return {
      type: 'break',
      markerLength: line.length,
    };
  }

  return null;
}

/* -------------------------------------------------
   Inline parsing  (recursive descent)
   ------------------------------------------------- */

/**
 * Walk `text` left-to-right, converting inline marker pairs
 * into nested Segment trees.  Plain runs become text segments.
 *
 * Same-type markers never nest — the first closing marker wins.
 * Different-type markers may nest freely.
 *
 * Example:  "a **b ==c== d** e"
 *   → text("a ")
 *   → bold( text("b "), highlight( text("c") ), text(" d") )
 *   → text(" e")
 */
function parseInline(text) {
  if (!text) return [];

  const segments = [];
  let buf = '';        // accumulates characters for the next text segment
  let i = 0;

  while (i < text.length) {
    let matched = false;

    for (const m of INLINE_MARKERS) {
      if (!text.startsWith(m.open, i)) continue;

      const closeIdx = findClosing(text, m.close, i + m.open.length);
      if (closeIdx === -1) continue;   // no valid closing marker → treat as plain

      // Flush any accumulated plain text
      if (buf) {
        segments.push({ type: 'text', text: buf });
        buf = '';
      }

      // Recursively parse the inner content
      const inner = text.slice(i + m.open.length, closeIdx);
      segments.push({ type: m.type, segments: parseInline(inner) });

      i = closeIdx + m.close.length;
      matched = true;
      break;   // don't check other marker types at this position
    }

    if (!matched) {
      buf += text[i];
      i++;
    }
  }

  // Flush remaining plain text
  if (buf) {
    segments.push({ type: 'text', text: buf });
  }

  return segments;
}

/**
 * Find the next occurrence of `marker` in `text` starting at `startPos`
 * such that the content between `startPos` and the found position is
 * non-empty and contains at least one non-whitespace character.
 *
 * Returns the index of the closing marker, or -1 if none found.
 */
function findClosing(text, marker, startPos) {
  let pos = startPos;

  while (true) {
    const idx = text.indexOf(marker, pos);
    if (idx === -1) return -1;

    const inner = text.slice(startPos, idx);

    // Reject empty or whitespace-only content
    if (inner.length > 0 && inner.trim().length > 0) {
      return idx;
    }

    // Skip this candidate, keep looking
    pos = idx + marker.length;
  }
}