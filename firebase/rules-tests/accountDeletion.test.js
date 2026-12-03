// Sprzątanie danych po usunięciu konta (firebase/functions/accountCleanup.js) na emulatorze.
// Funkcja działa z uprawnieniami administratora – tak jak na serwerze.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PROJECT_ID, testEnv } from './helpers.js';

// firebase-admin i kod funkcji z katalogu functions (tam: `npm install`).
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const { deleteUserData } = require('./accountCleanup.js');

let env, app, db, bucket;

before(async () => {
  env = await testEnv(); // czyści bazę i pliki po poprzednich testach
  app = initializeApp({ projectId: PROJECT_ID, storageBucket: `${PROJECT_ID}.appspot.com` }, 'cleanup-test');
  db = getFirestore(app);
  bucket = getStorage(app).bucket();

  const now = Timestamp.now();
  const user = (nick) => ({ nick, nickLower: nick.toLowerCase(), photoUrl: null, createdAt: now });
  await db.doc('users/alice').set(user('Alice'));
  await db.doc('nicks/alice').set({ uid: 'alice' });
  await db.doc('users/alice/conquests/node_1').set({ peakId: 'node/1', conqueredAt: now });
  await db.doc('users/alice/devices/token-a').set({ updatedAt: now });
  await db.doc('users/bob').set(user('Bob'));
  await db.doc('nicks/bob').set({ uid: 'bob' });
  await db.doc('users/bob/conquests/node_1').set({ peakId: 'node/1', conqueredAt: now });

  await db.doc('friendships/alice_bob').set({ users: ['alice', 'bob'], from: 'alice', to: 'bob', status: 'accepted' });
  await db.doc('friendships/bob_carol').set({ users: ['bob', 'carol'], from: 'bob', to: 'carol', status: 'accepted' });

  await db.doc('sets/aliceSet').set({ name: 'Alice', ownerId: 'alice', peakIds: ['node/1'], sharedWith: ['bob'] });
  await db.doc('sets/bobSet').set({ name: 'Bob', ownerId: 'bob', peakIds: ['node/1'], sharedWith: ['alice', 'carol'] });

  await db.doc('challenges/aliceRace').set({ ownerId: 'alice', participants: ['alice', 'bob'], scores: { alice: { done: 1 } } });
  await db.doc('challenges/bobRace').set({
    ownerId: 'bob', participants: ['bob', 'alice', 'carol'],
    scores: { bob: { done: 2, completedAt: null }, alice: { done: 1, completedAt: null } },
  });

  await bucket.file('users/alice/conquests/node_1.jpg').save(Buffer.from('jpg'), { contentType: 'image/jpeg' });
  await bucket.file('users/bob/conquests/node_1.jpg').save(Buffer.from('jpg'), { contentType: 'image/jpeg' });

  await deleteUserData({ db, bucket, uid: 'alice' });
});

after(async () => {
  await deleteApp(app);
  await env.cleanup();
});

const exists = async (path) => (await db.doc(path).get()).exists;

test('profil, zdobycze i telefony usuniętej osoby znikają', async () => {
  assert.equal(await exists('users/alice'), false);
  assert.equal(await exists('users/alice/conquests/node_1'), false);
  assert.equal(await exists('users/alice/devices/token-a'), false);
});

test('nick się zwalnia', async () => assert.equal(await exists('nicks/alice'), false));

test('znajomości usuniętej osoby znikają, cudze zostają', async () => {
  assert.equal(await exists('friendships/alice_bob'), false);
  assert.equal(await exists('friendships/bob_carol'), true);
});

test('jej zestawy znikają, a z cudzych znika tylko ona', async () => {
  assert.equal(await exists('sets/aliceSet'), false);
  assert.deepEqual((await db.doc('sets/bobSet').get()).get('sharedWith'), ['carol']);
});

test('jej wyzwania znikają, a z cudzych znika ona i jej wynik', async () => {
  assert.equal(await exists('challenges/aliceRace'), false);
  const race = await db.doc('challenges/bobRace').get();
  assert.deepEqual(race.get('participants'), ['bob', 'carol']);
  assert.deepEqual(Object.keys(race.get('scores')), ['bob']);
});

test('jej zdjęcia znikają, cudze zostają', async () => {
  assert.equal((await bucket.file('users/alice/conquests/node_1.jpg').exists())[0], false);
  assert.equal((await bucket.file('users/bob/conquests/node_1.jpg').exists())[0], true);
});

test('dane innych osób są nietknięte', async () => {
  assert.equal(await exists('users/bob'), true);
  assert.equal(await exists('users/bob/conquests/node_1'), true);
  assert.equal(await exists('nicks/bob'), true);
});
