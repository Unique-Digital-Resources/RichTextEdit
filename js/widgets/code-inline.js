// js/widgets/code-inline.js
export default {
  name: 'code-inline',
  type: 'inline',
  subtype: 'marker',
  openMarker: '`',
  closeMarker: '`',
  cssClass: 'rte-inline-code-inline',
  settings: [],
  render(innerHtml, matchData) {
    return `<span class="rte-inline-code-inline" data-rte-inline="code-inline"><span class="rte-marker">\`</span><span class="rte-inline-content"><code>${innerHtml}</code></span><span class="rte-marker">\`</span></span>`;
  },
  handleEvent(event, element, editor) {
    return false;
  }
};