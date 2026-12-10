const THREE = window.THREE;
try {
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8fb4d7);
scene.fog=new THREE.Fog(0x8fb4d7,70,240);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.05,420);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;document.getElementById('scene').appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xeaf4ff,0x314052,2.0));
const sun=new THREE.DirectionalLight(0xfff1d2,3.5);sun.position.set(-70,100,55);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-130;sun.shadow.camera.right=130;sun.shadow.camera.top=130;sun.shadow.camera.bottom=-130;scene.add(sun);

const world=new THREE.Group();
scene.add(world);
const cars=[], npcs=[];
const labels=document.getElementById('labels');
function mat(c,r=.7,m=0){return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m})}
function box(g,x,y,z,w,h,d,c,r=.7,m=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,r,m));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
function cyl(g,x,y,z,rt,rb,h,c,r=.7,m=0){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),mat(c,r,m));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
function sphere(g,x,y,z,s,c){const o=new THREE.Mesh(new THREE.SphereGeometry(s,24,16),mat(c,.55));o.position.set(x,y,z);o.castShadow=true;g.add(o);return o}
function label(text,sub){const d=document.createElement('div');d.className='npcLabel';d.innerHTML='<b>'+text+'</b><span>'+sub+'</span>';labels.appendChild(d);return d}

const ground=box(world,0,-.12,0,260,.24,220,0x26392d,.95);
const roadMat=mat(0x242a31,.9);
for(const z of[-72,-25,25,72])box(world,0,.02,z,250,.08,8,0x242a31,.95);
for(const x of[-85,-35,35,85])box(world,x,.02,0,8,.08,220,0x242a31,.95);
for(let z=-72;z<=72;z+=4)for(let x=-120;x<120;x+=12)box(world,x,.065,z,5,.012,.18,0xd7c982);
function tree(x,z,s=1){const g=new THREE.Group();cyl(g,0,1.5,0,.22,.28,3,0x684936);sphere(g,0,3.35,0,1.45,0x315e3d);sphere(g,-.75,3,0,.9,0x3d7548);sphere(g,.7,3.05,.15,.95,0x3b7145);g.position.set(x,0,z);g.scale.setScalar(s);world.add(g)}
for(let x=-115;x<=115;x+=12){tree(x,-92,.9+((x+120)%3)*.08);tree(x,92,1)}
for(let z=-75;z<=75;z+=14){tree(-120,z,1);tree(120,z,.9)}

const estate=new THREE.Group();world.add(estate);estate.position.set(0,0,-48);
box(estate,0,.08,0,78,.16,55,0x9a8569);
box(estate,0,.18,0,65,.12,44,0x5c7654,.9);
function wall(x,y,z,w,h,d,c=0xd8d0c4){box(estate,x,y,z,w,h,d,c,.75)}
// mansion
wall(0,5,0,32,10,17,0xd9d2c8);wall(-19,4,0,6,8,17,0xc8c0b4);wall(19,4,0,6,8,17,0xc8c0b4);
for(const x of[-13,-7,7,13]){box(estate,x,4.8,-8.61,3.6,4.4,.15,0x8bb3c8,.25,.15);box(estate,x,4.8,8.61,3.6,4.4,.15,0x8bb3c8,.25,.15)}
box(estate,0,2.2,-8.9,8,4.4,.35,0x4a3b32);box(estate,0,5.1,-9.2,11,.35,2.4,0x40352e);
for(const x of[-14,14]){cyl(estate,x,3.2,-9.4,.55,.55,6,0xf0ece4);cyl(estate,x,6.5,-9.4,.8,.8,.5,0xcfc5b7)}
// roof
box(estate,0,10.5,0,34,1,19,0x353b45,.65,.15);
box(estate,0,11.1,0,28,.4,14,0x4a505b,.6,.1);
// pool
box(estate,-25,.18,11,17,.2,9,0xbfc5c8);box(estate,-25,.28,11,15,.08,7,0x3b9ec1,.2,.05);
for(let x=-31;x<=-19;x+=4){cyl(estate,x,.45,16,.08,.08,2.2,0xf2f2f2);box(estate,x,1.6,16,1.2,.12,.12,0xd9d9d9)}
// driveway and garden
box(estate,25,.12,14,12,.15,27,0x55585d,.9);box(estate,25,.22,1,16,.18,7,0xb7a17f);
for(const p of[[-30,-3],[-29,5],[29,-3],[29,7],[-8,18],[8,18]])tree(p[0],p[1],.8);
const mansionLabel=label('🏡 李佳成私人庄园','豪华主宅');mansionLabel.style.display='none';

function car(x,z,color,scale=1){const g=new THREE.Group();g.userData.isCar=true;g.userData.name='私人跑车';g.position.set(x,.2,z);g.scale.setScalar(scale);
box(g,0,.55,0,4.4,.7,2.0,color,.28,.55);box(g,0,.98,.05,2.4,.62,1.55,0x10151d,.18,.45);box(g,-1.45,.98,0,.55,.32,1.65,0x111820,.2,.5);box(g,1.45,.98,0,.55,.32,1.65,0x111820,.2,.5);
for(const wx of[-1.55,1.55])for(const wz of[-.82,.82])cyl(g,wx,.3,wz,.38,.38,.28,0x151515,.35,.1).rotation.x=Math.PI/2;
for(const z2 of[-.82,.82]){box(g,-2.12,.56,z2,.08,.18,.35,0xffffff,.25,.3);box(g,2.12,.56,z2,.08,.18,.35,0xff3344,.25,.3)}
world.add(g);cars.push(g);return g}
car(31,-42,0x1d2635,1.15);car(39,-42,0xc9c9c9,1.15);car(31,-50,0x7b1220,1.15);car(39,-50,0x244d38,1.15);

function building(x,z,w,d,h,c,name){const g=new THREE.Group();world.add(g);box(g,x,h/2,z,w,h,d,c,.8);for(let y=2;y<h-1;y+=3)for(let xx=x-w/2+2;xx<x+w/2-1;xx+=4)box(g,xx,y,z-d/2-.03,1.8,1.2,.06,0x79a9c0,.18,.2);const l=label(name,'私人产业');l.style.display='none';return g}
building(-72,-52,25,22,22,0x596878,'李氏集团总部');building(72,-55,26,24,18,0x6c5960,'私人酒店');building(-75,55,30,26,14,0x665c50,'私人艺术馆');building(68,55,28,24,16,0x4e6570,'私人会所');

function humanoid(color,skin,hair,pants){const g=new THREE.Group();box(g,0,1.05,0,.58,.75,.34,color,.5);cyl(g,0,1.49,0,.11,.11,.15,skin);sphere(g,0,1.84,0,.34,skin);sphere(g,0,2.01,-.02,.35,hair);for(const s of[-1,1]){cyl(g,s*.14,.45,0,.11,.11,.65,pants,.65);box(g,s*.14,.12,.12,.25,.12,.42,0x17191d,.4);cyl(g,s*.39,1.08,0,.075,.075,.55,color,.55).rotation.z=s*.15}return g}
const npcData=[['陈管家','私人管家',0x293d58],['林安','私人司机',0x232323],['周凯','私人保镖',0x11151a],['苏菲','私人助理',0x8c3f63]];
npcData.forEach((a,i)=>{const g=humanoid(a[2],0xe0b18f,[0x241a16,0x171717,0x201814,0x39251e][i],0x242b38);g.position.set(-7+i*4,0,-45);world.add(g);npcs.push({group:g,name:a[0],role:a[1],label:label(a[0],a[1]),timer:0,target:new THREE.Vector3(),speed:.5+.1*i});});

const player=humanoid(0x1c355c,0xe9b99a,0x151313,0x202633);player.position.set(0,0,-42);world.add(player);const playerLabel=label('👑 李佳成','富豪 · CEO');
let viewMode=0,camYaw=.2,camPitch=.38,camDist=7.8,drag=false,lastX=0,lastY=0,joyX=0,joyY=0,inCar=false,currentCar=null,cash=128600000,level=1,lastAction=0;
const modes=['🎮 第三人称','👤 第一人称','👁️ 上帝视角'];
function updateMode(){document.getElementById('viewMode').textContent=modes[viewMode]}
function nearestCar(){let best=null,d=4.5;cars.forEach(c=>{const q=c.position.distanceTo(player.position);if(q<d){d=q;best=c}});return best}
function enterCar(){const c=nearestCar();if(!c)return;currentCar=c;inCar=true;player.visible=false;document.getElementById('carHint').classList.add('hidden');document.getElementById('carHud').classList.remove('hidden')}
function exitCar(){inCar=false;player.visible=true;player.position.copy(currentCar.position).add(new THREE.Vector3(3,0,2));currentCar=null;document.getElementById('carHud').classList.add('hidden')}
function nearestNpc(){let best=null,d=4.2;npcs.forEach(n=>{const q=n.group.position.distanceTo(player.position);if(q<d){d=q;best=n}});return best}
function interact(){const c=nearestCar();if(c){document.getElementById('carHint').classList.remove('hidden');return}const n=nearestNpc();if(n){const loc=document.getElementById('location');loc.textContent='💬 '+n.name+' · '+n.role;lastAction=performance.now();return}}
function toggleCamera(){viewMode=(viewMode+1)%3;updateMode()}
function cameraUpdate(){if(inCar){const p=currentCar.position;if(viewMode===1){camera.position.set(p.x,p.y+1.25,p.z);camera.lookAt(p.x+Math.sin(camYaw)*10,1.25,p.z+Math.cos(camYaw)*10)}else if(viewMode===2){camera.position.set(p.x+2,28,p.z+6);camera.lookAt(p.x,0,p.z)}else{camera.position.set(p.x+Math.sin(camYaw)*Math.cos(camPitch)*10,p.y+3.2+Math.sin(camPitch)*10,p.z+Math.cos(camYaw)*Math.cos(camPitch)*10);camera.lookAt(p.x,p.y+.7,p.z)}return}const p=player.position;if(viewMode===0){player.visible=true;camera.position.set(p.x+Math.sin(camYaw)*Math.cos(camPitch)*camDist,p.y+2.4+Math.sin(camPitch)*camDist,p.z+Math.cos(camYaw)*Math.cos(camPitch)*camDist);camera.lookAt(p.x,p.y+1.05,p.z)}else if(viewMode===1){player.visible=false;camera.position.set(p.x,p.y+1.55,p.z);camera.lookAt(p.x+Math.sin(camYaw)*8,1.5,p.z+Math.cos(camYaw)*8)}else{player.visible=true;camera.position.set(p.x+2,24,p.z+5);camera.lookAt(p.x,0,p.z)}}
function moveNpc(n,dt){n.timer-=dt;if(n.timer<=0||n.target.distanceTo(n.group.position)<.4){n.timer=4+Math.random()*7;n.target.set(Math.max(-105,Math.min(105,n.group.position.x+(Math.random()-.5)*8)),0,Math.max(-84,Math.min(84,n.group.position.z+(Math.random()-.5)*7)))}const v=n.target.clone().sub(n.group.position);v.y=0;if(v.length()>.2){v.normalize();n.group.position.addScaledVector(v,n.speed*dt);n.group.rotation.y=Math.atan2(v.x,v.z)}}
function labelProject(o,e,off=2.7){if(!e)return;const v=o.position.clone();v.y+=off;v.project(camera);e.style.display=(v.z>1||Math.abs(v.x)>1.2||Math.abs(v.y)>1.2)?'none':'block';if(e.style.display==='block'){e.style.left=((v.x*.5+.5)*innerWidth)+'px';e.style.top=((-v.y*.5+.5)*innerHeight)+'px'}}
const joy=document.getElementById('joystick'),stick=document.getElementById('stick');
function joyMove(e){const r=joy.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,m=r.width*.38,l=Math.hypot(x,y);if(l>m){x=x/l*m;y=y/l*m}joyX=x/m;joyY=y/m;stick.style.transform='translate('+x+'px,'+y+'px)'}
function joyEnd(){joyX=joyY=0;stick.style.transform='translate(0,0)'}
joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener('pointermove',e=>{if(e.buttons)joyMove(e)});joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')e.preventDefault();if(e.clientX<170&&e.clientY>innerHeight-190)return;drag=true;lastX=e.clientX;lastY=e.clientY});addEventListener('pointerup',()=>drag=false);addEventListener('pointermove',e=>{if(e.pointerType==='touch')e.preventDefault();if(!drag)return;camYaw-=(e.clientX-lastX)*.008;camPitch=Math.max(.12,Math.min(.9,camPitch-(e.clientY-lastY)*.006));lastX=e.clientX;lastY=e.clientY});
renderer.domElement.addEventListener('wheel',e=>e.preventDefault(),{passive:false});['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
const keys={};addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function update(dt){let x=joyX,y=joyY;if(keys.w||keys.arrowup)y-=1;if(keys.s||keys.arrowdown)y+=1;if(keys.a||keys.arrowleft)x-=1;if(keys.d||keys.arrowright)x+=1;let len=Math.hypot(x,y);if(len){x/=Math.max(1,len);y/=Math.max(1,len);const f=new THREE.Vector3(Math.sin(camYaw),0,Math.cos(camYaw)),r=new THREE.Vector3(Math.cos(camYaw),0,-Math.sin(camYaw));const dir=r.multiplyScalar(x).add(f.multiplyScalar(y));if(inCar){currentCar.position.addScaledVector(dir,9*dt);currentCar.rotation.y=Math.atan2(dir.x,dir.z)}else{player.position.addScaledVector(dir,4.5*dt);player.rotation.y=Math.atan2(dir.x,dir.z)}}if(!inCar){player.position.x=Math.max(-110,Math.min(110,player.position.x));player.position.z=Math.max(-88,Math.min(88,player.position.z));npcs.forEach(n=>moveNpc(n,dt))}else{currentCar.position.x=Math.max(-115,Math.min(115,currentCar.position.x));currentCar.position.z=Math.max(-88,Math.min(88,currentCar.position.z))}
if(lastAction&&performance.now()-lastAction>2200){lastAction=0;document.getElementById('location').textContent=player.position.z<-25?'🏡 私人庄园 · 主宅':player.position.x<-45?'🏢 李氏集团 · 总部':'🌆 豪宅都市区'}cameraUpdate();const c=nearestCar();if(c&&!inCar){document.getElementById('carHint').classList.remove('hidden')}else if(!inCar){document.getElementById('carHint').classList.add('hidden')}labelProject(player,playerLabel,2.8);npcs.forEach(n=>labelProject(n.group,n.label,2.7));document.getElementById('cash').textContent=Math.floor(cash).toLocaleString();document.getElementById('assets').textContent=12;document.getElementById('level').textContent=level;document.getElementById('location').textContent=player.position.z<-25?'🏡 私人庄园 · 主宅':player.position.x<-45?'🏢 李氏集团 · 总部': '🌆 豪宅都市区'}
}
let last=performance.now();function loop(t){const dt=Math.min(.04,(t-last)/1000);last=t;update(dt);renderer.render(scene,camera);requestAnimationFrame(loop)}updateMode();cameraUpdate();requestAnimationFrame(loop);
addEventListener('orientationchange',()=>setTimeout(()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)},120));
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))});
window.toggleCamera=toggleCamera;window.interact=interact;window.enterCar=enterCar;window.exitCar=exitCar;
} catch(e) { const s=document.getElementById('startup'); if(s){s.textContent='3D 初始化失败：'+(e?.message||e);s.style.display='flex'} throw e; }
