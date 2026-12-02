// Wyzwania (challenges/{id}) – zapisy dokładnie takie jak w ChallengeRepository.

import { test, before, after } from 'node:test';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { testEnv, firestoreAs, seed, friendship, pairId, DAY, allowed, denied } from './helpers.js';

const friends = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9'];

let env;
before(async () => {
  env = await testEnv();
  await seed(env, async (db) => {
    for (const f of friends) await setDoc(doc(db, 'friendships', pairId('alice', f)), friendship('alice', f, 'accepted'));
    await setDoc(doc(db, 'friendships', pairId('alice', 'dave')), friendship('alice', 'dave', 'pending'));
  });
});
after(() => env.cleanup());

const as = (uid) => firestoreAs(env, uid);
const challenge = (participants, extra = {}) => ({
  ownerId: 'alice', setName: 'Korona Gór Polski', peakIds: ['node/1', 'node/2', 'node/3'], mode: 'most',
  participants, createdAt: serverTimestamp(), endsAt: Timestamp.fromMillis(Date.now() + 7 * DAY), scores: {}, ...extra,
});
let n = 0;
const create = (uid, data) => setDoc(doc(as(uid), 'challenges', `x${n++}`), data);
const c1 = (uid) => doc(as(uid), 'challenges', 'c1');
const score = (uid, done, completedAt = null) => updateDoc(c1(uid), `scores.${uid}`, { done, completedAt });

test('"kto więcej" ze znajomym', () => allowed(create('alice', challenge(['alice', 'f1']))));
test('"kto pierwszy" bez daty końca', () => allowed(create('alice', challenge(['alice', 'f1', 'f2'], { mode: 'first', endsAt: null }))));
test('9 znajomych (najwięcej)', () => allowed(create('alice', challenge(['alice', ...friends]))));
test('obca osoba – odmowa', () => denied(create('alice', challenge(['alice', 'f1', 'eve']))));
test('niezaakceptowany znajomy – odmowa', () => denied(create('alice', challenge(['alice', 'dave']))));
test('obca osoba na ostatnim miejscu – odmowa', () => denied(create('alice', challenge(['alice', ...friends.slice(0, 8), 'eve']))));
test('ta sama osoba dwa razy', () => denied(create('alice', challenge(['alice', 'f1', 'f1']))));
test('właściciel nie na pierwszym miejscu', () => denied(create('alice', challenge(['f1', 'alice']))));
test('11 osób', () => denied(create('alice', challenge(['alice', ...friends, 'f1']))));
test('sam właściciel', () => denied(create('alice', challenge(['alice']))));
test('w cudzym imieniu', () => denied(create('f1', challenge(['alice', 'f1']))));
test('koniec za 2 lata', () => denied(create('alice', challenge(['alice', 'f1'], { endsAt: Timestamp.fromMillis(Date.now() + 730 * DAY) }))));
test('koniec w przeszłości', () => denied(create('alice', challenge(['alice', 'f1'], { endsAt: Timestamp.fromMillis(Date.now() - DAY) }))));
test('nieznany tryb', () => denied(create('alice', challenge(['alice', 'f1'], { mode: 'fastest' }))));
test('z gotowymi wynikami', () => denied(create('alice', challenge(['alice', 'f1'], { scores: { alice: { done: 3, completedAt: null } } }))));

test('wyzwanie do dalszych testów', () => allowed(setDoc(c1('alice'), challenge(['alice', 'f1', 'f2']))));
test('uczestnik czyta', () => allowed(getDoc(c1('f1'))));
test('obcy nie czyta', () => denied(getDoc(c1('eve'))));
test('uczestnik pyta o swoje wyzwania', () =>
  allowed(getDocs(query(collection(as('f1'), 'challenges'), where('participants', 'array-contains', 'f1')))));

test('wynik bez ukończenia', () => allowed(score('f1', 2)));
test('wynik z czasem ukończenia', () => allowed(score('f1', 3, Timestamp.now())));
test('czas ukończenia jako tekst – odmowa', () => denied(score('f1', 3, 'wczoraj')));
test('więcej szczytów niż w zestawie – odmowa', () => denied(score('f1', 4)));
test('ujemny wynik – odmowa', () => denied(score('f1', -1)));
test('cudzy wynik – odmowa', () => denied(updateDoc(c1('f1'), 'scores.f2', { done: 1, completedAt: null })));
test('zmiana daty końca – odmowa', () => denied(updateDoc(c1('alice'), { endsAt: Timestamp.fromMillis(Date.now() + 30 * DAY) })));
test('właściciel zapisuje swój wynik', () => allowed(score('alice', 1)));
test('uczestnik nie usunie wyzwania', () => denied(deleteDoc(c1('f1'))));
test('właściciel usuwa wyzwanie', () => allowed(deleteDoc(c1('alice'))));
