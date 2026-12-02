// Własne zestawy i ich udostępnianie (sets/{id}).

import { test, before, after } from 'node:test';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp } from 'firebase/firestore';
import { testEnv, firestoreAs, allowed, denied } from './helpers.js';

let env;
before(async () => { env = await testEnv(); });
after(() => env.cleanup());

const as = (uid) => firestoreAs(env, uid);
const setRef = (uid, id = 's1') => doc(as(uid), 'sets', id);
const set = (extra = {}) => ({ name: 'Moje Beskidy', ownerId: 'alice', peakIds: ['node/1', 'node/2'], sharedWith: [], createdAt: serverTimestamp(), ...extra });

test('zestaw w cudzym imieniu', () => denied(setDoc(setRef('bob', 'x1'), set())));
test('pusta nazwa', () => denied(setDoc(setRef('alice', 'x2'), set({ name: '' }))));
test('nazwa ponad 40 znaków', () => denied(setDoc(setRef('alice', 'x3'), set({ name: 'x'.repeat(41) }))));
test('bez szczytów', () => denied(setDoc(setRef('alice', 'x4'), set({ peakIds: [] }))));
test('udostępniony sobie', () => denied(setDoc(setRef('alice', 'x5'), set({ sharedWith: ['alice'] }))));
test('zestaw zapisany', () => allowed(setDoc(setRef('alice'), set())));

test('obcy nie widzi zestawu', () => denied(getDoc(setRef('bob'))));
test('właściciel udostępnia zestaw', () => allowed(updateDoc(setRef('alice'), { sharedWith: ['bob'] })));
test('udostępniony widzi zestaw', () => allowed(getDoc(setRef('bob'))));
test('lista zestawów udostępnionych mi', () =>
  allowed(getDocs(query(collection(as('bob'), 'sets'), where('sharedWith', 'array-contains', 'bob')))));
test('carol nadal nie widzi', () => denied(getDoc(setRef('carol'))));
test('właściciel nie zmieni szczytów po założeniu', () => denied(updateDoc(setRef('alice'), { peakIds: ['node/9'] })));
test('udostępniony nie zmieni listy udostępnień', () => denied(updateDoc(setRef('bob'), { sharedWith: ['bob', 'carol'] })));
test('udostępniony nie usunie zestawu', () => denied(deleteDoc(setRef('bob'))));
test('właściciel usuwa zestaw', () => allowed(deleteDoc(setRef('alice'))));
