// js/widgets/helpers.js
export function createMarkerInline(name, openMarker, closeMarker, tag, extraAttrs = '') {
  const cssClass = `rte-inline-${name}`;
  return {
    name,
    type: 'inline',
    subtype: 'marker',
    openMarker,
    closeMarker,
    cssClass,
    settings: [],
    render(innerHtml, matchData) {
      return `<span class="${cssClass}" data-rte-inline="${name}"${extraAttrs ? ' ' + extraAttrs : ''}><span class="rte-marker">${openMarker}</span><span class="rte-inline-content"><${tag}>${innerHtml}</${tag}></span><span class="rte-marker">${closeMarker}</span></span>`;
    },
    // Allow widgets to handle their own events
    handleEvent(event, element, editor) {
      // Default: no special handling
      return false;
    }
  };
}

export function createBlockWidget(name, priority, detectFn, settings = []) {
  return {
    name,
    type: 'block',
    priority,
    parse: detectFn,
    settings,
    renderBlock: null,
    // Allow widgets to handle their own events
    handleEvent(event, element, editor) {
      // Default: no special handling
      return false;
    }
  };
}