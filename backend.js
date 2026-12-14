// InteractUp - Backend v2 - index.html ko mat chhedo, sirf ye file use hogi
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc, query, where, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// --- 1. APNA FIREBASE CONFIG YAHAN DALO - Firebase > Project Settings > Your apps se ---
const firebaseConfig = {
  apiKey: "AIzaSyBwZadOqb-8DpYFqy6edMsk3MuDdXhHjmE",
  authDomain: "interactup-e8fad.firebaseapp.com",
  projectId: "interactup-e8fad",
  appId: "1:886766041255:web:51a009f57c947d13fb8382",
};

const ADMIN_UID = "PASTE_TERA_UID"; // Firebase > Authentication > Users se copy karo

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

// --- 3. DEADLINE CHECK - khatam ho to auto delete / archive ---
function isExpired(d) {
  if (!d || !d.deadline) return false;
  const end = new Date(d.deadline);
  return new Date() > end;
}

// --- 4. NOTICEBOARD - Admin add kare, sabko dikhe, green blink CSS se ---
export async function addNotice({ title, text, deadline }) {
  // deadline optional hai - agar nahi di to bina date ke save hoga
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
      // Deadline khatam = auto delete, noticeboard pe show nahi hoga
      if (isExpired(data)) {
        deleteDoc(doc(db, "notices", d.id));
      } else if (data.published) {
        list.push(data);
      }
    });
    cb(list);
  });
}

// --- 5. OPPORTUNITIES - LIVE add, auto category, deadline = auto delete ---
export function autoCategory(title, text) {
  let t = (title + " " + text).toLowerCase();
  if (t.includes("intern")) return "INTERNSHIPS";
  if (t.includes("volunteer") || t.includes("seva") || t.includes("social")) return "VOLUNTEERING";
  if (t.includes("showcase") || t.includes("exhibit") || t.includes("talent")) return "SHOWCASES";
  if (t.includes("project") || t.includes("build") || t.includes("hack")) return "PROJECTS";
  if (t.includes("competition") || t.includes("contest") || t.includes("olympiad") || t.includes("quiz")) return "COMPETITIONS";
  return "OTHER"; // kuch match na ho to OTHER
}
export async function addOpportunity({ title, text, link, deadline }) {
  await addDoc(collection(db, "opportunities"), {
    title, text, link: link || "",
    deadline: deadline || "",
    category: autoCategory(title, text), // website khud category lagayegi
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

// --- 6. TEAM PHOTOS - Admin se save, publicly sabko dikhe ---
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

// --- 7. LEGACY VAULT NUMBERS - Admin se editable ---
export async function saveLegacyNumbers({ students, partners, projects }) {
  await addDoc(collection(db, "legacy"), {
    students, partners, projects,
    updatedAt: serverTimestamp()
  });
}
