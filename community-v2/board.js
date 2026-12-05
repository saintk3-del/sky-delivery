import {firebaseConfig,enabled} from './config.js';
const $=id=>document.getElementById(id);
if(enabled && firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.authDomain && firebaseConfig.appId) {
  start().catch(()=>{$('setup').hidden=false;$('board').hidden=true;$('setup').querySelector('h2').textContent='게시판 연결 오류';});
}
async function start(){
  const base='https://www.gstatic.com/firebasejs/13.4.0/';
  const {initializeApp}=await import(base+'firebase-app.js');
  const {getAuth,onAuthStateChanged,signInAnonymously,signInWithPopup,GoogleAuthProvider,signOut}=await import(base+'firebase-auth.js');
  const {getFirestore,collection,doc,getDoc,getDocs,query,where,limit,addDoc,updateDoc,deleteDoc,setDoc,serverTimestamp}=await import(base+'firebase-firestore.js');
  const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
  const posts=collection(db,'communityPosts'),comments=collection(db,'communityComments');
  let isAdmin=false, rows=[];
  const status=t=>$('status').textContent=t;
  const node=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x};
  const button=(text,fn)=>{const x=node('button',text);x.type='button';x.onclick=()=>run(fn,x);return x};
  async function run(fn,control){if(control)control.disabled=true;try{await fn()}catch(e){console.error(e.code||'community operation failed');status('작업을 완료하지 못했습니다. 연결 상태 또는 권한을 확인해 주세요.')}finally{if(control)control.disabled=false}}
  async function reader(){return auth.currentUser||(await signInAnonymously(auth)).user}
  const values=form=>Object.fromEntries(new FormData(form));
  const trim=(v,n)=>String(v||'').trim().slice(0,n);
  const when=t=>t?.toDate?.().toLocaleString('ko-KR')||'';
  async function load(){rows=(await getDocs(query(posts,where('status','==','approved'),limit(100)))).docs.map(x=>({id:x.id,...x.data()})).sort((a,b)=>(b.category==='공지')-(a.category==='공지')||(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));render()}
  function render(){
    const term=$('search').value.trim().toLowerCase();$('posts').replaceChildren();
    for(const p of rows.filter(p=>(p.title+' '+p.body).toLowerCase().includes(term))){
      const article=node('article');article.append(node('span',p.category,'tag'),node('h3',p.title),node('small',p.nickname+' · '+when(p.createdAt)),node('p',p.body,'post-body'));
      const details=node('details'),summary=node('summary','댓글 보기 및 작성'),area=node('div');details.append(summary,area);article.append(details);
      details.addEventListener('toggle',()=>{if(details.open&&!area.dataset.loaded)run(async()=>{await showComments(p,area);area.dataset.loaded='1'})});
      $('posts').append(article);
    }
    if(!$('posts').children.length)$('posts').append(node('p','공개된 글이 없습니다. 첫 이야기를 남겨 주세요.','muted'));
  }
  async function showComments(p,area){
    area.replaceChildren();const snapshot=await getDocs(query(comments,where('postId','==',p.id),where('status','==','approved'),limit(100)));
    for(const d of snapshot.docs){const c=d.data(),box=node('div',undefined,'comment');box.append(node('small',c.nickname+' · '+when(c.createdAt)),node('p',c.body));area.append(box)}
    const form=node('form'),nick=node('input'),body=node('textarea'),submit=node('button','댓글 등록 요청','primary');
    nick.placeholder='닉네임';nick.setAttribute('aria-label','닉네임');nick.maxLength=24;nick.required=true;body.placeholder='댓글 내용 (개인정보 금지)';body.setAttribute('aria-label','댓글 내용');body.maxLength=1000;body.required=true;submit.type='submit';form.append(nick,body,submit);area.append(form);
    form.onsubmit=e=>{e.preventDefault();run(async()=>{const u=await reader(),nickname=trim(nick.value,24),text=trim(body.value,1000);if(!nickname||!text)return;await addDoc(comments,{uid:u.uid,nickname,body:text,postId:p.id,status:'pending',createdAt:serverTimestamp()});form.reset();status('댓글이 접수되었습니다. 승인 후 공개됩니다.');if(isAdmin)await moderation()},submit)};
  }
  async function moderation(){
    if(!isAdmin)return;$('queue').replaceChildren();
    for(const [name,col] of [['게시글',posts],['댓글',comments]]){
      const snapshot=await getDocs(query(col,limit(100)));$('queue').append(node('h3',name+' 관리'));
      const docs=[...snapshot.docs].sort((a,b)=>(b.data().status==='pending')-(a.data().status==='pending'));
      for(const d of docs){const x=d.data(),card=node('article'),bar=node('div',undefined,'row');card.append(node('small',x.status+' · '+x.nickname),node('h3',x.title||'댓글'),node('p',x.body));
        for(const [label,s] of [['승인','approved'],['숨김','hidden'],['대기','pending']])bar.append(button(label,async()=>{await updateDoc(d.ref,{status:s});await moderation();await load()}));
        bar.append(button('삭제',async()=>{if(!confirm('영구 삭제하시겠습니까?'))return;await deleteDoc(d.ref);await moderation();await load()}));
        if(x.uid!==auth.currentUser?.uid)bar.append(button('이 작성자 차단',async()=>{if(!confirm('현재 작성자 식별자의 이후 글쓰기를 차단하시겠습니까?'))return;await setDoc(doc(db,'communityBlocked',x.uid),{blockedAt:serverTimestamp()});status('작성자를 차단했습니다.')}));
        card.append(bar);$('queue').append(card);
      }
    }
  }
  $('postForm').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;run(async()=>{const v=values(form),u=await reader(),nickname=trim(v.nickname,24),title=trim(v.title,90),body=trim(v.body,2000);if(!nickname||!title||!body||!v.agree)return;const notice=isAdmin&&v.category==='공지';await addDoc(posts,{uid:u.uid,nickname:notice?'관리자':nickname,category:v.category,title,body,status:notice?'approved':'pending',createdAt:serverTimestamp()});form.reset();status(notice?'공지 등록 완료':'글이 접수되었습니다. 승인 후 공개됩니다.');await load();if(isAdmin)await moderation()},form.querySelector('button'))};
  $('adminLogin').onclick=()=>run(()=>signInWithPopup(auth,new GoogleAuthProvider()),$('adminLogin'));
  $('logout').onclick=()=>run(()=>signOut(auth),$('logout'));
  $('refresh').onclick=()=>run(load,$('refresh'));$('adminRefresh').onclick=()=>run(moderation,$('adminRefresh'));$('search').oninput=render;
  onAuthStateChanged(auth,async user=>{isAdmin=false;$('moderation').hidden=true;$('queue').replaceChildren();$('category').querySelector('option[value="공지"]')?.remove();$('logout').hidden=!user||user.isAnonymous;$('identity').textContent='독자';if(user&&!user.isAnonymous){await run(async()=>{isAdmin=(await getDoc(doc(db,'communityAdmins',user.uid))).exists();$('identity').textContent=isAdmin?'관리자':'일반 로그인 사용자';if(isAdmin){const opt=node('option','공지');opt.value='공지';$('category').append(opt);$('moderation').hidden=false;await moderation()}else status('관리자 권한이 없는 계정입니다.')})}});
  $('setup').hidden=true;$('board').hidden=false;await run(load);
}