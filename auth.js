(() => {
 const cfg=window.WORKSHOP_CONFIG||{}, origin=(cfg.url||'').replace(/\/$/,'');
 const storageKey='ghanem-workshop-session-v1';
 const authError=(m)=>Object.assign(new Error(m),{auth:true});
 let current=null;
 try{current=JSON.parse(sessionStorage.getItem(storageKey)||'null')}catch{}
 const elevated=key=>{try{return JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='service_role'}catch{return false}};
 const valid=()=>/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(origin)&&typeof cfg.key==='string'&&cfg.key.length>20&&!cfg.key.startsWith('sb_secret_')&&!elevated(cfg.key);
 const set=(a)=>{current=a; if(a)sessionStorage.setItem(storageKey,JSON.stringify(a));else sessionStorage.removeItem(storageKey)};
 const panel=()=>document.getElementById('loginPanel');
 const show=(msg='')=>{panel().hidden=false;document.getElementById('loginMessage').textContent=msg;document.querySelector('.shell').hidden=true;};
 const hide=()=>{panel().hidden=true;document.querySelector('.shell').hidden=false;};
 async function getToken(){
   if(!current?.access_token)throw authError('سجّل الدخول من جديد.');
   if(current.expires_at>Date.now()/1000+60)return current.access_token;
   const r=await fetch(origin+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:cfg.key,'content-type':'application/json'},body:JSON.stringify({refresh_token:current.refresh_token})});
   if(!r.ok){set(null);show('انتهت الجلسة. سجّل الدخول من جديد.');throw authError('انتهت الجلسة.')}
   const a=await r.json();set({...a,expires_at:a.expires_at||Date.now()/1000+a.expires_in});return current.access_token;
 }
 async function call(path,options={}){
    const token=await getToken();
    const r=await fetch(origin+path,{...options,headers:{apikey:cfg.key,Authorization:'Bearer '+token,'content-type':'application/json',...(options.headers||{})}});
    if(r.status===401||r.status===403){show('انتهت الجلسة أو لا توجد صلاحية للوصول.');throw authError('غير مصرح بالدخول.')}
    if(!r.ok)throw Object.assign(new Error('تعذر الحفظ أو الاتصال.'),{status:r.status});
    return await r.json();
 }
 async function pull(){
    const arr=await call('/rest/v1/workshop_state?id=eq.1&select=revision,state');
    if(!Array.isArray(arr)||arr.length!==1){show('الحساب غير مصرح له بإدارة هذه الورشة.');throw authError('الحساب ليس ضمن فريق الورشة.')}
    return arr[0];
 }
 async function push(state,revision){
    const rows=await call('/rest/v1/workshop_state?id=eq.1&revision=eq.'+encodeURIComponent(revision),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({state,revision:revision+1})});
    if(!Array.isArray(rows)||rows.length!==1)throw Object.assign(new Error('تم تعديل البيانات من جهازين. أعد المزامنة.'),{status:409});
    return rows[0];
 }
 function start(load){
    const form=document.getElementById('loginForm'), msg=document.getElementById('loginMessage');
    if(!valid()){show('التطبيق غير مرتبط بقاعدة البيانات بعد.');form.querySelector('button').disabled=true;return;}
    form.addEventListener('submit',async e=>{
      e.preventDefault();const btn=form.querySelector('button');btn.disabled=true;msg.textContent='جاري تسجيل الدخول…';
      try{
         const r=await fetch(origin+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:cfg.key,'content-type':'application/json'},body:JSON.stringify({email:form.email.value.trim(),password:form.password.value})});
         form.password.value='';
         if(!r.ok)throw new Error('البريد أو كلمة المرور غير صحيحة.');
         const a=await r.json();set({...a,expires_at:a.expires_at||Date.now()/1000+a.expires_in});
         await pull();location.reload();
      }catch(e){set(null);show(e.message);}finally{btn.disabled=false}
    });
    document.getElementById('logoutButton').addEventListener('click',async()=>{
       if(!confirm('تسجيل الخروج يمسح النسخة المحلية من هذا الجهاز. احفظ أي تعديلات غير مرفوعة أولاً. متابعة؟'))return;
       let uid=current?.user?.id; if(uid)localStorage.removeItem('workshop-independent-v1:'+uid);
       try{if(current)await fetch(origin+'/auth/v1/logout',{method:'POST',headers:{apikey:cfg.key,Authorization:'Bearer '+current.access_token}})}catch{}
       set(null);location.reload();
    });
    if(!current){show();return;}
    hide();load().catch(e=>show(e.message));
 }
 window.WorkshopAuth={start,pull,push,uid:()=>current?.user?.id||'unauthed'};
})();
