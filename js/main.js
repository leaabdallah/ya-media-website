(function(){
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // nav
  const nav=$('#nav'), burger=$('#burger'), links=$('#navLinks');
  burger.addEventListener('click',()=>{const o=links.classList.toggle('open');burger.setAttribute('aria-expanded',o)});
  links.addEventListener('click',e=>{if(e.target.tagName==='A'){links.classList.remove('open');burger.setAttribute('aria-expanded',false)}});
  $('#yr').textContent=new Date().getFullYear();

  // split headlines into words that slide up
  function splitNode(node){
    [...node.childNodes].forEach(n=>{
      if(n.nodeType===3){
        const frag=document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t=>{
          if(!t)return;
          if(/^\s+$/.test(t)){frag.appendChild(document.createTextNode(' '));return}
          const w=document.createElement('span');w.className='w';const i=document.createElement('span');i.textContent=t;w.appendChild(i);frag.appendChild(w);
        });
        n.replaceWith(frag);
      }else if(n.nodeType===1&&n.tagName!=='BR')splitNode(n);
    });
  }
  $$('h1.reveal,h2.reveal').forEach(h=>{
    splitNode(h);h.classList.remove('reveal');h.classList.add('split');
    [...h.querySelectorAll('.w>span')].forEach((s,i)=>s.style.transitionDelay=(i*0.06)+'s');
  });

  // reveal on scroll
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  const observe=root=>root.querySelectorAll('.reveal,.split').forEach(el=>io.observe(el));
  observe(document);

  // work: editorial case rows for clients with reels, tiles for the rest
  const clients=window.YA_CLIENTS||[];
  const grid=$('#grid'), cases=$('#cases');
  clients.forEach(c=>{c.items=[...c.videos.map(v=>({type:'video',src:v.src,poster:v.poster})),...c.images.map(i=>({type:'image',src:i}))]});
  const metaOf=c=>{const nV=c.videos.length,nI=c.images.length;return [nV?nV+(nV>1?' reels':' reel'):'',nI?nI+(nI>1?' posts':' post'):''].filter(Boolean).join(' · ')};
  const featured=clients.filter(c=>c.videos.length), rest=clients.filter(c=>!c.videos.length);
  const vidIO=new IntersectionObserver(es=>es.forEach(e=>{
    const v=e.target;
    if(e.isIntersecting){if(!v.src)v.src=v.dataset.src;v.play().catch(()=>{})}else v.pause();
  }),{rootMargin:'200px',threshold:.25});
  featured.forEach((c,idx)=>{
    const sec=document.createElement('article');sec.className='case reveal';
    sec.innerHTML=`<div class="case__head"><span class="case__n">${String(idx+1).padStart(2,'0')}</span><h3>${c.name}</h3><span class="case__meta">${metaOf(c)}</span></div><div class="case__strip"></div>`;
    const strip=sec.querySelector('.case__strip');
    c.items.forEach((it,i)=>{
      const b=document.createElement('button');b.className='case__item';b.dataset.cursor=it.type==='video'?'Play':'View';b.setAttribute('aria-label',c.name+' '+(i+1));
      if(it.type==='video'){const v=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.preload='metadata';v.poster=it.poster;v.dataset.src=it.src;b.appendChild(v);vidIO.observe(v)}
      else{const im=document.createElement('img');im.src=it.src;im.alt=c.name;im.loading='lazy';b.appendChild(im)}
      b.addEventListener('click',()=>openLb(c,i));strip.appendChild(b);
    });
    cases.appendChild(sec);
  });
  rest.forEach((c,idx)=>{
    const b=document.createElement('button');
    b.className='tile reveal';b.dataset.cursor='View';b.style.transitionDelay=(idx%4)*.08+'s';
    b.innerHTML=`<div class="tile__media"><img src="${c.images[0]}" alt="${c.name}" loading="lazy"></div><div class="tile__shade"></div><div class="tile__info"><h3>${c.name}</h3><span>${metaOf(c)}</span></div>`;
    b.addEventListener('click',()=>openLb(c,0));grid.appendChild(b);
  });
  observe(cases);observe(grid);document.querySelectorAll('.more').forEach(el=>io.observe(el));

  // scroll: progress bar, nav state, hero parallax, process flow, section theme switching
  const bar=$('#progress'), reels=$('.hero__reels'), procList=$('#procList'), procDot=$('#procDot'), procRows=$$('.proc__row');
  const themed=$$('[data-theme]').filter(el=>el!==document.body);
  let ticking=false;
  function update(){
    ticking=false;
    const y=scrollY, max=document.documentElement.scrollHeight-innerHeight;
    bar.style.transform=`scaleX(${max>0?y/max:0})`;
    nav.classList.toggle('scrolled',y>30);
    if(!reduce&&reels)reels.style.setProperty('--p',Math.min(y/innerHeight,1));
    if(procList){const r=procList.getBoundingClientRect(),mid=innerHeight*.55;
      const t=Math.max(0,Math.min(1,(mid-r.top)/r.height));procDot.style.setProperty('--dy',(t*(r.height-18))+'px');
      procRows.forEach(row=>row.classList.toggle('on',row.getBoundingClientRect().top<mid));}
    // pick the section under the middle of the viewport
    const mid=innerHeight*.5;let theme=document.body.dataset.theme;
    for(const el of themed){const r=el.getBoundingClientRect();if(r.top<=mid&&r.bottom>mid){theme=el.dataset.theme;break}}
    if(document.body.dataset.theme!==theme)document.body.dataset.theme=theme;
  }
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});
  addEventListener('resize',update);update();

  // lightbox
  const lb=$('#lb'),stage=$('#lbStage'),title=$('#lbTitle'),count=$('#lbCount');
  let cur=null,pos=0;
  function show(){
    stage.innerHTML='';const it=cur.items[pos];let el;
    if(it.type==='video'){el=document.createElement('video');el.src=it.src;el.poster=it.poster;el.controls=true;el.autoplay=true;el.playsInline=true;el.loop=true}
    else{el=document.createElement('img');el.src=it.src;el.alt=cur.name}
    stage.appendChild(el);
    title.textContent=cur.name;count.textContent=(pos+1)+' / '+cur.items.length;
    const multi=cur.items.length>1;$('#lbPrev').style.display=$('#lbNext').style.display=multi?'':'none';
  }
  function openLb(c,i){cur=c;pos=i;lb.classList.add('open');lb.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';show()}
  function closeLb(){lb.classList.remove('open');lb.setAttribute('aria-hidden','true');stage.innerHTML='';document.body.style.overflow=''}
  const step=d=>{pos=(pos+d+cur.items.length)%cur.items.length;show()};
  $('#lbClose').onclick=closeLb;$('#lbPrev').onclick=()=>step(-1);$('#lbNext').onclick=()=>step(1);
  lb.addEventListener('click',e=>{if(e.target===lb)closeLb()});
  addEventListener('keydown',e=>{if(!lb.classList.contains('open'))return;if(e.key==='Escape')closeLb();if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
  let sx=0;lb.addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});
  lb.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>60)step(dx<0?1:-1)});

  // custom pointer
  const ptr=$('#cursor');
  if(ptr&&matchMedia('(hover:hover) and (pointer:fine)').matches){
    document.documentElement.classList.add('cur-on');
    const label=ptr.querySelector('span');let tx=-100,ty=-100,x=-100,y=-100,seen=false;
    addEventListener('mousemove',e=>{tx=e.clientX;ty=e.clientY;if(!seen){seen=true;x=tx;y=ty;ptr.classList.add('show')}});
    document.addEventListener('mouseleave',()=>ptr.classList.remove('show'));
    document.addEventListener('mouseenter',()=>seen&&ptr.classList.add('show'));
    addEventListener('mousedown',()=>ptr.classList.add('down'));addEventListener('mouseup',()=>ptr.classList.remove('down'));
    (function loop(){x+=(tx-x)*.2;y+=(ty-y)*.2;ptr.style.transform=`translate(${x}px,${y}px)`;requestAnimationFrame(loop)})();
    document.addEventListener('mouseover',e=>{
      const lab=e.target.closest('[data-cursor]');
      const link=e.target.closest('a,button,.btn');
      const inLb=e.target.closest('.lb');
      ptr.classList.toggle('is-label',!!lab&&!inLb);
      ptr.classList.toggle('is-link',!lab&&!!link||(!!inLb&&!!link));
      label.textContent=lab&&!inLb?lab.dataset.cursor:'';
    });
  }
})();
