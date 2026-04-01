// js/widgets.js

/**
 * Widget definitions — structure, classes, and HTML templates.
 *
 * The renderer delegates to these definitions to produce the
 * correct DOM structure for each widget type.
 *
 * blockWidgets[type].markerHTML(escapedMarkerText) → string
 *   Returns the HTML that replaces the raw block marker.
 *
 * inlineWidgets[type] → { className, marker }
 *   The renderer wraps inner content with className and
 *   inserts the marker string in two .rte-marker spans.
 */

export const blockWidgets = {

  header: {
    className: 'rte-block-header',

    attrs(block) {
      return ` data-level="${block.level}"`;
    },

    markerHTML(escapedMarkerText) {
      return `<span class="rte-marker">${escapedMarkerText}</span>`;
    }
  },

  list: {
    className: 'rte-block-list',

    attrs() {
      return '';
    },

    markerHTML() {
      return '<span class="rte-list-bullet">\u2022</span>'
           + '<span class="rte-marker">- </span>';
    }
  },

  break: {
    className: 'rte-block-break',

    attrs() {
      return '';
    },

    markerHTML(escapedMarkerText) {
      return `<span class="rte-marker">${escapedMarkerText}</span>`
           + '<div class="rte-break-visual"></div>';
    }
  }
};

export const inlineWidgets = {

  bold: {
    className: 'rte-inline-bold',
    marker: '**'
  },

  highlight: {
    className: 'rte-inline-highlight',
    marker: '=='
  }
};