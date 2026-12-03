// Znajomości (friendships/{uid1_uid2}) i to, kto widzi czyje zdobycze.

import { test, before, after } from 'node:test';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { testEnv, firestoreAs, seed, profile, pairId, allowed, denied } from './helpers.js';

let env;
before(async () => {
  env = await testEnv();
  await seed(env, async (db) => {
    for (const uid of ['alice', 'bob', 'carol']) {
      await setDoc(doc(db, 'users', uid), profile(uid));
      await setDoc(doc(db, 'users', uid, 'conquests', 'node_1'), {
        peakId: 'node/1', conqueredAt: Timestamp.now(), serverTime: Timestamp.now(),
        lat: 49.2, lon: 19.9, accuracy: 8, photoUrl: null, photoStatus: 'pending',
      });
    }
  });
});
after(() => env.cleanup());

const as = (uid) => firestoreAs(env, uid);
const ab = pairId('alice', 'bob');
const invite = (from, to, extra = {}, id = pairId(from, to)) =>
  setDoc(doc(as(from), 'friendships', id), { users: [from, to], from, to, status: 'pending', createdAt: serverTimestamp(), ...extra });
const conquestsOf = (viewer, owner) => getDocs(collection(as(viewer), 'users', owner, 'conquests'));

test('zaproszenie w cudzym imieniu', () =>
  denied(setDoc(doc(as('carol'), 'friendships', ab), { users: ['alice', 'bob'], from: 'alice', to: 'bob', status: 'pending', createdAt: serverTimestamp() })));
test('zaproszenie do nieistniejącego użytkownika', () => denied(invite('alice', 'ghost')));
test('zaproszenie do siebie', () => denied(invite('alice', 'alice')));
test('zaproszenie pod złym id dokumentu', () => denied(invite('alice', 'bob', {}, 'alice-bob')));
test('od razu "zaakceptowane" – odmowa', () => denied(invite('alice', 'bob', { status: 'accepted' })));
test('zaproszenie z czasem z telefonu – odmowa', () => denied(invite('alice', 'bob', { createdAt: Timestamp.now() })));
test('alice zaprasza boba', () => allowed(invite('alice', 'bob')));
test('drugie zaproszenie tej samej pary – odmowa', () => denied(invite('bob', 'alice')));

test('bob widzi zaproszenie', () => allowed(getDoc(doc(as('bob'), 'friendships', ab))));
test('carol nie widzi cudzej znajomości', () => denied(getDoc(doc(as('carol'), 'friendships', ab))));
test('lista swoich znajomości', () =>
  allowed(getDocs(query(collection(as('bob'), 'friendships'), where('users', 'array-contains', 'bob')))));
test('lista cudzych znajomości – odmowa', () =>
  denied(getDocs(query(collection(as('carol'), 'friendships'), where('users', 'array-contains', 'bob')))));

test('zaproszony widzi zdobycze zapraszającego', () => allowed(conquestsOf('bob', 'alice')));
test('zapraszający nie widzi zdobyczy zaproszonego przed akceptacją', () => denied(conquestsOf('alice', 'bob')));
test('obcy nie widzi zdobyczy', () => denied(conquestsOf('carol', 'alice')));

const accept = (uid, extra = {}) => updateDoc(doc(as(uid), 'friendships', ab), { status: 'accepted', acceptedAt: serverTimestamp(), ...extra });
test('zapraszający nie akceptuje sam za zaproszonego', () => denied(accept('alice')));
test('akceptacja ze zmianą innych pól – odmowa', () => denied(accept('bob', { from: 'bob' })));
test('bob akceptuje', () => allowed(accept('bob')));
test('po akceptacji alice widzi zdobycze boba', () => allowed(conquestsOf('alice', 'bob')));
// Prywatność (Profil → "Kto widzi moje zdobycze"): "Tylko ja" zamyka zdobycze także przed znajomymi.
const visibility = (uid, value) => updateDoc(doc(as(uid), 'users', uid), { conquestsVisibility: value });
test('nieznana wartość prywatności – odmowa', () => denied(visibility('bob', 'everyone')));
test('nie można zmienić cudzej prywatności', () => denied(updateDoc(doc(as('alice'), 'users', 'bob'), { conquestsVisibility: 'private' })));
test('bob ukrywa zdobycze', () => allowed(visibility('bob', 'private')));
test('znajoma nie widzi ukrytych zdobyczy', () => denied(conquestsOf('alice', 'bob')));
test('bob widzi swoje mimo ukrycia', () => allowed(conquestsOf('bob', 'bob')));
test('bob znów pokazuje zdobycze znajomym', () => allowed(visibility('bob', 'friends')));
test('obcy nie usunie cudzej znajomości', () => denied(deleteDoc(doc(as('carol'), 'friendships', ab))));
test('każde z dwojga może usunąć znajomość', () => allowed(deleteDoc(doc(as('alice'), 'friendships', ab))));
test('po usunięciu zdobycze znów niewidoczne', () => denied(conquestsOf('alice', 'bob')));
