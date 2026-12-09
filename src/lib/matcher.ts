// Comment matching shared by the rule editor (live preview) and the webhook.
export type MatchMode = 'any' | 'contains' | 'exact';

export type MatchableRule = {
  matchMode?: MatchMode;
  keywords?: string[];
  excludeWords?: string[];
  triggerKeyword?: string; // legacy single keyword
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/^@+/, '')
    .trim();

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** True when `needle` appears in `text` as a whole word or phrase. */
function hasWord(text: string, needle: string) {
  if (!needle) return false;
  // Letters/digits on either side mean it is part of a bigger word.
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escape(needle)}($|[^\\p{L}\\p{N}])`, 'u').test(text);
}

/** Word-start match so plurals and stretched words count ("links", "linkkk") but "blinking" doesn't. */
function startsWord(text: string, needle: string) {
  return needle.length >= 3 && new RegExp(`(^|[^\\p{L}\\p{N}])${escape(needle)}`, 'u').test(text);
}

export function ruleKeywords(rule: MatchableRule): string[] {
  const list = rule.keywords && rule.keywords.length ? rule.keywords : (rule.triggerKeyword || '').split(',');
  return list.map(norm).filter((k) => k && k !== '*');
}

export function ruleMode(rule: MatchableRule): MatchMode {
  if (rule.matchMode) return rule.matchMode;
  return (rule.triggerKeyword || '').trim() === '*' ? 'any' : 'contains';
}

/** Returns the keyword that matched, '*' for any-word rules, or null. */
export function matchComment(rule: MatchableRule, rawText: string): string | null {
  const text = norm(rawText || '');
  if (!text) return null;

  for (const ex of (rule.excludeWords || []).map(norm).filter(Boolean)) {
    if (hasWord(text, ex)) return null;
  }

  const mode = ruleMode(rule);
  if (mode === 'any') return '*';

  for (const k of ruleKeywords(rule)) {
    if (mode === 'exact' ? text === k : hasWord(text, k) || startsWord(text, k)) return k;
  }
  return null;
}
