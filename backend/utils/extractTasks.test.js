import { describe, it, expect } from 'vitest';
import extractTasks from './extractTasks.js';

describe('extractTasks', () => {
  it('extracts a clean bare-imperative sentence', () => {
    const result = extractTasks('Meditate for 10 minutes daily.');
    expect(result.some(t => t.title === 'Meditate for 10 minutes daily')).toBe(true);
  });

  it('ignores personal stories', () => {
    const result = extractTasks('I used to procrastinate a lot in college.');
    expect(result.length).toBe(0);
  });

  it('ignores subscribe/filler lines', () => {
    const result = extractTasks('Meditate daily. Subscribe and hit the bell icon.');
    expect(result.some(t => /subscribe/i.test(t.title))).toBe(false);
  });

  it('rejects short, meaningless fragments', () => {
    const result = extractTasks('You have to work for it.');
    expect(result.some(t => t.title.toLowerCase() === 'work for it')).toBe(false);
  });

  it('catches "you need to X" cue-phrase advice', () => {
    const result = extractTasks('You need to stop overthinking everything.');
    expect(result.some(t => /stop overthinking/i.test(t.title))).toBe(true);
  });

  it('returns an empty array for text with no actionable advice', () => {
    const result = extractTasks('This changed my life completely.');
    expect(result.length).toBe(0);
  });
});