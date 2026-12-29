'use strict';
/* WHITE INC AFRICA — open-world African city game. Owner: Tylor White. */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const dist2=(a,b)=>{const dx=a.x-b.x,dz=a.z-b.z;return dx*dx+dz*dz;};

// ---------- save ----------
let save={money:500,country:'Kenya',car:'Sedan'};
try{Object.assign(save,JSON.parse(localStorage.getItem('white-inc-africa')||'{}'));}catch(e){}
const persist=()=>localStorage.setItem('white-inc-africa',JSON.stringify(save));
let country=COUNTRIES.find(c=>c.name===save.country)||COUNTRIES[25];
let money=save.money||500, health=100, wanted=0;

// ---------- menu ----------
const cwrap=$('countries');
function renderCountries(filter=''){
  cwrap.innerHTML='';
  COUNTRIES.filter(c=>(c.name+' '+c.capital).toLowerCase().includes(filter.toLowerCase())).forEach(c=>{
    const b=document.createElement('button');
    b.className='country'+(c.name===country.name?' sel':'');
    b.innerHTML=`<b>${c.flag} ${c.name}</b><span>${c.capital} • ${c.region} Africa • ${c.currency} • drive ${c.drive==='L'?'left':'right'}</span>`;
    b.onclick=()=>{country=c;save.country=c.name;persist();renderCountries(filter);click();};
    cwrap.appendChild(b);
  });
  $('selInfo').textContent=`${country.flag} ${country.name} — ${country.capital}`;
}
renderCountries();
$('search').oninput=e=>renderCountries(e.target.value);
$('saveInfo').textContent=`Saved: ${country.currency} ${money.toLocaleString()} • ${save.car}`;
$('how').onclick=()=>$('controls').classList.toggle('hidden');

// ---------- audio (synthesised, no copyrighted tracks) ----------
let AC=null,engineOsc=null,engineGain=null;
function audio(){if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();
  engineOsc=AC.createOscillator();engineOsc.type='sawtooth';engineOsc.frequency.value=60;
  engineGain=AC.createGain();engineGain.gain.value=0;
  const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=500;
  engineOsc.connect(f);f.connect(engineGain);engineGain.connect(AC.destination);engineOsc.start();}
  if(AC.state==='suspended')AC.resume();return AC;}
function beep(freq,dur,type='square',vol=.12){try{const ac=audio(),o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,ac.currentTime);
  g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);o.connect(g);g.connect(ac.destination);
  o.start();o.stop(ac.currentTime+dur);}catch(e){}}
const click=()=>beep(700,.07,'square',.06);
const horn=()=>{beep(370,.45,'square',.16);beep(466,.45,'square',.12);};
const thud=()=>beep(55,.3,'sine',.35);
const chime=()=>{beep(880,.15,'sine',.15);setTimeout(()=>beep(1320,.25,'sine',.15),130);};

// soundtrack player (user songs via js/playlist.js)
const player=new Audio();let trackIdx=0;
function loadTrack(i,play){
  const list=window.SOUNDTRACK||[];
  if(!list.length){$('track').textContent='No soundtrack yet — add songs to assets/music';return;}
  trackIdx=(i+list.length)%list.length;
  player.src=list[trackIdx].file;player.volume=parseFloat($('vol').value);
  $('track').textContent='🎵 '+list[trackIdx].title;
  if(play)player.play().catch(()=>{});
  $('playTrack').textContent=play?'⏸':'▶';
}
player.onended=()=>loadTrack(trackIdx+1,true);
$('nextTrack').onclick=()=>loadTrack(trackIdx+1,true);
$('prevTrack').onclick=()=>loadTrack(trackIdx-1,true);
$('playTrack').onclick=()=>{if(!(window.SOUNDTRACK||[]).length)return;
  if(!player.src)loadTrack(0,true);
  else if(player.paused){player.play();$('playTrack').textContent='⏸';}
  else{player.pause();$('playTrack').textContent='▶';}};
$('vol').oninput=e=>player.volume=parseFloat(e.target.value);
loadTrack(0,false);

// ---------- three setup ----------
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x87b7e8);
scene.fog=new THREE.Fog(0x9fc4ea,120,420);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,900);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
scene.add(new THREE.HemisphereLight(0xcfe8ff,0x4a5a3a,.85));
const sun=new THREE.DirectionalLight(0xfff2d8,1.25);
sun.position.set(120,180,60);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-160;sun.shadow.camera.right=160;sun.shadow.camera.top=160;sun.shadow.camera.bottom=-160;
scene.add(sun);

// ---------- city ----------
const CITY=360, BLOCK=45, ROAD=14; // roads centred every BLOCK units
const colliders=[]; // {x,z,r}
const signGroup=new THREE.Group();scene.add(signGroup);
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);return t;}
const buildingTex=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#8a8f9a';g.fillRect(0,0,w,h);
  for(let y=8;y<h-10;y+=18)for(let x=8;x<w-10;x+=18){
    g.fillStyle=Math.random()<.45?'#ffe9a8':'#2c3e55';g.fillRect(x,y,11,12);}});
function buildCity(){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(CITY*2.4,CITY*2.4),
    new THREE.MeshLambertMaterial({color:0x5d7a45}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const roadMat=new THREE.MeshLambertMaterial({color:0x2e2e33});
  const lineMat=new THREE.MeshBasicMaterial({color:0xf5d90a});
  for(let i=-4;i<=4;i++){
    const p=i*BLOCK;
    [[ROAD,CITY*2,p,0],[CITY*2,ROAD,0,p]].forEach(([w,d,x,z])=>{
      const r=new THREE.Mesh(new THREE.PlaneGeometry(w,d),roadMat);
      r.rotation.x=-Math.PI/2;r.position.set(x,.02,z);r.receiveShadow=true;scene.add(r);});
    for(let s=-CITY;s<CITY;s+=8){
      [[.35,3.4,p,s],[3.4,.35,s,p]].forEach(([w,d,x,z])=>{
        const l=new THREE.Mesh(new THREE.PlaneGeometry(w,d),lineMat);
        l.rotation.x=-Math.PI/2;l.position.set(x,.05,z);scene.add(l);});
    }
  }
  const palette=[0xc9b8a3,0xa8b6c4,0xd8c9a8,0xb59a7a,0x9fb4a8,0xc4a8b8,0xe0d6c2,0x8fa3bf];
  for(let bx=-4;bx<4;bx++)for(let bz=-4;bz<4;bz++){
    const cx=bx*BLOCK+BLOCK/2,cz=bz*BLOCK+BLOCK/2;
    if(Math.abs(cx)<BLOCK&&Math.abs(cz)<BLOCK)continue; // central plaza
    const n=2+Math.floor(Math.random()*3);
    for(let k=0;k<n;k++){
      const w=rand(9,15),d=rand(9,15),h=rand(12,52);
      const x=cx+rand(-11,11),z=cz+rand(-11,11);
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
        new THREE.MeshLambertMaterial({map:buildingTex,color:pick(palette)}));
      m.position.set(x,h/2,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);
      colliders.push({x,z,r:Math.max(w,d)*.62});
    }
  }
  // landmark tower at centre
  const tower=new THREE.Mesh(new THREE.CylinderGeometry(4,7,64,10),
    new THREE.MeshLambertMaterial({color:0xf0e6d2}));
  tower.position.set(0,32,0);tower.castShadow=true;scene.add(tower);
  const spire=new THREE.Mesh(new THREE.ConeGeometry(3,16,10),
    new THREE.MeshLambertMaterial({color:0xf5b301}));
  spire.position.set(0,72,0);scene.add(spire);
  colliders.push({x:0,z:0,r:9});
  // trees + streetlights
  const trunkM=new THREE.MeshLambertMaterial({color:0x6b4a2b});
  const leafM=new THREE.MeshLambertMaterial({color:0x2e7d32});
  const poleM=new THREE.MeshLambertMaterial({color:0x444a52});
  const lampM=new THREE.MeshBasicMaterial({color:0xfff3b0});
  for(let i=0;i<130;i++){
    const onX=Math.random()<.5, road=pick([-4,-3,-2,-1,0,1,2,3,4])*BLOCK;
    const along=rand(-CITY*.95,CITY*.95), side=pick([-1,1])*(ROAD/2+2.2);
    const x=onX?road+side:along, z=onX?along:road+side;
    if(i%3===0){
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,7),poleM);
      pole.position.set(x,3.5,z);scene.add(pole);
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(.42,8,8),lampM);
      lamp.position.set(x,7.1,z);scene.add(lamp);
    }else{
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.4,3.4),trunkM);
      trunk.position.set(x,1.7,z);trunk.castShadow=true;scene.add(trunk);
      const leaf=new THREE.Mesh(new THREE.SphereGeometry(rand(1.8,2.8),8,7),leafM);
      leaf.position.set(x,5,z);leaf.castShadow=true;scene.add(leaf);
      colliders.push({x,z,r:.7});
    }
  }
}
buildCity();
function makeSign(text,sub,x,z,ry,color='#f5b301'){
  const tex=canvasTex(512,160,(g,w,h)=>{g.fillStyle='#101c3a';g.fillRect(0,0,w,h);
    g.strokeStyle=color;g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);
    g.fillStyle=color;g.font='bold 52px Arial';g.textAlign='center';
    g.fillText(text,w/2,72);g.fillStyle='#fff';g.font='30px Arial';g.fillText(sub,w/2,122);});
  const board=new THREE.Mesh(new THREE.BoxGeometry(17,5.3,.5),
    new THREE.MeshBasicMaterial({map:tex}));
  board.position.set(x,9,z);board.rotation.y=ry;signGroup.add(board);
  [-6,6].forEach(off=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,9),
    new THREE.MeshLambertMaterial({color:0x555c66}));
    p.position.set(x+Math.cos(ry)*off,4.5,z-Math.sin(ry)*off);signGroup.add(p);});
}
function themeCity(){
  while(signGroup.children.length)signGroup.remove(signGroup.children[0]);
  makeSign(country.capital.toUpperCase(),`${country.flag} ${country.name} • WHITE INC AFRICA`,0,-BLOCK+9,0);
  makeSign(country.landmark.slice(0,26),'Landmark • '+country.capital,BLOCK-9,0,-Math.PI/2,'#7CFC00');
  makeSign('WHITE INC AFRICA','Owner: Tylor White',0,BLOCK-9,Math.PI,'#ff8c42');
  makeSign(country.currency+' BANK',country.name+' • drive '+(country.drive==='L'?'LEFT':'RIGHT'),-BLOCK+9,0,Math.PI/2,'#4fc3f7');
  makeSign(pick(['SAFARI MOTORS','AFRICA MALL','KARIBU HOTEL','SAVANNA AIR']),country.capital,BLOCK, -BLOCK,Math.PI/4);
  makeSign(pick(['MATATU STAGE','TAXI RANK','BUS TERMINAL','MARKET']),country.name,-BLOCK,BLOCK,-Math.PI/4,'#ff5c8a');
}

// ---------- cars ----------
const CAR_TYPES=[
 {name:'Sedan',len:4.6,wid:1.9,h:1.35,top:38,accel:16,color:0x3366cc},
 {name:'SUV',len:4.9,wid:2.1,h:1.8,top:34,accel:14,color:0x222831},
 {name:'Sports',len:4.5,wid:2.0,h:1.15,top:55,accel:24,color:0xd81f26},
 {name:'Pickup',len:5.2,wid:2.1,h:1.75,top:33,accel:14,color:0x8a5a2b},
 {name:'Taxi Van',len:5.0,wid:2.1,h:2.0,top:30,accel:12,color:0xf5b301},
 {name:'Police',len:4.7,wid:1.95,h:1.45,top:50,accel:22,color:0xf2f2f2},
];
const CAR_COLORS=[0xd81f26,0x3366cc,0x18a058,0xf5b301,0xeeeeee,0x222831,0xff7a1a,0x7b2ff7,0x00a8a8,0xc0c6ce];
function plateTex(){return canvasTex(128,40,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);
  g.fillStyle='#111';g.font='bold 26px Arial';g.textAlign='center';
  g.fillText(country.name.slice(0,3).toUpperCase()+' '+Math.floor(rand(100,999))+pick(['A','B','C','K','M','T']),w/2,29);});}
function makeCar(typeIdx,colorOverride){
  const t=CAR_TYPES[typeIdx];
  const g=new THREE.Group();
  const color=colorOverride!==undefined?colorOverride:(typeIdx===4||typeIdx===5?t.color:pick(CAR_COLORS));
  const body=new THREE.Mesh(new THREE.BoxGeometry(t.wid,t.h*.62,t.len),
    new THREE.MeshStandardMaterial({color,metalness:.55,roughness:.35}));
  body.position.y=t.h*.48;body.castShadow=true;g.add(body);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(t.wid*.86,t.h*.5,t.len*.48),
    new THREE.MeshStandardMaterial({color:0x14202e,metalness:.7,roughness:.2}));
  cabin.position.set(0,t.h*.92,-t.len*.04);cabin.castShadow=true;g.add(cabin);
  const wheelG=new THREE.CylinderGeometry(.42,.42,.3,14);
  const wheelM=new THREE.MeshLambertMaterial({color:0x151515});
  const wheels=[];
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{
    const w=new THREE.Mesh(wheelG,wheelM);
    w.rotation.z=Math.PI/2;w.position.set(sx*t.wid*.48,.42,sz*t.len*.34);
    g.add(w);wheels.push(w);});
  const lightM=new THREE.MeshBasicMaterial({color:0xfff6c9});
  [-1,1].forEach(s=>{const l=new THREE.Mesh(new THREE.BoxGeometry(.38,.2,.08),lightM);
    l.position.set(s*t.wid*.32,t.h*.52,-t.len/2-.02);g.add(l);
    const r=new THREE.Mesh(new THREE.BoxGeometry(.38,.18,.08),
      new THREE.MeshBasicMaterial({color:0xff2222}));
    r.position.set(s*t.wid*.32,t.h*.52,t.len/2+.02);g.add(r);});
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.33),
    new THREE.MeshBasicMaterial({map:plateTex()}));
  plate.position.set(0,t.h*.34,t.len/2+.06);g.add(plate);
  if(typeIdx===5){ // police livery + light bar
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(t.wid+.04,t.h*.2,t.len*.98),
      new THREE.MeshLambertMaterial({color:0x1440a0}));
    stripe.position.y=t.h*.42;g.add(stripe);
    const bar=new THREE.Group();
    const red=new THREE.Mesh(new THREE.BoxGeometry(.55,.22,.5),new THREE.MeshBasicMaterial({color:0xff2222}));
    red.position.x=-.32;const blue=new THREE.Mesh(new THREE.BoxGeometry(.55,.22,.5),
      new THREE.MeshBasicMaterial({color:0x2244ff}));blue.position.x=.32;
    bar.add(red,blue);bar.position.y=t.h*1.28;g.add(bar);g.userData.lightBar=bar;
  }
  if(typeIdx===4){const sign=new THREE.Mesh(new THREE.BoxGeometry(1.3,.4,.7),
    new THREE.MeshBasicMaterial({color:0xffffff}));
    sign.position.y=t.h*1.25;g.add(sign);}
  scene.add(g);
  return {mesh:g,type:t,typeIdx,speed:0,angle:0,ai:null,wheels,police:typeIdx===5,flash:0};
}
const cars=[];
function laneOffset(){return (country.drive==='L'?-1:1)*3.4;}
function placeOnRoad(car){
  const vertical=Math.random()<.5;
  const road=pick([-3,-2,-1,0,1,2,3])*BLOCK;
  const along=rand(-CITY*.8,CITY*.8);
  const dir=pick([-1,1]);
  car.ai={vertical,road,dir,speed:rand(9,15)};
  if(vertical){car.mesh.position.set(road+laneOffset()*dir,0,along);car.angle=dir>0?Math.PI:0;}
  else{car.mesh.position.set(along,0,road-laneOffset()*dir);car.angle=dir>0?-Math.PI/2:Math.PI/2;}
  car.mesh.rotation.y=car.angle;
}
// parked + traffic
for(let i=0;i<26;i++){
  const c=makeCar(Math.floor(rand(0,5)));
  if(i<15){placeOnRoad(c);}
  else{const vertical=Math.random()<.5,road=pick([-3,-2,-1,0,1,2,3])*BLOCK;
    if(vertical){c.mesh.position.set(road+pick([-1,1])*(ROAD/2-1.6),0,rand(-CITY*.8,CITY*.8));c.angle=pick([0,Math.PI]);}
    else{c.mesh.position.set(rand(-CITY*.8,CITY*.8),0,road+pick([-1,1])*(ROAD/2-1.6));c.angle=pick([Math.PI/2,-Math.PI/2]);}
    c.mesh.rotation.y=c.angle;}
  cars.push(c);
}
const policeCars=[];
for(let i=0;i<3;i++){const p=makeCar(5);p.mesh.position.set(rand(-90,90),0,rand(-90,90));
  p.mesh.visible=false;policeCars.push(p);cars.push(p);}

// ---------- player ----------
const playerMesh=new THREE.Group();
{
  const skin=new THREE.MeshLambertMaterial({color:0x8d5524});
  const shirt=new THREE.MeshLambertMaterial({color:0xf5b301});
  const pants=new THREE.MeshLambertMaterial({color:0x1d3557});
  const torso=new THREE.Mesh(new THREE.BoxGeometry(.62,.85,.34),shirt);torso.position.y=1.25;torso.castShadow=true;
  const head=new THREE.Mesh(new THREE.SphereGeometry(.3,12,10),skin);head.position.y=1.95;head.castShadow=true;
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.33,.35,.16,12),
    new THREE.MeshLambertMaterial({color:0xd81f26}));cap.position.y=2.16;
  playerMesh.add(torso,head,cap);
  playerMesh.userData.legs=[];
  [-1,1].forEach(s=>{
    const leg=new THREE.Mesh(new THREE.BoxGeometry(.22,.85,.26),pants);
    leg.position.set(s*.17,.45,0);playerMesh.add(leg);playerMesh.userData.legs.push(leg);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.18,.75,.22),skin);
    arm.position.set(s*.42,1.25,0);playerMesh.add(arm);playerMesh.userData.legs.push(arm);
  });
}
playerMesh.position.set(6,0,14);scene.add(playerMesh);
let playerAngle=Math.PI, vy=0, onGround=true, walkPhase=0;
let driving=null;

// pedestrians
const peds=[];
for(let i=0;i<22;i++){
  const g=new THREE.Group();
  const shirt=new THREE.MeshLambertMaterial({color:pick(CAR_COLORS)});
  const skin=new THREE.MeshLambertMaterial({color:pick([0x8d5524,0x6b3f1d,0xa0662c,0x54331a])});
  const torso=new THREE.Mesh(new THREE.BoxGeometry(.55,.8,.3),shirt);torso.position.y=1.2;
  const head=new THREE.Mesh(new THREE.SphereGeometry(.27,10,8),skin);head.position.y=1.88;
  const legs=new THREE.Mesh(new THREE.BoxGeometry(.5,.85,.28),
    new THREE.MeshLambertMaterial({color:pick([0x222831,0x3a4a6b,0x6b4a2b])}));legs.position.y=.43;
  g.add(torso,head,legs);g.traverse(o=>o.castShadow=true);
  const vertical=Math.random()<.5,road=pick([-3,-2,-1,0,1,2,3])*BLOCK;
  g.position.set(vertical?road+pick([-1,1])*(ROAD/2+1.4):rand(-150,150),0,
                 vertical?rand(-150,150):road+pick([-1,1])*(ROAD/2+1.4));
  scene.add(g);
  peds.push({mesh:g,vertical,dir:pick([-1,1]),speed:rand(1.2,2.4),phase:rand(0,6)});
}

// ---------- missions ----------
let mission=null, marker=null;
function makeMarker(color=0xffd23f){
  if(marker)scene.remove(marker);
  marker=new THREE.Group();
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,26,18,1,true),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.35,side:THREE.DoubleSide}));
  beam.position.y=13;marker.add(beam);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.4,.22,8,28),
    new THREE.MeshBasicMaterial({color}));
  ring.rotation.x=Math.PI/2;ring.position.y=.3;marker.add(ring);
  scene.add(marker);return marker;
}
function roadPoint(){const v=Math.random()<.5,road=pick([-3,-2,-1,0,1,2,3])*BLOCK,along=rand(-CITY*.75,CITY*.75);
  return v?new THREE.Vector3(road,0,along):new THREE.Vector3(along,0,road);}
function newMission(){
  const kind=pick(['taxi','delivery','race']);
  const from=roadPoint(),to=roadPoint();
  mission={kind,stage:kind==='race'?1:0,from,to,checkpoints:kind==='race'?4:0,time:kind==='race'?75:0,
    reward:kind==='race'?600:kind==='taxi'?350:450};
  const m=makeMarker(kind==='race'?0x00e5ff:0xffd23f);
  m.position.copy(kind==='race'?to:from);
  updateMissionText();
  toast(kind==='taxi'?'🚕 Taxi fare!':kind==='delivery'?'📦 Delivery job!':'🏁 Checkpoint race!');
}
function updateMissionText(){
  if(!mission){$('mission').innerHTML=`<b>${country.flag} ${country.capital}, ${country.name}</b><br>Press <b>M</b> for a job • F enter car • 1–6 spawn car`;return;}
  const target=mission.stage===0?mission.from:mission.to;
  const d=Math.round(Math.sqrt(dist2(playerPos(),target)));
  const label=mission.kind==='taxi'?(mission.stage===0?'Pick up passenger':'Drop passenger off')
    :mission.kind==='delivery'?(mission.stage===0?'Collect the parcel':'Deliver the parcel')
    :`Checkpoint ${5-mission.checkpoints}/4 • ${Math.ceil(mission.time)}s`;
  $('mission').innerHTML=`<b>${label}</b><br>${d} m • reward ${country.currency} ${mission.reward}`;
}
function completeMission(){
  money+=mission.reward;save.money=money;persist();chime();
  toast(`✅ +${country.currency} ${mission.reward.toLocaleString()}`);
  mission=null;if(marker){scene.remove(marker);marker=null;}
  updateMissionText();
}
let toastTimer=null;
function toast(t){$('toast').textContent=t;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').textContent='',2600);}
function playerPos(){return driving?driving.mesh.position:playerMesh.position;}
function addWanted(n,why){const before=wanted;wanted=clamp(wanted+n,0,5);
  if(wanted>before)toast('⭐ Wanted! '+why);}

// ---------- input ----------
const keys={};let playing=false,paused=false;
let camYaw=Math.PI,camPitch=.32,camDist=13,dragging=false,lastMX=0,lastMY=0;
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(!playing)return;
  if(e.code==='KeyF')toggleCar();
  if(e.code==='KeyH'&&driving)horn();
  if(e.code==='KeyM'&&!mission)newMission();
  if(e.code==='KeyN')loadTrack(trackIdx+1,true);
  if(e.code==='KeyR')respawn();
  if(e.code==='Escape'||e.code==='KeyP')togglePause();
  const spawnKeys=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6'];
  const si=spawnKeys.indexOf(e.code);
  if(si>=0)spawnCar(si);
  if(e.code==='Space')e.preventDefault();
});
addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastMX=e.clientX;lastMY=e.clientY;});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointermove',e=>{if(!dragging)return;
  camYaw-=(e.clientX-lastMX)*.006;camPitch=clamp(camPitch+(e.clientY-lastMY)*.004,.05,1.1);
  lastMX=e.clientX;lastMY=e.clientY;});
addEventListener('wheel',e=>camDist=clamp(camDist+e.deltaY*.02,7,26));

function nearestCar(maxD=5){
  let best=null,bd=maxD*maxD;
  cars.forEach(c=>{if(c.police&&wanted>0)return;const d=dist2(playerMesh.position,c.mesh.position);
    if(d<bd){bd=d;best=c;}});
  return best;
}
function toggleCar(){
  if(driving){
    const c=driving;driving=null;
    playerMesh.visible=true;
    playerMesh.position.set(c.mesh.position.x+Math.cos(c.angle)*2.4,0,
      c.mesh.position.z-Math.sin(c.angle)*2.4);
    c.speed=0;save.car=c.type.name;persist();click();return;
  }
  const c=nearestCar();
  if(!c)return;
  if(c.ai){c.ai=null;addWanted(1,'You took a car!');}
  driving=c;playerMesh.visible=false;audio();click();
  toast('🚗 '+c.type.name+' • '+country.name+' plates');
}
function spawnCar(typeIdx){
  if(driving)return;
  const c=makeCar(typeIdx);
  const p=playerMesh.position;
  c.mesh.position.set(p.x+Math.sin(camYaw)*7,0,p.z+Math.cos(camYaw)*7);
  c.angle=camYaw+Math.PI;c.mesh.rotation.y=c.angle;
  cars.push(c);save.car=c.type.name;persist();
  toast('🚙 '+c.type.name+' delivered');
}
function respawn(){
  health=100;wanted=0;
  if(driving){driving.speed=0;driving.mesh.position.set(ROAD,0,20);driving.angle=Math.PI;driving.mesh.rotation.y=Math.PI;}
  else playerMesh.position.set(6,0,14);
  toast('📍 Respawned in '+country.capital);
}
function togglePause(){
  paused=!paused;
  $('pause').classList.toggle('hidden',!paused);
  $('pauseInfo').innerHTML=`<b>${country.flag} ${country.name}</b> — ${country.capital}<br>`+
    `Money: ${country.currency} ${money.toLocaleString()}<br>Car: ${save.car}<br>`+
    `W A S D move/drive • F car • M mission • H horn • N next song`;
}
$('resume').onclick=togglePause;
$('changeCountry').onclick=()=>{paused=false;$('pause').classList.add('hidden');
  playing=false;$('hud').style.display='none';$('menu').classList.remove('hidden');renderCountries();};
$('resetSave').onclick=()=>{money=500;health=100;wanted=0;save.money=500;persist();toast('Save reset');togglePause();};

$('play').onclick=()=>{
  audio();click();themeCity();
  $('menu').classList.add('hidden');$('hud').style.display='block';
  playing=true;paused=false;
  const q=$('quality').value;
  renderer.shadowMap.enabled=q==='high';sun.castShadow=q==='high';
  scene.fog.far=q==='high'?420:260;
  toast(`${country.flag} Welcome to ${country.capital}!`);
  updateMissionText();
  if((window.SOUNDTRACK||[]).length&&player.paused)loadTrack(trackIdx,true);
};

// ---------- physics helpers ----------
function collide(pos,radius){
  let hit=false;
  colliders.forEach(c=>{
    const dx=pos.x-c.x,dz=pos.z-c.z,d2=dx*dx+dz*dz,rr=c.r+radius;
    if(d2<rr*rr&&d2>0.0001){const d=Math.sqrt(d2);pos.x=c.x+dx/d*rr;pos.z=c.z+dz/d*rr;hit=true;}
  });
  pos.x=clamp(pos.x,-CITY,CITY);pos.z=clamp(pos.z,-CITY,CITY);
  return hit;
}
let crashCooldown=0,speedWarn=0;
function updateDriving(dt){
  const c=driving,t=c.type;
  const fwd=(keys.KeyW||keys.ArrowUp)?1:0, back=(keys.KeyS||keys.ArrowDown)?1:0;
  if(fwd)c.speed+=t.accel*dt*(1-Math.max(0,c.speed)/t.top);
  if(back)c.speed-= (c.speed>1?26:t.accel*.55)*dt;
  if(keys.Space)c.speed-=c.speed*2.6*dt; // handbrake
  c.speed-=c.speed*.55*dt; // drag
  c.speed=clamp(c.speed,-13,t.top);
  const steer=((keys.KeyA||keys.ArrowLeft)?1:0)-((keys.KeyD||keys.ArrowRight)?1:0);
  if(Math.abs(c.speed)>.4)c.angle+=steer*dt*1.55*Math.sign(c.speed)*clamp(Math.abs(c.speed)/9,0,1);
  c.mesh.position.x-=Math.sin(c.angle)*c.speed*dt;
  c.mesh.position.z-=Math.cos(c.angle)*c.speed*dt;
  c.mesh.rotation.y=c.angle;
  c.mesh.rotation.z=steer*clamp(Math.abs(c.speed)/t.top,0,1)*.045;
  c.wheels.forEach(w=>w.rotation.x+=c.speed*dt/.42);
  if(collide(c.mesh.position,1.7)&&Math.abs(c.speed)>7){
    if(crashCooldown<=0){thud();health=clamp(health-Math.abs(c.speed)*.35,5,100);
      addWanted(1,'Crash reported!');crashCooldown=2.5;toast('💥 Crash!');}
    c.speed*=-.25;
  }
  // hit traffic / peds (non-graphic: they jump aside, wanted rises)
  cars.forEach(o=>{if(o!==c&&dist2(c.mesh.position,o.mesh.position)<11){
    if(Math.abs(c.speed)>6&&crashCooldown<=0){thud();addWanted(1,'You hit a car!');crashCooldown=2.5;}
    c.speed*=.55;}});
  peds.forEach(p=>{if(dist2(c.mesh.position,p.mesh.position)<7){
    p.mesh.position.x+=rand(-4,4);p.mesh.position.z+=rand(-4,4);
    if(Math.abs(c.speed)>5&&crashCooldown<=0){addWanted(1,'Dangerous driving!');crashCooldown=2.5;}}});
  const kmh=Math.abs(Math.round(c.speed*3.6));
  if(kmh>110&&speedWarn<=0){addWanted(1,'Speeding!');speedWarn=12;}
  if(engineOsc){engineOsc.frequency.value=55+Math.abs(c.speed)*4.2;
    engineGain.gain.value=.028+Math.abs(c.speed)/t.top*.05;}
}
function updateOnFoot(dt){
  const run=(keys.ShiftLeft||keys.ShiftRight)?1.75:1;
  let mx=((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0);
  let mz=((keys.KeyS||keys.ArrowDown)?1:0)-((keys.KeyW||keys.ArrowUp)?1:0);
  const moving=mx||mz;
  if(moving){
    const len=Math.hypot(mx,mz);mx/=len;mz/=len;
    const sin=Math.sin(camYaw),cos=Math.cos(camYaw);
    const wx=mx*cos-mz*sin, wz=-mx*sin-mz*cos;
    const sp=7.2*run;
    playerMesh.position.x+=wx*sp*dt;playerMesh.position.z+=wz*sp*dt;
    playerAngle=Math.atan2(-wx,-wz);
    walkPhase+=dt*sp*1.5;
    playerMesh.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(walkPhase+(i%2?Math.PI:0))*.65);
  }else playerMesh.userData.legs.forEach(l=>l.rotation.x*=.8);
  if(keys.Space&&onGround){vy=7.5;onGround=false;}
  vy-=22*dt;playerMesh.position.y+=vy*dt;
  if(playerMesh.position.y<=0){playerMesh.position.y=0;vy=0;onGround=true;}
  playerMesh.rotation.y=playerAngle;
  collide(playerMesh.position,.8);
  if(engineGain)engineGain.gain.value=0;
}
function updateTraffic(dt){
  cars.forEach(c=>{
    if(!c.ai||c===driving)return;
    const a=c.ai,step=a.speed*dt*a.dir;
    if(a.vertical)c.mesh.position.z+=step;else c.mesh.position.x+=step;
    // turn at intersections sometimes
    const along=a.vertical?c.mesh.position.z:c.mesh.position.x;
    const nearRoad=Math.round(along/BLOCK)*BLOCK;
    if(Math.abs(along-nearRoad)<.6&&Math.random()<.012){
      const newRoad=nearRoad;
      a.vertical=!a.vertical;a.dir=pick([-1,1]);
      if(a.vertical){c.mesh.position.x=a.road+laneOffset()*a.dir;c.mesh.position.z=newRoad;}
      else{c.mesh.position.z=a.road-laneOffset()*a.dir;c.mesh.position.x=newRoad;}
      a.road=newRoad;
      c.angle=a.vertical?(a.dir>0?Math.PI:0):(a.dir>0?-Math.PI/2:Math.PI/2);
      c.mesh.rotation.y=c.angle;
    }
    if(Math.abs(c.mesh.position.x)>CITY*.95||Math.abs(c.mesh.position.z)>CITY*.95){
      a.dir*=-1;
      c.angle=a.vertical?(a.dir>0?Math.PI:0):(a.dir>0?-Math.PI/2:Math.PI/2);
      c.mesh.rotation.y=c.angle;
      if(a.vertical)c.mesh.position.x=a.road+laneOffset()*a.dir;
      else c.mesh.position.z=a.road-laneOffset()*a.dir;
    }
    c.wheels.forEach(w=>w.rotation.x+=a.speed*dt/.42);
  });
  peds.forEach(p=>{
    p.phase+=dt*7;
    p.mesh.position.y=Math.abs(Math.sin(p.phase))*.09;
    if(p.vertical)p.mesh.position.z+=p.dir*p.speed*dt;else p.mesh.position.x+=p.dir*p.speed*dt;
    p.mesh.rotation.y=p.vertical?(p.dir>0?Math.PI:0):(p.dir>0?-Math.PI/2:Math.PI/2);
    if(Math.abs(p.mesh.position.x)>CITY*.9||Math.abs(p.mesh.position.z)>CITY*.9)p.dir*=-1;
  });
}
let bustTimer=0;
function updatePolice(dt,t){
  const active=wanted>0;
  policeCars.forEach((p,i)=>{
    p.mesh.visible=active&&i<wanted;
    if(!p.mesh.visible)return;
    const target=playerPos();
    const dx=target.x-p.mesh.position.x,dz=target.z-p.mesh.position.z;
    const d=Math.hypot(dx,dz);
    const desired=Math.atan2(-dx,-dz);
    let diff=desired-p.angle;
    while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
    p.angle+=clamp(diff,-1.7*dt,1.7*dt);
    const sp=d>9?clamp(d*.55,10,34):0;
    p.mesh.position.x-=Math.sin(p.angle)*sp*dt;
    p.mesh.position.z-=Math.cos(p.angle)*sp*dt;
    p.mesh.rotation.y=p.angle;
    collide(p.mesh.position,1.7);
    if(p.mesh.userData.lightBar){
      const on=Math.sin(t*14+i)>0;
      p.mesh.userData.lightBar.children[0].material.color.setHex(on?0xff2222:0x660000);
      p.mesh.userData.lightBar.children[1].material.color.setHex(on?0x2244ff:0x000066);
    }
    if(d<7&&(!driving||Math.abs(driving.speed)<3)){
      bustTimer+=dt;
      if(bustTimer>2.2){
        const fine=Math.min(money,150*wanted);
        money-=fine;save.money=money;persist();
        toast(`🚔 Busted! Fine ${country.currency} ${fine.toLocaleString()}`);
        wanted=0;bustTimer=0;health=100;respawn();
      }
    }
  });
  if(!active)bustTimer=0;
}
function updateMission(dt){
  if(!mission)return;
  if(mission.kind==='race'){
    mission.time-=dt;
    if(mission.time<=0){toast('⏱ Race failed');mission=null;
      if(marker){scene.remove(marker);marker=null;}updateMissionText();return;}
  }
  const target=mission.stage===0?mission.from:mission.to;
  if(dist2(playerPos(),target)<30){
    if(mission.stage===0){
      mission.stage=1;marker.position.copy(mission.to);chime();
      toast(mission.kind==='taxi'?'🧍 Passenger in!':'📦 Parcel collected!');
    }else if(mission.kind==='race'&&mission.checkpoints>1){
      mission.checkpoints--;mission.to=roadPoint();marker.position.copy(mission.to);
      mission.time+=25;chime();toast('🏁 Checkpoint! +25s');
    }else{completeMission();return;}
  }
  if(marker)marker.rotation.y+=dt*1.4;
  updateMissionText();
}

// ---------- HUD / minimap ----------
const mm=$('minimap').getContext('2d');
let clockMin=9*60;
function drawHUD(dt){
  clockMin=(clockMin+dt*2)%(24*60);
  const hh=String(Math.floor(clockMin/60)).padStart(2,'0'),mi=String(Math.floor(clockMin%60)).padStart(2,'0');
  $('clock').textContent=`${hh}:${mi} • ${country.capital}`;
  $('stars').textContent='★'.repeat(wanted)+'☆'.repeat(5-wanted);
  $('money').textContent=`${country.currency} ${money.toLocaleString()}`;
  $('health').style.width=health+'%';
  $('speed').innerHTML=driving?`${Math.abs(Math.round(driving.speed*3.6))} km/h<small>${driving.type.name} • F exit • H horn</small>`
    :`<small>${country.flag} ${country.name} • F enter car</small>`;
  const near=!driving&&nearestCar();
  $('prompt').classList.toggle('hidden',!near);
  if(near)$('prompt').textContent=`Press F to drive the ${near.type.name}`;
  // minimap
  const p=playerPos(),S=190,scale=S/(BLOCK*4.4);
  mm.fillStyle='#24351f';mm.fillRect(0,0,S,S);
  mm.strokeStyle='#4a4a52';mm.lineWidth=7;
  for(let i=-4;i<=4;i++){
    const o=S/2+(i*BLOCK-p.x)*scale,o2=S/2+(i*BLOCK-p.z)*scale;
    mm.beginPath();mm.moveTo(o,0);mm.lineTo(o,S);mm.stroke();
    mm.beginPath();mm.moveTo(0,o2);mm.lineTo(S,o2);mm.stroke();
  }
  const blip=(pos,color,r)=>{const x=S/2+(pos.x-p.x)*scale,y=S/2+(pos.z-p.z)*scale;
    if(x<0||x>S||y<0||y>S)return;mm.fillStyle=color;mm.beginPath();mm.arc(x,y,r,0,7);mm.fill();};
  cars.forEach(c=>{if(c!==driving&&c.mesh.visible)blip(c.mesh.position,c.police?'#3b82f6':'#d7dee8',c.police?4.5:3);});
  if(mission)blip(mission.stage===0?mission.from:mission.to,'#ffd23f',6);
  blip({x:0,z:0},'#ff8c42',5);
  mm.fillStyle='#fff';mm.beginPath();mm.arc(S/2,S/2,6,0,7);mm.fill();
  mm.strokeStyle='#f5b301';mm.lineWidth=3;mm.beginPath();mm.arc(S/2,S/2,6,0,7);mm.stroke();
}

// ---------- main loop ----------
let last=performance.now(),wantedDecay=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=clamp((now-last)/1000,0,.05);last=now;
  const t=now/1000;
  if(playing&&!paused){
    crashCooldown-=dt;speedWarn-=dt;
    if(driving)updateDriving(dt);else updateOnFoot(dt);
    updateTraffic(dt);updatePolice(dt,t);updateMission(dt);
    if(wanted>0){wantedDecay+=dt;
      const nearestPolice=Math.min(...policeCars.filter(p=>p.mesh.visible)
        .map(p=>Math.sqrt(dist2(p.mesh.position,playerPos()))),999);
      if(wantedDecay>18&&nearestPolice>85){wanted--;wantedDecay=0;toast('⭐ Police lost you');}
    }else wantedDecay=0;
    health=clamp(health+dt*.7,0,100);
    drawHUD(dt);
  }
  // camera follow
  const target=playerPos().clone();target.y=driving?2.2:2.4;
  if(driving&&!dragging){
    let diff=(driving.angle+Math.PI)-camYaw;
    while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
    camYaw+=diff*clamp(dt*2.2,0,1);
  }
  const cx=target.x+Math.sin(camYaw)*Math.cos(camPitch)*camDist;
  const cz=target.z+Math.cos(camYaw)*Math.cos(camPitch)*camDist;
  const cy=target.y+Math.sin(camPitch)*camDist;
  camera.position.lerp(new THREE.Vector3(cx,Math.max(cy,2),cz),playing?.14:1);
  if(!playing){const a=t*.12;camera.position.set(Math.sin(a)*85,38,Math.cos(a)*85);}
  camera.lookAt(target);
  sun.position.set(target.x+120,180,target.z+60);
  sun.target.position.copy(target);sun.target.updateMatrixWorld();
  renderer.render(scene,camera);
}
themeCity();
requestAnimationFrame(loop);
