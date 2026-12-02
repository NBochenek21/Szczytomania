// Wspólne rzeczy dla testów reguł: środowisko emulatora z naszymi regułami i skróty.
// Uruchamianie: w tym katalogu `npm install`, potem `npm test` (szczegóły w README).

import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { Timestamp, setLogLevel } from 'firebase/firestore';

// Odmowy są w testach oczekiwane – bez tego SDK wypisuje każdą jako błąd.
setLogLevel('silent');

export { assertSucceeds as allowed, assertFails as denied };

// Ten sam identyfikator co w `npm test` (emulators:exec --project) – emulator obsługuje jeden projekt.
export const PROJECT_ID = 'demo-szczytomania';

const rules = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

/** Świeże środowisko testowe: nasze reguły Firestore i Storage, pusta baza i puste pliki. */
export async function testEnv() {
  const env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: rules('firestore.rules') },
    storage: { rules: rules('storage.rules') },
  });
  await env.clearFirestore();
  await env.clearStorage();
  return env;
}

/** Firestore widziany przez zalogowanego użytkownika [uid] (albo niezalogowanego, gdy uid == null). */
export const firestoreAs = (env, uid) =>
  (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();

/** Zapisuje dane testowe z pominięciem reguł. */
export const seed = (env, fn) => env.withSecurityRulesDisabled((context) => fn(context.firestore()));

/** Id znajomości – jak pairId w regułach i FriendRepository.pairId w aplikacji. */
export const pairId = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);

export const profile = (nick) => ({ nick, nickLower: nick.toLowerCase(), photoUrl: null, createdAt: Timestamp.now() });

export const friendship = (from, to, status) => ({ users: [from, to], from, to, status, createdAt: Timestamp.now() });

export const DAY = 24 * 60 * 60 * 1000;
