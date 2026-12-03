// Zdobycze (users/{uid}/conquests/{id}) i zdjęcia ze szczytów w Storage (users/{uid}/conquests/{id}.jpg).

import { test, before, after } from 'node:test';
import { doc, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { testEnv, firestoreAs, allowed, denied } from './helpers.js';

let env;
before(async () => { env = await testEnv(); });
after(() => env.cleanup());

const conquestRef = (uid, owner = uid, id = 'node_1') => doc(firestoreAs(env, uid), 'users', owner, 'conquests', id);
// Tak jak zapisuje ConquestRepository w aplikacji.
const conquest = (extra = {}) => ({
  peakId: 'node/1', conqueredAt: Timestamp.now(), serverTime: serverTimestamp(),
  lat: 49.2, lon: 19.9, accuracy: 8, photoUrl: null, photoStatus: 'pending', ...extra,
});

test('obcy nie zapisze zdobyczy za kogoś', () => denied(setDoc(conquestRef('bob', 'alice'), conquest())));
test('id dokumentu musi pasować do szczytu', () => denied(setDoc(conquestRef('alice', 'alice', 'node_2'), conquest())));
test('czas serwera musi ustawić serwer', () => denied(setDoc(conquestRef('alice'), conquest({ serverTime: Timestamp.now() }))));
test('na start zdjęcie nie może być "wysłane"', () => denied(setDoc(conquestRef('alice'), conquest({ photoStatus: 'uploaded', photoUrl: 'x' }))));
test('bez współrzędnych – odmowa', () => {
  const { lat, ...withoutLat } = conquest();
  return denied(setDoc(conquestRef('alice'), withoutLat));
});
test('zdobycz zapisana', () => allowed(setDoc(conquestRef('alice'), conquest())));
test('nie da się zmienić współrzędnych', () => denied(updateDoc(conquestRef('alice'), { lat: 50 })));
test('link do zdjęcia po wysłaniu', () => allowed(updateDoc(conquestRef('alice'), { photoStatus: 'uploaded', photoUrl: 'https://example.com/x.jpg' })));
test('drugi raz "wysłane" – odmowa', () => denied(updateDoc(conquestRef('alice'), { photoStatus: 'uploaded', photoUrl: 'https://example.com/y.jpg' })));
test('pojedynczej zdobyczy nie można usunąć', () => denied(deleteDoc(conquestRef('alice'))));

// --- Storage ---
const photo = (uid, owner = uid) => env.authenticatedContext(uid).storage().ref(`users/${owner}/conquests/node_1.jpg`);
const jpeg = (size) => new Uint8Array(size);

test('właściciel wysyła małe zdjęcie JPEG', () => allowed(photo('alice').put(jpeg(300 * 1024), { contentType: 'image/jpeg' })));
test('ponowne wysłanie tego samego zdjęcia', () => allowed(photo('alice').put(jpeg(300 * 1024), { contentType: 'image/jpeg' })));
test('PNG – odmowa', () => denied(photo('alice').put(jpeg(1024), { contentType: 'image/png' })));
test('zdjęcie ponad 2 MB – odmowa', () => denied(photo('alice').put(jpeg(3 * 1024 * 1024), { contentType: 'image/jpeg' })));
test('nie można wysłać do cudzego folderu', () => denied(photo('bob', 'alice').put(jpeg(1024), { contentType: 'image/jpeg' })));
test('właściciel czyta swoje zdjęcie', () => allowed(photo('alice').getMetadata()));
test('obcy nie czyta zdjęcia bezpośrednio', () => denied(photo('bob', 'alice').getMetadata()));
test('zdjęcia nie usuwa telefon (robi to serwer z kontem)', () => denied(photo('alice').delete()));
test('pliki poza zdjęciami zdobyczy są zablokowane', () =>
  denied(env.authenticatedContext('alice').storage().ref('inne/plik.jpg').put(jpeg(10), { contentType: 'image/jpeg' })));
