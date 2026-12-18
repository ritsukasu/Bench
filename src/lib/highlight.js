export const languages = [
  { id: 'javascript', label: 'JavaScript', short: 'JS', extension: 'js', aliases: ['js', 'jsx', 'ts', 'tsx', 'typescript', 'mjs'] },
  { id: 'python', label: 'Python', short: 'PY', extension: 'py', aliases: ['py'] },
  { id: 'csharp', label: 'C#', short: 'C#', extension: 'cs', aliases: ['cs', 'c#', 'dotnet'] },
  { id: 'sql', label: 'SQL', short: 'SQL', extension: 'sql', aliases: ['postgres', 'mysql', 'sqlite', 'tsql'] },
  { id: 'html', label: 'HTML', short: 'HTML', extension: 'html', aliases: ['xml', 'svg', 'htm'] },
  { id: 'css', label: 'CSS', short: 'CSS', extension: 'css', aliases: ['scss', 'less'] },
];

export function resolveLanguage(name) {
  const key = (name || '').toLowerCase();
  return languages.find((language) => language.id === key || language.aliases.includes(key)) ?? null;
}

const words = (list, flags = 'y') => new RegExp(`(?:${list.split(' ').join('|')})(?![\\w$])`, flags);

const doubleQuoted = /"(?:\\.|[^"\\\n])*"?/y;
const singleQuoted = /'(?:\\.|[^'\\\n])*'?/y;
const number = /(?:0x[\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?[mMfFdDlLuUn]?)(?![\w$])/y;
const punctuation = /[{}()[\];,.:?!<>=+\-*/%&|^~@]+/y;

const grammars = {
  javascript: [
    ['comment', /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y],
    ['string', /`(?:\\[\s\S]|[^`\\])*`?/y],
    ['string', doubleQuoted],
    ['string', singleQuoted],
    ['number', number],
    ['keyword', words('async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield interface type enum implements as')],
    ['type', words('true false null undefined NaN Infinity')],
    ['function', /[A-Za-z_$][\w$]*(?=\s*\()/y],
    ['type', /[A-Z][\w$]*/y],
    ['plain', /[A-Za-z_$][\w$]*/y],
    ['punct', punctuation],
  ],
  python: [
    ['comment', /#[^\n]*/y],
    ['string', /[rRbBfFuU]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$))/y],
    ['string', /[rRbBfFuU]{0,2}"(?:\\.|[^"\\\n])*"?/y],
    ['string', /[rRbBfFuU]{0,2}'(?:\\.|[^'\\\n])*'?/y],
    ['attr', /@[\w.]+/y],
    ['number', number],
    ['keyword', words('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case')],
    ['type', words('True False None self cls')],
    ['function', /[A-Za-z_]\w*(?=\s*\()/y],
    ['type', /[A-Z]\w*/y],
    ['plain', /[A-Za-z_]\w*/y],
    ['punct', punctuation],
  ],
  csharp: [
    ['comment', /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y],
    ['string', /\$?@?"(?:""|\\.|[^"\\])*"?/y],
    ['string', /'(?:\\.|[^'\\\n])'?/y],
    ['attr', /\[(?=[A-Z]\w*(?:\(|\]))/y],
    ['number', number],
    ['keyword', words('abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach get goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed set sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using var virtual void volatile when where while with yield from select group by into orderby let join on equals')],
    ['type', words('bool byte char decimal double float int long object sbyte short string uint ulong ushort dynamic true false null nameof')],
    ['function', /[A-Za-z_]\w*(?=\s*(?:<[\w,\s]*>)?\s*\()/y],
    ['type', /[A-Z]\w*/y],
    ['plain', /[A-Za-z_]\w*/y],
    ['punct', punctuation],
  ],
  sql: [
    ['comment', /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y],
    ['string', /'(?:''|[^'])*'?/y],
    ['attr', /"(?:""|[^"])*"?|`[^`]*`?|\[[^\]\n]*\]/y],
    ['number', number],
    ['keyword', words('select from where and or not insert into values update set delete create alter drop table view index unique primary key foreign references join inner left right full outer cross on as group by order having limit offset distinct union all case when then else end with recursive over partition row_number rank dense_rank lag lead in is null like ilike between exists returning default constraint check asc desc begin commit rollback transaction cascade if fetch first rows only top', 'iy')],
    ['type', words('int integer bigint smallint serial bigserial text varchar char boolean bool date timestamp timestamptz numeric decimal real float uuid jsonb json true false', 'iy')],
    ['function', /[A-Za-z_]\w*(?=\s*\()/y],
    ['plain', /[A-Za-z_]\w*/y],
    ['punct', /[(),;.*=<>!+\-/%|]+/y],
  ],
  html: [
    ['comment', /<!--[\s\S]*?(?:-->|$)/y],
    ['keyword', /<!DOCTYPE[^>]*>/iy],
    ['punct', /<\/?(?=[A-Za-z])/y],
    ['keyword', /(?<=<\/?)[A-Za-z][\w-]*/y],
    ['attr', /[A-Za-z_:@][\w:.-]*(?=\s*=)/y],
    ['string', doubleQuoted],
    ['string', singleQuoted],
    ['punct', /\/?>|=/y],
    ['plain', /[^<>"'=\s]+/y],
  ],
  css: [
    ['comment', /\/\*[\s\S]*?(?:\*\/|$)/y],
    ['string', doubleQuoted],
    ['string', singleQuoted],
    ['keyword', /@[\w-]+/y],
    ['attr', /--?[A-Za-z][\w-]*(?=\s*:(?![:\w-]*\s*[{,]))/y],
    ['number', /#[\da-fA-F]{3,8}(?![\w-])/y],
    ['number', /-?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|%|ms|s|vh|vw|dvh|svh|ch|deg|fr|vmin|vmax)?(?![\w-])/y],
    ['keyword', /!important/y],
    ['function', /[A-Za-z-]+(?=\()/y],
    ['type', /[.#][A-Za-z_-][\w-]*/y],
    ['plain', /[A-Za-z_-][\w-]*/y],
    ['punct', /[{}();:,>+~*=[\]]+/y],
  ],
};

export function tokenize(code, languageId) {
  const grammar = grammars[resolveLanguage(languageId)?.id];
  if (!grammar) return [{ type: 'plain', text: code }];

  const tokens = [];
  const push = (type, text) => {
    const last = tokens[tokens.length - 1];
    if (last && last.type === type) last.text += text;
    else tokens.push({ type, text });
  };

  let position = 0;
  while (position < code.length) {
    let matched = false;
    for (const [type, pattern] of grammar) {
      pattern.lastIndex = position;
      const match = pattern.exec(code);
      if (match && match[0].length > 0) {
        push(type, match[0]);
        position += match[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      push('plain', code[position]);
      position += 1;
    }
  }
  return tokens;
}

export function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function highlightToHtml(code, languageId) {
  return tokenize(code, languageId)
    .map(({ type, text }) => (type === 'plain' ? escapeHtml(text) : `<span class="tok-${type}">${escapeHtml(text)}</span>`))
    .join('');
}
