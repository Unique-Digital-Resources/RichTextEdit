// js/widgets/highlight.js
export default {
  name: 'highlight',
  type: 'inline',
  subtype: 'marker',
  openMarker: '==',
  closeMarker: '==',
  cssClass: 'rte-inline-highlight',
  settings: [
    { key: 'color', label: 'Color', type: 'select', options: [
      { value: 'yellow', label: 'Yellow' },
      { value: 'red', label: 'Red' },
      { value: 'green', label: 'Green' },
      { value: 'blue', label: 'Blue' },
      { value: 'purple', label: 'Purple' },
      { value: 'orange', label: 'Orange' }
    ], defaultValue: 'yellow' }
  ],
  render(innerHtml) {
    return `<span class="rte-inline-highlight" data-rte-inline="highlight" data-highlight-color="yellow"><span class="rte-marker">==</span><span class="rte-inline-content"><mark>${innerHtml}</mark></span><span class="rte-marker">==</span></span>`;
  }
};