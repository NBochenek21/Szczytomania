// Sprzątanie danych usuniętego konta (karta projektu, tydzień 7: usuwanie konta wraz z danymi).
//
// Uruchamia je funkcja onAccountDeleted (index.js), gdy konto znika z Firebase Authentication.
// Działa z uprawnieniami administratora, bo część danych leży w cudzych dokumentach
// (wyzwania i zestawy innych osób), których telefon użytkownika nie może zmieniać.

const { FieldPath, FieldValue } = require("firebase-admin/firestore");

/**
 * Usuwa wszystko, co należy do [uid]:
 * - profil users/{uid} razem ze zdobyczami i telefonami do powiadomień,
 * - rezerwację nicku w nicks,
 * - znajomości i zaproszenia,
 * - własne zestawy, a z cudzych – jego miejsce na liście udostępnień,
 * - własne wyzwania, a z cudzych – jego miejsce i wynik,
 * - zdjęcia ze szczytów w Storage (users/{uid}/...).
 *
 * Zwraca liczby usuniętych / zmienionych rzeczy – trafiają do logów funkcji.
 */
async function deleteUserData({ db, bucket, uid }) {
  const summary = { friendships: 0, ownSets: 0, sharedSets: 0, ownChallenges: 0, otherChallenges: 0, photos: 0 };

  // Nick bierzemy z profilu, zanim profil zniknie. Gdyby profilu już nie było – szukamy po uid.
  const profile = await db.collection("users").doc(uid).get();
  const nickRefs = [];
  const nickLower = profile.get("nickLower");
  if (typeof nickLower === "string" && nickLower) nickRefs.push(db.collection("nicks").doc(nickLower));
  const nicksByUid = await db.collection("nicks").where("uid", "==", uid).get();
  nicksByUid.docs.forEach((doc) => nickRefs.push(doc.ref));
  for (const ref of nickRefs) {
    // Usuwamy tylko rezerwację tej osoby – nick mógł już przejść na kogoś innego.
    const nick = await ref.get();
    if (nick.exists && nick.get("uid") === uid) await ref.delete();
  }

  // Profil z podkolekcjami (conquests, devices).
  await db.recursiveDelete(db.collection("users").doc(uid));

  const friendships = await db.collection("friendships").where("users", "array-contains", uid).get();
  await Promise.all(friendships.docs.map((doc) => doc.ref.delete()));
  summary.friendships = friendships.size;

  const ownSets = await db.collection("sets").where("ownerId", "==", uid).get();
  await Promise.all(ownSets.docs.map((doc) => doc.ref.delete()));
  summary.ownSets = ownSets.size;

  const sharedSets = await db.collection("sets").where("sharedWith", "array-contains", uid).get();
  await Promise.all(sharedSets.docs.map((doc) => doc.ref.update({ sharedWith: FieldValue.arrayRemove(uid) })));
  summary.sharedSets = sharedSets.size;

  const challenges = await db.collection("challenges").where("participants", "array-contains", uid).get();
  for (const doc of challenges.docs) {
    if (doc.get("ownerId") === uid) {
      await doc.ref.delete();
      summary.ownChallenges++;
    } else {
      // uid może zawierać znaki, które w zwykłej ścieżce "scores.uid" by przeszkadzały – stąd FieldPath.
      await doc.ref.update(
        new FieldPath("participants"), FieldValue.arrayRemove(uid),
        new FieldPath("scores", uid), FieldValue.delete(),
      );
      summary.otherChallenges++;
    }
  }

  if (bucket) {
    const [files] = await bucket.getFiles({ prefix: `users/${uid}/` });
    await Promise.all(files.map((file) => file.delete({ ignoreNotFound: true })));
    summary.photos = files.length;
  }

  return summary;
}

module.exports = { deleteUserData };
