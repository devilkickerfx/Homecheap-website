// HomeCheap: Cloudflare Pages advanced-mode worker (API + static assets)
const TYPES=["Kondominium","Teres","Semi-D","Apartmen","Banglo","Komersial","UnderCon","Tanah"];
const KS=["teres","semid","banglo","kondo","apt","tbanglo","tanah","kom"];
const enc=new TextEncoder();
const J=(o,s=200,x={})=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json;charset=utf-8",...x}});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
async function sig(env,m){const k=await crypto.subtle.importKey("raw",enc.encode("hc:"+env.ADMIN_USER+":"+env.ADMIN_PASS),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return hex(await crypto.subtle.sign("HMAC",k,enc.encode(m)))}
function eq(a,b){a=String(a);b=String(b);if(a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0}
async function authed(req,env){if(!env.ADMIN_USER||!env.ADMIN_PASS)return false;const c=(req.headers.get("cookie")||"").match(/(?:^|;\s*)hc=([^;]+)/);if(!c)return false;const [exp,s]=c[1].split(".");if(!exp||!s||+exp<Date.now())return false;return eq(s,await sig(env,exp))}
const clean=v=>String(v==null?"":v).replace(/[<>]/g,"").trim();
const sp=a=>(Array.isArray(a)?a:[]).flatMap(x=>clean(x).split(/\\n|\n/)).map(x=>x.trim().slice(0,200)).filter(Boolean).slice(0,40);
const lines=v=>sp(v);
const fixNL=o=>{for(const k of["feat","near"])if(o[k])o[k]=sp(o[k]);for(const k of["n","l","desc","note"])if(typeof o[k]==="string")o[k]=o[k].replace(/\\n/g," ").trim();if(o.L&&o.L.en)for(const k of["feat","near"])if(o.L.en[k])o.L.en[k]=sp(o.L.en[k]);return o};
function norm(b){
  const o={n:clean(b.n).slice(0,200),l:clean(b.l).slice(0,200),s:clean(b.s).slice(0,60),d:clean(b.d).slice(0,60)};
  if(!o.n)throw new Error("Tajuk wajib diisi");
  o.t=TYPES.includes(b.t)?b.t:"Teres";o.m=b.m==="rent"?"rent":"sale";
  o.p=Math.max(0,Math.round(+b.p||0));if(!o.p)throw new Error("Harga wajib diisi");
  o.b=Math.max(0,+b.b|0);o.r=Math.max(0,+b.r|0);o.a=Math.max(0,Math.round(+b.a||0));
  if(b.pu)o.pu=1;const ld=clean(b.ld).slice(0,80);if(ld)o.ld=ld;
  o.sold=!!b.sold;o.hide=!!b.hide;
  o.added=/^\d{4}-\d\d-\d\d$/.test(b.added)?b.added:new Date().toISOString().slice(0,10);
  o.c=/^#[0-9a-f]{6}$/i.test(b.c)?b.c:"#3a7bd5";
  const img=(Array.isArray(b.img)?b.img:[]).filter(x=>/^\/img\/[a-f0-9]{16}$/.test(x)).slice(0,20);if(img.length)o.img=img;
  const fx=(Array.isArray(b.fx)?b.fx:[]).filter(f=>Array.isArray(f)&&f.length===2).map(f=>[clean(f[0]).slice(0,60),clean(f[1]).slice(0,200)]).filter(f=>f[0]&&f[1]).slice(0,20);if(fx.length)o.fx=fx;
  const near=lines(b.near),feat=lines(b.feat);if(near.length)o.near=near;if(feat.length)o.feat=feat;
  const desc=clean(b.desc).slice(0,1500),note=clean(b.note).slice(0,300);if(desc)o.desc=desc;if(note)o.note=note;
  if(+b.was>o.p)o.was=Math.round(+b.was);
  const e=b.L&&b.L.en;if(e&&typeof e==="object"){const q={},sf=(k,m)=>{const v=clean(e[k]).slice(0,m);if(v)q[k]=v};sf("n",200);sf("desc",1500);sf("note",300);
    const f2=(Array.isArray(e.fx)?e.fx:[]).filter(f=>Array.isArray(f)&&f.length===2).map(f=>[clean(f[0]).slice(0,60),clean(f[1]).slice(0,200)]).filter(f=>f[0]&&f[1]).slice(0,20);if(f2.length)q.fx=f2;
    const ft=lines(e.feat),nr=lines(e.near);if(ft.length)q.feat=ft;if(nr.length)q.near=nr;if(Object.keys(q).length)o.L={en:q};}
  return o;
}
const getList=async env=>JSON.parse((await env.KV.get("list"))||"[]").map(fixNL);
const putList=(env,l)=>env.KV.put("list",JSON.stringify(l));
const imgId=u=>String(u).slice(5);
export default{async fetch(req,env){
  const u=new URL(req.url),p=u.pathname,m=req.method;
  try{
    if(p==="/api/me"&&m==="GET")return J({admin:await authed(req,env)},200,{"cache-control":"no-store"});
    if(!env.KV&&(p.startsWith("/api/")||p.startsWith("/img/")))return J({error:"KV belum disambung"},500);
    if(p==="/api/wanted"&&m==="GET"){const v=await env.KV.get("wanted");return J(v?JSON.parse(v):null,200,{"cache-control":"no-cache"})}
    if(p==="/api/listings"&&m==="GET")return J(await getList(env),200,{"cache-control":"no-cache"});
    if(p.startsWith("/img/")&&m==="GET"){const id=p.slice(5);if(!/^[a-f0-9]{16}$/.test(id))return new Response("",{status:404});const b=await env.KV.get("img:"+id,"arrayBuffer");if(!b)return new Response("",{status:404});return new Response(b,{headers:{"content-type":"image/jpeg","cache-control":"public, max-age=31536000, immutable"}})}
    if(p==="/api/login"&&m==="POST"){
      const b=await req.json().catch(()=>({}));
      const ok=env.ADMIN_USER&&env.ADMIN_PASS&&eq(b.u||"",env.ADMIN_USER)&&eq(b.p||"",env.ADMIN_PASS);
      if(!ok){await new Promise(r=>setTimeout(r,900));return J({error:"ID atau kata laluan salah"},401)}
      const exp=String(Date.now()+7*864e5);
      return J({ok:1},200,{"set-cookie":`hc=${exp}.${await sig(env,exp)}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Strict`});
    }
    if(p==="/api/logout"&&m==="POST")return J({ok:1},200,{"set-cookie":"hc=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict"});
    if(p.startsWith("/api/")){
      if(!await authed(req,env))return J({error:"Sila log masuk"},401);
      if(p==="/api/wanted"&&m==="PUT"){
        const q=await req.json(),items=(Array.isArray(q.items)?q.items:[]).slice(0,50).map(x=>({m:x.m==="rent"?"rent":"sale",k:KS.includes(x.k)?x.k:"teres",l:clean(x.l).slice(0,80),a:Math.max(0,Math.round(+x.a||0)),b:Math.max(0,Math.round(+x.b||0)),...(x.hide?{hide:1}:{})})).filter(x=>x.l);
        const o={u:new Date().toISOString(),items};await env.KV.put("wanted",JSON.stringify(o));return J(o);
      }
      if(p==="/api/img"&&m==="POST"){
        const buf=await req.arrayBuffer(),a=new Uint8Array(buf);
        if(buf.byteLength>2e6)return J({error:"Gambar terlalu besar"},413);
        if(!(a[0]===0xFF&&a[1]===0xD8))return J({error:"Mesti JPEG"},415);
        const id=hex(crypto.getRandomValues(new Uint8Array(8)));
        await env.KV.put("img:"+id,buf);return J({url:"/img/"+id});
      }
      if(p==="/api/listing"&&m==="POST"){
        const o=norm(await req.json()),l=await getList(env);l.push(o);await putList(env,l);return J({i:l.length-1,item:o});
      }
      const mm=/^\/api\/listing\/(\d+)$/.exec(p);
      if(mm){
        const i=+mm[1],l=await getList(env);if(!l[i])return J({error:"Tiada"},404);
        const old=l[i],b=await req.json();
        if(m==="PUT"){
          const o=norm({...b,added:old.added});l[i]=o;await putList(env,l);
          const keep=new Set(o.img||[]);for(const x of old.img||[])if(!keep.has(x))await env.KV.delete("img:"+imgId(x));
          return J({i,item:o});
        }
        if(m==="PATCH"){
          const o=norm({...old,...(("sold"in b)?{sold:b.sold}:{}),...(("hide"in b)?{hide:b.hide}:{})});l[i]=o;await putList(env,l);return J({i,item:o});
        }
      }
      return J({error:"Tak dijumpai"},404);
    }
    return env.ASSETS.fetch(req);
  }catch(e){return J({error:String(e.message||e)},400)}
}};
