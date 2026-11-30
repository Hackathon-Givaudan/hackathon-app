/* Les phrases de la démo : lesquelles proposer, et à quel moment de la séance */
import { expect, test } from 'vitest';
import { DEMO, demoPhrases } from './demo';

const P = DEMO.parfum;

test('the scenario of the Product has 16 perfume phrases and 15 flavour phrases', () => {
  const all = (universe: 'parfum' | 'arome') => [
    ...DEMO[universe].script,
    ...DEMO[universe].opening,
    ...DEMO[universe].product,
    ...DEMO[universe].mood,
    ...DEMO[universe].emotion,
  ];
  expect(new Set(all('parfum')).size).toBe(16);
  expect(new Set(all('arome')).size).toBe(15);
});

test('before the session starts, the phrases that open a project are offered', () => {
  expect(demoPhrases('parfum', 'product', [])).toEqual([
    P.script[0],
    ...P.opening,
  ]);
});

test('after the first phrase of the scenario, its next phrases come first', () => {
  const offered = demoPhrases('parfum', 'emotion', [P.script[0]]);
  expect(offered.slice(0, 2)).toEqual([P.script[1], P.script[2]]);
  // Puis les autres phrases qui répondent à la question posée
  expect(offered.slice(2)).toEqual(P.emotion);
});

test('a brand that started with its own words gets the phrases for the question asked', () => {
  expect(demoPhrases('parfum', 'mood', ['Je crée une bougie.'])).toEqual(
    P.mood,
  );
});

test('a phrase already said is not offered again', () => {
  const said = [P.script[0], P.script[2], P.emotion[0]];
  const offered = demoPhrases('parfum', 'emotion', said);
  expect(offered).not.toContain(P.script[2]);
  expect(offered).not.toContain(P.emotion[0]);
  expect(offered).toContain(P.script[1]);
});
