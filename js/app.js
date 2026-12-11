const $=s=>document.querySelector(s),m=n=>'₹'+n.toLocaleString('en-IN');
const GR=['from-indigo-600 to-blue-500','from-teal-600 to-emerald-500','from-fuchsia-600 to-purple-500','from-orange-500 to-rose-500'];
/* thumb: optional image URL. Better: set courses.thumbnail_url in Supabase (see README). */
const C=window.GCI_COURSES||[];
const MODS=[['Introduction & Market Basics','4 lessons'],['Core Platform Mastery','12 lessons'],['Hands-on Practical Projects','10 lessons'],['Advanced Tools & Optimisation','8 lessons'],['Final Quiz & Certification','8 lessons']];
const NAV=[['courses/','All Courses'],['courses/computer/','Computer'],['courses/web/','Web Development'],['courses/marketing/','Digital Marketing'],['courses/ecommerce/','E-commerce'],['free-courses/','Free Courses'],['services/','Services'],['pdfs/','PDF Store'],['admission','Admission'],['live-classes/','Live Classes'],['notes-and-pdfs/','Notes & PDFs'],['about-us/','About Us']];
const CATS=[['computer','desktop_windows','Computer Courses'],['web','code','Web Development'],['marketing','campaign','Digital Marketing'],['ecommerce','storefront','E-commerce']];
let fOpen,cart=[],appliedCoupon=null,availCoupons=null,availCouponsBusy=false,couponBusy=false,checkoutOpen=false,f={q:'',type:'all',sort:'popular',cat:'all',price:'all'},slide=0,timer=null,hcat='all',tx=0;
const sec='px-4 max-w-7xl mx-auto';
/* ---- clean-URL router (History API) ---- */
const SITE=window.GCI_SITE||{url:'',name:'GCI India'};
const PUBLIC_RE=/^\/(courses(\/[a-z]+)?|free-courses|course\/[^\/]+|services|service\/[^\/]+|pdfs|pdf\/[^\/]+|live-classes|notes-and-pdfs|about-us|contact-us|verify-certificate)$/;
const pathOf=()=>location.pathname.replace(/\/+$/,'')||'/';
const curHash=()=>'#'+(pathOf()==='/'?'/home':pathOf());
function toPath(t){t=String(t).replace(/^#/,'');const[q0,qs]=t.split('?');let u=q0;if(u==='/home')u='/';else if(u==='/free')u='/free-courses';else if(u==='/courses/all')u='/courses';if(u!=='/'&&PUBLIC_RE.test(u.replace(/\/$/,'')))u=u.replace(/\/$/,'')+'/';return u+(qs?'?'+qs:'')}
/* Preserve the scroll offset on each SPA history entry. Browser-tab switching is
   already handled by the browser; this covers navigation and Back/Forward. */
const GCI_SCROLL_STATE_KEY='__gciScrollY';
let gciRestoreScrollY=null,gciInitialRestoreY=null,gciScrollSaveQueued=false;
if('scrollRestoration' in history)history.scrollRestoration='manual';
if(!history.state||typeof history.state[GCI_SCROLL_STATE_KEY]!=='number'){let saved=null;try{const v=sessionStorage.getItem('gci:scroll:'+location.pathname+location.search);if(v!==null&&Number.isFinite(Number(v)))saved=Number(v)}catch(e){}gciInitialRestoreY=saved;history.replaceState({...history.state,[GCI_SCROLL_STATE_KEY]:saved===null?window.scrollY:saved},'',location.href)}
else{gciInitialRestoreY=history.state[GCI_SCROLL_STATE_KEY]}
function gciSaveScroll(){const y=window.scrollY,st=history.state||{};if(st[GCI_SCROLL_STATE_KEY]!==y)history.replaceState({...st,[GCI_SCROLL_STATE_KEY]:y},'',location.href);try{sessionStorage.setItem('gci:scroll:'+location.pathname+location.search,String(y))}catch(e){}}
function gciRestoreScroll(y){requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,Number(y)||0))))}
window.addEventListener('scroll',()=>{if(gciScrollSaveQueued)return;gciScrollSaveQueued=true;requestAnimationFrame(()=>{gciScrollSaveQueued=false;gciSaveScroll()})},{passive:true});
window.addEventListener('pagehide',gciSaveScroll);
function go(t){const u=toPath(t);if(u!==location.pathname+location.search){gciSaveScroll();history.pushState({[GCI_SCROLL_STATE_KEY]:0},'',u);let y=0;try{const saved=sessionStorage.getItem('gci:scroll:'+u);if(saved!==null&&Number.isFinite(Number(saved)))y=Number(saved)}catch(e){}gciRestoreScrollY=y;route('scroll-restore')}else route()}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||(a.getAttribute('href')||'').charAt(0)=='#'||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;let u;try{u=new URL(a.href,location.href)}catch(x){return}if(u.origin!==location.origin||/\.\w{2,5}$/.test(u.pathname))return;e.preventDefault();go(u.pathname+u.search)});
window.addEventListener('popstate',e=>{if(location.pathname+location.search===route.last)return;let y=e.state&&typeof e.state[GCI_SCROLL_STATE_KEY]==='number'?e.state[GCI_SCROLL_STATE_KEY]:null;if(y===null){try{const saved=sessionStorage.getItem('gci:scroll:'+location.pathname+location.search);if(saved!==null&&Number.isFinite(Number(saved)))y=Number(saved)}catch(err){}}gciRestoreScrollY=y===null?0:y;route('scroll-restore')});
const PRIVT={admin:'Admin',center:'Center Panel','center-register':'Center Registration',login:'Log in',signup:'Sign up',forgot:'Reset password',reset:'Set new password',complete:'Complete your profile',dashboard:'My learning',profile:'My profile',learn:'Learning',certificate:'Certificate',admission:'Apply for admission','my-admission':'My admission documents',cart:'Shopping cart','mock-tests':'My mock tests','mock-test':'Mock test','my-awards':'My awards',support:'Help & Support','my-batch':'My batch & attendance','my-courses':'My courses','my-certificates':'My certificates','my-fees':'My fees','my-downloads':'Downloads','my-internship':'Internship'};
function setMeta(k,v,c){if(!document.head)return;let e=document.head.querySelector('meta['+k+'="'+v+'"]');if(!e){e=document.createElement('meta');e.setAttribute(k,v);document.head.appendChild(e)}e.setAttribute('content',c)}
function setSEO(){if(!document.head)return;const p=pathOf()==='/'?'/':pathOf()+'/',M=(window.GCI_META||{})[p]||(window.svMeta&&svMeta(p))||(window.pdMeta&&pdMeta(p)),base=SITE.url||location.origin;
 const t=M?M.t:(PRIVT[pathOf().split('/')[1]]||'Page not found')+' | GCI India',d=M?M.d:'';
 document.title=t;setMeta('name','description',d);setMeta('name','robots',M?'index,follow,max-image-preview:large':'noindex,nofollow');
 setMeta('property','og:title',t);setMeta('property','og:description',d);setMeta('property','og:url',base+p);setMeta('name','twitter:title',t);setMeta('name','twitter:description',d);
 let l=document.head.querySelector('link[rel=canonical]');if(!l){l=document.createElement('link');l.rel='canonical';document.head.appendChild(l)}l.href=base+(M?p:'/')}

const stars=r=>`<span class="relative inline-block text-slate-300 text-xs tracking-tight leading-none">★★★★★<span class="absolute inset-0 overflow-hidden text-amber-500" style="width:${Math.round(r/5*100)}%">★★★★★</span></span>`;
const pr=c=>c.p?`<b class="text-lg">${m(c.p)}</b> <s class="text-slate-500 text-sm">${m(c.m)}</s>`:'<b class="text-lg text-t">Free</b>';
const thumb=(c,x='')=>`<div class="relative aspect-video overflow-hidden bg-gradient-to-br ${GR[c.id%4]} flex items-center justify-center ${x}"><span class="ms text-white/80" style="font-size:48px">${c.i}</span>${c.thumb?`<img src="${esc(c.thumb)}" alt="" loading="lazy" onerror="this.remove()" class="absolute inset-0 w-full h-full object-cover">`:''}</div>`;
const rate=c=>c.r?`<div class="flex items-center gap-1 text-sm"><b class="text-amber-700">${c.r}</b>${stars(c.r)}<span class="text-xs text-ov">(${c.n})</span></div>`:'<span class="text-xs text-ov">New course</span>';
const badge=c=>c.tag&&c.tag!='Free'?`<span class="inline-block mt-2 text-xs font-bold px-2 py-1 bg-[#eceb98] text-[#3d3c0a]">${c.tag}</span>`:'';
function cardH(c){return`<a href="/course/${c.slug}/" class="cc block group w-full">${thumb(c,'rounded-lg border border-slate-200')}<h3 class="font-bold leading-snug mt-2 line-clamp-2 group-hover:text-p">${c.t}</h3><p class="text-xs text-ov mt-1">${c.by}</p><div class="mt-1">${rate(c)}</div><div class="mt-1">${S.enr.has(c.id)?'<b class="text-sm text-t">✔ Enrolled</b>':pr(c)}</div>${badge(c)}</a>`}
const rowC=c=>`<a href="/course/${c.slug}/" class="cc flex gap-4 py-4 border-b border-slate-200 group"><div class="w-36 sm:w-60 shrink-0">${thumb(c,'rounded-lg')}</div><div class="flex-1 min-w-0"><h3 class="font-bold text-base sm:text-lg leading-snug group-hover:text-p">${c.t}</h3><p class="text-sm text-ov mt-1 line-clamp-2 hidden sm:block">${c.desc}</p><p class="text-xs text-ov mt-1">${c.by} · ${c.d}</p><div class="mt-1">${rate(c)}</div><div class="mt-1 sm:hidden">${S.enr.has(c.id)?'<b class="text-sm text-t">Enrolled</b>':pr(c)}</div>${badge(c)}</div><div class="text-right shrink-0 hidden sm:block">${S.enr.has(c.id)?'<b class="text-sm text-t">Enrolled</b>':pr(c)}</div></a>`;
function rowH(id,title,sub,items){return`<section class="${sec} py-8" data-reveal><h2 class="text-2xl font-extrabold">${title}</h2>${sub?`<p class="text-ov mt-1">${sub}</p>`:''}<div class="relative mt-4 group/row"><button aria-label="Previous" onclick="scrollRow('${id}',-1)" class="rbtn" style="left:-14px">‹</button><div id="${id}" class="flex gap-4 overflow-x-auto snap-x pb-2 no-sb">${items.map(c=>`<div class="snap-start shrink-0 w-[240px] sm:w-[260px]">${cardH(c)}</div>`).join('')||'<p class="text-ov">No courses yet.</p>'}</div><button aria-label="Next" onclick="scrollRow('${id}',1)" class="rbtn" style="right:-14px">›</button></div></section>`}

function openStudentTesModal(){
 const gs=window.GCI_SETTINGS||{};
 if(!gs.student_testimonials_open)return toast('Student testimonial submissions are currently closed by Admin.','err');
 if(typeof S==='undefined'||!S.user){sessionStorage.setItem('gci_next','/');toast('Please log in first to share your video story.');return go('#/login')}
 const old=document.getElementById('gci-tes-modal');if(old)old.remove();
 const prof=S.profile||{};const inpCls=typeof IN!=='undefined'?IN:'w-full bg-cl px-4 py-3 rounded-lg outline-none text-sm';
 const wrap=document.createElement('div');wrap.id='gci-tes-modal';
 wrap.className='fixed inset-0 z-50 flex items-center justify-center p-4';
 wrap.style.background='rgba(15,23,42,.65)';
 wrap.innerHTML=`<div class="card bg-white w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto flex flex-col gap-4">
  <div class="flex items-center justify-between gap-2"><h3 class="font-extrabold text-lg">Share Your GCI India Experience</h3><button type="button" onclick="document.getElementById('gci-tes-modal').remove()" class="text-xl font-bold px-2">✕</button></div>
  <p class="text-xs text-ov">Upload a short student video (max <b>15 MB</b>, MP4/WebM) or paste a YouTube / Shorts link &amp; share how GCI India helped you grow. Your review goes live after Admin approval.</p>
  <form onsubmit="submitStudentTes(event)" class="flex flex-col gap-3" novalidate>
   <label class="text-xs font-semibold block">Your Full Name *<input name="name" required maxlength="60" value="${esc(prof.full_name||'')}" class="${inpCls} mt-1 font-normal"></label>
   <label class="text-xs font-semibold block">City &amp; Course (e.g. Bareilly · CCC)<input name="meta" maxlength="80" placeholder="e.g. Bareilly · CCC / O Level" class="${inpCls} mt-1 font-normal"></label>
   <label class="text-xs font-semibold block">Your Experience / Review<textarea name="quote" rows="3" maxlength="320" placeholder="Tell us what you learned at GCI India..." class="${inpCls} mt-1 font-normal"></textarea></label>
   <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col gap-2">
    <div class="flex items-center justify-between gap-2 flex-wrap">
     <span class="text-xs font-bold">Student Video (Max 15 MB)</span>
     <label class="btn bs text-xs py-1 px-3 cursor-pointer">Upload Video (≤ 15 MB)<input type="file" accept="video/mp4,video/webm,video/quicktime" onchange="uploadStudentTesVideo(this)" class="hidden"></label>
    </div>
    <input name="video" type="url" maxlength="500" placeholder="…or paste YouTube / Shorts link" class="${inpCls} bg-white">
    <div id="st-vmsg" class="text-xs text-ov"></div>
   </div>
   <div id="st-msg" role="alert" aria-live="polite" hidden></div>
   <div class="flex gap-2 justify-end pt-1"><button type="button" onclick="document.getElementById('gci-tes-modal').remove()" class="btn bs py-2.5">Cancel</button><button type="submit" class="btn bp py-2.5 px-6">Submit Story</button></div>
  </form></div>`;
 document.body.appendChild(wrap);
}
async function uploadStudentTesVideo(input){
 const gs=window.GCI_SETTINGS||{};
 if(!gs.student_testimonials_open)return toast('Submissions are currently closed.','err');
 const f=input.files&&input.files[0],msg=document.getElementById('st-vmsg');if(!f)return;
 if(!/^video\/(mp4|webm|quicktime)$/.test(f.type)){msg.innerHTML='<span class="text-red-700 font-semibold">Only MP4, WebM or MOV video files are allowed.</span>';return}
 if(f.size>15*1024*1024){msg.innerHTML='<span class="text-red-700 font-semibold">Video exceeds 15 MB limit! Please compress it under 15 MB or paste a YouTube Shorts link instead.</span>';return}
 msg.innerHTML='<span class="text-ov font-semibold">Uploading video… please wait…</span>';
 const safe=f.name.toLowerCase().replace(/[^a-z0-9.]+/g,'-');
 const path='student_'+S.user.id+'/'+Date.now()+'-'+safe;
 const {error}=await sb.storage.from('testimonial-videos').upload(path,f,{contentType:f.type,cacheControl:'31536000'});
 if(error){msg.innerHTML='<span class="text-red-700 font-semibold">Upload blocked or failed: '+esc(error.message)+'</span>';return}
 const url=sb.storage.from('testimonial-videos').getPublicUrl(path).data.publicUrl;
 const form=input.closest('form');if(form)form.elements.video.value=url;
 msg.innerHTML='<span class="text-t font-bold">Video uploaded ✔ Now click Submit Story.</span>';
}
async function submitStudentTes(ev){
 ev.preventDefault();
 const gs=window.GCI_SETTINGS||{};
 if(!gs.student_testimonials_open)return say('#st-msg','Student submissions are currently closed by Admin.');
 const f=ev.target,e=f.elements,b=f.querySelector('[type=submit]');
 const name=e.name.value.trim(),meta=e.meta.value.trim(),quote=e.quote.value.trim(),video=e.video.value.trim();
 if(name.length<2)return say('#st-msg','Please enter your full name.');
 if(!quote&&!video)return say('#st-msg','Please write your review or upload/paste a video.');
 if(video&&!/^https:\/\//i.test(video))return say('#st-msg','Video URL must start with https://');
 busy(b,true);
 const {error}=await sb.from('gci_student_testimonials').insert({user_id:S.user.id,student_name:name,student_meta:meta,quote:quote,video_url:video,status:'pending'});
 busy(b,false);
 if(error)return say('#st-msg',/row-level security/i.test(error.message||'')?'Student submissions are currently turned OFF by Admin.':friendly(error));
 toast('Thank you! Your story has been submitted for Admin approval ✔');
 const mEl=document.getElementById('gci-tes-modal');if(mEl)mEl.remove();
}

function playTesYt(btn,id){const p=btn&&btn.parentNode;if(!p)return;p.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`}
function scrollRow(id,d){const e=document.getElementById(id);if(e)e.scrollBy({left:d*e.clientWidth*.8,behavior:'smooth'})}
function toggleMenu(){const e=$('#mn'),open=e.classList.contains('hidden');e.classList.toggle('hidden',!open);e.classList.toggle('flex',open)}
function add(id){if(!cart.includes(id))cart.push(id);upd();route(1)}
function rm(id){cart=cart.filter(x=>x!=id);if(!cart.length){appliedCoupon=null;checkoutOpen=false}upd();route(1)}
function upd(){const e=$('#cc');if(e){e.textContent=cart.length;e.hidden=!cart.length}}
function hs(e,form){e.preventDefault();const q=form.q.value.trim();go('/courses/'+(q?'?q='+encodeURIComponent(q):''));return false}
/* ---- slider, reveal, parallax ---- */
function startSlider(){clearInterval(timer);timer=setInterval(()=>goSlide(slide+1),6500)}
function goSlide(n){const s=document.querySelectorAll('.slide'),d=document.querySelectorAll('.dot');if(!s.length)return;const prev=slide;slide=(n+s.length)%s.length;s.forEach((e,i)=>{e.classList.toggle('active',i===slide);e.classList.toggle('prev',i===prev&&prev!==slide);e.classList.toggle('opacity-0',i!==slide);e.classList.toggle('pointer-events-none',i!==slide)});d.forEach((e,i)=>{e.classList.toggle('bg-white',i===slide);e.classList.toggle('bg-white/50',i!==slide);e.classList.toggle('on',i===slide)})}
function countUp(el){const n=+el.dataset.count,suf=el.dataset.suffix||'',t0=performance.now();(function st(t){const k=Math.min(1,(t-t0)/1300);el.textContent=Math.round(n*(1-Math.pow(1-k,3))).toLocaleString('en-IN')+suf;if(k<1)requestAnimationFrame(st)})(t0)}
function initReveal(){const els=document.querySelectorAll('[data-reveal]:not(.in)');
 if(!('IntersectionObserver' in window)){els.forEach(e=>{e.classList.add('in');e.querySelectorAll('[data-count]').forEach(x=>x.textContent=(+x.dataset.count).toLocaleString('en-IN')+(x.dataset.suffix||''))});return}
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');e.target.querySelectorAll('[data-count]').forEach(countUp);io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});els.forEach(e=>io.observe(e))}
let _pt=0;window.addEventListener('scroll',()=>{if(_pt)return;_pt=requestAnimationFrame(()=>{_pt=0;const y=window.scrollY||0;document.querySelectorAll('[data-parallax]').forEach(e=>e.style.transform=`translateY(${(y*e.dataset.parallax).toFixed(1)}px)`)})},{passive:true});
/* ---- views ---- */
function home(){
 const B=window.GCI_BANNERS||[];
 const slides=B.map((s,i)=>{const pf=(s.proof||[['verified','Practical learning'],['translate','Hindi & English']]).map(p=>`<span><span class="ms">${p[0]}</span> ${p[1]}</span>`).join('');
 return`<div class="slide absolute inset-0 bg-slate-900 ${i?'opacity-0 pointer-events-none':'active'}">${s.img?`<img src="${s.img}" alt="" class="hero-image absolute inset-0 w-full h-full object-cover"${s.pos?` style="object-position:${s.pos}"`:''} onerror="this.remove()">`:''}
 <div class="hero-shade absolute inset-0" ${s.shade?`style="background:${s.shade}"`:''}></div>
 <div class="hidden md:block absolute right-[8%] top-0 h-full w-[40%]">${(s.icons||[]).map((ic,k)=>`<div data-parallax="${(.08+k*.07).toFixed(2)}" class="absolute" style="top:${14+k*26}%;left:${[20,55,30][k%3]}%"><div class="flt w-24 h-24 rounded-2xl bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center text-white" style="animation-delay:${k*.8}s"><span class="ms" style="font-size:48px">${ic}</span></div></div>`).join('')}</div>
 <div class="${sec} hero-content h-full flex items-center relative"><div class="hero-copy max-w-2xl"><span class="hero-eyebrow"><span class="ms">${s.eyebrowIcon||'auto_awesome'}</span> ${s.eyebrow||'Learn. Lead. Grow.'}</span><h1 class="hero-title text-3xl md:text-5xl font-extrabold leading-tight">${s.title}</h1><p class="hero-sub mt-4 max-w-xl">${s.sub}</p><div class="flex flex-wrap gap-3 mt-6"><a href="${s.href}" class="btn hero-primary">${s.cta}<span class="ms">arrow_forward</span></a><a href="${s.href2||'/free-courses/'}" class="btn hero-secondary"><span class="ms">play_circle</span> ${s.cta2||'Start free'}</a></div><div class="hero-proof mt-6">${pf}</div></div></div></div>`;}).join('');
 const dots=B.map((s,i)=>`<button aria-label="Slide ${i+1}" onclick="goSlide(${i});startSlider()" class="dot w-2.5 h-2.5 rounded-full ${i?'bg-white/50':'bg-white on'}"></button>`).join('');
 const _gs=window.GCI_SETTINGS||{};const stats=(Array.isArray(_gs.home_stats)&&_gs.home_stats.length)?_gs.home_stats.map(x=>[Number(x.num)||0,x.suffix||'',x.label||'']):(window.GCI_STATS||[]);
 const quick=[
  ['how_to_reg','#2563eb','#eff6ff','Online Admission','2-min form & instant Student ID','/admission'],
  ['store','#0f766e','#f0fdfa','Open a Franchise','₹0 renewal · Authorized Branch','/center-register'],
  ['redeem','#7c3aed','#f5f3ff','Free Courses','Start learning free today','/free-courses/'],
  ['picture_as_pdf','#dc2626','#fef2f2','Notes & PDF Store','Bilingual exam study material','/pdfs/'],
  ['videocam','#d97706','#fffbeb','Live Classes','Interactive Hindi/English doubts','/live-classes/'],
  ['verified','#059669','#ecfdf5','Verify Certificate','Student ID & Franchise check','/verify-certificate/']
 ].map(q=>`<a href="${q[5]}" class="gci-hq-card" style="--qc:${q[1]};--qbg:${q[2]}"><span class="gci-hq-ic"><span class="ms" style="font-size:22px">${q[0]}</span></span><div class="gci-hq-t">${q[3]}</div><div class="gci-hq-s">${q[4]}</div></a>`).join('');
 const goals=[
  ['Government & Office Jobs','#2563eb','#eff6ff','computer','Computer & Accounting','Master job-ready office, accounting & exam skills with practice tests.',['CCC','ADCA','O Level','Tally Prime'],'Explore Courses','/courses/computer/'],
  ['Tech & Digital Careers','#7c3aed','#f5f3ff','code','Web & Marketing','Build live websites, rank on Google, and launch a freelance digital career.',['HTML/CSS','WordPress','SEO','Meta Ads'],'Explore Courses','/courses/web/'],
  ['Online Business Owners','#ea580c','#fff7ed','storefront','E-Commerce & Services','Start & scale your online store with seller training and done-for-you setup.',['Amazon','Flipkart','Meesho','GST/Catalog'],'Explore Services','/services/'],
  ['Institute Entrepreneurs','#0f766e','#f0fdfa','store','Authorized Franchise','Open your GCI India computer center with Branch Panel & ₹0 renewal fee.',['₹0 Renewal','Branch Panel','Director ID','QR Cert'],'Apply Now','/center-register']
 ].map(g=>`<a href="${g[8]}" class="gci-hg-card" style="--gc:${g[1]};--gbg:${g[2]}"><div class="gci-hg-top"><span class="gci-hg-ic"><span class="ms" style="font-size:24px">${g[3]}</span></span><span class="gci-hg-tag">${g[0]}</span></div><h3>${g[4]}</h3><p>${g[5]}</p><div class="gci-hg-chips">${g[6].map(c=>`<span>${c}</span>`).join('')}</div><div class="gci-hg-foot"><span class="gci-hg-go">${g[7]}</span><span class="gci-hg-arr"><span class="ms" style="font-size:17px">arrow_forward</span></span></div></a>`).join('');
 const steps=[
  ['01','Fill 2-Min Admission Form','Choose your course online or through an authorized GCI India branch — 100% paperless.'],
  ['02','Get Instant Student ID','Download your official Application Form & passport-size Student ID card immediately.'],
  ['03','Learn, Practice & Test','Watch Hindi & English classes, revise with bilingual PDFs, and take online mock exams.'],
  ['04','Earn QR-Verified Certificate','Receive a lifetime verifiable certificate with unique roll number & QR code.']
 ].map(s=>`<div class="gci-hs-card"><span class="gci-hs-num">${s[0]}</span><h3 class="font-extrabold text-base text-slate-900 mt-1">${s[1]}</h3><p class="text-sm text-slate-600 leading-relaxed">${s[2]}</p></div>`).join('');
 const tabs=[['all','All']].concat(CATS.map(c=>[c[0],c[2]])).map(t=>`<button onclick="hcat='${t[0]}';route(1)" class="px-4 py-3 text-sm font-bold whitespace-nowrap ${hcat==t[0]?'border-b-2 border-black text-black':'text-ov hover:text-black'}">${t[1]}</button>`).join('');
 const why=[['work','Job-ready skills','Hands-on lessons with real files, invoices, spreadsheets and live websites.'],['currency_rupee','Affordable fees','Simple ₹ pricing for students and working professionals. No hidden charges.'],['translate','Hindi & English','Learn in the language you are comfortable with, with bilingual notes.'],['verified','Verified certificates','Every certificate & branch code has a unique ID that anyone can verify online.']].map((w,i)=>`<div data-reveal style="--d:${i*.12}s" class="text-center px-3"><div class="w-16 h-16 mx-auto rounded-full bg-c text-p flex items-center justify-center"><span class="ms" style="font-size:32px">${w[0]}</span></div><h3 class="font-bold text-lg mt-4">${w[1]}</h3><p class="text-sm text-ov mt-2">${w[2]}</p></div>`).join('');
 const _defTes=[{name:'Rahul Sharma',meta:'Lucknow · CCC certified',quote:'I needed CCC urgently for a clerk exam. The bilingual lectures and practice tests helped me clear it on my first attempt.',video:''},{name:'Priya Verma',meta:'Jaipur · Online seller',quote:'The seller course changed my handicraft business. My monthly sales crossed ₹85,000 within 2 months.',video:''},{name:'Amit Patel',meta:'Noida · MIS executive',quote:'The Advanced Excel course taught me automation I would have taken years to learn. I got promoted right after.',video:''}];
 const _adminTes=(Array.isArray(_gs.home_testimonials)&&_gs.home_testimonials.length)?_gs.home_testimonials.filter(x=>x&&x.name&&(x.quote||x.video)):_defTes;const _stuApp=(Array.isArray(window.GCI_STU_TES)?window.GCI_STU_TES:[]).map(x=>({name:x.student_name,meta:x.student_meta||'',quote:x.quote||'',video:x.video_url||''}));const _tesList=[..._stuApp,..._adminTes];const _stuTesOpen=!!_gs.student_testimonials_open;
 const tes=_tesList.map((t,i)=>{
  const v=(t.video||'').trim();
  const ytm=v.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/i);
  const media=ytm
    ?`<div class="gci-tes-vid"><button type="button" class="gci-tes-yt" aria-label="Play video by ${esc(t.name)}" onclick="playTesYt(this,'${ytm[1]}')"><img src="https://i.ytimg.com/vi/${ytm[1]}/hqdefault.jpg" alt="${esc(t.name)}" loading="lazy"><span class="gci-tes-play"><span class="ms" style="font-size:30px">play_arrow</span></span><span class="gci-tes-pill"><span class="ms" style="font-size:14px">videocam</span> Video Story</span></button></div>`
    :v
    ?`<div class="gci-tes-vid"><video src="${esc(v)}" controls playsinline preload="metadata"></video><span class="gci-tes-pill"><span class="ms" style="font-size:14px">videocam</span> Video Story</span></div>`
    :'';
  return`<div class="snap-start shrink-0 gci-tes-card card" data-reveal="zoom" style="--d:${Math.min(i,5)*.08}s">${media}<div class="p-5 flex flex-col gap-3 flex-1">${!media?'<span class="ms text-slate-300" style="font-size:32px">format_quote</span>':''}${t.quote?`<p class="text-sm leading-relaxed">${esc(t.quote)}</p>`:''}<div class="flex items-center gap-3 mt-auto pt-2"><div class="w-10 h-10 shrink-0 rounded-full bg-[#1c1d1f] text-white font-bold flex items-center justify-center">${esc((t.name||'S')[0].toUpperCase())}</div><div class="min-w-0"><b class="text-sm block truncate">${esc(t.name)}</b><span class="text-xs text-ov block truncate">${esc(t.meta||'')}</span></div></div></div></div>`;
 }).join('');
 const faq=(window.GCI_FAQ||[]).map(q=>`<details class="border-b border-slate-300 py-4"><summary class="font-bold flex justify-between gap-4">${q[0]}<span class="ms">expand_more</span></summary><p class="text-ov mt-2 text-sm">${q[1]}</p></details>`).join('');
 const _ab=window.GCI_ABOUT||{};const _fn=_ab.founder||{name:'Prof. Raza',title:'Founder & Director, Global Computer Institute (GCI India)',quote:'Every student in India — whether in a metro city or a small town — deserves practical computer education in simple language and verifiable credentials they can be proud of.'};
 return`<section class="relative h-[400px] md:h-[440px] overflow-hidden bg-slate-900" id="hs" onmouseenter="clearInterval(timer)" onmouseleave="startSlider()" ontouchstart="tx=event.touches[0].clientX" ontouchend="goSlide(slide+(event.changedTouches[0].clientX<tx-40?1:event.changedTouches[0].clientX>tx+40?-1:0));startSlider()">${slides}
 <div class="absolute bottom-4 inset-x-0 flex justify-center items-center gap-3 z-10"><button aria-label="Previous slide" onclick="goSlide(slide-1);startSlider()" class="w-8 h-8 rounded-full bg-white/90 text-xl leading-none flex items-center justify-center shadow">‹</button><div class="flex gap-2">${dots}</div><button aria-label="Next slide" onclick="goSlide(slide+1);startSlider()" class="w-8 h-8 rounded-full bg-white/90 text-xl leading-none flex items-center justify-center shadow">›</button></div></section>
 <section class="gci-stats-wrap"><div class="${sec}" data-reveal><div class="gci-stats-grid">${stats.map((s,i)=>{const st=[['groups','#2563eb','#eff6ff','/courses/'],['school','#0f766e','#f0fdfa','/courses/'],['star','#d97706','#fffbeb','#r-tes'],['laptop_mac','#059669','#ecfdf5','/free-courses/']][i%4];return`<a href="${st[3]}" class="gci-stat-card" style="--sc:${st[1]};--sbg:${st[2]}"><span class="gci-stat-ic"><span class="ms" style="font-size:24px">${st[0]}</span></span><div class="min-w-0"><div class="gci-stat-num"><span data-count="${s[0]}" data-suffix="${s[1]}">0</span></div><div class="gci-stat-lbl">${esc(s[2])}</div></div></a>`;}).join('')}</div></div></section>
 <section class="${sec} pt-8 pb-2"><div class="gci-h-quick">${quick}</div></section>
 <section class="${sec} pt-9 pb-2" data-reveal><div class="gci-type-strip"><span class="gci-type-dot"></span><span>Trending at GCI India:</span> <strong class="gci-type-word" data-gci-type="CCC &amp; O Level|ADCA &amp; Tally Prime|Web Development|Digital Marketing|E-Commerce Seller Mastery|Authorized GCI Franchise">CCC &amp; O Level</strong><span class="gci-caret" aria-hidden="true"></span></div><h2 class="text-2xl font-extrabold">A broad selection of courses</h2><p class="text-ov mt-1">Choose from career-focused courses taught in simple Hindi & English.</p><div class="flex overflow-x-auto no-sb border-b border-slate-300 mt-4">${tabs}</div></section>
 ${rowH('r-pop','Most popular','Learners are enrolling in these right now',C.filter(c=>hcat=='all'||c.cat==hcat))}
 <section class="${sec} py-6" data-reveal><h2 class="text-2xl font-extrabold mb-4">Top categories</h2><div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${CATS.map((c,i)=>`<a href="/courses/${c[0]}/" class="cc group relative overflow-hidden rounded-xl bg-gradient-to-br ${GR[i]} text-white p-6 h-40 flex flex-col justify-end hover:shadow-xl transition"><span class="ms absolute top-4 right-4 opacity-30 group-hover:scale-110 transition" style="font-size:64px">${c[1]}</span><b class="text-lg leading-tight">${c[2]}</b><span class="text-xs opacity-90">${C.filter(x=>x.cat==c[0]).length} courses</span></a>`).join('')}</div></section>
 <section class="${sec} py-8"><div class="mb-5"><span class="text-xs font-extrabold uppercase tracking-wider text-p">Built For Every Goal</span><h2 class="text-2xl font-extrabold mt-1">Choose your path with GCI India</h2><p class="text-ov text-sm mt-1">Whether you are preparing for a job, growing an online business, or running a computer institute.</p></div><div class="gci-h-goals">${goals}</div></section>
 <section class="gci-h-franchise my-6"><div class="${sec} py-12"><div class="gci-hf-grid">
  <div>
   <span class="gci-auth-badge"><span class="ms" style="font-size:15px">store</span> Authorized Franchise Program · ₹0 Annual Renewal</span>
   <h2 class="text-2xl sm:text-4xl font-extrabold mt-3 leading-tight">Open Your Own Authorized GCI India Computer Center</h2>
   <p class="mt-3 text-sm sm:text-base leading-relaxed" style="color:#cbd5e1">Start or upgrade your computer training institute with GCI India's complete multi-branch digital ecosystem — private admin portal, branded student documents, direct fee collection, and lifetime QR verification.</p>
   <div class="gci-hf-perks">
    <div class="gci-hf-perk"><span class="ms">check_circle</span>Private Branch Admin Panel</div>
    <div class="gci-hf-perk"><span class="ms">check_circle</span>₹0 Annual Renewal Fee</div>
    <div class="gci-hf-perk"><span class="ms">check_circle</span>Authorized Center Certificate</div>
    <div class="gci-hf-perk"><span class="ms">check_circle</span>Director Passport-Size ID Card</div>
    <div class="gci-hf-perk"><span class="ms">check_circle</span>Direct Branch UPI &amp; Razorpay</div>
    <div class="gci-hf-perk"><span class="ms">check_circle</span>Full Bareilly HQ Support</div>
   </div>
   <div class="flex flex-wrap gap-3 mt-6">
    <a href="/center-register" class="btn hero-primary">Apply for Franchise <span class="ms">arrow_forward</span></a>
    <a href="/center-register" class="btn hero-secondary"><span class="ms">login</span> Branch Center Login</a>
   </div>
  </div>
  <div class="gci-hf-kit">
   <div class="text-xs font-extrabold uppercase tracking-wider" style="color:#5eead4">What Approved Partners Receive</div>
   <div class="gci-hf-kit-list">
    <div class="gci-hf-kit-row"><span class="gci-hf-kit-ic"><span class="ms">workspace_premium</span></span><div><b class="text-sm text-white block">Authorized Franchise Certificate</b><span class="text-xs" style="color:#cbd5e1">Print-ready A4 certificate with Center Code &amp; live QR</span></div></div>
    <div class="gci-hf-kit-row"><span class="gci-hf-kit-ic"><span class="ms">badge</span></span><div><b class="text-sm text-white block">Director Passport-Size ID Card</b><span class="text-xs" style="color:#cbd5e1">Official CR80 Director ID card with instant PNG/PDF export</span></div></div>
    <div class="gci-hf-kit-row"><span class="gci-hf-kit-ic"><span class="ms">dashboard</span></span><div><b class="text-sm text-white block">Dedicated Multi-Branch Portal</b><span class="text-xs" style="color:#cbd5e1">Manage students, admissions, batches, exams &amp; fees</span></div></div>
    <div class="gci-hf-kit-row"><span class="gci-hf-kit-ic"><span class="ms">qr_code_scanner</span></span><div><b class="text-sm text-white block">Online Center Code Verification</b><span class="text-xs" style="color:#cbd5e1">Students &amp; parents verify your branch live on gciindia.com</span></div></div>
   </div>
  </div>
 </div></div></section>
 ${typeof svHome==='function'?svHome():''}
 ${typeof pdHome==='function'?pdHome():''}
 <section class="${sec} py-6"><div class="gci-h-notes">
  <div>
   <span class="text-xs font-extrabold uppercase tracking-wider text-p">Bilingual Study Material · Hindi &amp; English</span>
   <h2 class="text-2xl font-extrabold text-slate-900 mt-1">Exam-Ready Notes, Shortcut Guides &amp; PDF Store</h2>
   <p class="text-sm text-slate-600 mt-2 leading-relaxed">Download practical CCC, ADCA, O Level, Tally Prime, Excel formula sheets, and computer revision notes designed for quick exam preparation and daily office work.</p>
  </div>
  <div class="flex flex-wrap gap-3 md:justify-end">
   <a href="/pdfs/" class="btn bp"><span class="ms" style="font-size:18px">picture_as_pdf</span> Browse PDF Store</a>
   <a href="/notes-and-pdfs/" class="btn bo"><span class="ms" style="font-size:18px">description</span> Free Study Notes</a>
  </div>
 </div></section>
 ${rowH('r-free','Start learning for free','No payment needed. Enroll and begin today',C.filter(c=>!c.p))}
 <section class="${sec} py-10"><div class="flex items-end justify-between gap-4 flex-wrap mb-6"><div><span class="text-xs font-extrabold uppercase tracking-wider text-p">100% Paperless Process</span><h2 class="text-2xl font-extrabold mt-1">Take Online Admission in 4 Simple Steps</h2><p class="text-ov text-sm mt-1">Get your official GCI India Student ID card and verified documents without paperwork.</p></div><div class="flex gap-2 flex-wrap"><a href="/admission" class="btn bp text-xs sm:text-sm py-2.5 px-4"><span class="ms" style="font-size:18px">how_to_reg</span> Apply for Admission</a><a href="/my-admission" class="btn bo text-xs sm:text-sm py-2.5 px-4"><span class="ms" style="font-size:18px">badge</span> My Documents</a></div></div><div class="gci-h-steps">${steps}</div></section>
 <section class="bg-[#1c1d1f] text-white my-6"><div class="${sec} py-10 grid md:grid-cols-2 gap-8 items-center"><div data-reveal="left"><span class="text-xs font-bold bg-red-600 px-2 py-1 rounded">● LIVE</span><h2 class="text-3xl font-extrabold mt-3">Free live doubt-clearing classes</h2><p class="text-slate-300 mt-2">Join our mentors for free doubt-clearing and revision sessions, and get your questions answered live. Register on the Live classes page.</p><a href="/live-classes/" class="btn bg-white text-black mt-5">Register for free</a></div><div data-reveal="right" class="hidden md:flex justify-center"><div class="flt w-44 h-44 rounded-3xl bg-gradient-to-br from-pc to-tc flex items-center justify-center"><span class="ms" style="font-size:84px">live_tv</span></div></div></div></section>
 <section class="${sec} py-10"><h2 class="text-2xl font-extrabold text-center mb-8" data-reveal>Why learn with GCI India?</h2><div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">${why}</div></section>
 <section class="bg-cl py-10"><div class="${sec}"><div class="flex items-end justify-between gap-4 flex-wrap mb-2" data-reveal><div><h2 class="text-2xl font-extrabold">What our students say</h2><p class="text-ov text-sm mt-1">Watch real student stories &amp; reviews — swipe horizontally</p></div>${_stuTesOpen?`<button type="button" onclick="openStudentTesModal()" class="btn bp text-xs sm:text-sm py-2.5 px-4"><span class="ms" style="font-size:18px">videocam</span> Share Your Story</button>`:""}</div><div class="relative mt-4 group/row"><button aria-label="Previous" onclick="scrollRow('r-tes',-1)" class="rbtn" style="left:-14px">‹</button><div id="r-tes" class="flex gap-4 overflow-x-auto snap-x pb-3 no-sb">${tes}</div><button aria-label="Next" onclick="scrollRow('r-tes',1)" class="rbtn" style="right:-14px">›</button></div></div></section>
 <section class="${sec} py-10"><div class="gci-h-founder">
  <div class="text-center"><div class="gci-ab-monogram">PR</div><div class="text-xs font-bold mt-3" style="color:#fbbf24">Founder &amp; Director</div></div>
  <div>
   <span class="gci-auth-badge"><span class="ms" style="font-size:15px">location_on</span> Bareilly Head Office · Global Computer Institute</span>
   <h2 class="text-2xl font-extrabold mt-3 text-white">${esc(_fn.name||'Prof. Raza')}</h2>
   <p class="text-sm mt-2 leading-relaxed italic" style="color:#e2e8f0">“${esc(_fn.quote||'')}”</p>
   <p class="text-xs mt-3" style="color:#94a3b8"><strong class="text-white">HQ:</strong> Izzatnagar, Road No 7, Nainital Road, Bareilly, Uttar Pradesh, 243122 · Mon–Sat, 9 AM – 7 PM IST · +91 99322 95992</p>
   <div class="flex flex-wrap gap-3 mt-5"><a href="/about-us/" class="btn bg-white text-black text-xs sm:text-sm py-2 px-4">Read Our Story →</a><a href="/contact-us/" class="btn hero-secondary text-xs sm:text-sm py-2 px-4">Contact Head Office</a></div>
  </div>
 </div></section>
 <section class="max-w-3xl mx-auto px-4 py-8" data-reveal><div class="card p-6 text-center"><span class="text-xs font-extrabold uppercase tracking-wider text-p">Instant Online Verification</span><h3 class="text-xl font-extrabold mt-1">Verify Student Certificate or Franchise Center Code</h3><p class="text-sm text-ov mt-1">Enter a student roll number (e.g. GCI-2026-01001) or an Authorized Franchise Center Code to verify live.</p><form class="flex gap-2 mt-4 max-w-md mx-auto" onsubmit="event.preventDefault();verifyCert(this.v.value,'#vr')"><input name="v" class="flex-1 border border-slate-400 rounded px-4 py-3 text-sm outline-none focus:border-black" placeholder="e.g. GCI-2026-01001"><button class="btn bd">Verify</button></form><p id="vr" role="status" hidden class="mt-3"></p><p class="text-xs text-ov mt-3"><a href="/verify-certificate/" class="text-p font-bold hover:underline">Open Full Verification Portal →</a></p></div></section>
 <section class="max-w-3xl mx-auto px-4 pb-10" data-reveal><h2 class="text-2xl font-extrabold mb-2">Frequently asked questions</h2>${faq}</section>
 <section class="bg-gradient-to-r from-[#1e3a8a] to-p text-white"><div class="${sec} py-12 text-center" data-reveal="zoom"><h2 class="text-3xl font-extrabold">Ready to start learning or launch a branch?</h2><p class="mt-2 text-blue-100">Join Global Computer Institute (GCI India) and build real, job-ready digital skills today.</p><div class="flex justify-center gap-3 mt-6 flex-wrap"><a href="/signup" class="btn bg-white text-black">Sign up free</a><a href="/admission" class="btn hero-primary">Apply for Admission</a><a href="https://wa.me/919932295992" target="_blank" class="btn border border-white text-white">Talk to a counselor</a></div></div></section>`}
function filtered(){let a=C.filter(c=>(f.cat=='all'||c.cat==f.cat)&&(f.type=='all'||(f.type=='free')==!c.p)&&(f.price=='all'||(f.price=='u'&&c.p<500)||(f.price=='m'&&c.p>=500&&c.p<=1500)||(f.price=='h'&&c.p>1500))&&(c.t+c.desc).toLowerCase().includes(f.q.toLowerCase()));
 if(f.sort=='lo')a.sort((x,y)=>x.p-y.p);if(f.sort=='hi')a.sort((x,y)=>y.p-x.p);if(f.sort=='rated')a.sort((x,y)=>y.r-x.r);return a}
function list(){const a=filtered();
 const grp=(t,items,key)=>`<details open class="border-b border-slate-200 py-3"><summary class="font-bold flex justify-between">${t}<span class="ms">expand_more</span></summary><div class="flex flex-col mt-2">${items.map(i=>`<label class="flex items-center gap-2 py-1.5 text-sm cursor-pointer"><input type="radio" name="${key}" class="accent-black" ${f[key]==i[0]?'checked':''} onchange="f.${key}='${i[0]}';draw()">${i[1]}</label>`).join('')}</div></details>`;
 return`<section class="${sec} py-8"><h1 class="text-3xl font-extrabold">${f.q?`${a.length} results for “${esc(f.q)}”`:'All Courses'}</h1><p class="text-ov mt-1">Career-oriented computer, marketing and web development courses.</p>
 <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 items-start"><aside class="lg:col-span-3 lg:sticky lg:top-28 min-w-0"><details class="filters" ${(fOpen===undefined?innerWidth>=1024:fOpen)?'open':''} ontoggle="fOpen=this.open"><summary class="flex items-center justify-between font-bold py-3 border-y border-slate-300"><span><span class="ms mr-1">tune</span>Filters</span><span class="ms">expand_more</span></summary><button onclick="f={q:'',type:'all',sort:'popular',cat:'all',price:'all'};draw()" class="text-p text-sm font-bold mt-3">Reset all filters</button>
 ${grp('Category',[['all','All categories']].concat(CATS.map(c=>[c[0],c[2]])),'cat')}${grp('Price',[['all','Any price'],['u','Under ₹500'],['m','₹500 – ₹1,500'],['h','Above ₹1,500']],'price')}${grp('Type',[['all','All'],['free','Free'],['paid','Paid']],'type')}</details></aside>
 <div class="lg:col-span-9 min-w-0"><div class="flex flex-wrap gap-3 items-center justify-between mb-2"><input id="sq" value="${esc(f.q)}" oninput="f.q=this.value;draw('q')" placeholder="Search within courses…" class="border border-slate-400 rounded px-4 py-2.5 text-sm w-full sm:w-72 outline-none focus:border-black"><label class="text-sm font-bold flex items-center gap-2">Sort by<select onchange="f.sort=this.value;draw()" class="border border-slate-400 rounded px-3 py-2.5 font-normal outline-none"><option value="popular" ${f.sort=='popular'?'selected':''}>Most popular</option><option value="rated" ${f.sort=='rated'?'selected':''}>Highest rated</option><option value="lo" ${f.sort=='lo'?'selected':''}>Price: low to high</option><option value="hi" ${f.sort=='hi'?'selected':''}>Price: high to low</option></select></label></div>
 <p class="text-sm text-ov">${a.length} course${a.length==1?'':'s'}</p>${a.map(rowC).join('')||'<p class="py-10 text-ov">No courses match your filters. Try resetting them.</p>'}</div></div></section>`}
function draw(k){route(k||1)}
function detail(id){const c=C.find(x=>x.slug==id||x.id==id);if(!c)return page('404');const inC=cart.includes(c.id);setTimeout(()=>window.loadOutline&&loadOutline(c.id),0);
 const en=S.enr.has(c.id);
 const cta=en?`<a href="/learn/${c.id}" class="btn bp w-full py-3.5">Go to course</a>`:c.p?`<button onclick="add(${c.id})" class="btn bp w-full py-3.5">${inC?'Added to cart ✔':'Add to cart'}</button><button type="button" onclick="add(${c.id});pay()" class="btn bo w-full py-3.5">Buy now</button>`:`<button onclick="enrollFree(${c.id})" class="btn bp w-full py-3.5">Enroll for free</button>`;
 const mcta=en?`<a href="/learn/${c.id}" class="btn bp w-full">Go to course</a>`:c.p?`<button onclick="add(${c.id})" class="btn bp w-full">${inC?'In cart ✔':'Add to cart'}</button>`:`<button onclick="enrollFree(${c.id})" class="btn bp w-full">Enroll free</button>`;
 const mods=MODS.map((x,i)=>`<div class="flex justify-between gap-3 p-3 bg-cl border border-slate-200 text-sm"><span><b class="mr-2">${i+1}.</b>${x[0]}</span><span class="text-xs text-ov shrink-0">${x[1]}</span></div>`).join('');
 const learn=(c.learn||[]).map(x=>`<div class="flex gap-3 text-sm"><span class="ms text-base shrink-0">check</span>${x}</div>`).join('');
 const inc=[['ondemand_video','Recorded video lessons'],['description','Downloadable notes & worksheets'],['smartphone','Access on mobile and PC'],['all_inclusive','Full lifetime access'],['workspace_premium','Certificate of completion']].map(x=>`<div class="flex gap-3 text-sm items-center"><span class="ms text-base">${x[0]}</span>${x[1]}</div>`).join('');
 const rel=C.filter(x=>x.id!==c.id&&x.cat===c.cat).concat(C.filter(x=>x.id!==c.id&&x.cat!==c.cat)).slice(0,4);
 return`<section class="bg-[#1c1d1f] text-white"><div class="${sec} py-8 lg:min-h-[300px]"><div class="lg:w-[64%]"><nav class="text-xs text-violet-300 font-bold mb-3"><a href="/courses/">Courses</a> › <a href="/courses/${c.cat}/">${(CATS.find(x=>x[0]==c.cat)||[])[2]||''}</a></nav>
 <div class="lg:hidden mb-5 rounded-xl overflow-hidden shadow-xl">${thumb(c)}</div>
 <h1 class="text-3xl font-extrabold leading-tight">${c.t}</h1><p class="text-lg mt-3 text-slate-200">${c.desc}</p>
 <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-sm">${c.tag&&c.tag!='Free'?`<span class="text-xs font-bold px-2 py-1 bg-[#eceb98] text-[#3d3c0a]">${c.tag}</span>`:''}${c.r?`<b class="text-amber-300">${c.r}</b>${stars(c.r)}<span class="text-violet-300 underline">(${c.n} ratings)</span>`:'<span class="text-slate-300">New course</span>'}</div>
 <p class="text-sm mt-2">Created by <span class="text-violet-300 underline">${c.by}</span></p><p class="text-sm mt-2 text-slate-300"><span class="ms text-base">schedule</span> ${c.d} · <span class="ms text-base">translate</span> Hindi & English</p></div></div></section>
 <section class="${sec} py-8 grid lg:grid-cols-12 gap-8 items-start"><div class="lg:col-span-8 flex flex-col gap-8 min-w-0">
 <div class="border border-slate-300 p-5" data-reveal><h2 class="text-xl font-extrabold mb-3">What you will learn</h2><div class="grid sm:grid-cols-2 gap-3">${learn}</div></div>
 <div data-reveal><h2 class="text-xl font-extrabold mb-3">Course content <span id="outline-count" class="text-sm text-ov font-normal"></span></h2><div id="outline-body" class="flex flex-col">${mods}</div></div>
 <div data-reveal><h2 class="text-xl font-extrabold mb-3">Description</h2><p class="text-sm leading-relaxed">${c.long||c.desc}</p></div>
 <div data-reveal><h2 class="text-xl font-extrabold mb-3">Requirements</h2><ul class="list-disc pl-5 text-sm space-y-1"><li>A computer, laptop or smartphone with internet</li><li>No prior experience needed, we start from the basics</li></ul></div>
 <div data-reveal><h2 class="text-xl font-extrabold mb-3">Instructor</h2><div class="flex gap-4 items-center"><div class="w-20 h-20 rounded-full bg-[#1c1d1f] text-white text-3xl font-bold flex items-center justify-center shrink-0">${c.by[0]}</div><div><b class="text-p underline">${c.by}</b><p class="text-sm text-ov mt-1">Experienced trainer at GCI India helping students from tier-2 and tier-3 cities build practical, job-ready skills.</p></div></div></div>
 <div data-reveal><h2 class="text-xl font-extrabold mb-3">Frequently asked questions</h2>${(c.faq||[]).map(q=>`<details class="border-b border-slate-300 py-3"><summary class="font-bold flex justify-between gap-4">${q[0]}<span class="ms">expand_more</span></summary><p class="text-sm text-ov mt-2">${q[1]}</p></details>`).join('')}</div>
 <div data-reveal><h2 class="text-xl font-extrabold mb-3">Student feedback</h2><div class="grid md:grid-cols-2 gap-4">${[['Amit Mishra','Explained everything in simple Hindi. I now handle 35 orders a day.'],['Pooja Kashyap','The templates saved my client a lot of money. The certificate carries real value.']].map(r=>`<div class="border-t border-slate-300 pt-3"><b class="text-sm">${r[0]}</b><div class="mt-1">${stars(5)}</div><p class="text-sm mt-2">${r[1]}</p></div>`).join('')}</div></div></div>
 <aside id="course-buy-card" class="lg:col-span-4 lg:-mt-[300px] lg:sticky lg:top-28 relative z-10 scroll-mt-28"><div class="card shadow-2xl overflow-hidden bg-white text-[#1c1d1f]"><div class="hidden lg:block">${thumb(c)}</div><div class="p-5 flex flex-col gap-3"><div class="flex items-baseline gap-3 flex-wrap">${c.p?`<span class="text-3xl font-extrabold">${m(c.p)}</span><s class="text-slate-500">${m(c.m)}</s><span>${Math.round(100-c.p/c.m*100)}% off</span>`:'<span class="text-3xl font-extrabold text-t">Free</span>'}</div>${cta}
 <p class="text-xs text-center text-ov">Instant access · <a href="/refund-policy/" class="underline">Non-refundable policy</a></p><b class="text-sm mt-1">This course includes:</b><div class="flex flex-col gap-2">${inc}</div><a href="https://wa.me/919932295992" target="_blank" class="btn bs mt-2">Have questions? WhatsApp us</a></div></div></aside></section>
 ${rel.length?`<section class="${sec} pt-8 pb-24 lg:pb-8 border-t border-slate-200"><h2 class="text-xl font-extrabold mb-4">Related courses</h2><div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">${rel.map(cardH).join('')}</div></section>`:'<div class="h-16 lg:hidden"></div>'}
 <div class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-300 p-3 flex items-center gap-3"><div class="flex-1">${en?'<b class="text-t">Enrolled</b>':pr(c)}</div><div class="w-44">${mcta}</div></div>`}
function couponLabel(cp){if(!cp)return'';return cp.discount_type==='percent'?`${cp.discount_value}% OFF${cp.max_discount>0?` (up to ${m(cp.max_discount)})`:''}`:`${m(cp.discount_value)} OFF`}
function calcCouponDiscount(cp,items,sub){if(!cp||!sub)return 0;if(cp.min_amount&&sub<cp.min_amount)return 0;let elig=sub;if(cp.course_id){const hit=items.find(c=>c.id==cp.course_id);if(!hit)return 0;elig=hit.p}let d=cp.discount_type==='percent'?Math.round(elig*cp.discount_value/100):cp.discount_value;if(cp.discount_type==='percent'&&cp.max_discount>0&&d>cp.max_discount)d=cp.max_discount;return Math.max(0,Math.min(d,elig,sub))}
function loadPublicCoupons(){if(availCoupons!==null||availCouponsBusy||typeof BACKEND==='undefined'||!BACKEND||typeof sb==='undefined'||!sb)return;availCouponsBusy=true;sb.from('gci_coupons').select('id,code,title,discount_type,discount_value,max_discount,min_amount,course_id,expires_at').eq('active',true).eq('show_in_cart',true).order('discount_value',{ascending:false}).then(({data,error})=>{availCouponsBusy=false;availCoupons=error?[]:(data||[]);if(pathOf()==='/cart')route(1)}).catch(()=>{availCouponsBusy=false;availCoupons=[]})}
function cartV(){const items=cart.map(id=>C.find(c=>c.id==id)).filter(Boolean),mrp=items.reduce((a,c)=>a+c.m,0),sub=items.reduce((a,c)=>a+c.p,0);
 if(!items.length)return`<section class="${sec} py-16 text-center"><h1 class="text-3xl font-extrabold text-left">Shopping Cart</h1><div class="card p-12 mt-6"><span class="ms text-slate-300" style="font-size:80px">shopping_cart</span><p class="mt-3 text-ov">Your cart is empty. Keep browsing to find a course!</p><a href="/courses/" class="btn bp mt-5">Browse courses</a></div></section>`;
 if(availCoupons===null&&!availCouponsBusy&&typeof BACKEND!=='undefined'&&BACKEND)setTimeout(loadPublicCoupons,0);
 if(appliedCoupon&&((appliedCoupon.min_amount&&sub<appliedCoupon.min_amount)||(appliedCoupon.course_id&&!items.some(c=>c.id==appliedCoupon.course_id))))appliedCoupon=null;
 const cp=calcCouponDiscount(appliedCoupon,items,sub),tot=Math.max(0,sub-cp);
 const offers=(availCoupons||[]).filter(o=>!o.course_id||items.some(c=>c.id==o.course_id));
 const offersHtml=offers.length?`<div class="mt-4"><p class="text-xs font-bold uppercase text-ov mb-2">Available offers (click to apply)</p><div class="flex flex-col gap-2">${offers.map(o=>{const on=appliedCoupon&&appliedCoupon.code===o.code;const met=!o.min_amount||sub>=o.min_amount;return`<div class="border border-slate-300 rounded-lg p-3 flex items-center justify-between gap-2 ${on?'bg-teal-50':'bg-white'}"><div class="min-w-0"><div class="flex items-center gap-2 flex-wrap"><b class="text-xs px-2 py-0.5 rounded bg-[#1c1d1f] text-white">${esc(o.code)}</b><span class="text-xs font-bold text-t">${couponLabel(o)}</span></div>${o.title?`<p class="text-xs text-ov mt-1">${esc(o.title)}</p>`:''}${o.min_amount&&!met?`<p class="text-xs text-red-700 mt-1">Add ${m(o.min_amount-sub)} more to use this offer</p>`:''}</div><button type="button" onclick="${on?'removeCoupon()':`applyCoupon('${esc(o.code)}')`}" class="btn ${on?'bs':'bp'} text-xs px-3 py-1.5 shrink-0" ${couponBusy?'disabled':''}>${on?'Applied ✔':'Apply'}</button></div>`}).join('')}</div></div>`:'';
 return`<section class="${sec} py-8"><h1 class="text-3xl font-extrabold">Shopping Cart</h1><p class="font-bold mt-4">${items.length} course${items.length>1?'s':''} in cart</p><div class="grid lg:grid-cols-12 gap-8 mt-2 items-start"><div class="lg:col-span-8">${items.map(c=>`<div class="flex gap-4 py-4 border-t border-slate-300"><a href="/course/${c.slug}/" class="w-28 sm:w-36 shrink-0">${thumb(c,'rounded')}</a><div class="flex-1 min-w-0"><a href="/course/${c.slug}/" class="font-bold leading-snug">${c.t}</a><p class="text-xs text-ov mt-1">By ${c.by}</p><div class="mt-1">${rate(c)}</div><button onclick="rm(${c.id})" class="text-p text-sm font-bold mt-2">Remove</button></div><div class="text-right"><b class="text-p text-lg">${m(c.p)}</b><br><s class="text-sm text-slate-500">${m(c.m)}</s></div></div>`).join('')}</div>
 <aside class="lg:col-span-4 lg:sticky lg:top-28"><b class="text-ov">Total:</b><div class="text-4xl font-extrabold">${m(tot)}</div><s class="text-slate-500">${m(mrp)}</s> <span class="text-sm">${mrp?Math.round(100-tot/mrp*100):0}% off</span>
 ${cp>0?`<div class="mt-3 p-3 rounded-lg bg-teal-50 text-sm flex flex-col gap-1"><div class="flex justify-between"><span class="text-ov">Subtotal</span><span>${m(sub)}</span></div><div class="flex justify-between font-bold text-t"><span>Coupon (${esc(appliedCoupon.code)})</span><span>−${m(cp)}</span></div><div class="flex justify-between font-extrabold border-t border-slate-300 pt-1 mt-1"><span>Payable</span><span>${m(tot)}</span></div></div>`:''}
 ${checkoutOpen&&S.user?courseUpiBox(items,sub,cp,tot):`<button id="pay" onclick="pay()" class="btn bp w-full py-3.5 mt-4">${S.user?`Proceed to Pay ${m(tot)}`:'Log in to Checkout'}</button><p class="text-xs text-ov mt-2">Pay securely via UPI / QR. Courses unlock right after payment verification. By purchasing, you agree to our <a href="/terms-and-conditions/" class="underline font-semibold">Terms</a>, <a href="/privacy-policy/" class="underline font-semibold">Privacy Policy</a> &amp; <a href="/refund-policy/" class="underline font-semibold text-red-700">Non-Refundable Policy</a>.</p>`}
 <div class="border-t border-slate-300 mt-5 pt-4"><b class="text-sm">Promotions</b>${appliedCoupon&&cp>0?`<div class="flex items-center justify-between gap-2 mt-2 p-2.5 rounded bg-teal-50 text-sm"><span class="text-t font-bold">${esc(appliedCoupon.code)} applied (−${m(cp)})</span><button type="button" onclick="removeCoupon()" class="text-xs font-bold text-red-700 underline shrink-0">Remove</button></div>`:''}<form class="flex mt-2" onsubmit="event.preventDefault();applyCoupon(this.cp.value)"><input name="cp" value="${appliedCoupon?esc(appliedCoupon.code):''}" class="flex-1 border border-black px-3 py-2.5 text-sm outline-none uppercase" placeholder="Enter coupon code"><button type="submit" class="btn bd rounded-none" ${couponBusy?'disabled':''}>${couponBusy?'Checking…':'Apply'}</button></form>${offersHtml}</div></aside></div></section>`}
async function applyCoupon(v){const code=String(v||'').trim().toUpperCase().replace(/\s+/g,'');if(!code){toast('Please enter a coupon code.','err');return}
 const items=cart.map(id=>C.find(c=>c.id==id)).filter(Boolean),sub=items.reduce((a,c)=>a+c.p,0);if(!sub){toast('Add a paid course to cart first.','err');return}
 if(typeof BACKEND!=='undefined'&&BACKEND&&typeof sb!=='undefined'&&sb){couponBusy=true;route(1);
  const ids=items.map(c=>Number(c.id)).filter(Number.isFinite);
  let {data,error}=await sb.rpc('gci_validate_coupon',{p_code:code,p_subtotal:sub,p_course_ids:ids});
  if(typeof data==='string'){try{data=JSON.parse(data)}catch(_){}}
  if(Array.isArray(data))data=data[0];
  if(error||!data){
   const q=await sb.from('gci_coupons').select('*').ilike('code',code).eq('active',true).limit(1);
   const row=(q.data&&q.data[0])||null;
   couponBusy=false;
   if(!row){toast(error&&/gci_validate_coupon|does not exist|schema cache/i.test(error.message||'')?'Coupon setup pending: run supabase/009_coupons.sql in Supabase SQL Editor.':'Invalid or inactive coupon code.','err');route(1);return}
   if(row.expires_at&&new Date(row.expires_at)<=new Date()){toast('This coupon has expired.','err');route(1);return}
   if(row.max_uses>0&&(row.used_count||0)>=row.max_uses){toast('This coupon usage limit has been reached.','err');route(1);return}
   if(row.course_id&&!ids.includes(Number(row.course_id))){toast('This coupon is valid only for a specific course.','err');route(1);return}
   if(row.min_amount>0&&sub<row.min_amount){toast(`Minimum cart amount of ${m(row.min_amount)} is required for this coupon.`,'err');route(1);return}
   const d=calcCouponDiscount(row,items,sub);
   appliedCoupon=Object.assign({},row,{discount:d});
   toast(`${row.code} applied! You saved ${m(d)}.`);route(1);return}
  couponBusy=false;
  if(!data.ok){toast(data.error||'Invalid coupon code.','err');route(1);return}
  appliedCoupon=data;toast(`${data.code} applied! You saved ${m(data.discount)}.`);route(1);return}
 const demo={GCI10:{code:'GCI10',discount_type:'percent',discount_value:10,max_discount:0,min_amount:0},GCI20:{code:'GCI20',discount_type:'percent',discount_value:20,max_discount:500,min_amount:999},GCI100:{code:'GCI100',discount_type:'flat',discount_value:100,max_discount:0,min_amount:499}}[code];
 if(!demo){toast('Invalid coupon code.','err');return}
 if(demo.min_amount&&sub<demo.min_amount){toast(`Minimum cart amount of ${m(demo.min_amount)} is required.`,'err');return}
 appliedCoupon=demo;toast(`${demo.code} applied! You saved ${m(calcCouponDiscount(demo,items,sub))}.`);route(1)}
function removeCoupon(){appliedCoupon=null;toast('Coupon removed.');route(1)}
function getUpiCfg(){const pc=typeof S!=='undefined'&&S.payCfg;if(pc&&pc.source==='branch'&&(pc.upi_id||pc.upi_qr_url||(pc.razorpay_enabled&&(pc.razorpay_link||pc.razorpay_key_id)))){return{id:(pc.upi_id||'').trim(),name:(pc.upi_name||pc.center_name||'GCI India').trim(),qr:(pc.upi_qr_url||'').trim(),rzpOn:!!pc.razorpay_enabled,rzpLink:(pc.razorpay_link||'').trim(),rzpKey:(pc.razorpay_key_id||'').trim(),source:'branch',centerName:pc.center_name||'',centerCode:pc.center_code||''}}const s=window.GCI_SETTINGS||{},c=window.GCI_CONFIG||{};return{id:(s.upi_id||c.UPI_ID||'').trim(),name:(s.upi_name||c.UPI_NAME||'GCI India').trim(),qr:(s.upi_qr_url||c.UPI_QR||'').trim(),rzpOn:!!s.razorpay_enabled,rzpLink:(s.razorpay_link||'').trim(),rzpKey:(s.razorpay_key_id||'').trim(),source:'hq',centerName:'GCI India',centerCode:'HQ'}}
function buildRazorpayLink(raw,tot){const u=(raw||'').trim();if(!u)return'';try{const p=new URL(u);if(/razorpay\.me$/i.test(p.hostname)&&tot>0&&!/\/\d+(\.\d+)?\/?$/.test(p.pathname)){return u.replace(/\/+$/,'')+'/'+tot}return u}catch(_){return u}}
function loadRazorpaySdk(){return new Promise((res,rej)=>{if(window.Razorpay)return res(window.Razorpay);const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=()=>window.Razorpay?res(window.Razorpay):rej(new Error('Razorpay failed to load'));s.onerror=()=>rej(new Error('Could not load Razorpay checkout'));document.head.appendChild(s)})}
async function openRazorpayCheckout(tot,titles,admissionNo){const u=getUpiCfg();if(!u.rzpKey)return toast('Razorpay Key ID not configured.','err');try{const Rzp=await loadRazorpaySdk();const prof=S.profile||{};const name=(document.querySelector('#co-form input[name=name]')&&document.querySelector('#co-form input[name=name]').value.trim())||prof.full_name||'Student';const mob=(document.querySelector('#co-form input[name=mobile]')&&document.querySelector('#co-form input[name=mobile]').value.replace(/\D/g,'').slice(-10))||(prof.mobile||'').replace(/\D/g,'').slice(-10);const rzp=new Rzp({key:u.rzpKey,amount:Math.round(Number(tot)*100),currency:'INR',name:u.name||'GCI India',description:(titles||'Course Fee').slice(0,180),prefill:{name:name,email:(S.user&&S.user.email)||'',contact:mob},notes:{application_no:admissionNo||'',branch_code:u.centerCode||'HQ'},theme:{color:'#1e3a8a'},handler:function(resp){const pid=resp&&resp.razorpay_payment_id;if(pid){const f=document.getElementById('co-form');if(f){f.elements.utr.value=pid;toast('Razorpay payment received ('+pid+')! Submitting order…');f.requestSubmit?f.requestSubmit():submitCourseOrder({preventDefault:function(){},target:f})}}}});rzp.open()}catch(err){toast((err&&err.message)||'Could not open Razorpay','err')}}
function courseUpiBox(items,sub,cp,tot){const u=getUpiCfg(),prof=S.profile||{},titles=items.map(c=>c.t).join(', ');
 const admissionNo=sessionStorage.getItem('gci_course_admission_no')||''; const note='GCI: '+titles.slice(0,30)+(admissionNo?' '+admissionNo:''); const link=u.id?`upi://pay?pa=${encodeURIComponent(u.id)}&pn=${encodeURIComponent(u.name)}&am=${tot}&cu=INR&tn=${encodeURIComponent(note)}`:'';
 const rzpUrl=u.rzpOn&&u.rzpLink?buildRazorpayLink(u.rzpLink,tot):'';
 const hasRzp=u.rzpOn&&(u.rzpKey||rzpUrl);
 const hasUpi=!!(u.id||u.qr);
 const waText=`Hello GCI India, I want to buy: ${titles} (Total: ${m(tot)}${appliedCoupon&&cp>0?`, Coupon: ${appliedCoupon.code}`:''}). Please share payment details.`;
 const wa=`https://wa.me/919932295992?text=${encodeURIComponent(waText)}`;
 const inpCls=typeof IN!=='undefined'?IN:'w-full bg-cl px-4 py-3 rounded-lg outline-none text-sm';
 const rzpBlock=hasRzp?`<div class="mt-2 p-3.5 rounded-xl flex flex-col gap-2" style="background:#eff6ff;border:1.5px solid #bfdbfe"><div class="flex items-center justify-between gap-2"><span class="text-xs font-extrabold" style="color:#1e3a8a">Pay Online via Razorpay</span><span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white" style="color:#1d4ed8">UPI · Cards · NetBanking</span></div>${u.rzpKey?`<button type="button" onclick="openRazorpayCheckout(${Number(tot)},'${esc(titles).replace(/'/g,"\\'")}','${esc(admissionNo)}')" class="btn bp w-full py-2.5 text-sm">Pay ${m(tot)} Instantly with Razorpay</button>`:''}${rzpUrl?`<a href="${esc(rzpUrl)}" target="_blank" rel="noopener" class="btn ${u.rzpKey?'bs':'bp'} w-full py-2.5 text-sm">Pay ${m(tot)} via Razorpay Link ↗</a>`:''}<p class="text-[11px] text-ov">${u.rzpKey?'Popup checkout auto-submits your Razorpay Payment ID. ':''}${rzpUrl?'After paying on Razorpay Link, paste your Payment ID (<code>pay_...</code>) or UTR in Step 3 below.':''}</p></div>`:'';
 const upiBlock=hasUpi?`${hasRzp?'<div class="text-center text-xs font-bold text-ov my-2">— OR Pay Directly via UPI / QR —</div>':''}${u.id?`<div class="mt-2 p-3 rounded-lg bg-cl flex items-center justify-between gap-2"><span class="truncate">UPI ID: <b id="cart-upi">${esc(u.id)}</b></span><button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('cart-upi').textContent);toast('UPI ID copied')" class="text-p underline text-xs font-bold shrink-0">Copy</button></div><a href="${link}" class="btn bd w-full mt-2">Pay ${m(tot)} with UPI app</a>`:''}${u.qr?`<div class="mt-3 text-center"><img src="${esc(u.qr)}" alt="UPI QR code" class="w-44 h-44 mx-auto border border-slate-300 rounded-lg object-contain bg-white p-1"><p class="text-xs text-ov mt-1">Scan &amp; pay exact amount: <b>${m(tot)}</b></p></div>`:''}`:'';
 const fallbackWa=(!hasRzp&&!hasUpi)?`<p class="text-xs text-ov mt-1">Message us on WhatsApp to get our UPI / Razorpay payment details.</p><a href="${wa}" target="_blank" rel="noopener" class="btn w-full mt-2" style="background:#25D366;color:#fff"><span class="ms">chat</span> Get Payment Details on WhatsApp</a>`:'';
 return`<div class="card p-4 mt-4 flex flex-col gap-3 border border-slate-300 bg-white">
  <div class="flex items-center justify-between"><b class="text-sm">${hasRzp?'Razorpay &amp; UPI Checkout':'UPI Payment Checkout'}</b><button type="button" onclick="checkoutOpen=false;route(1)" class="text-xs text-ov underline">Close</button></div>${u.source==='branch'?`<div class="text-xs font-semibold px-3 py-2 rounded-lg bg-teal-50 text-t">Paying to Branch: <b>${esc(u.centerName)}</b> (${esc(u.centerCode)})</div>`:''}
  <div class="text-sm"><b>Step 1 done ✔ Application ID: <span class="font-mono">${esc(admissionNo)}</span></b><p class="mt-2 font-bold">Step 2: Pay ${m(tot)}</p>${rzpBlock}${upiBlock}${fallbackWa}</div>
  <form id="co-form" onsubmit="submitCourseOrder(event)" class="flex flex-col gap-3 border-t border-slate-200 pt-3" novalidate>
   <b class="text-sm">Step 3: Enter ${hasRzp?'Razorpay Payment ID / UTR':'payment reference (UTR)'}</b>
   <label class="text-xs font-semibold block">Your full name *<input name="name" required maxlength="100" value="${esc(prof.full_name||'')}" class="${inpCls} mt-1 font-normal"></label>
   <label class="text-xs font-semibold block">Mobile number *<input name="mobile" required inputmode="numeric" maxlength="10" placeholder="10-digit number" value="${esc(/^[6-9]\d{9}$/.test(prof.mobile||'')?prof.mobile:'')}" class="${inpCls} mt-1 font-normal"></label>
   <label class="text-xs font-semibold block">${hasRzp?'Razorpay Payment ID (pay_...) or UPI UTR *':'UPI Reference / UTR number *'}<input name="utr" required maxlength="40" placeholder="${hasRzp?'e.g. pay_Q1a2B3c4D5 or 412345678901':'e.g. 412345678901'}" class="${inpCls} mt-1 font-normal"></label>
   <div id="co-msg" role="alert" aria-live="polite" hidden></div>
   <button type="submit" class="btn bp w-full py-3">I have paid ${m(tot)}, submit order</button>
   <p class="text-xs text-ov">Next: ${u.source==='branch'?'your branch':'our team'} verifies your payment, your admission is approved and the course unlocks in My Learning.</p>
  </form></div>`}
/* Checkout chain: Application ID -> payment -> (admin verifies) -> admission approved -> course unlocked.
   Step 1 is mandatory: the student must hold an Application ID (admission form) for the course before paying. */
async function admRefresh(){if(typeof sb==='undefined'||!sb||!S.user)return;const [r,pc]=await Promise.all([sb.rpc('gci_my_admissions'),sb.rpc('gci_my_payment_config')]);if(!r.error&&Array.isArray(r.data))S.adms=r.data;if(!pc.error&&pc.data)S.payCfg=pc.data}
async function pay(){
 if(!S.user){sessionStorage.setItem('gci_next','#/cart');toast('Please log in to continue.');go('#/login');return}
 await admRefresh();
 const ids=cart.map(Number),open=(S.adms||[]).filter(a=>a.status!=='rejected'&&(!a.course_id||ids.includes(+a.course_id)));
 const ready=open.find(a=>a.payment_status==='unpaid'||a.payment_status==='rejected');
 if(ready){sessionStorage.setItem('gci_course_admission_no',ready.application_no);checkoutOpen=true;route(1);return}
 if(open.find(a=>a.payment_status==='submitted')){toast('Your payment is already submitted. We are verifying it.');go('#/dashboard');return}
 if(open.find(a=>a.payment_status==='verified')){toast('Your admission for this course is already approved.');go('#/dashboard');return}
 sessionStorage.removeItem('gci_course_admission_no');sessionStorage.setItem('gci_return_to_checkout','1');
 go('/admission?course='+encodeURIComponent(cart[0]||''));toast('Step 1: fill the admission form. Your Application ID is created instantly.')
}
async function submitCourseOrder(ev){ev.preventDefault();const f=ev.target,e=f.elements,b=f.querySelector('[type=submit]');
 if(!S.user)return go('#/login');
 const name=e.name.value.trim(),mobile=e.mobile.value.replace(/\D/g,'').slice(-10),utr=e.utr.value.trim().replace(/\s+/g,'');
 if(name.length<2)return say('#co-msg','Please enter your full name.');
 if(!/^[6-9]\d{9}$/.test(mobile))return say('#co-msg','Please enter a valid 10-digit mobile number.');
 if(!/^[A-Za-z0-9_\-]{6,40}$/.test(utr))return say('#co-msg','Please enter a valid Razorpay Payment ID (pay_...) or UPI UTR number (6–40 characters).');
 const ids=cart.map(Number).filter(Number.isFinite);
 if(!ids.length)return say('#co-msg','Your cart is empty.');
 if(typeof BACKEND==='undefined'||!BACKEND||typeof sb==='undefined'||!sb)return say('#co-msg','Backend is not configured.');
 const appNo=sessionStorage.getItem('gci_course_admission_no')||'';
 if(!appNo)return say('#co-msg','Please complete the admission form first to get your Application ID.');
 busy(b,true);
 const {data,error}=await sb.rpc('gci_create_course_order',{p_course_ids:ids,p_coupon_code:(appliedCoupon&&appliedCoupon.code)||'',p_name:name,p_mobile:mobile,p_utr:utr,p_application_no:appNo});
 busy(b,false);
 if(error){console.error('[GCI checkout] gci_create_course_order failed:',error);return say('#co-msg',/schema cache|could not find the function/i.test(error.message||'')?'Checkout setup pending: run supabase/010, 013, 021, 024 and 028 SQL files in Supabase SQL Editor.':/column|does not exist|violates|function public\./i.test(error.message||'')?'Checkout database error (admin: run supabase/028_fix_course_order_rpc.sql). Details: '+error.message:friendly(error))}
 let res=data;if(typeof res==='string'){try{res=JSON.parse(res)}catch(_){}}if(Array.isArray(res))res=res[0];
 if(!res||!res.ok)return say('#co-msg',(res&&res.error)||'Could not submit order. Please try again.');
 cart=[];appliedCoupon=null;checkoutOpen=false;sessionStorage.removeItem('gci_course_admission_no');upd();
 if(typeof loadUser==='function')await loadUser();
 await admRefresh();toast('Payment submitted ✔ We will verify it, approve your admission and unlock your course.');
 go('#/dashboard')}
function syncHeaderOffset(){const h=document.querySelector('header'),a=document.getElementById('app');if(h&&a)a.style.paddingTop=h.offsetHeight+'px'}
function dismissAnnBar(){try{sessionStorage.setItem('gci_ann_closed','1')}catch(_){}const el=document.getElementById('gci-ann-bar');if(el)el.remove();syncHeaderOffset()}
function renderAnnouncementBar(){const s=window.GCI_SETTINGS,h=document.querySelector('header');if(!h)return;
 const old=document.getElementById('gci-ann-bar');if(old)old.remove();
 let closed=false;try{closed=sessionStorage.getItem('gci_ann_closed')==='1'}catch(_){}
 if(!s||!s.ann_enabled||!s.ann_text||closed){syncHeaderOffset();return}
 const bar=document.createElement('div');bar.id='gci-ann-bar';
 bar.style.cssText=`background:${s.ann_bg||'#1e3a8a'};color:#fff;font-size:13px;line-height:1.35;padding:8px 36px 8px 14px;text-align:center;position:relative;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap`;
 const cta=s.ann_cta&&s.ann_href?`<a href="${esc(s.ann_href)}" style="background:#fff;color:#1c1d1f;padding:3px 10px;border-radius:999px;font-weight:700;font-size:12px;text-decoration:none;white-space:nowrap">${esc(s.ann_cta)}</a>`:'';
 bar.innerHTML=`<span style="font-weight:600">${esc(s.ann_text)}</span>${cta}<button type="button" onclick="dismissAnnBar()" aria-label="Close offer bar" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:transparent;border:0;color:#fff;font-size:18px;line-height:1;cursor:pointer;opacity:.85;padding:4px">&times;</button>`;
 h.insertBefore(bar,h.firstChild);syncHeaderOffset()}
function loadSiteSettings(){if(window.GCI_SETTINGS_LOADING||typeof BACKEND==='undefined'||!BACKEND||typeof sb==='undefined'||!sb)return;
 window.GCI_SETTINGS_LOADING=true;
 sb.from('gci_site_settings').select('*').eq('id',1).maybeSingle().then(({data,error})=>{
  window.GCI_SETTINGS_LOADING=false;
  if(!error&&data){window.GCI_SETTINGS=data;renderAnnouncementBar();sb.from('gci_student_testimonials').select('student_name,student_meta,quote,video_url').eq('status','approved').order('created_at',{ascending:false}).limit(20).then(r=>{if(!r.error&&Array.isArray(r.data))window.GCI_STU_TES=r.data;if(pathOf()==='/'||pathOf()==='/cart'||pathOf().startsWith('/pdf/'))route(1)}).catch(()=>{if(pathOf()==='/'||pathOf()==='/cart'||pathOf().startsWith('/pdf/'))route(1)})}
 }).catch(()=>{window.GCI_SETTINGS_LOADING=false})}
window.addEventListener('resize',syncHeaderOffset);
setTimeout(loadSiteSettings,0);
function page(k){const T={'live-classes':['Live Classes','Join free live doubt-clearing and revision sessions with our mentors. Next session: CCC revision, today at 7:00 PM IST.','Register for free','/signup'],'notes-and-pdfs':['Notes & PDFs','Bilingual PDF study guides, shortcut cheat-sheets and worksheets are available inside each course after you enroll.','Browse courses','/courses/'],'about-us':['About GCI India','Global Computer Institute (GCI India) empowers students and working professionals with job-ready tech, corporate and practical computer skills across India. bilingual teaching and verifiable certificates.','Explore courses','/courses/'],'contact-us':['Contact Us','Questions about a course or your account? Our helpdesk is on WhatsApp Mon–Sat, 9 AM to 7 PM IST: +91 99322 95992.','Chat on WhatsApp','https://wa.me/919932295992']};
 const t=T[k]||['Page not found','This page does not exist.','Go home','/'];
 return`<section class="max-w-2xl mx-auto px-4 py-16" data-reveal><div class="card p-8 text-center"><h1 class="text-3xl font-extrabold">${t[0]}</h1><p class="text-ov mt-3">${t[1]}</p><a href="${t[3]}" class="btn bd mt-6">${t[2]}</a></div></section>`}
function route(keep){const parts=pathOf().split('/').filter(Boolean);let a=parts[0]||'home',b=parts[1],x3=parts[2];
 if(a=='index.html')a='home';
 const key=location.pathname+location.search;
 if(key!==route.last){route.last=key;if(a=='free-courses'){f.type='free';f.cat='all';f.q=''}else if(a=='courses'){f.cat=b||'all';f.type='all';f.q=new URLSearchParams(location.search).get('q')||''}}
 if(a=='free-courses')a='courses';
 if(a=='course'&&b&&/^\d+$/.test(b)){const cc=C.find(x=>x.id==b);if(cc){history.replaceState({...history.state},'','/course/'+cc.slug+'/');b=cc.slug}}
 window.__shell=0;const v=ACC.includes(a)?accountView(a,b,x3):a=='about-us'?aboutV():a=='contact-us'?contactRoute():(a=='privacy-policy'||a=='privacy')?legalV('privacy'):(a=='terms-and-conditions'||a=='terms')?legalV('terms'):(a=='refund-policy'||a=='refund')?legalV('refund'):a=='pdfs'?pdfsV():a=='pdf'?pdfV(b):a=='services'?servicesV():a=='service'?serviceV(b):a=='live-classes'?liveV():a=='notes-and-pdfs'?notesV():a=='home'?home():a=='courses'?list():a=='course'?detail(b):a=='cart'?cartV():page(a);
 const cur=pathOf()==='/'?'/':pathOf()+'/',subLeft=[['','Home','home'],['courses/','All Courses'],['courses/computer/','Computer'],['courses/web/','Web Development'],['courses/marketing/','Digital Marketing'],['courses/ecommerce/','E-commerce'],['free-courses/','Free Courses']],subRight=[['live-classes/','Live Classes','videocam'],['verify-certificate/','Verify Certificate','verified'],['about-us/','About Us','info']];
 const mkSub=n=>`<a href="/${n[0]}" class="gci-sub-link ${cur=='/'+n[0]?'is-on':''}">${n[2]?`<span class="ms" style="font-size:15px">${n[2]}</span>`:''}${n[1]}</a>`;
 $('#nav').innerHTML=`<div class="gci-sub-grp">${subLeft.map(mkSub).join('')}</div><div class="gci-sub-grp"><span class="gci-sub-div"></span>${subRight.map(mkSub).join('')}</div>`;
 document.querySelectorAll('[data-toplink]').forEach(el=>{const u=el.getAttribute('data-toplink');el.classList.toggle('is-on',pathOf()===u||cur===u)});
 $('#mn').innerHTML=`<form onsubmit="return hs(event,this)" class="gci-srch my-3" style="max-width:none"><span class="ms text-slate-400" style="font-size:20px">search</span><input name="q" class="flex-1 bg-transparent outline-none px-2 text-sm" placeholder="Search CCC, ADCA, Tally, Web Dev…"></form>`
 +`<div class="gci-mn-ctas"><a href="/admission" class="gci-mn-cta" style="background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe"><span class="ms" style="font-size:17px">assignment_ind</span>Admission</a><a href="/center-register" class="gci-mn-cta" style="background:#f0fdfa;color:#0f766e;border:1px solid #99f6e4"><span class="ms" style="font-size:17px">store</span>Franchise</a></div>`
 +`<a href="/" class="gci-mn-item" style="margin-bottom:4px"><span class="ms">home</span>Home</a><div class="gci-mn-sec">Courses</div>`
 +[['courses/','All Courses','apps'],['courses/computer/','Computer Courses','computer'],['courses/web/','Web Development','code'],['courses/marketing/','Digital Marketing','campaign'],['courses/ecommerce/','E-commerce','shopping_bag'],['free-courses/','Free Courses','redeem']].map(n=>`<a href="/${n[0]}" class="gci-mn-item"><span class="ms">${n[2]}</span>${n[1]}</a>`).join('')
 +`<div class="gci-mn-sec">Student Zone &amp; Services</div>`
 +[['live-classes/','Live Classes','videocam'],['pdfs/','PDF Store','picture_as_pdf'],['notes-and-pdfs/','Notes &amp; Study Material','description'],['services/','Seller Services','storefront'],['verify-certificate/','Verify Certificate','verified'],['about-us/','About GCI India','info']].map(n=>`<a href="/${n[0]}" class="gci-mn-item"><span class="ms">${n[2]}</span>${n[1]}</a>`).join('');
 const pos=keep==='q'&&$('#sq')?$('#sq').selectionStart:0;const keepY=(keep&&keep!=='scroll-restore'&&keep!=='q')?window.scrollY:null;clearInterval(timer);if(!window.__shell){document.body.classList.remove('adm-on');document.body.classList.remove('ctr-on');}document.body.classList.remove('adm-menu');$('#app').innerHTML=v;setSEO();if(keepY!==null)window.scrollTo(0,keepY);
 if(keep==='scroll-restore'&&gciRestoreScrollY!==null){const y=gciRestoreScrollY;gciRestoreScrollY=null;gciRestoreScroll(y)}
 else if(gciInitialRestoreY!==null){const y=gciInitialRestoreY;gciInitialRestoreY=null;gciRestoreScroll(y)}
 else if(keep==='q'&&$('#sq')){$('#sq').focus();$('#sq').setSelectionRange(pos,pos)}else if(!keep)window.scrollTo(0,0);
 if(a=='home'){if(!keep)slide=0;startSlider()}
 initReveal();if(window.GCIMotion)window.GCIMotion.refresh(a,!!keep);$('#mn').classList.add('hidden');$('#mn').classList.remove('flex');{const ms=document.getElementById('m-srch'),mb=document.getElementById('m-srch-btn');if(ms)ms.classList.remove('is-open');if(mb)mb.classList.remove('is-on');syncHeaderOffset();}if(window.renderAuthSlot)renderAuthSlot()}
/* old #/hash links (shared before the SEO update) -> clean URLs */
if(location.hash.indexOf('#/')===0){history.replaceState({...history.state},'',toPath(location.hash.slice(1)))}
upd();

function toggleMobSearch(){const ms=document.getElementById('m-srch'),mb=document.getElementById('m-srch-btn'),mn=document.getElementById('mn');if(!ms)return;const open=ms.classList.toggle('is-open');if(mb)mb.classList.toggle('is-on',open);if(open&&mn){mn.classList.add('hidden');mn.classList.remove('flex');const inp=document.getElementById('m-srch-in');if(inp)setTimeout(()=>inp.focus(),60);}syncHeaderOffset();}
