/**
 * Markdown template tag for code-heavy content: like `String.raw` (so C escapes such as
 * "\n" or "\x0b" stay verbatim), but `\`` becomes a plain backtick so fenced code blocks
 * and inline code can be written inside template literals.
 */
export const md = (s: TemplateStringsArray, ...v: unknown[]): string => String.raw(s, ...v).replace(/\\`/g, '`');
