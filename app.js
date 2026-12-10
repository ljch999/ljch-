(() => {
const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
const scene=document.getElementById('scene'); scene.innerHTML=''; scene.appendChild(canvas);
let W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio||1,2);
function resize(){W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize); resize();

let px=0,pz=0,cam=0,mode=0,carMode=false,speed=0,joyX=0,joyY=0,drag=false,lastX=0;
const cars=[{x:70,z:40,c:'#202936'},{x:95,z:35,c:'#e8e8e8'},{x:70,z:65,c:'#7c1020'},{x:95,z:60,c:'#24513c'}];
const npcs=[{x:-12,z:-15,n:'陈管家'},{x:15,z:-12,n:'林安'},{x:28,z:12,n:'周凯'},{x:-20,z:20,n:'苏菲'}];
function proj(x,z,y=0){const dx=x-px,dz=z-pz; const ca=Math.cos(cam),sa=Math.sin(cam); const X=dx*ca-dz*sa,Z=dx*sa+dz*ca; const s=520/(Z+80); return {x:W/2+X*s,y:H*.52-y*s,s,z:Z}}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function box(x,z,w,d,h,color){
 const a=proj(x-w/2,z-d/2),b=proj(x+w/2,z-d/2),c=proj(x+w/2,z+d/2),d1=proj(x-w/2,z+d/2);
 const top=proj(x,z,h), ta={x:a.x,y:a.y-h*a.s},tb={x:b.x,y:b.y-h*b.s},tc={x:c.x,y:c.y-h*c.s},td={x:d1.x,y:d1.y-h*d1.s};
 poly([ta,tb,tc,td],color); poly([a,b,tb,ta],color); poly([d1,c,tc,td],color);
}
function draw(){
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#86b8e8');g.addColorStop(.55,'#dce8ef');g.addColorStop(.56,'#5d7c57');g.addColorStop(1,'#29402d');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // ground
 ctx.fillStyle='#4f6d4d';ctx.fillRect(0,H*.56,W,H*.44);
 // roads
 const r1=proj(0,0),r2=proj(0,260);ctx.beginPath();ctx.moveTo(r1.x-55,r1.y);ctx.lineTo(r1.x+55,r1.y);ctx.lineTo(r2.x+900,r2.y);ctx.lineTo(r2.x-900,r2.y);ctx.fillStyle='#30363c';ctx.fill();
 for(let z=-180;z<260;z+=22){const q=proj(0,z);ctx.fillStyle='#f5d36a';ctx.fillRect(q.x-3,q.y-1,6,Math.max(2,10*q.s))}
 // estate
 box(0,-55,42,28,13,'#efe7d7');box(0,-55,18,34,20,'#d9c3a4');
 const pool=proj(23,-55);ctx.fillStyle='#56b9e8';ctx.fillRect(pool.x-30*pool.s,pool.y-9*pool.s,60*pool.s,18*pool.s);
 // city
 for(let x=-120;x<=120;x+=28) for(let z=-5;z<110;z+=34){if(Math.abs(x)<35&&z<30)continue;box(x,z,18,18,10+(Math.abs(x)%3)*5,['#7d8790','#a9a29a','#6d7782'][Math.abs(x/28)%3|0])}
 // company
 box(-75,15,38,28,30,'#26364a'); box(-75,15,30,22,5,'#4d6d87');
 // trees
 for(let x=-110;x<=110;x+=22) for(let z=-80;z<=100;z+=30){if(Math.abs(x)<55&&z<5)continue;const q=proj(x,z);if(q.z<0)continue;ctx.fillStyle='#684b31';ctx.fillRect(q.x-2,q.y-25*q.s,4,25*q.s);ctx.fillStyle='#285b36';ctx.beginPath();ctx.arc(q.x,q.y-30*q.s,14*q.s,0,Math.PI*2);ctx.fill()}
 // cars
 cars.forEach(v=>{const q=proj(v.x,v.z);if(q.z>-70){ctx.save();ctx.translate(q.x,q.y-4*q.s);ctx.scale(q.s,q.s);ctx.fillStyle=v.c;ctx.beginPath();ctx.roundRect(-12,-5,24,10,3);ctx.fill();ctx.fillStyle='#8fd0ef';ctx.fillRect(-7,-4,14,4);ctx.restore()}});
 // NPCs
 npcs.forEach(n=>{const q=proj(n.x,n.z,0);if(q.z>-70){ctx.fillStyle='#d7a57a';ctx.beginPath();ctx.arc(q.x,q.y-16*q.s,5*q.s,0,Math.PI*2);ctx.fill();ctx.fillStyle='#26344b';ctx.fillRect(q.x-5*q.s,q.y-12*q.s,10*q.s,16*q.s)}});
 // player
 const q=proj(px,pz,0);ctx.fillStyle='#111827';ctx.beginPath();ctx.arc(q.x,q.y-18*q.s,6*q.s,0,Math.PI*2);ctx.fill();ctx.fillRect(q.x-7*q.s,q.y-13*q.s,14*q.s,20*q.s);
}
function update(){
 px+=joyX*(carMode?1.8:.7); pz+=joyY*(carMode?1.8:.7); px=Math.max(-120,Math.min(120,px));pz=Math.max(-90,Math.min(120,pz));
 draw(); requestAnimationFrame(update)
}
function toggleCamera(){mode=(mode+1)%3;document.getElementById('viewMode').textContent=['🎮 第三人称','👤 第一人称','👁️ 上帝视角'][mode];}
function interact(){carMode=!carMode;document.getElementById('carHud').classList.toggle('hidden',!carMode)}
function enterCar(){carMode=true;document.getElementById('carHud').classList.remove('hidden');document.getElementById('carHint').classList.add('hidden')}
function exitCar(){carMode=false;document.getElementById('carHud').classList.add('hidden')}
window.toggleCamera=toggleCamera;window.interact=interact;window.enterCar=enterCar;window.exitCar=exitCar;
const joy=document.getElementById('joystick'),stick=document.getElementById('stick');
function setJoy(e){const r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,m=42;const d=Math.min(m,Math.hypot(x,y)),a=Math.atan2(y,x);joyX=Math.cos(a)*d/m;joyY=Math.sin(a)*d/m;stick.style.transform='translate('+joyX*34+'px,'+joyY*34+'px)'}
joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);setJoy(e)});joy.addEventListener('pointermove',e=>{if(e.buttons)setJoy(e)});joy.addEventListener('pointerup',()=>{joyX=joyY=0;stick.style.transform='translate(0,0)'});
canvas.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX});canvas.addEventListener('pointermove',e=>{if(drag){cam+=(e.clientX-lastX)*.006;lastX=e.clientX}});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
const boot=document.getElementById('boot'); if(boot) boot.style.display='none'; document.body.classList.add('game-ready'); update();
})();