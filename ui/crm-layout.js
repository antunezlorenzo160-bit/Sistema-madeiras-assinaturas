// Desktop fixed workspace with a scrollable list of all cards.
function mountCrmLayoutV955(){
 const panel=document.getElementById('crmV913');if(!panel)return;
 let frame=0;
 const board=document.getElementById('crmBoardV913');
 const update=()=>{
  frame=0;const active=panel.classList.contains('active')&&!(typeof window.matchMedia==='function'&&window.matchMedia('(max-width:900px)').matches),body=document.body,root=document.documentElement;
  if(active&&!body.classList.contains('crm-fixed-v955')){window.scrollTo(0,0);const main=panel.closest?.('main');if(main)main.scrollTop=0;}
  body.classList.toggle('crm-fixed-v955',active);root.classList.toggle('crm-fixed-v955',active);
  if(!active){board?.style.removeProperty?.('height');board?.style.removeProperty?.('max-height');return;}
  const header=document.querySelector('body>header')||document.querySelector('header'),top=Math.max(0,header?.getBoundingClientRect().bottom||0);
  let left=0;for(const selector of ['#menuLateralV525','.pc-sidebar']){
   const nav=document.querySelector(selector);if(!nav||getComputedStyle(nav).display==='none')continue;
   const rect=nav.getBoundingClientRect();if(rect.width>0&&rect.height>0&&rect.left<=1&&rect.right<innerWidth*.6)left=Math.max(left,rect.right);
  }
  root.style.setProperty('--crm-top-v955',Math.ceil(top)+'px');root.style.setProperty('--crm-height-v957',Math.max(0,Math.floor((window.visualViewport?.height||innerHeight)-top-16))+'px');root.style.setProperty('--crm-left-v955',Math.ceil(left)+'px');
  // Measure the actual card space, independently of inherited flex sizing.
  if(board){const boardTop=board.getBoundingClientRect().top,viewportBottom=(window.visualViewport?.offsetTop||0)+(window.visualViewport?.height||innerHeight),panelBottom=panel.getBoundingClientRect?.().bottom;board.style.removeProperty?.('height');board.style.setProperty('max-height',Math.max(0,Math.floor(Math.min(viewportBottom,Number.isFinite(panelBottom)?panelBottom:viewportBottom)-boardTop-8))+'px','important');}

 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
 new MutationObserver(schedule).observe(panel,{attributes:true,attributeFilter:['class']});
 if(board)new MutationObserver(schedule).observe(board,{childList:true});
 if(typeof ResizeObserver!=='undefined'){
  const observer=new ResizeObserver(schedule),header=document.querySelector('body>header')||document.querySelector('header');if(header)observer.observe(header);const controls=panel.querySelector('.crm-header'),hint=document.getElementById('crmSearchHintV913');if(controls)observer.observe(controls);if(hint)observer.observe(hint);
  for(const selector of ['#menuLateralV525','.pc-sidebar']){const nav=document.querySelector(selector);if(nav)observer.observe(nav);}
 }
 // A fixed page has no document scroll: route vertical mouse-wheel input to the list.
 const wheel=event=>{
  if(!board||!bodyDesktop()||event.ctrlKey||event.shiftKey||!event.deltaY||Math.abs(event.deltaX||0)>Math.abs(event.deltaY))return;
  const target=event.target;if(!panel.contains?.(target)||target?.closest?.('dialog,input,textarea,select,[contenteditable="true"]'))return;
  const before=board.scrollTop,unit=event.deltaMode===1?16:event.deltaMode===2?board.clientHeight:1;
  board.scrollTop=Math.max(0,Math.min(board.scrollHeight-board.clientHeight,before+event.deltaY*unit));
  if(board.scrollTop!==before)event.preventDefault();
 };
 const bodyDesktop=()=>panel.classList.contains('active')&&document.body.classList.contains('crm-fixed-v955');
 panel.addEventListener?.('wheel',wheel,{passive:false,capture:true});
 window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);schedule();
}
setTimeout(mountCrmLayoutV955,0);
