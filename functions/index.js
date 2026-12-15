const {onCall, HttpsError} = require('firebase-functions/v2/https');
const {onSchedule} = require('firebase-functions/v2/scheduler');
const {initializeApp} = require('firebase-admin/app');
const {getAuth} = require('firebase-admin/auth');
const {getFirestore, Timestamp} = require('firebase-admin/firestore');
initializeApp();
const db=getFirestore();
const OWNER_EMAIL='9560sakshisinghrajput@gmail.com';
function requireAdmin(req){if(!req.auth || req.auth.token.admin!==true) throw new HttpsError('permission-denied','Admin access required.');}
exports.claimOwnerAdmin=onCall(async req=>{
 if(!req.auth || String(req.auth.token.email||'').toLowerCase()!==OWNER_EMAIL) throw new HttpsError('permission-denied','Only the configured owner account can claim admin access.');
 const u=await getAuth().getUser(req.auth.uid); await getAuth().setCustomUserClaims(u.uid,{...(u.customClaims||{}),admin:true,team:true});
 await db.collection('teamMembers').doc(u.uid).set({uid:u.uid,email:u.email,role:'admin',active:true,updatedAt:Timestamp.now()},{merge:true});
 return {ok:true,message:'Owner admin role assigned. Sign out and sign in again.'};
});
exports.setTeamMember=onCall(async req=>{
 requireAdmin(req); const email=String(req.data.email||'').trim().toLowerCase(); const active=req.data.active!==false;
 if(!email || !email.includes('@')) throw new HttpsError('invalid-argument','Valid member email required.');
 let user; try{user=await getAuth().getUserByEmail(email);}catch(e){throw new HttpsError('not-found','Create this member in Firebase Authentication first, then approve the email.');}
 await getAuth().setCustomUserClaims(user.uid,{...(user.customClaims||{}),team:active,admin:false});
 await db.collection('teamMembers').doc(user.uid).set({uid:user.uid,email,role:'team',active,updatedAt:Timestamp.now()},{merge:true});
 return {ok:true};
});
exports.expirePublicItems=onSchedule('every 24 hours',async()=>{
 const today=new Date().toISOString().slice(0,10);
 for(const col of ['posts','opportunities','notices']){
  const snap=await db.collection(col).where('deadline','<',today).get();
  const batch=db.batch(); snap.docs.forEach(d=>batch.delete(d.ref)); if(!snap.empty) await batch.commit();
 }
});
