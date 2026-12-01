import { expect, test } from 'vitest';
import { parts } from './wishes';

test('a brief composed by the journey is read part by part', () => {
  expect(
    parts(
      'Produit : parfum solide. Ambiance : bord de mer, plage. Émotion : évasion. Profil : été, calme.',
    ),
  ).toEqual([
    { label: 'Produit', value: 'parfum solide' },
    { label: 'Ambiance', value: 'bord de mer, plage' },
    { label: 'Émotion', value: 'évasion' },
    { label: 'Profil', value: 'été, calme' },
  ]);
});

test('a brief written freely stays a sentence', () => {
  expect(parts('Une bougie qui rappelle le bord de mer')).toBeUndefined();
});

test('a brief that is only partly composed is not cut in half', () => {
  expect(parts('Produit : bougie. Et surtout pas trop sucré')).toBeUndefined();
});
