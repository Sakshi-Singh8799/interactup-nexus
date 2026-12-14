// InteractUp - Backend v2 - Do not edit index.html, only use this file
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc, query, where, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// --- 1. YOUR FIREBASE CONFIG - From Firebase > Project Settings > Your apps ---
const firebaseConfig = {
  apiKey: "AIzaSyBwZadOqb-8DpYFqy6edMsk3MuDdXhHjmE",
  authDomain: "interactup-e8fad.firebaseapp.com",
  projectId: "interactup-e8fad",
  appId: "1:886766041255:web:51a009f57c947d13fb8382",
};

const ADMIN_UID = "PASTE_YOUR_UID"; // Copy from Firebase > Authentication > Users

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- 2. ADMIN LOGIN ---
export async function adminLogin() {
  const r = await signInWithPopup(auth, new GoogleAuthProvider());
  return r.user;
}
export function isAdmin(user) {
  return user && user.uid === ADMIN_UID;
}
onAuthStateChanged(auth, (user) => {
  window.__IU_USER__ = user || null;
  window.__IU_IS_ADMIN__ = isAdmin(user);
});

// --- 3. DEADLINE CHECK - Auto delete / archive if expired ---
function isExpired(d) {
  if (!d || !d.deadline) return false;
  const end = new Date(d.deadline);
  return new Date() > end;
}

// --- 4. NOTICEBOARD - Admin adds, everyone sees, green blink via CSS ---
export async function addNotice({ title, text, deadline }) {
  // Deadline is optional - If empty, it will show without date
  await addDoc(collection(db, "notices"), {
    title, text, deadline: deadline || "",
    published: true,
    createdAt: serverTimestamp()
  });
}
export function listenNotices(cb) {
  return onSnapshot(query(collection(db, "notices"), orderBy("createdAt", "desc")), (snap) => {
    let list = [];
    snap.forEach((d) => {
      let data = { id: d.id, ...d.data() };
      // If deadline is over, auto-delete and do not show on noticeboard
      if (isExpired(data)) {
        deleteDoc(doc(db, "notices", d.id));
      } else if (data.published) {
        list.push(data);
      }
    });
    cb(list);
  });
}

// --- 5. OPPORTUNITIES - Live add, auto category, deadline = auto delete ---
export function autoCategory(title, text) {
  let t = (title + " " + text).toLowerCase();
  if (t.includes("intern")) return "INTERNSHIPS";
  if (t.includes("volunteer") || t.includes("seva") || t.includes("social")) return "VOLUNTEERING";
  if (t.includes("showcase") || t.includes("exhibit") || t.includes("talent")) return "SHOWCASES";
  if (t.includes("project") || t.includes("build") || t.includes("hack")) return "PROJECTS";
  if (t.includes("competition") || t.includes("contest") || t.includes("olympiad") || t.includes("quiz")) return "COMPETITIONS";
  return "OTHER"; // If no match, then OTHER
}
export async function addOpportunity({ title, text, link, deadline }) {
  await addDoc(collection(db, "opportunities"), {
    title, text, link: link || "",
    deadline: deadline || "",
    category: autoCategory(title, text), // Website will auto-assign category
    published: true,
    createdAt: serverTimestamp()
  });
}
export function listenOpportunities(cb) {
  return onSnapshot(query(collection(db, "opportunities"), orderBy("createdAt", "desc")), (snap) => {
    let list = [];
    snap.forEach((d) => {
      let data = { id: d.id, ...d.data() };
      if (isExpired(data)) {
        deleteDoc(doc(db, "opportunities", d.id));
      } else if (data.published) {
        list.push(data);
      }
    });
    cb(list);
  });
}

// --- 6. TEAM PHOTOS - Admin saves, publicly visible to all ---
export async function addTeamMember({ name, role, photoUrl }) {
  await addDoc(collection(db, "team"), {
    name, role, photoUrl,
    published: true,
    createdAt: serverTimestamp()
  });
}
export function listenTeam(cb) {
  return onSnapshot(query(collection(db, "team"), orderBy("createdAt", "desc")), (snap) => {
    let list = [];
    snap.forEach((d) => {
      if (d.data().published) list.push({ id: d.id, ...d.data() });
    });
    cb(list);
  });
}

// --- 7. LEGACY VAULT NUMBERS - Editable by Admin ---
export async function saveLegacyNumbers({ students, partners, projects }) {
  await addDoc(collection(db, "legacy"), {
    students, partners, projects,
    updatedAt: serverTimestamp()
  });
}
