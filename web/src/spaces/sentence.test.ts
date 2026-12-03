import { expect, test } from 'vitest';
import aromes from '../../../ia/data/aromes.csv?raw';
import parfums from '../../../ia/data/parfums.csv?raw';
import { sentence } from './sentence';

const told = (wishes: string) => {
  const read = sentence(wishes);
  return read && read.product + read.rest;
};

test('a brief reads as one sentence: the product, when, where, and what it evokes', () => {
  expect(
    told(
      'Produit : parfum solide. Ambiance : hiver, boutique, soirée. Émotion : réconfort.',
    ),
  ).toBe(
    'Un parfum solide pour le soir en hiver, en boutique, qui évoque le réconfort.',
  );
});

test('the words of the profile go where they belong: a season with the place, a feeling with the emotions', () => {
  expect(
    told(
      'Produit : bougie. Ambiance : bord de mer, plage. Émotion : évasion. Profil : été, calme.',
    ),
  ).toBe(
    'Une bougie en été, au bord de la mer et à la plage, qui évoque l’évasion et le calme.',
  );
});

test('a flavour brief says how it tastes', () => {
  expect(
    told(
      'Produit : yaourt. Ambiance : goûter. Sensation : doux, gourmand. Émotion : gourmandise.',
    ),
  ).toBe(
    'Un yaourt pour le goûter, au goût doux et gourmand, qui évoque la gourmandise.',
  );
});

test('the product comes first, apart from the rest, so that the screen can set it in bold', () => {
  expect(
    sentence("Produit : spray d'ambiance, bougie. Émotion : joie."),
  ).toEqual({
    product: 'Un spray d’ambiance et une bougie',
    rest: ', qui évoque la joie.',
  });
});

test('a label this list does not know still gives a correct sentence', () => {
  expect(
    told('Produit : coffret. Ambiance : cabane, hiver. Émotion : réconfort.'),
  ).toBe(
    'Un projet de coffret en hiver, dans une ambiance cabane, qui évoque le réconfort.',
  );
});

test('a brief written freely, or with a heading the journey does not write, is left as it is', () => {
  expect(sentence('Une bougie qui rappelle le bord de mer')).toBeUndefined();
  expect(sentence('Produit : bougie. Budget : serré.')).toBeUndefined();
});

/* Une colonne du référentiel : ses étiquettes, séparées par « | » dans chaque ligne */
function labels(csv: string, column: string): string[] {
  const [head, ...rows] = csv
    .trim()
    .split('\n')
    .map((line) =>
      [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map(
        (cell) => cell[2] ?? cell[1],
      ),
    );
  const at = head.indexOf(column);
  return [
    ...new Set(rows.flatMap((row) => row[at].split('|').map((s) => s.trim()))),
  ].filter(Boolean);
}

test('every product and every ambiance of the referential has its own words', () => {
  const products = [
    ...labels(parfums, 'usages_compatibles'),
    ...labels(aromes, 'applications_compatibles'),
  ];
  const ambiances = [
    ...labels(parfums, 'ambiances'),
    ...labels(aromes, 'moments_de_consommation'),
  ];
  expect(products.length).toBeGreaterThan(40);
  expect(ambiances.length).toBeGreaterThan(60);
  const fallback = [
    ...products.filter((label) =>
      told(`Produit : ${label}.`)?.startsWith('Un projet'),
    ),
    ...ambiances.filter((label) =>
      told(`Produit : bougie. Ambiance : ${label}.`)?.includes('une ambiance'),
    ),
  ];
  expect(fallback).toEqual([]);
});
