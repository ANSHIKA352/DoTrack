const actionVerbs = [
  'wake', 'sleep', 'avoid', 'write', 'read', 'practice', 'stop', 'start',
  'spend', 'limit', 'exercise', 'meditate', 'journal', 'walk', 'run',
  'drink', 'eat', 'plan', 'review', 'set', 'track', 'focus', 'breathe',
  'take', 'do', 'make', 'call', 'reflect', 'schedule', 'prioritize',
  'organize', 'clean', 'declutter', 'unplug', 'disconnect', 'listen',
  'learn', 'study', 'rest', 'stretch', 'move', 'eliminate', 'reduce',
  'build', 'try', 'commit', 'push', 'act', 'face', 'accept', 'embrace'
];
const habitVerbs = [
  'wake', 'sleep', 'meditate', 'journal', 'exercise', 'walk', 'run',
  'drink', 'read', 'practice', 'breathe', 'stretch', 'rest', 'stud'
];

const vagueEndings = ['it', 'this', 'that', 'them', 'one'];
// Cue phrases that usually introduce a piece of advice mid-sentence
const advicePatterns = [
  /\byou (need to|should|have to|must|can) ([a-z]+)/i,
  /\bmake sure (to|you) ([a-z]+)/i,
  /\bstart ([a-z]+ing|by [a-z]+ing|doing)/i,
  /\btry (to )?([a-z]+)/i,
];

function splitIntoSentences(text) {
  return text
    .split(/[\n.•\-!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

function extractFromBareImperative(sentence) {
  const words = sentence.split(/\s+/);
  const firstWord = words[0]?.toLowerCase().replace(/[^a-z]/g, '');
  const startsWithVerb = actionVerbs.includes(firstWord);
  const isReasonableLength = words.length >= 2 && words.length <= 15;
  return startsWithVerb && isReasonableLength ? sentence : null;
}

function extractFromCuePhrase(sentence) {
  for (const pattern of advicePatterns) {
    const match = sentence.match(pattern);
    if (match) {
      // Take from the matched cue phrase to the end, capped at ~12 words
      const startIdx = match.index;
      const snippet = sentence.slice(startIdx).split(/\s+/).slice(0, 12).join(' ');
      return snippet;
    }
  }
  return null;
}

function isFiller(sentence) {
  return /\b(subscribe|comment|like this video|sponsor|link below|welcome back)\b/i.test(sentence);
}

function cleanTask(sentence) {
  let trimmed = sentence.trim();
  // Rephrase "you need to X" -> "X" style cues into direct commands where possible
  trimmed = trimmed.replace(/^you (need to|should|have to|must|can)\s+/i, '');
  trimmed = trimmed.replace(/^make sure (to|you)\s+/i, '');
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function endsVaguely(sentence) {
  const words = sentence.toLowerCase().split(/\s+/);
  const last = words[words.length - 1].replace(/[^a-z]/g, '');
  return vagueEndings.includes(last);
}

function extractTasks(text) {
  const sentences = splitIntoSentences(text);
  const tasks = [];
  for (const sentence of sentences) {
    if (isFiller(sentence)) continue;
    const bare = extractFromBareImperative(sentence);
    const cue = extractFromCuePhrase(sentence);
    const found = bare || cue;
    if (found) {
      const cleaned = cleanTask(found);
      const wordCount = cleaned.split(/\s+/).length;
      if (wordCount >= 3 && !endsVaguely(cleaned)) {
        const firstWord = cleaned.split(/\s+/)[0].toLowerCase();
        const frequency = habitVerbs.some(v => firstWord.startsWith(v)) ? 'daily' : 'once';
        tasks.push({ title: cleaned, frequency });
      }
    }
  }
  return tasks;
}

export default extractTasks;