/* La reformulation du guide ne dit que ce que la marque vient de répondre */
import { expect, test } from 'vitest';
import { reformulate } from './reformulation';

test('a kept note is said to be kept, a rejected one to be left out', () => {
  expect(reformulate('bergamote', { opinion: 'love' })).toBe(
    'Bergamote : vous aimez cette note. Je la garde dans votre composition.',
  );
  expect(reformulate('sel marin', { opinion: 'some' })).toBe(
    'Sel marin : cette note vous plaît un peu. Je la garde dans votre composition.',
  );
  expect(reformulate('algue', { opinion: 'no' })).toBe(
    'Algue : cette note n’est pas pour vous. Je l’écarte.',
  );
});

test('a memory is quoted with the words of the brand', () => {
  expect(
    reformulate('lait de figue', { opinion: 'love', memo: ' Un jardin ' }),
  ).toBe(
    'Lait de figue : cette note vous rappelle « Un jardin ». Je la garde dans votre composition.',
  );
});

test('a memory left unwritten is not turned into « vous aimez »', () => {
  expect(reformulate('algue', { opinion: 'love', memo: '' })).toBe(
    'Algue : cette note vous rappelle quelque chose. Je la garde dans votre composition.',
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
