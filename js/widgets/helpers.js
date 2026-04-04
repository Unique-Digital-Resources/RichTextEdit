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
    render(innerHtml) {
      return `<span class="${cssClass}" data-rte-inline="${name}"${extraAttrs ? ' ' + extraAttrs : ''}><span class="rte-marker">${openMarker}</span><span class="rte-inline-content"><${tag}>${innerHtml}</${tag}></span><span class="rte-marker">${closeMarker}</span></span>`;
    }
  };
}

export function createBlockWidget(name, priority, detectFn, settings = []) {
  return { name, type: 'block', priority, parse: detectFn, settings, renderBlock: null };
}