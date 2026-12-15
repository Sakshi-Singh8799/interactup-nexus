// InteractUp Firebase UI bridge. Load as <script type="module" src="backend-ui.js"></script>
import {initializeApp,getApps,getApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,collection,doc,getDoc,onSnapshot,query,where} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const config={apiKey:"AIzaSyBwZadOqb-8DpYFqy6edMsk3MuDdXhHjmE",authDomain:"interactup-e8fad.firebaseapp.com",projectId:"interactup-e8fad",storageBucket:"interactup-e8fad.firebasestorage.app",messagingSenderId:"886766041255",appId:"1:886766041255:web:51a009f57c947d13fb8382"};
const app=getApps().length?getApp():initializeApp(config),auth=getAuth(app),db=getFirestore(app);
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toLocaleDateString('en-CA');
function mount(id,html){const el=$(id);if(el)el.innerHTML=html;}

// Email/password sign-in. Admin access is recognised by the fixed owner email;
// team access is checked against the Firestore teamMembers allow-list.
const memberPanel=$('members');
if(memberPanel){
  const grid=memberPanel.querySelector('.grid');
  if(grid){
    const team=grid.children[1];
    if(team){
      team.innerHTML=`<h3>TEAM / ADMIN ACCESS</h3>
        <label for="iuTeamEmail">EMAIL ADDRESS</label>
        <input class="field" id="iuTeamEmail" type="email" autocomplete="username" placeholder="team member email">
        <label for="iuTeamPassword">PASSWORD</label>
        <input class="field" id="iuTeamPassword" type="password" autocomplete="current-password" placeholder="Your password">
        <button class="btn" id="iuTeamSignIn">SIGN IN</button>
        <button class="btn" id="iuTeamCreate">CREATE TEAM ACCOUNT</button>
        <button class="btn" id="iuTeamSignOut" hidden>SIGN OUT</button>
        <div class="result" id="teamResult" aria-live="polite">Approved team accounts and Admin only.</div>`;
    }
  }
}
$('iuTeamCreate')?.addEventListener('click',async()=>{
  const email=$('iuTeamEmail').value.trim(),password=$('iuTeamPassword').value,out=$('teamResult');
  if(!email||!password){if(out)out.textContent='Enter your email and password first.';return;}
  try{
    const credential=await createUserWithEmailAndPassword(auth,email,password);
    await sendEmailVerification(credential.user);
    if(out)out.textContent='Verification email sent. Verify your email, then ask Admin to approve your address and sign in.';
    await signOut(auth);
  }catch(e){if(out)out.textContent='Account creation failed: '+e.message;}
});
$('iuTeamSignIn')?.addEventListener('click',async()=>{
  const email=$('iuTeamEmail').value.trim(),password=$('iuTeamPassword').value,out=$('teamResult');
  try{await signInWithEmailAndPassword(auth,email,password);if(out)out.textContent='Checking access…';}
  catch(e){if(out)out.textContent='Sign-in failed. Check your credentials or ask Admin to approve your account.';}
});
$('iuTeamSignOut')?.addEventListener('click',()=>signOut(auth));

onAuthStateChanged(auth,async user=>{
  const out=$('teamResult'),workspace=$('iuTeamWorkspace');
  if(!user){
    if(out)out.textContent='Sign in with your approved team email and password.';
    $('iuTeamSignOut')?.setAttribute('hidden','');
    if(workspace)workspace.hidden=true;
    return;
  }
  try{
    const email=(user.email||'').toLowerCase();
    if(!user.emailVerified){
      if(out)out.textContent='Please verify your email using the link sent to your inbox, then sign in again.';
      await signOut(auth);
      if(workspace)workspace.hidden=true;
      return;
    }
    const isOwner=email==='9560sakshisinghrajput@gmail.com';
    let allowed=isOwner;
    if(!isOwner&&email){
      const membership=await getDoc(doc(db,'teamMembers',email));
      allowed=membership.exists()&&membership.data().active===true&&String(membership.data().email||'').toLowerCase()===email;
    }
    if(!allowed){
      if(out)out.textContent='This account is not approved for Team Workspace.';
      await signOut(auth);
      if(workspace)workspace.hidden=true;
      return;
    }
    if(out)out.textContent=isOwner?'Admin access verified.':'Team access verified.';
    $('iuTeamSignOut')?.removeAttribute('hidden');
    if(workspace)workspace.hidden=false;
  }catch(e){
    if(out)out.textContent='Could not verify access. Please check Firestore Rules.';
    if(workspace)workspace.hidden=true;
  }
});

// Live public data collections.
function watchPublic(col,render){
  onSnapshot(query(collection(db,col),where('published','==',true)),
    snap=>render(snap.docs.map(d=>({id:d.id,...d.data()})).filter(x=>!x.deadline||x.deadline>=today())),
    e=>console.error(col,e));
}
watchPublic('teamProfiles',items=>mount('iuTeamProfiles',items.map(x=>`<article class="panel"><img src="${esc(x.photoUrl)}" alt="${esc(x.name)}" style="width:100%;max-width:180px;aspect-ratio:3/4;object-fit:cover;border-radius:12px"><h3>${esc(x.name)}</h3><b>${esc(x.role)}</b><p>${esc(x.bio)}</p><small>${esc(x.tenure||'')}</small></article>`).join('')||'<p>Team profiles will appear here.</p>'));
watchPublic('gallery',items=>mount('iuGalleryGrid',items.map(x=>x.kind==='video'?`<article class="panel"><video controls playsinline src="${esc(x.url)}" style="width:100%;border-radius:12px"></video><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p></article>`:`<article class="panel"><img src="${esc(x.url)}" alt="${esc(x.title)}" style="width:100%;border-radius:12px"><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p></article>`).join('')||'<p>Gallery stories will appear here.</p>'));
watchPublic('leaderboard',items=>mount('iuLeaderboard',items.sort((a,b)=>(b.points||0)-(a.points||0)).slice(0,10).map((x,i)=>`<article class="panel"><b>#${i+1} ${esc(x.name)}</b><span style="float:right">${Number(x.points||0).toLocaleString()} pts</span><p>${esc(x.achievement||'')}</p></article>`).join('')||'<p>Leaderboard updates will appear here.</p>'));
onSnapshot(collection(db,'legacyVault'),snap=>{
  const data={};snap.docs.forEach(d=>data[d.id]=d.data());
  const el=$('iuLegacyNumbers');
  if(el)el.innerHTML=['community','campuses','showcases'].map((k,i)=>`<article class="panel"><strong style="font-size:2rem">${esc(data[k]?.value??['6,000+','45+','120+'][i])}</strong><p>${esc(data[k]?.label??['COMMUNITY MEMBERS','CAMPUSES & REACH','SHOWCASES'][i])}</p></article>`).join('');
});
