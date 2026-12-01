/* Le parfum solide se reconnaît aux mots de la marque, jamais à une déduction */
import { expect, test } from 'vitest';
import { saidSolid } from './product';

test('a brand that wrote « parfum solide » makes a solid perfume', () => {
  expect(
    saidSolid([
      'On lance notre premier parfum solide, pour une marque née au bord de mer.',
    ]),
  ).toBe(true);
  expect(saidSolid(['Je crée un parfum solide.'])).toBe(true);
});

test('a perfume is not solid unless the brand said so', () => {
  expect(saidSolid([])).toBe(false);
  expect(saidSolid(['Je crée un parfum.', 'Surtout le soir.'])).toBe(false);
  expect(saidSolid(['Un savon solide pour un hôtel.'])).toBe(false);
});
