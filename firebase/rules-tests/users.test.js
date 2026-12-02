// Profile, nicki i telefony do powiadomień (users/{uid}, nicks/{nick}, users/{uid}/devices).

import { test, before, after } from 'node:test';
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, collection, query, orderBy, limit,
  serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { testEnv, firestoreAs, seed, profile, allowed, denied } from './helpers.js';

let env;
before(async () => {
  env = await testEnv();
  await seed(env, async (db) => {
    await setDoc(doc(db, 'users', 'alice'), profile('Alice'));
    await setDoc(doc(db, 'nicks', 'alice'), { uid: 'alice' });
  });
});
after(() => env.cleanup());

const as = (uid) => firestoreAs(env, uid);

/** Rejestracja tak jak w aplikacji (UserRepository.createProfile): profil i rezerwacja nicku w jednym zapisie. */
function register(uid, nick, extra = {}) {
  const db = as(uid);
  return writeBatch(db)
    .set(doc(db, 'users', uid), { nick, nickLower: nick.toLowerCase(), photoUrl: null, createdAt: serverTimestamp(), ...extra })
    .set(doc(db, 'nicks', nick.toLowerCase()), { uid })
    .commit();
}

test('niezalogowany sprawdza, czy nick jest wolny', () => allowed(getDoc(doc(as(null), 'nicks', 'alice'))));
test('niezalogowany nie czyta profili', () => denied(getDoc(doc(as(null), 'users', 'alice'))));
test('listy wszystkich nicków nie da się pobrać', () => denied(getDocs(collection(as('bob'), 'nicks'))));
test('zalogowany czyta cudzy profil', () => allowed(getDoc(doc(as('bob'), 'users', 'alice'))));

test('wyszukiwanie po nicku (limit 10) działa', () =>
  allowed(getDocs(query(collection(as('bob'), 'users'), orderBy('nickLower'), limit(10)))));
test('zapytanie bez limitu – nie da się pobrać wszystkich użytkowników', () =>
  denied(getDocs(query(collection(as('bob'), 'users'), orderBy('nickLower')))));
test('zapytanie o 50 osób naraz – odmowa', () =>
  denied(getDocs(query(collection(as('bob'), 'users'), orderBy('nickLower'), limit(50)))));

test('rejestracja z wolnym nickiem', () => allowed(register('bob', 'Bob')));
test('rejestracja z zajętym nickiem', () => denied(register('carol', 'alice')));
test('nick z polskimi znakami', () => denied(register('carol', 'Łucja')));
test('nick za krótki', () => denied(register('carol', 'ab')));
test('profil z dodatkowym polem', () => denied(register('carol', 'Carol', { admin: true })));
test('profil bez rezerwacji nicku', () =>
  denied(setDoc(doc(as('dave'), 'users', 'dave'), { nick: 'Dave', nickLower: 'dave', photoUrl: null, createdAt: serverTimestamp() })));
test('profil w cudzym imieniu', () =>
  denied(setDoc(doc(as('bob'), 'users', 'eve'), { nick: 'Eve', nickLower: 'eve', photoUrl: null, createdAt: serverTimestamp() })));

test('zmiana nicku: nowy zarezerwowany, stary zwolniony', () => {
  const db = as('bob');
  return allowed(writeBatch(db)
    .update(doc(db, 'users', 'bob'), { nick: 'Bobek', nickLower: 'bobek' })
    .set(doc(db, 'nicks', 'bobek'), { uid: 'bob' })
    .delete(doc(db, 'nicks', 'bob'))
    .commit());
});
test('nie można zwolnić cudzego nicku', () => denied(deleteDoc(doc(as('bob'), 'nicks', 'alice'))));
test('nie można zmienić daty założenia konta', () => denied(updateDoc(doc(as('alice'), 'users', 'alice'), { createdAt: Timestamp.now() })));
test('nie można zmienić cudzego profilu', () => denied(updateDoc(doc(as('bob'), 'users', 'alice'), { photoUrl: 'x' })));
test('profilu nie usuwa telefon (robi to serwer z kontem)', () => denied(deleteDoc(doc(as('alice'), 'users', 'alice'))));

const device = (uid, owner = uid) => doc(as(uid), 'users', owner, 'devices', 'token-123');
test('zapis tokenu telefonu', () => allowed(setDoc(device('alice'), { updatedAt: serverTimestamp() })));
test('token z czasem z telefonu – odmowa', () => denied(setDoc(device('alice'), { updatedAt: Timestamp.now() })));
test('token z dodatkowym polem – odmowa', () => denied(setDoc(device('alice'), { updatedAt: serverTimestamp(), nick: 'x' })));
test('cudzych tokenów nie widać', () => denied(getDoc(device('bob', 'alice'))));
test('nie można dopisać telefonu do cudzego konta', () => denied(setDoc(device('bob', 'alice'), { updatedAt: serverTimestamp() })));
test('właściciel usuwa swój token', () => allowed(deleteDoc(device('alice'))));
