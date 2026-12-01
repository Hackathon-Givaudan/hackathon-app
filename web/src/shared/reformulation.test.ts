/* La reformulation du guide ne dit que ce que la marque vient de répondre */
import { expect, test } from 'vitest';
import { reformulate, summary } from './reformulation';

test('a kept note is said to be kept, a rejected one to be left out', () => {
  expect(reformulate('bergamote', { opinion: 'love' })).toBe(
    'Bergamote : vous aimez cette note. Je la garde dans votre composition.',
  );
  expect(reformulate('sel marin', { opinion: 'some' })).toBe(
    'Sel marin : cette note vous laisse neutre. Je la garde dans votre composition.',
  );
  expect(reformulate('algue', { opinion: 'no' })).toBe(
    'Algue : cette note n’est pas pour vous. Je l’écarte.',
  );
});

test('a hesitation is said, with the answer that settled it', () => {
  expect(reformulate('algue', { opinion: 'no', unsure: true })).toBe(
    'Algue : vous hésitiez, et cette note alourdit votre création. Je l’écarte.',
  );
  expect(reformulate('algue', { opinion: 'some', unsure: true })).toBe(
    'Algue : vous hésitiez, mais cette note éclaire votre création. Je la garde dans votre composition.',
  );
});

test('the words and the intensity of a loved note are repeated', () => {
  // L'exemple du Product : « Vous aimez cette note pour son côté frais et lumineux. Son intensité vous convient. »
  expect(
    reformulate('bergamote', {
      opinion: 'love',
      words: ['frais', 'lumineux'],
      intensity: 'juste',
    }),
  ).toBe(
    'Bergamote : vous aimez cette note pour son côté frais et lumineux. Son intensité vous convient. Je la garde dans votre composition.',
  );
});

test('for a note that is not loved, the words are a remark, not a reason to like it', () => {
  expect(
    reformulate('vanille', {
      opinion: 'no',
      words: ['sucre', 'chaud'],
      intensity: 'trop_forte',
    }),
  ).toBe(
    'Vanille : cette note n’est pas pour vous. Vous lui trouvez un côté sucré et chaud. Vous la trouvez trop forte. Je l’écarte.',
  );
  expect(
    reformulate('sel marin', {
      opinion: 'some',
      words: ['sale'],
      intensity: 'trop_discrete',
    }),
  ).toBe(
    'Sel marin : cette note vous laisse neutre. Vous lui trouvez un côté salé. Vous la trouvez trop discrète. Je la garde dans votre composition.',
  );
});

test('a memory is quoted with the words of the brand, and does not decide the opinion', () => {
  // Test utilisateur du 1er décembre : cette réserve faisait passer la note en « Aimée »
  expect(
    reformulate('benjoin', {
      opinion: 'no',
      memo: ' Les résines oui, mais pas la vanille ',
    }),
  ).toBe(
    'Benjoin : cette note n’est pas pour vous. Elle vous rappelle “Les résines oui, mais pas la vanille”. Je l’écarte.',
  );
});

test('what the brand adds when it corrects the guide is passed on as it is', () => {
  expect(
    reformulate('algue', { opinion: 'some', comment: 'Oui, mais pas trop' }),
  ).toBe(
    'Algue : cette note vous laisse neutre. Vous précisez : “Oui, mais pas trop”. Je le transmets tel quel à votre conseiller. Je la garde dans votre composition.',
  );
});

test('the same answers fit on one line for the advisor', () => {
  expect(
    summary({
      intensity: 'trop_forte',
      words: ['sucre', 'chaud'],
      memo: 'un jardin',
    }),
  ).toBe('trop forte · sucré, chaud · rappelle « un jardin »');
  expect(summary({ intensity: 'juste' })).toBe('intensité juste');
  expect(summary(undefined)).toBe('');
});
