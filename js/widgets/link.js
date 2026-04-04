// js/widgets/link.js
export default {
  name: 'link',
  type: 'inline',
  subtype: 'pattern',
  pattern: /\[([^\]]+)\]\(([^)]+)\)/g,
  innerGroup: 1,
  cssClass: 'rte-inline-link',
  settings: [
    { key: 'url', label: 'URL', type: 'text' },
    { key: 'title', label: 'Tooltip', type: 'text' }
  ],
  render(innerHtml, matchData) {
    const url = matchData.match[2];
    return `<span class="rte-inline-link" data-rte-inline="link" data-url="${url}"><span class="rte-marker">[</span><span class="rte-inline-content"><a href="${url}" target="_blank" rel="noopener">${innerHtml}</a></span><span class="rte-marker">](${url})</span></span>`;
  }
};