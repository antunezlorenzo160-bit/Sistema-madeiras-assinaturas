// Desktop fixed workspace with a scrollable list of all cards.
function mountCrmLayoutV955(){
 const panel=document.getElementById('crmV913');if(!panel)return;
 let frame=0,edgeFrame=0,edgePoint=null,edgeTime=0;
 const board=document.getElementById('crmBoardV913');
 const update=()=>{
  frame=0;const active=panel.classList.contains('active')&&!(typeof window.matchMedia==='function'&&window.matchMedia('(max-width:900px)').matches),body=document.body,root=document.documentElement;
  if(active&&!body.classList.contains('crm-fixed-v955')){window.scrollTo(0,0);const main=panel.closest?.('main');if(main)main.scrollTop=0;}
  body.classList.toggle('crm-fixed-v955',active);root.classList.toggle('crm-fixed-v955',active);
  if(!active){stopEdge();board?.style.removeProperty?.('height');board?.style.removeProperty?.('max-height');return;}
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
  stopEdge();
  if(!board||!bodyDesktop()||event.ctrlKey||event.shiftKey||!event.deltaY||Math.abs(event.deltaX||0)>Math.abs(event.deltaY))return;
  const target=event.target;if(!panel.contains?.(target)||target?.closest?.('dialog,input,textarea,select,[contenteditable="true"]'))return;
  const before=board.scrollTop,unit=event.deltaMode===1?16:event.deltaMode===2?board.clientHeight:1;
  board.scrollTop=Math.max(0,Math.min(board.scrollHeight-board.clientHeight,before+event.deltaY*unit));
  if(board.scrollTop!==before)event.preventDefault();
 };
 const bodyDesktop=()=>panel.classList.contains('active')&&document.body.classList.contains('crm-fixed-v955');
 panel.addEventListener?.('wheel',wheel,{passive:false,capture:true});
 // Move through a long desktop list by resting the mouse at its top/bottom edge.
 function stopEdge(){if(edgeFrame&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(edgeFrame);edgeFrame=0;edgePoint=null;edgeTime=0;}
 function edgeSpeed(){
  if(!edgePoint||!board||!bodyDesktop()||document.hidden)return 0;
  const rect=board.getBoundingClientRect(),vp=window.visualViewport,top=Math.max(0,rect.top,vp?.offsetTop||0),bottom=Math.min(rect.bottom??rect.top+board.clientHeight,(vp?.offsetTop||0)+(vp?.height||innerHeight)),height=bottom-top;
  if(height<80||edgePoint.x<(rect.left??0)||edgePoint.x>(rect.right??innerWidth)||edgePoint.y<top||edgePoint.y>bottom)return 0;
  const zone=Math.min(64,height/4),ratio=edgePoint.y>bottom-zone?(edgePoint.y-(bottom-zone))/zone:edgePoint.y<top+zone?-(top+zone-edgePoint.y)/zone:0;
  return ratio?Math.sign(ratio)*(100+600*Math.abs(ratio)):0;
 }
 function edgeStep(time){
  edgeFrame=0;const speed=edgeSpeed();if(!speed){stopEdge();return;}
  const elapsed=edgeTime?Math.min(40,Math.max(0,time-edgeTime)):16;edgeTime=time;
  const before=board.scrollTop;board.scrollTop=Math.max(0,Math.min(board.scrollHeight-board.clientHeight,before+speed*elapsed/1000));
  if(Math.abs(board.scrollTop-before)<.01){stopEdge();return;}
  edgeFrame=requestAnimationFrame(edgeStep);
 }
 function pointerMove(event){
  if(event.pointerType&&event.pointerType!=='mouse'||event.buttons||!bodyDesktop()||event.target?.closest?.('dialog,input,textarea,select,button,a,[contenteditable="true"]')){stopEdge();return;}
  edgePoint={x:event.clientX,y:event.clientY};if(!edgeSpeed()){stopEdge();return;}if(!edgeFrame)edgeFrame=requestAnimationFrame(edgeStep);
 }
 document.addEventListener?.('pointermove',pointerMove,{passive:true});
 document.addEventListener?.('pointerdown',stopEdge,{passive:true});
 document.addEventListener?.('pointerleave',stopEdge);
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)stopEdge();});
 window.addEventListener('blur',stopEdge);

 window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);schedule();
}
setTimeout(mountCrmLayoutV955,0);
