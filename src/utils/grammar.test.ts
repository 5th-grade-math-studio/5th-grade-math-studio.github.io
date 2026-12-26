import { describe, expect, it } from 'vitest';
import { articlePhrase, pluralizeCount, withIndefiniteArticle } from './grammar.ts';

describe('src/utils/grammar.ts', () => {
  it('picks a/an accurately across vowel sounds, consonant sounds, silent h, letters, and numbers', () => {
    expect(withIndefiniteArticle('equilateral triangle')).toBe('an');
    expect(withIndefiniteArticle('Isosceles Trapezoid')).toBe('an');
    expect(withIndefiniteArticle('eraser', true)).toBe('An');
    expect(withIndefiniteArticle('acorn')).toBe('an');
    expect(withIndefiniteArticle('acute angle')).toBe('an');
    expect(withIndefiniteArticle('obtuse angle')).toBe('an');
    expect(withIndefiniteArticle('ice cream cone')).toBe('an');
    expect(withIndefiniteArticle('hour')).toBe('an');
    expect(withIndefiniteArticle('L-shaped patio')).toBe('an');
    expect(withIndefiniteArticle('x-axis')).toBe('an');
    expect(withIndefiniteArticle(8)).toBe('an');
    expect(withIndefiniteArticle('8')).toBe('an');
    expect(withIndefiniteArticle('8.4')).toBe('an');
    expect(withIndefiniteArticle('80°')).toBe('an');
    expect(withIndefiniteArticle('800')).toBe('an');
    expect(withIndefiniteArticle(11)).toBe('an');
    expect(withIndefiniteArticle(18)).toBe('an');
    expect(withIndefiniteArticle('18°')).toBe('an');
    expect(withIndefiniteArticle('8 × 6 array')).toBe('an');
    expect(withIndefiniteArticle('18-inch ribbon')).toBe('an');
    expect(withIndefiniteArticle('array')).toBe('an');

    expect(withIndefiniteArticle('square')).toBe('a');
    expect(withIndefiniteArticle('unit cube')).toBe('a');
    expect(withIndefiniteArticle('one-half strip')).toBe('a');
    expect(withIndefiniteArticle('uniform group')).toBe('a');
    expect(withIndefiniteArticle('pencil', true)).toBe('A');
    expect(withIndefiniteArticle('4 × 5 rectangle')).toBe('a');
    expect(withIndefiniteArticle('10-frame')).toBe('a');
    expect(withIndefiniteArticle(110)).toBe('a');
    expect(withIndefiniteArticle('180°')).toBe('a');
    expect(withIndefiniteArticle('0.8')).toBe('a');
  });

  it('formats articlePhrase and pluralizeCount cleanly', () => {
    expect(articlePhrase('octagon')).toBe('an octagon');
    expect(articlePhrase('eraser', true)).toBe('An eraser');
    expect(articlePhrase(8)).toBe('an 8');
    expect(pluralizeCount(1, 'meter')).toBe('1 meter');
    expect(pluralizeCount(3, 'meter')).toBe('3 meters');
    expect(pluralizeCount(1, 'box', 'boxes')).toBe('1 box');
    expect(pluralizeCount(2, 'box', 'boxes')).toBe('2 boxes');
  });
});
