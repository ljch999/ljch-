import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.181.2/build/three.module.js';

const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bbfe0);scene.fog=new THREE.Fog(0x9bbfe0,42,105);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.05,220);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.getElementById('scene').appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff,0x516070,2.1));
const sun=new THREE.DirectionalLight(0xfff5df,3.2);sun.position.set(18,28,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);

const floor=new THREE.Mesh(new THREE.PlaneGeometry(82,58),new THREE.MeshStandardMaterial({color:0x6f9565,roughness:.88}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const office=new THREE.Group();scene.add(office);const computers=[];
const rooms=[
{x:-22,z:-12,w:14,d:9,n:'老板办公室',c:0xcdb68d},{x:-6,z:-12,w:16,d:9,n:'技术部',c:0x8ba8bf},
{x:13,z:-12,w:17,d:9,n:'销售部',c:0xcaa276},{x:-17,z:1,w:15,d:10,n:'市场部',c:0xa493ba},
{x:1,z:1,w:14,d:10,n:'会议室',c:0x8fa98e},{x:18,z:1,w:15,d:10,n:'休息室',c:0xb28780},
{x:0,z:15,w:20,d:9,n:'研发实验室',c:0x769aa5}];
function mat(color,rough=.72,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal})}
function box(x,y,z,w,h,d,color,group=office,material=null){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material||mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m}
function textSprite(txt,scale=5.6){const c=document.createElement('canvas');c.width=640;c.height=110;const x=c.getContext('2d');x.fillStyle='rgba(10,18,30,.78)';x.beginPath();x.roundRect(5,8,630,94,18);x.fill();x.fillStyle='#fff';x.font='bold 34px sans-serif';x.textAlign='center';x.fillText(txt,320,64);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(scale,scale*.19,1);return s}
function plant(x,z){const g=new THREE.Group();const pot=new THREE.Mesh(new THREE.CylinderGeometry(.32,.4,.5,12),mat(0x9a6547));pot.position.y=.25;g.add(pot);for(let i=0;i<6;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.25,8,6),mat(0x4c8652));leaf.scale.set(.7,1.5,.7);leaf.position.set(Math.cos(i)*.28,.8+Math.sin(i*.7)*.18,Math.sin(i)*.28);g.add(leaf)}g.position.set(x,0,z);g.traverse(o=>o.castShadow=true);scene.add(g)}
function lamp(x,z){const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,1.7,8),mat(0x3d4650,0.5,.5));pole.position.y=.85;g.add(pole);const shade=new THREE.Mesh(new THREE.ConeGeometry(.28,.28,16,true),mat(0xd7dbe0));shade.position.y=1.68;g.add(shade);const l=new THREE.PointLight(0xffe7ba,.7,5);l.position.y=1.65;g.add(l);g.position.set(x,0,z);scene.add(g)}
function desk(x,z){box(x,.58,z,2.4,.16,1.15,0x765744);box(x-.85,.28,z,.12,.55,1.0,0x4c3d34);box(x+.85,.28,z,.12,.55,1.0,0x4c3d34);box(x,.86,z-.28,1.25,.55,.12,0x222a33);const chair=box(x,.35,z+.8,.65,.55,.55,0x39475a);chair.position.y=.35}
rooms.forEach((r,ri)=>{
 box(r.x,.1,r.z,r.w,.2,r.d,r.c);
 const wall=0xe7e1d7;
 box(r.x,2,r.z-r.d/2,r.w,.24,.25,wall);box(r.x,2,r.z+r.d/2,r.w,.24,.25,wall);box(r.x-r.w/2,2,r.z,.25,.24,r.d,wall);box(r.x+r.w/2,2,r.z,.25,.24,r.d,wall);
 const title=textSprite(r.n);title.position.set(r.x,2.55,r.z-r.d/2+.2);office.add(title);
 for(let i=0;i<Math.max(2,Math.floor(r.w/4));i++)desk(r.x-r.w/2+2.1+i*4,r.z-.9);
 if(ri%2===0)lamp(r.x+r.w/2-1.2,r.z+1.4);
 plant(r.x-r.w/2+1,r.z+r.d/2-1);
 if(r.n==='休息室'){box(r.x,0.55,r.z,3.5,.8,1.1,0x69564d);box(r.x+3,.45,r.z-1,1.2,.65,1.2,0x8b6f5c)}
});
for(let x=-30;x<=30;x+=10){box(x,0.05,25,5,.1,.35,0x8e7359);plant(x,22)}
const corridor=box(0,.06,7,54,.12,2.4,0xb8aa93);corridor.receiveShadow=true;


// realistic office props
function monitor(x,y,z,rot=0){const g=new THREE.Group();g.userData.computer=true;computers.push(g);const screen=box(0,1.05,0,0.72,.5,.06,0x151a21,g,mat(0x151a21,.28,.35));screen.rotation.y=rot;const stand=box(0,.78,0,.08,.25,.08,0x555c66,g);g.position.set(x,y,z);g.rotation.y=rot;g.traverse(o=>o.castShadow=true);office.add(g)}
function cabinet(x,z){box(x,.8,z,1.0,1.6,.5,0xb8bec6);for(let y=.4;y<1.5;y+=.35)box(x,y,z-.27,.72,.025,.025,0x68717b)}
function meetingTable(x,z,w=5,d=2){box(x,.68,z,w,.14,d,0x5b4638);for(const sx of[-1,1])for(const sz of[-.7,.7])box(x+sx*(w/2-.3),.32,z+sz*(d/2-.3),.12,.6,.12,0x3d3028)}
function sofa(x,z){box(x,.52,z,3.5,.55,1.0,0x5a6170);box(x,.9,z-.4,3.5,.35,.22,0x4a5160);box(x-1.55,.72,z,.35,.7,1.0,0x4a5160);box(x+1.55,.72,z,.35,.7,1.0,0x4a5160)}
function kitchen(x,z){box(x,.7,z,3.8,1.4,.65,0xd5d9dc);box(x+1.15,.75,z-.4,.65,.9,.55,0x252a30);box(x-1.2,.82,z-.4,.75,1.0,.5,0x30353a)}
rooms.forEach(r=>{const count=Math.max(2,Math.floor(r.w/4));for(let i=0;i<count;i++)monitor(r.x-r.w/2+2.1+i*4,.1,r.z-.9,.0);cabinet(r.x+r.w/2-0.8,r.z+1.0);});
meetingTable(1,1,5,2);meetingTable(-22,-12,3.8,1.8);sofa(18,1);kitchen(19,4);
for(let x=-28;x<=28;x+=7) {const l=new THREE.RectAreaLight(0xffffff,3.2,3.2,1);l.position.set(x,4.2,7);l.rotation.x=Math.PI/2;office.add(l)}

const names=[['张伟','总经理','会议室'],['李娜','财务经理','老板办公室'],['王强','销售经理','销售部'],['陈静','市场经理','市场部'],['赵阳','技术经理','技术部'],['周敏','HR经理','老板办公室'],['刘洋','客服','销售部'],['林浩','开发工程师','技术部'],['苏婷','设计师','市场部'],['何杰','销售专员','销售部'],['杨雪','文案','市场部'],['马超','采购','研发实验室']];
const roomMap=Object.fromEntries(rooms.map(r=>[r.n,r])),npcs=[],labels=document.getElementById('labels');
function humanoid(color,skin=0xf0c5a5,hair=0x2b211b,pants=0x26364a,accent=0xffffff){const g=new THREE.Group();
const torso=new THREE.Mesh(new THREE.BoxGeometry(.58,.72,.34),mat(color,.48));torso.position.y=1.05;torso.castShadow=true;g.add(torso);
const neck=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.14,12),mat(skin));neck.position.y=1.47;g.add(neck);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,20,16),mat(skin,.62));head.position.y=1.82;head.scale.set(.92,1.05,.9);head.castShadow=true;g.add(head);
const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.35,20,12,0,Math.PI*2,0,Math.PI*.48),mat(hair,.9));hairCap.position.y=1.96;hairCap.scale.set(.98,.82,.96);hairCap.castShadow=true;g.add(hairCap);
for(const s of[-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.52,5,10),mat(pants,.62));leg.position.set(s*.14,.43,0);leg.castShadow=true;g.add(leg);const shoe=new THREE.Mesh(new THREE.BoxGeometry(.22,.11,.38),mat(0x15191f,.35));shoe.position.set(s*.14,.13,.09);shoe.castShadow=true;g.add(shoe);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.45,5,10),mat(color,.5));arm.position.set(s*.39,1.08,0);arm.rotation.z=s*.16;arm.castShadow=true;g.add(arm);}
const collar=new THREE.Mesh(new THREE.BoxGeometry(.18,.08,.36),mat(accent,.5));collar.position.set(0,1.38,0);g.add(collar);return g}
function makeNpc(a,i){const r=roomMap[a[2]];const looks=[
[0x243b67,0xf0c5a5,0x241a16,0x172236,0xffffff],[0x8b3048,0xf1c6a7,0x4b3024,0x3c2632,0xf4d9b5],
[0x2f6b5b,0xd9a27d,0x171717,0x24342e,0xffffff],[0x9a6a2c,0xf0c0a0,0x352217,0x273447,0xe9d7b5],
[0x435c92,0xe4b18e,0x1e1b1a,0x1f2b3c,0xffffff],[0x7a3e58,0xf2c9b5,0x5a3927,0x33283a,0xf1d4df],
[0x2d5c8a,0xdba789,0x292018,0x233044,0xffffff],[0x6b4f8a,0xe7b89b,0x38251d,0x2c2740,0xffffff],
[0x276d72,0xf0c2a2,0x211b18,0x29383b,0xffffff],[0x8a4c2f,0xd9a07d,0x171313,0x352a28,0xf0d3b8],
[0x5b6e3f,0xf1c6a7,0x4b3427,0x303b29,0xffffff],[0x3c4b59,0xe2ae8d,0x25201c,0x202b36,0xffffff]][i];
const g=humanoid(...looks);g.position.set(r.x+(i%4-1.5)*2,0,r.z+(Math.floor(i/4)-1)*2);scene.add(g);const lab=document.createElement('div');lab.className='npcLabel';lab.innerHTML='<b>'+a[0]+'</b><span>'+a[1]+'</span>';labels.appendChild(lab);return{id:i,name:a[0],role:a[1],room:r,group:g,label:lab,state:'工作',task:'完成今天的工作',timer:Math.random()*4,target:new THREE.Vector3(),speed:.65+Math.random()*.38}}
npcs.push(...names.map(makeNpc));

const player=humanoid(0x173b72,0xf0c2a2,0x171717,0x202a3b,0xf5f5f5);player.position.set(-20,0,-7);scene.add(player);
const nameTag=document.createElement('div');nameTag.className='npcLabel';nameTag.innerHTML='<b>👑 老板</b><span>CEO</span>';labels.appendChild(nameTag);

let joystick={x:0,y:0},target=null,gameDay=1,cash=100000,level=1,camYaw=.65,camPitch=.42,camDist=8.5,dragging=false,lastX=0,lastY=0,viewMode=0;
const modes=['🎮 第三人称','👁️ 上帝视角','👤 老板视角'];
function updateModeText(){document.getElementById('viewMode').textContent=modes[viewMode];document.getElementById('objective').innerHTML='<b>今日目标</b><span>'+ (viewMode===1?'从上帝视角观察整个公司':'巡视公司，了解员工工作')+'</span>'}
function moveNpc(n,dt){n.timer-=dt;if(n.timer<=0||n.target.distanceTo(n.group.position)<.25){n.timer=3+Math.random()*5;const r=n.room;n.target.set(r.x+(Math.random()-.5)*(r.w-3),0,r.z+(Math.random()-.5)*(r.d-3));const q=Math.random();n.state=q<.58?'工作':q<.82?'走动':'交谈'}const v=n.target.clone().sub(n.group.position);v.y=0;if(v.length()>.08){v.normalize();n.group.position.addScaledVector(v,n.speed*dt);n.group.rotation.y=Math.atan2(v.x,v.z)}}
function updateCamera(){const p=player.position;if(viewMode===0){player.visible=true;camera.position.set(p.x+Math.sin(camYaw)*Math.cos(camPitch)*camDist,p.y+2.8+Math.sin(camPitch)*camDist,p.z+Math.cos(camYaw)*Math.cos(camPitch)*camDist);camera.lookAt(p.x,p.y+1.05,p.z)}
else if(viewMode===1){camera.position.set(p.x+1,25,p.z+7);camera.lookAt(p.x,0,p.z);player.visible=true}
else{camera.position.set(p.x,p.y+1.62,p.z);const look=new THREE.Vector3(p.x+Math.sin(camYaw)*8,1.58,p.z+Math.cos(camYaw)*8);camera.lookAt(look);player.visible=false}}
function projectLabel(obj,el,offset=2.65){if(!player.visible&&el===nameTag){el.style.display='none';return}const v=obj.position.clone();v.y+=offset;v.project(camera);if(v.z>1||Math.abs(v.x)>1.2||Math.abs(v.y)>1.2){el.style.display='none';return}el.style.display='block';el.style.left=((v.x*.5+.5)*innerWidth)+'px';el.style.top=((-v.y*.5+.5)*innerHeight)+'px'}
function nearest(){let best=null,bd=2.8;npcs.forEach(n=>{const d=n.group.position.distanceTo(player.position);if(d<bd){bd=d;best=n}});return best}
function interact(){target=nearest();if(!target)return;document.getElementById('interactName').textContent=target.name+' · '+target.role;document.getElementById('interact').classList.remove('hidden')}
function talkToTarget(){if(target)openDialog(target,false)}function assignTarget(){if(target)openDialog(target,true)}
function openDialog(n,assign){document.getElementById('dialogName').textContent=n.name;document.getElementById('dialogRole').textContent=n.role+' · 当前：'+n.state;document.getElementById('dialogText').textContent=assign?'给他一个工作目标：':'老板，我现在正在负责「'+n.task+'」。';const c=document.getElementById('dialogChoices');c.innerHTML='';[['继续当前工作','收到老板，我继续完成。'],['加快进度','收到，我马上提高优先级。'],['去开会','好的，我马上去会议室。']].forEach(v=>{const b=document.createElement('button');b.className='choice';b.textContent=v[0];b.onclick=()=>{n.task=v[0];n.state=v[0];document.getElementById('dialogText').textContent=v[1];setTimeout(closeDialog,700)};c.appendChild(b)});document.getElementById('dialog').classList.remove('hidden')}
function closeDialog(){document.getElementById('dialog').classList.add('hidden');document.getElementById('interact').classList.add('hidden')}
function toggleCamera(){viewMode=(viewMode+1)%3;updateModeText();updateCamera()}
const joy=document.getElementById('joystick'),stick=document.getElementById('stick');
function joyMove(e){const r=joy.getBoundingClientRect(),p=e.clientX??e.touches[0].clientX,q=e.clientY??e.touches[0].clientY;let x=p-r.left-r.width/2,y=q-r.top-r.height/2,m=r.width*.38,l=Math.hypot(x,y);if(l>m){x=x/l*m;y=y/l*m}joystick.x=x/m;joystick.y=y/m;stick.style.transform='translate('+x+'px,'+y+'px)'}
function joyEnd(){joystick.x=joystick.y=0;stick.style.transform='translate(0,0)'}joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener('pointermove',e=>{if(e.buttons)joyMove(e)});joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
renderer.domElement.addEventListener('pointerdown',e=>{if(e.clientX<160&&e.clientY>innerHeight-190)return;dragging=true;lastX=e.clientX;lastY=e.clientY});addEventListener('pointerup',e=>{if(dragging&&Math.abs(e.clientX-lastX)<6&&Math.abs(e.clientY-lastY)<6)openComputerAt(e.clientX,e.clientY);dragging=false});addEventListener('pointermove',e=>{if(!dragging)return;camYaw-=((e.clientX-lastX)||0)*.008;if(viewMode!==1)camPitch=Math.max(.16,Math.min(.92,camPitch-((e.clientY-lastY)||0)*.006));lastX=e.clientX;lastY=e.clientY});
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault()},{passive:false});
['gesturestart','gesturechange','gestureend'].forEach(type=>document.addEventListener(type,e=>e.preventDefault(),{passive:false}));
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function openComputerAt(x,y){pointer.x=x/innerWidth*2-1;pointer.y=-(y/innerHeight)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(computers,true);if(hits.length)openComputer();}
function openComputer(){document.getElementById('computerPanel').classList.remove('hidden');showComputerTab('home')}
function closeComputer(){document.getElementById('computerPanel').classList.add('hidden')}
function showComputerTab(tab){const b=document.getElementById('computerBody');const d={home:['桌面','📧 公司邮箱　 💬 企业聊天　 📁 公司文件<br><br>📊 数据中心　 📅 日程会议　 💻 工作台'],mail:['公司邮箱','收件箱（3）<br><br>客户：请确认项目报价<br>财务：今日支出报表已完成'],chat:['企业聊天','销售部：今天有 2 个新客户。<br><br>技术部：新版本正在测试。'],files:['公司文件','📁 项目资料<br>📁 客户资料<br>📁 财务报表'],data:['数据中心','今日收入：£12,860<br>今日支出：£7,420<br>预计利润：£5,440'],calendar:['日程会议','10:00 技术部周会<br>14:00 客户会议'],work:['工作台','任务：完成今天的工作<br>进度：68%']}[tab]||['桌面','欢迎使用公司工作站'];document.getElementById('computerTitle').textContent=d[0];b.innerHTML=d[1]+'<br><br><button class="computerTask" onclick="completeComputerTask()">完成当前任务</button>'}
function completeComputerTask(){cash+=500;document.getElementById('computerBody').innerHTML+=' <br><br>✅ 任务完成，虚拟公司收入 +£500';}
const keys={};addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function update(dt){let x=joystick.x,y=joystick.y;if(keys.a||keys.arrowleft)x-=1;if(keys.d||keys.arrowright)x+=1;if(keys.w||keys.arrowup)y-=1;if(keys.s||keys.arrowdown)y+=1;const len=Math.hypot(x,y);if(len){x/=Math.max(1,len);y/=Math.max(1,len);const f=new THREE.Vector3(Math.sin(camYaw),0,Math.cos(camYaw)),r=new THREE.Vector3(Math.cos(camYaw),0,-Math.sin(camYaw));const dir=r.multiplyScalar(x).add(f.multiplyScalar(y));player.position.addScaledVector(dir,4.1*dt);player.rotation.y=Math.atan2(dir.x,dir.z)}player.position.x=Math.max(-34,Math.min(34,player.position.x));player.position.z=Math.max(-24,Math.min(24,player.position.z));npcs.forEach(n=>moveNpc(n,dt));updateCamera();const near=nearest();if(near){target=near;document.getElementById('interactName').textContent=near.name+' · '+near.role;document.getElementById('interact').classList.remove('hidden')}else document.getElementById('interact').classList.add('hidden');document.getElementById('cash').textContent=Math.floor(cash).toLocaleString();document.getElementById('staff').textContent=npcs.length;document.getElementById('day').textContent=gameDay;document.getElementById('level').textContent=level;projectLabel(player,nameTag,2.8);npcs.forEach(n=>projectLabel(n.group,n.label,2.7))}
let last=performance.now();function loop(now){const dt=Math.min(.04,(now-last)/1000);last=now;update(dt);renderer.render(scene,camera);requestAnimationFrame(loop)}updateModeText();updateCamera();requestAnimationFrame(loop);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))});
window.talkToTarget=talkToTarget;window.assignTarget=assignTarget;window.interact=interact;window.closeDialog=closeDialog;window.toggleCamera=toggleCamera;window.closeComputer=closeComputer;window.showComputerTab=showComputerTab;window.completeComputerTask=completeComputerTask;