// js/widgets/code-block.js
import { createBlockWidget } from './helpers.js';

const LANGUAGES = [
  'text', 'javascript', 'typescript', 'python', 'html', 'css', 'scss',
  'json', 'xml', 'yaml', 'markdown', 'bash', 'shell', 'sql', 'java',
  'c', 'cpp', 'csharp', 'go', 'rust', 'php', 'ruby', 'swift', 'kotlin'
];

export default createBlockWidget('code-block', 100, (line, lineIndex, allLines) => {
  const match = line.match(/^```(\w*)/);
  if (!match) return null;
  const lang = match[1] || 'text';
  const lines = [{
    marker: '```' + lang,
    content: '',
    cssClass: 'rte-block-code-fence',
    blockType: 'code-block',
    meta: { position: 'open', language: lang }
  }];
  let i = lineIndex + 1;
  while (i < allLines.length && !allLines[i].match(/^```$/)) {
    lines.push({
      marker: '',
      content: allLines[i],
      cssClass: 'rte-block-code-content',
      blockType: 'code-block',
      meta: { position: 'content', language: lang }
    });
    i++;
  }
  if (i < allLines.length) {
    lines.push({
      marker: '```',
      content: '',
      cssClass: 'rte-block-code-fence',
      blockType: 'code-block',
      meta: { position: 'close', language: lang }
    });
    i++;
  }
  return { consumedCount: lines.length, lines, meta: { language: lang } };
}, [
  { key: 'language', label: 'Language', type: 'select', options: LANGUAGES.map(l => ({ value: l, label: l })), defaultValue: 'text' }
]);