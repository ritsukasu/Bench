import { useMemo } from 'react';
import { tokenize } from '../lib/highlight';

export function CodeBlock({ code, language, className = '' }) {
  const lines = useMemo(() => {
    const rows = [[]];
    for (const token of tokenize(code, language)) {
      const parts = token.text.split('\n');
      parts.forEach((part, index) => {
        if (index > 0) rows.push([]);
        if (part) rows[rows.length - 1].push({ type: token.type, text: part });
      });
    }
    return rows;
  }, [code, language]);

  const gutterWidth = `${String(lines.length).length + 1}ch`;

  return (
    <pre className={`overflow-auto rounded-lg border border-line bg-canvas py-3 font-mono text-[12.5px] leading-[21px] ${className}`}>
      <code className="block min-w-max">
        {lines.map((tokens, index) => (
          <span key={index} className="flex pr-4">
            <span aria-hidden className="tabular sticky left-0 select-none bg-canvas pl-3 pr-4 text-right text-fg-muted/70" style={{ minWidth: `calc(${gutterWidth} + 28px)` }}>
              {index + 1}
            </span>
            <span className="whitespace-pre text-fg">
              {tokens.length ? tokens.map((token, tokenIndex) => (token.type === 'plain' ? token.text : <span key={tokenIndex} className={`tok-${token.type}`}>{token.text}</span>)) : '\u200b'}
            </span>
          </span>
        ))}
      </code>
    </pre>
  );
}
