import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBwZadOqb-8DpYFqy6edMsk3MuDdXhHjmE",
  authDomain: "interactup-e8fad.firebaseapp.com",
  projectId: "interactup-e8fad",
  appId: "1:886766041255:web:51a009f57c947d13fb8382",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const style = document.createElement('style');
style.textContent = `
.ticker-wrap{background:#1e40af;color:white;display:flex;align-items:center;overflow:hidden;font-family:Arial,sans-serif;height:38px;font-size:14px}
.ticker-label{background:#dc2626;padding:10px 14px;font-weight:900;text-transform:uppercase;white-space:nowrap;letter-spacing:1px;font-size:13px;z-index:2}
.ticker{overflow:hidden;white-space:nowrap;flex:1}
.ticker-track{display:inline-block;padding-left:100%;animation:tickScroll 180s linear infinite}
.ticker:hover .ticker-track{animation-play-state:paused}
@keyframes tickScroll{from{transform:translateX(0)}to{transform:translateX(-100%)}}
.ticker-track a{color:white;text-decoration:none;margin:0 25px;font-weight:600}
.ticker-track a:hover{text-decoration:underline;color:#facc15}
.ticker-dot{color:#facc15}
`;
document.head.appendChild(style);

const wrap = document.createElement('div');
wrap.className = 'ticker-wrap';
wrap.innerHTML = `<div class="ticker-label">📢 Announcements</div><div class="ticker"><div class="ticker-track" id="ticker-track">Loading announcements...</div></div>`;
document.body.prepend(wrap);

async function loadTicker(){
  try{
    const q = query(collection(db,"posts"), orderBy("createdAt","desc"));
    const snap = await getDocs(q);
    const today = new Date().toISOString().slice(0,10);
    let html = "";
    snap.forEach(d=>{
      const p = d.data();
      const title = p.title || p.heading || p.name || "";
      if(!title) return;
      if(p.deadline && p.deadline < today) return;
      const desc = p.desc || p.description || "";
      const link = p.link || p.formLink || p.googleForm || p.url || "";
      const text = desc ? `${title} - ${desc}` : title;
      if(link) html += `<a href="${link}" target="_blank">${text} <span class="ticker-dot">• Click to Apply →</span></a><span class="ticker-dot"> • </span>`;
      else html += `<a>${text}</a><span class="ticker-dot"> • </span>`;
    });
    if(!html) html = "Welcome to InteractUp - Stay tuned for new updates!";
    document.getElementById('ticker-track').innerHTML = html + html;
  }catch(e){
    document.getElementById('ticker-track').innerHTML = "Welcome to InteractUp - Stay tuned for new updates!";
  }
}
loadTicker();
