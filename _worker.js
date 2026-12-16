// HomeCheap: Cloudflare Pages advanced-mode worker (API + static assets)
const TYPES=["Kondominium","Teres","Semi-D","Apartmen","Banglo","Komersial","UnderCon","Tanah"];
const KS=["teres","semid","banglo","kondo","apt","tbanglo","tanah","kom"];
const enc=new TextEncoder();
const J=(o,s=200,x={})=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json;charset=utf-8","x-robots-tag":"noindex",...x}});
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
  const desc=clean(b.desc).slice(0,1500),note=clean(b.note).slice(0,300),intn=clean(b.int).slice(0,500);if(desc)o.desc=desc;if(note)o.note=note;if(intn)o.int=intn;
  if(+b.was>o.p)o.was=Math.round(+b.was);
  const e=b.L&&b.L.en;if(e&&typeof e==="object"){const q={},sf=(k,m)=>{const v=clean(e[k]).slice(0,m);if(v)q[k]=v};sf("n",200);sf("desc",1500);sf("note",300);
    const f2=(Array.isArray(e.fx)?e.fx:[]).filter(f=>Array.isArray(f)&&f.length===2).map(f=>[clean(f[0]).slice(0,60),clean(f[1]).slice(0,200)]).filter(f=>f[0]&&f[1]).slice(0,20);if(f2.length)q.fx=f2;
    const ft=lines(e.feat),nr=lines(e.near);if(ft.length)q.feat=ft;if(nr.length)q.near=nr;if(Object.keys(q).length)o.L={en:q};}
  return o;
}
const pub=o=>{const r={...o};delete r.int;return r};
const getList=async env=>JSON.parse((await env.KV.get("list"))||"[]").map(fixNL);
const putList=(env,l)=>env.KV.put("list",JSON.stringify(l));
const imgId=u=>String(u).slice(5);

// ---------- SEO / GEO ----------
const ORIGIN="https://homecheap.my",WAN="601139102339";
const AGT={n:"Mohd Shaari bin Yunus",ren:"REN68647",f:"AFZ Realty Sdn Bhd",ssm:"1288125-A",ad:"23-1, Jalan Equine 1E, Taman Equine, 43300 Seri Kembangan, Selangor",em:"Shaari.afz@gmail.com",ph:"011-39102339",web:"https://www.afzrealty.com"};
const NB=6,BUILTIN=[{"n": "Banglo 2 Tingkat Moden dan Eksklusif (Fully Furnished)", "l": "Kuala Terengganu Golf Resort (KTGR), Kuala Nerus", "s": "Terengganu", "d": "Kuala Nerus", "t": "Banglo", "m": "sale", "p": 1600000, "b": 7, "r": 8, "a": 5900, "sold": false, "added": "2026-12-08", "fx": [["Keluasan tanah", "1,024 m² (0.25 ekar)"], ["Pegangan", "Leasehold, Malay Reserved"], ["Perabot", "Fully furnished"], ["Kawasan", "Guarded dan gated"]], "desc": "Rumah banglo 2 tingkat yang moden dan eksklusif atas tanah yang luas, dalam kawasan guarded dan gated di Kuala Terengganu Golf Resort. Dikelilingi perumahan elit, kawasan strategik dan ada kejiranan.", "feat": ["Table top dan kitchen cabinet kayu Nyatoh", "9 unit aircond", "4 unit safety door", "Set sofa dan set meja makan berkualiti", "Set bilik tidur", "Pagar auto gate", "3 balkoni", "Stamping konkrit di kawasan rumah"], "near": ["3 km ke Airport", "6 km ke UMT dan UNISZA", "10 km ke Drawbridge", "9 km ke Bandar Baru Kuala Nerus"], "note": "Booking 3.24%. Lawyer dan loan akan diuruskan.", "cover": "/cover-0.jpg"}, {"n": "Banglo Mewah 2 Tingkat di Kg. Surau Hj. Mat Zin, Bukit Payong", "l": "Kg. Surau Hj. Mat Zin, Bukit Payong, Terengganu", "s": "Terengganu", "d": "Marang", "t": "Banglo", "m": "sale", "p": 490000, "b": 5, "r": 3, "a": 3200, "sold": false, "added": "2026-12-08", "fx": [["Keluasan tanah", "443 m²"], ["Pegangan", "Freehold, Malay Reserved"], ["Kawasan", "Bebas banjir"]], "desc": "Rumah banglo 2 tingkat dengan harga di bawah nilai pasaran (Below Market Value). Terletak di kawasan hotspot yang strategik dan ada kejiranan.", "near": ["1 km ke Klinik Kesihatan Bukit Payong", "800 m ke Pasaraya TreeLeaf", "1 km ke Masjid Kg. Surau Hj. Mat Zin dan Masjid Bukit Payong", "1 km ke Pekan Bukit Payong", "10 km ke Bandar Kuala Terengganu"], "note": "Harga di bawah nilai pasaran. Booking 3.24%. Lawyer dan loan akan diuruskan.", "cover": "/cover-1.jpg"}, {"n": "Rumah Homestay Semi-D 2 Tingkat Fully Furnished di Taman Permint Jaya, Chendering", "l": "Taman Permint Jaya, Chendering, Kuala Terengganu", "s": "Terengganu", "d": "Kuala Terengganu", "t": "Semi-D", "m": "sale", "p": 760000, "b": 5, "r": 5, "a": 2200, "sold": false, "added": "2026-12-08", "fx": [["Keluasan tanah", "566 m²"], ["Pegangan", "Leasehold, Open Title"], ["Perabot", "Fully furnished"], ["Homestay", "RM1,500 hingga RM2,000 semalam"]], "desc": "Rumah Semi-D 2 tingkat yang fully renovated, moden dan mewah. Sedang beroperasi sebagai homestay dengan kadar RM1,500 hingga RM2,000 semalam. Kawasan strategik dan dikelilingi perumahan.", "feat": ["Kolam renang dan gelongsor (termasuk)", "8 unit aircond (termasuk)", "Table top, safety door dan security door", "Halaman luas dengan stamping konkrit", "Fully renovated dan fully furnished"], "near": ["2 minit ke Agro Bazar dan Pasaraya Eco", "2 minit ke BSN, 7-Eleven dan kedai runcit", "5 minit ke Masjid Terapung Kuala Ibai", "5 minit ke SK Chendering dan SMK Chendering", "15 minit ke Bandar Kuala Terengganu"], "note": "Booking 3.24%. Booking fee dipulangkan jika loan ditolak. Lawyer dan loan akan diuruskan.", "cover": "/cover-2.jpg"}, {"n": "Villa Mewah 2 Tingkat (Fully Furnished) di Batu Buruk, Kuala Terengganu", "l": "Batu Buruk, Kuala Terengganu", "s": "Terengganu", "d": "Kuala Terengganu", "t": "Banglo", "m": "sale", "p": 1650000, "b": 5, "r": 5, "a": 6000, "sold": false, "added": "2026-12-08", "fx": [["Keluasan tanah", "317.7 m²"], ["Pegangan", "Freehold, Open Title"], ["Perabot", "Fully furnished"], ["Homestay", "RM1,800 semalam"], ["Arah rumah", "Menghadap barat laut"]], "desc": "Villa banglo 2 tingkat yang moden dan mewah, fully furnished, dengan ruang terbuka yang luas dan kolam renang dalaman. Sedang beroperasi sebagai homestay dengan kadar RM1,800 semalam.", "near": ["200 m ke Pantai Batu Buruk", "50 m ke Stesen Minyak Petron", "3 km ke KTCC Mall", "4 km ke Drawbridge Kuala Terengganu", "1 km ke Hospital Sultanah Nurzahirah"], "cover": "/cover-3.jpg"}, {"n": "Lot Banglo 605 m² di Kg. Jak, Ajil, Berdekatan Jalan Utama dan Highway LPT2", "l": "Kg. Jak, Ajil, Hulu Terengganu", "s": "Terengganu", "d": "Hulu Terengganu", "t": "Tanah", "m": "sale", "p": 58000, "b": 0, "r": 0, "a": 0, "pu": 1, "ld": "605 hingga 615 m²", "sold": false, "added": "2026-12-08", "fx": [["Keluasan tanah", "605 m², 610 m² dan 615 m²"], ["Pegangan", "Freehold, Rezab Melayu"], ["Status", "Bangunan"], ["Akses jalan", "Sudah ada"], ["Lot tersedia", "4 lot banglo"]], "desc": "Lot tanah bangunan di Kg. Jak, Ajil, berdekatan jalan utama dan Highway LPT2. Terletak di kawasan tinggi dan tak perlu ditambun. Boleh terus bina banglo.", "near": ["1 km ke Masjid Kg. Jak", "2.5 km ke SK Bukit Perah", "3.5 km ke Pekan Ajil", "6.5 km ke Pekan Wakaf Tapai"], "note": "Harga setiap lot. Booking RM5,000.", "cover": "/cover-4.jpg"}, {"n": "Tanah Tepi Jalan Utama 3.9 Hektar di Bukit Bauk, Dungun", "l": "Bukit Bauk, Kuala Paka, Dungun, Terengganu", "s": "Terengganu", "d": "Dungun", "t": "Tanah", "m": "sale", "p": 4800000, "b": 0, "r": 0, "a": 0, "ld": "39,001 m² (3.9 hektar)", "sold": false, "added": "2026-12-08", "fx": [["Keluasan tanah", "39,001 m² (3.9 hektar, hampir 10 ekar)"], ["Pegangan", "Freehold, Rezab Melayu"], ["Status", "Bangunan"], ["Gred tanah", "Gred AAA, lapisan pertama dari jalan utama"]], "desc": "Tanah tepi jalan utama bersaiz 3.9 hektar di Bukit Bauk, Dungun, Kuala Paka. Tanah Gred AAA lapisan pertama dari jalan utama. Sesuai untuk dimajukan projek perumahan dan lain-lain.", "near": ["250 m dari Caltex Durian Mentangau", "240 m ke Six Villa Inn", "450 m ke 99 Speedmart 3463 Durian Mentangau", "550 m ke Ayam Golek Bukit Bauk"], "note": "Segala urusan loan dan lawyer akan diuruskan.", "cover": "/cover-5.jpg"}];
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const slug=s=>{const f=String(s||"").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");return (f.length<=60?f:f.slice(0,60).replace(/-[^-]*$/,""))||"hartanah"};
const tidy=n=>{let s=String(n||"").replace(/[\[\]]/g,"").replace(/!+/g,"").replace(/\s+/g," ").trim();const up=(s.match(/[A-Z]/g)||[]).length,lo=(s.match(/[a-z]/g)||[]).length;if(up>lo*0.6)s=s.toLowerCase().replace(/(^|[\s(\/-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());return s};
const rmy=n=>"RM"+Number(n).toLocaleString("en-MY");
const MODE=x=>x.m==="rent"?"disewa":"dijual";
const lpath=(i,x)=>"/rumah/"+i+"-"+slug(x.n),lurl=(i,x)=>ORIGIN+lpath(i,x),abs=u=>/^https?:/.test(u)?u:ORIGIN+u;
async function allL(env){const out=[];BUILTIN.forEach((x,i)=>{if(x)out.push({i,x:{...x,n:tidy(x.n),img:x.cover?[x.cover]:[]}})});const dyn=env.KV?await getList(env):[];dyn.forEach((x,j)=>{if(!x.hide)out.push({i:NB+j,x:pub({...x,n:tidy(x.n)})})});return out}
const descOf=x=>(x.desc||"").trim()||(x.t+" "+MODE(x)+" di "+(x.l||x.d||""));
function metaDesc(x){let s=x.t+" "+MODE(x)+" di "+(x.l||x.d||"")+". "+(x.m==="rent"?"Sewa ":"Harga ")+rmy(x.p)+(x.m==="rent"?" sebulan":"")+".";if(x.b)s+=" "+x.b+" bilik.";if(x.desc)s+=" "+x.desc;return s.length>158?s.slice(0,155).replace(/\s+\S*$/,"")+"...":s}
function listingLD(i,x){const T=["Banglo","Semi-D","Teres"].includes(x.t)?"House":["Kondominium","Apartmen"].includes(x.t)?"Apartment":"Place";
  const about={"@type":T,name:x.n,address:{"@type":"PostalAddress",streetAddress:x.l||undefined,addressLocality:x.d||undefined,addressRegion:x.s||undefined,addressCountry:"MY"}};
  if(T!=="Place"){if(x.b)about.numberOfBedrooms=x.b;if(x.r)about.numberOfBathroomsTotal=x.r;if(x.a)about.floorSize={"@type":"QuantitativeValue",value:x.a,unitCode:"FTK"}}
  return JSON.stringify({"@context":"https://schema.org","@type":"RealEstateListing",name:x.n,url:lurl(i,x),description:descOf(x),datePosted:x.added,inLanguage:"ms",image:(x.img||[]).slice(0,8).map(abs),offers:{"@type":"Offer",price:x.p,priceCurrency:"MYR",availability:x.sold?"https://schema.org/SoldOut":"https://schema.org/InStock",seller:{"@id":ORIGIN+"/#agent"}},about}).replace(/</g,"\\u003c")}
function listingPage(i,x){
  const u=lurl(i,x),img=(x.img||[]).slice(0,8),og=img[0]?abs(img[0]):ORIGIN+"/og-image-v2.jpg",
    rows=[["Jenis",x.t]].concat(x.a?[["Saiz binaan",Number(x.a).toLocaleString("en-MY")+" kaki persegi"]]:[],x.b?[["Bilik",x.b]]:[],x.r?[["Bilik air",x.r]]:[],x.ld&&!(x.fx||[]).some(f=>/keluasan/i.test(f[0]))?[["Keluasan tanah",x.ld]]:[],x.fx||[]),
    msg=encodeURIComponent("Hi, saya berminat dengan "+x.n+" ("+u+"). Boleh bantu?"),
    price=rmy(x.p)+(x.m==="rent"?" / bulan":"")+(x.pu?" setiap lot":"");
  return `<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(x.n)} | ${esc(rmy(x.p))} | HomeCheap</title><meta name="description" content="${esc(metaDesc(x))}"><link rel="canonical" href="${esc(u)}">
<meta name="robots" content="index,follow,max-image-preview:large"><meta property="og:type" content="website"><meta property="og:locale" content="ms_MY"><meta property="og:site_name" content="HomeCheap"><meta property="og:title" content="${esc(x.n)}"><meta property="og:description" content="${esc(metaDesc(x))}"><meta property="og:url" content="${esc(u)}"><meta property="og:image" content="${esc(og)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(x.n)}"><meta name="twitter:image" content="${esc(og)}"><script type="application/ld+json">${listingLD(i,x)}</script>
<style>:root{--bg:#f6f5fb;--card:#fff;--ink:#14122b;--mute:#6b6880;--line:#e3e0f0;--brand:#5b3df5;color-scheme:light}@media(prefers-color-scheme:dark){:root{--bg:#0f0e1c;--card:#1a1930;--ink:#f1effc;--mute:#a19fb8;--line:#2e2c4a;--brand:#8b78ff;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,sans-serif}.w{max-width:760px;margin:0 auto;padding:16px}a{color:var(--brand)}nav.b{font-size:13px;color:var(--mute);margin-bottom:10px}
h1{font-size:24px;line-height:1.25;margin:6px 0}.pr{font-size:26px;font-weight:700}.ph{display:grid;gap:8px;margin:14px 0}.ph img{width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:14px;display:block}
.g{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}.g div{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.g small{display:block;color:var(--mute);font-size:12px}
.cd{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin:14px 0}.cta{display:block;text-align:center;background:#1faa59;color:#fff;text-decoration:none;font-weight:700;border-radius:999px;padding:14px;margin:16px 0}
.sold{display:inline-block;background:#c62828;color:#fff;border-radius:999px;padding:3px 12px;font-size:13px;font-weight:600}h2{font-size:18px;margin:18px 0 6px}li{margin:3px 0}</style></head><body><div class="w">
<nav class="b"><a href="/">HomeCheap</a> &rsaquo; <a href="/">Hartanah ${x.m==="rent"?"untuk disewa":"untuk dijual"}</a> &rsaquo; ${esc(x.t)}</nav>
<article><h1>${esc(x.n)}</h1>${x.sold?'<span class="sold">'+(x.m==="rent"?"Telah disewa":"Terjual")+"</span>":""}<div class="pr">${esc(price)}</div><p>${esc(x.l||"")}${x.s?", "+esc(x.s):""}</p>
${img.length?'<div class="ph">'+img.map((s,k)=>`<img src="${esc(s)}" alt="${esc(x.n)} - gambar ${k+1}" ${k?'loading="lazy" ':""}width="760" height="507">`).join("")+"</div>":""}
<div class="g">${rows.map(r=>`<div><small>${esc(r[0])}</small>${esc(r[1])}</div>`).join("")}</div>
${x.desc?`<p>${esc(x.desc)}</p>`:""}${(x.feat||[]).length?"<h2>Kelengkapan dan ciri-ciri</h2><ul>"+x.feat.map(f=>`<li>${esc(f)}</li>`).join("")+"</ul>":""}${(x.near||[]).length?"<h2>Kemudahan berdekatan</h2><ul>"+x.near.map(f=>`<li>${esc(f)}</li>`).join("")+"</ul>":""}${x.note?`<p><b>${esc(x.note)}</b></p>`:""}
<a class="cta" href="https://wa.me/${WAN}?text=${msg}" rel="noopener">WhatsApp untuk lawatan atau maklumat lanjut</a>
<p><a href="/#rumah-${i}">Lihat listing ini di HomeCheap dengan kalkulator ansuran</a> &middot; <a href="/">Semua listing</a></p></article>
<div class="cd"><b>${esc(AGT.n)}</b> (${esc(AGT.ren)})<br>Real Estate Negotiator, ${esc(AGT.f)} (SSM ${esc(AGT.ssm)})<br><a href="tel:+6${AGT.ph.replace(/\D/g,"")}">${esc(AGT.ph)}</a> &middot; <a href="mailto:${esc(AGT.em)}">${esc(AGT.em)}</a><br><small>${esc(AGT.ad)}</small></div></div></body></html>`}
async function sitemapXml(env){const L=await allL(env),last=L.map(e=>e.x.added).filter(Boolean).sort().pop()||new Date().toISOString().slice(0,10);
  const u=[`<url><loc>${ORIGIN}/</loc><lastmod>${last}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`].concat(L.map(e=>`<url><loc>${esc(lurl(e.i,e.x))}</loc><lastmod>${e.x.added||last}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${u.join("\n")}\n</urlset>`}
async function llmsTxt(env){const L=await allL(env);
  return `# HomeCheap\n\n> HomeCheap (homecheap.my) ialah portal hartanah untuk meneroka rumah, tanah dan hartanah komersial untuk dijual dan disewa di seluruh Malaysia. Setiap listing diuruskan terus oleh ejen berdaftar dan boleh dihubungi melalui WhatsApp. HomeCheap is a Malaysian property listing site (houses, land and commercial property for sale and rent) covering all of Malaysia.\n\n## Ejen / Agent\n- Nama: ${AGT.n}, Real Estate Negotiator (${AGT.ren})\n- Syarikat: ${AGT.f} (SSM ${AGT.ssm})\n- Telefon / WhatsApp: ${AGT.ph}\n- Emel: ${AGT.em}\n- Alamat: ${AGT.ad}\n\n## Listing terkini\n${L.map(e=>`- [${e.x.n}](${lurl(e.i,e.x)}): ${e.x.t} ${MODE(e.x)}, ${e.x.l||e.x.d||""}, ${rmy(e.x.p)}${e.x.m==="rent"?"/bulan":""}${e.x.sold?" (telah "+(e.x.m==="rent"?"disewa":"dijual")+")":""}`).join("\n")}\n\n## Maklumat lain\n- [Laman utama](${ORIGIN}/): cari ikut negeri, daerah, jenis, pegangan, harga dan bilik tidur\n- [Sitemap](${ORIGIN}/sitemap.xml)\n- Penerangan di laman ini bersifat umum dan bukan nasihat guaman atau kewangan.\n`}
const BOTS=["GPTBot","OAI-SearchBot","ChatGPT-User","ClaudeBot","Claude-SearchBot","Claude-User","PerplexityBot","Perplexity-User","Google-Extended","Applebot-Extended","Bingbot","Googlebot"];
const robotsTxt=()=>["User-agent: *","Allow: /","Disallow: /admin","Disallow: /api/",""].concat(BOTS.flatMap(b=>["User-agent: "+b,"Allow: /","Disallow: /admin","Disallow: /api/",""]),["Sitemap: "+ORIGIN+"/sitemap.xml",""]).join("\n");
const notFoundPage=()=>new Response('<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Tidak dijumpai | HomeCheap</title></head><body style="font-family:system-ui;padding:24px"><h1>Listing tidak dijumpai</h1><p><a href="/">Kembali ke HomeCheap</a></p></body></html>',{status:404,headers:{"content-type":"text/html;charset=utf-8","x-robots-tag":"noindex"}});
// ---------- /SEO ----------
async function handle(req,env){
  const u=new URL(req.url),p=u.pathname,m=req.method;
  try{
    if(u.hostname==="www.homecheap.my")return Response.redirect(ORIGIN+p+u.search,301);
    if(m==="GET"||m==="HEAD"){
      if(p==="/robots.txt")return new Response(robotsTxt(),{headers:{"content-type":"text/plain;charset=utf-8","cache-control":"public, max-age=3600"}});
      if(p==="/sitemap.xml")return new Response(await sitemapXml(env),{headers:{"content-type":"application/xml;charset=utf-8","cache-control":"public, max-age=900"}});
      if(p==="/llms.txt")return new Response(await llmsTxt(env),{headers:{"content-type":"text/plain;charset=utf-8","cache-control":"public, max-age=900"}});
      const lm=/^\/rumah\/(\d+)(?:-[^/]*)?\/?$/.exec(p);
      if(lm){const i=+lm[1],e=(await allL(env)).find(z=>z.i===i);if(!e)return notFoundPage();
        if(p!==lpath(e.i,e.x))return Response.redirect(lurl(e.i,e.x),301);
        return new Response(listingPage(e.i,e.x),{headers:{"content-type":"text/html;charset=utf-8","cache-control":"public, max-age=300"}})}
    }
    if(p==="/api/me"&&m==="GET")return J({admin:await authed(req,env)},200,{"cache-control":"no-store"});
    if(!env.KV&&(p.startsWith("/api/")||p.startsWith("/img/")))return J({error:"KV belum disambung"},500);
    if(p==="/api/wanted"&&m==="GET"){const v=await env.KV.get("wanted");return J(v?JSON.parse(v):null,200,{"cache-control":"no-cache"})}
    if(p==="/api/listings"&&m==="GET"){const l=await getList(env);return J((await authed(req,env))?l:l.map(pub),200,{"cache-control":"no-cache","vary":"Cookie"})}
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
    const r=await env.ASSETS.fetch(req);
    if(p==="/admin"||p==="/admin.html"){const h=new Headers(r.headers);h.set("x-robots-tag","noindex, nofollow");return new Response(r.body,{status:r.status,headers:h})}
    return r;
  }catch(e){return J({error:String(e.message||e)},400)}
}
export default{async fetch(req,env){const r=await handle(req,env);if(/\.(pages|workers)\.dev$/.test(new URL(req.url).hostname)){const h=new Headers(r.headers);h.set("x-robots-tag","noindex, nofollow");return new Response(r.body,{status:r.status,headers:h})}return r}};
