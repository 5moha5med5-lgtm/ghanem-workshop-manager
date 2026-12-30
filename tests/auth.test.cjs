const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync('auth.js','utf8');
function boot(response, token='valid',key='sb_publishable_abcdefghijklmnop'){
 const sessionStorage={getItem:()=>JSON.stringify({access_token:token,expires_at:Date.now()/1000+1000,user:{id:'test-user'}}),setItem(){},removeItem(){}};
 const window={WORKSHOP_CONFIG:{url:'https://example.supabase.co',key}};let calls=[];
 const panel={hidden:true},shell={hidden:false};let message={}, form={querySelector:()=>({})};
 vm.runInNewContext(code,{window,sessionStorage,localStorage:{},document:{getElementById:id=>id==='loginPanel'?panel:id==='loginForm'?form:message,querySelector:()=>shell},fetch:async(url,opts)=>{calls.push([url,opts]);return response},Date,Error,atob,JSON,confirm:()=>true});
 return {api:window.WorkshopAuth,calls,panel,message};
}
(async()=>{
 let t=boot({status:200,ok:true,json:async()=>[{revision:12,state:{items:[]}}]});
 assert.equal((await t.api.pull()).revision,12);assert.equal(t.calls[0][1].headers.Authorization,'Bearer valid');assert.equal(t.api.uid(),'test-user');
 t=boot({status:200,ok:true,json:async()=>[]});await assert.rejects(t.api.pull(),/ضمن فريق/);
 t=boot({status:403,ok:false});await assert.rejects(t.api.pull(),/غير مصرح/);
 t=boot({status:200,ok:true,json:async()=>[]});await assert.rejects(t.api.push({items:[]},9),e=>e.status===409);assert.match(t.calls[0][0],/revision=eq.9/);assert.equal(JSON.parse(t.calls[0][1].body).revision,10);
 t=boot({status:200,ok:true,json:async()=>[{revision:10}]});assert.equal((await t.api.push({items:[]},9)).revision,10);
 console.log('Authorized read, unauthorized rejection, membership rejection, revision guard and API authentication verified with mocked server responses.');
})().catch(e=>{console.error(e);process.exitCode=1});
