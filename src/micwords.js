/* Assistant voice input, the words part (src/assistant.js uses it): fixes the delivery terms the browser's speech service mishears, gives it
   the same terms as hints where the browser takes them, and spots the spoken "clear that" that wipes what was captured so far. Pure, no page access. */
(function (root) {
  'use strict';
  const TERMS = ['Facilio', 'Claude', 'BRD', 'UAT', 'FTR', 'PMO', 'RAID log', 'go-live', 'hypercare', 'sign-off', 'kick-off', 'work order', 'state flow', 'change request'];
  const FIX = [
    [/\bfac(?:il|ill)(?:ity|i|ie|e)?[ -]?(?:o|oh|yo)\b/gi, 'Facilio'], [/\bfaci?lio\b/gi, 'Facilio'],
    [/\b(?:clawed|claud|clod)\b/gi, 'Claude'], [/\bcloud(?= (?:code|helper|desktop|connector|usage))/gi, 'Claude'],
    [/\bb\.? ?r\.? ?d\b/gi, 'BRD'], [/\bu\.? ?a\.? ?t\b/gi, 'UAT'], [/\bf\.? ?t\.? ?r\b/gi, 'FTR'], [/\bp\.? ?m\.? ?o\b/gi, 'PMO'],
    [/\b(?:raid|rate|raids?) log\b/gi, 'RAID log'], [/\bhyper ?care\b/gi, 'hypercare'], [/\bgo ?live\b/gi, 'go-live'], [/\bsign ?off\b/gi, 'sign-off'], [/\bkick ?off\b/gi, 'kick-off']
  ];
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // names: the project's own names come back in their written case ("riverside towers" -> "Riverside Towers")
  const fix = (text, names) => { let t = String(text || ''); FIX.forEach(([re, to]) => { t = t.replace(re, to); });
    (names || []).filter(n => n && n.length > 2).forEach(n => { t = t.replace(new RegExp('\\b' + escRe(n) + '\\b', 'gi'), n); }); return t; };
  // a spoken take that is only a clear command
  const isClear = s => /^\s*(?:clear|clear (?:that|it|all|everything)|delete (?:that|it|all)|scratch that|start (?:again|over))[\s.!]*$/i.test(String(s || ''));
  root.FWBMicWords = { TERMS, fix, isClear };
})(typeof window !== 'undefined' ? window : globalThis);
