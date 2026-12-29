'use strict';
/* WHITE INC AFRICA v2 — golden-hour wet-street open-world African city game.
   Owner: Tylor White. Three.js r128. All gameplay from v1 kept: 54 countries,
   cars, traffic, pedestrians, missions, police, save, synthesised audio + soundtrack. */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const dist2=(a,b)=>{const dx=a.x-b.x,dz=a.z-b.z;return dx*dx+dz*dz;};
const wrapAngle=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};

// ---------- save ----------
let save={money:500,country:'Kenya',car:'Sports'};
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

// ---------- three setup: golden hour, wet city ----------
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xd9a06b,70,520); // warm sunset haze
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,1600);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.18;
$('game').appendChild(renderer.domElement);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

// low warm sun ahead-left of the spawn avenue -> long shadows toward camera
const SUN_DIR=new THREE.Vector3(-0.42,0.30,-1).normalize();
scene.add(new THREE.HemisphereLight(0xffd9b0,0x2e3a44,.62));
const sun=new THREE.DirectionalLight(0xffb36b,1.85);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-175;sun.shadow.camera.right=175;
sun.shadow.camera.top=175;sun.shadow.camera.bottom=-175;
sun.shadow.camera.near=10;sun.shadow.camera.far=700;
sun.shadow.bias=-0.0004;sun.shadow.normalBias=.03;
scene.add(sun);scene.add(sun.target);
const bounce=new THREE.DirectionalLight(0x8fb4d8,.28); // cool sky bounce from behind
bounce.position.set(80,120,220);scene.add(bounce);

function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}

// gradient sunset sky dome with sun glow
const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,18),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{sunDir:{value:SUN_DIR}},
  vertexShader:'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:[
    'varying vec3 vDir;uniform vec3 sunDir;',
    'void main(){float h=clamp(vDir.y,-0.12,1.0);',
    'vec3 horizon=vec3(1.0,0.62,0.34);vec3 mid=vec3(0.92,0.55,0.42);vec3 top=vec3(0.20,0.28,0.48);',
    'vec3 col=mix(horizon,mid,smoothstep(0.0,0.22,h));col=mix(col,top,smoothstep(0.18,0.65,h));',
    'float s=max(dot(normalize(vDir),sunDir),0.0);',
    'col+=vec3(1.0,0.55,0.22)*pow(s,18.0)*0.55+vec3(1.0,0.78,0.45)*pow(s,220.0)*1.6;',
    'col=mix(vec3(0.16,0.13,0.12),col,smoothstep(-0.12,0.005,vDir.y));',
    'gl_FragColor=vec4(col,1.0);}'
  ].join('')
}));
scene.add(sky);

// environment reflections from a painted sunset equirect (PMREM)
try{
  const envTex=canvasTex(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#33456e');grad.addColorStop(.42,'#c97a52');
    grad.addColorStop(.52,'#ffb36b');grad.addColorStop(.56,'#4a3a34');grad.addColorStop(1,'#14161c');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    const sunG=g.createRadialGradient(w*.38,h*.5,4,w*.38,h*.5,150);
    sunG.addColorStop(0,'rgba(255,240,210,1)');sunG.addColorStop(.25,'rgba(255,180,100,.85)');sunG.addColorStop(1,'rgba(255,150,70,0)');
    g.fillStyle=sunG;g.fillRect(0,0,w,h);
    g.fillStyle='rgba(20,18,26,.9)'; // skyline silhouette band
    for(let x=0;x<w;){const bw=rand(24,70),bh=rand(26,86);g.fillRect(x,h*.56-bh,bw,bh);x+=bw+rand(2,14);}
    g.fillStyle='rgba(255,205,130,.8)';
    for(let i=0;i<260;i++)g.fillRect(rand(0,w),rand(h*.44,h*.55),2,2);
  });
  envTex.mapping=THREE.EquirectangularReflectionMapping;
  const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromEquirectangular(envTex).texture;
}catch(e){/* env reflections are a bonus; materials still shade without them */}

// soft radial glow sprite texture (lights, lamps, signs)
const glowTex=canvasTex(128,128,(g,w,h)=>{
  const r=g.createRadialGradient(64,64,2,64,64,62);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=r;g.fillRect(0,0,w,h);});
function glowSprite(color,sx,sy,opacity){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,
    opacity:opacity===undefined?.8:opacity,blending:THREE.AdditiveBlending,depthWrite:false}));
  s.scale.set(sx,sy||sx,1);return s;}
// vertical gradient streak texture for wet-road light reflections
const streakTex=canvasTex(64,128,(g,w,h)=>{
  const r=g.createLinearGradient(0,0,0,h);
  r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=r;g.fillRect(0,0,w,h);
  const side=g.createLinearGradient(0,0,w,0);
  side.addColorStop(0,'rgba(0,0,0,1)');side.addColorStop(.5,'rgba(0,0,0,0)');side.addColorStop(1,'rgba(0,0,0,1)');
  g.globalCompositeOperation='destination-out';g.fillStyle=side;g.fillRect(0,0,w,h);});
function streak(color,w,l,opacity){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshBasicMaterial({map:streakTex,
    color,transparent:true,opacity:opacity===undefined?.4:opacity,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.y=.06;return m;}

// ---------- procedural facade / surface textures ----------
function facadeTex(kind){
  return canvasTex(256,512,(g,w,h)=>{
    if(kind==='brick'){g.fillStyle='#6e4030';g.fillRect(0,0,w,h);
      g.strokeStyle='rgba(40,20,14,.55)';g.lineWidth=1;
      for(let y=0;y<h;y+=9){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();
        for(let x=((y/9)%2)*14;x<w;x+=28){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+9);g.stroke();}}
      g.fillStyle='rgba(255,190,140,.10)';g.fillRect(0,0,w,h*.4);}
    else if(kind==='glass'){const gr=g.createLinearGradient(0,0,w,h);
      gr.addColorStop(0,'#5d7d99');gr.addColorStop(.5,'#2c4258');gr.addColorStop(1,'#7d99b4');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
      g.fillStyle='rgba(255,176,102,.35)';g.beginPath();
      g.moveTo(w*.55,0);g.lineTo(w,0);g.lineTo(w*.45,h);g.lineTo(0,h);g.closePath();g.fill();}
    else if(kind==='dark'){g.fillStyle='#33373f';g.fillRect(0,0,w,h);
      g.strokeStyle='rgba(0,0,0,.5)';for(let y=0;y<h;y+=42){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}}
    else{g.fillStyle=kind==='sand'?'#b39b78':'#8f9299';g.fillRect(0,0,w,h);
      g.strokeStyle='rgba(60,55,45,.45)';
      for(let y=0;y<h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
      for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
      g.fillStyle='rgba(255,190,130,.12)';g.fillRect(0,0,w,h*.35);}
    // windows: dark glass, some warm-lit
    const cols=kind==='glass'?6:5,rows=13,cw=w/cols,ch=h/rows;
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const x=c*cw+cw*.18,y=r*ch+ch*.16,ww=cw*.64,hh=ch*.66;
      const lit=Math.random()<(kind==='glass'?.3:.42);
      g.fillStyle=lit?pick(['#ffd98f','#ffbe6e','#fff0c0']):(kind==='glass'?'rgba(18,30,44,.55)':'#1d2a38');
      g.fillRect(x,y,ww,hh);
      g.fillStyle='rgba(255,255,255,.20)';g.fillRect(x,y,ww,3);
      g.strokeStyle='rgba(10,10,14,.7)';g.strokeRect(x,y,ww,hh);
      g.beginPath();g.moveTo(x+ww/2,y);g.lineTo(x+ww/2,y+hh);g.stroke();
    }
  });
}
const shopTex=canvasTex(512,128,(g,w,h)=>{
  g.fillStyle='#14181f';g.fillRect(0,0,w,h);
  g.fillStyle=pick(['#7a1f2b','#14406e','#0e5a43','#6e4a10']);g.fillRect(0,0,w,30); // sign band
  g.fillStyle='rgba(255,220,160,.95)';g.font='bold 20px Arial';g.textAlign='center';
  g.fillText('• SHOP • CAFÉ • MARKET •',w/2,22);
  for(let x=10;x<w-60;x+=86){ // glazed shopfronts
    const gr=g.createLinearGradient(x,34,x,118);
    gr.addColorStop(0,'#ffd9a0');gr.addColorStop(.6,'#8a5c34');gr.addColorStop(1,'#2c2018');
    g.fillStyle=Math.random()<.75?gr:'#22303e';g.fillRect(x,38,72,78);
    g.strokeStyle='#05070a';g.lineWidth=4;g.strokeRect(x,38,72,78);
    g.beginPath();g.moveTo(x+36,38);g.lineTo(x+36,116);g.stroke();
    g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+4,42,16,70);
  }
});
const asphaltTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#23262b';g.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){g.fillStyle=`rgba(${140+rand(-60,80)|0},${145+rand(-60,80)|0},${155+rand(-50,80)|0},${rand(.04,.2)})`;
    g.fillRect(rand(0,w),rand(0,h),1.6,1.6);}
  for(let i=0;i<26;i++){g.fillStyle=`rgba(8,10,14,${rand(.12,.3)})`; // damp blotches
    g.beginPath();g.ellipse(rand(0,w),rand(0,h),rand(14,52),rand(8,26),rand(0,3),0,7);g.fill();}
  g.strokeStyle='rgba(0,0,0,.4)';
  for(let i=0;i<7;i++){g.beginPath();let x=rand(0,w),y=rand(0,h);g.moveTo(x,y);
    for(let k=0;k<5;k++){x+=rand(-34,34);y+=rand(-34,34);g.lineTo(x,y);}g.stroke();}
});
asphaltTex.wrapS=asphaltTex.wrapT=THREE.RepeatWrapping;asphaltTex.anisotropy=8;
const concreteTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#6d6a63';g.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${90+rand(-30,70)|0},${88+rand(-30,66)|0},${80+rand(-26,58)|0},${rand(.06,.22)})`;
    g.fillRect(rand(0,w),rand(0,h),2,2);}
  for(let i=0;i<14;i++){g.fillStyle=`rgba(28,30,34,${rand(.1,.26)})`;
    g.beginPath();g.ellipse(rand(0,w),rand(0,h),rand(16,58),rand(10,30),rand(0,3),0,7);g.fill();}
  g.strokeStyle='rgba(30,30,32,.65)';g.lineWidth=3;
  g.strokeRect(1,1,w-2,h-2);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke();
});
concreteTex.wrapS=concreteTex.wrapT=THREE.RepeatWrapping;concreteTex.anisotropy=8;
const barrierTex=canvasTex(128,64,(g,w,h)=>{
  g.fillStyle='#e8e4dc';g.fillRect(0,0,w,h);g.fillStyle='#e8541e';
  for(let x=-h;x<w;x+=42){g.beginPath();g.moveTo(x,h);g.lineTo(x+21,0);g.lineTo(x+42,0);g.lineTo(x+21,h);g.fill();}
});
barrierTex.wrapS=THREE.RepeatWrapping;

// ---------- city ----------
const CITY=360, BLOCK=45, ROAD=14; // roads centred every BLOCK units
const colliders=[]; // {x,z,r}
const signGroup=new THREE.Group();scene.add(signGroup);
const puddleGroup=new THREE.Group();scene.add(puddleGroup);
const streakGroup=new THREE.Group();scene.add(streakGroup);
const trafficLights=[];
const dummy=new THREE.Object3D();

function buildCity(){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(CITY*2.6,CITY*2.6),
    new THREE.MeshStandardMaterial({color:0x3c4038,roughness:.95,metalness:0}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.05;ground.receiveShadow=true;scene.add(ground);

  // wet asphalt roads: dark, low roughness, env reflections
  const roadTexV=asphaltTex.clone();roadTexV.needsUpdate=true;roadTexV.repeat.set(1.6,64);
  const roadTexH=asphaltTex.clone();roadTexH.needsUpdate=true;roadTexH.repeat.set(64,1.6);
  const roadMatV=new THREE.MeshStandardMaterial({map:roadTexV,color:0x9aa2ae,roughness:.16,metalness:.35,envMapIntensity:1.5});
  const roadMatH=new THREE.MeshStandardMaterial({map:roadTexH,color:0x9aa2ae,roughness:.16,metalness:.35,envMapIntensity:1.5});
  for(let i=-4;i<=4;i++){
    const p=i*BLOCK;
    const rv=new THREE.Mesh(new THREE.PlaneGeometry(ROAD,CITY*2),roadMatV);
    rv.rotation.x=-Math.PI/2;rv.position.set(p,.02,0);rv.receiveShadow=true;scene.add(rv);
    const rh=new THREE.Mesh(new THREE.PlaneGeometry(CITY*2,ROAD),roadMatH);
    rh.rotation.x=-Math.PI/2;rh.position.set(0,.025,p);rh.receiveShadow=true;scene.add(rh);
  }

  // lane markings: dashed centre lines + solid edge lines (instanced)
  const dashMats=[];
  for(let i=-4;i<=4;i++){const p=i*BLOCK;
    for(let s=-CITY+6;s<CITY-4;s+=10){
      if(Math.abs(((s%BLOCK)+BLOCK)%BLOCK)<9||Math.abs(((s%BLOCK)+BLOCK)%BLOCK-BLOCK)<9)continue; // gap at junctions
      dashMats.push([p,s,0]);dashMats.push([s,p,1]);
    }}
  const dashes=new THREE.InstancedMesh(new THREE.PlaneGeometry(.32,3.2),
    new THREE.MeshBasicMaterial({color:0xf4f1e6,transparent:true,opacity:.92}),dashMats.length);
  dashMats.forEach(([x,z,horiz],i)=>{dummy.position.set(x,.055,z);
    dummy.rotation.set(-Math.PI/2,0,horiz?Math.PI/2:0);dummy.scale.set(1,1,1);
    dummy.updateMatrix();dashes.setMatrixAt(i,dummy.matrix);});
  dashes.instanceMatrix.needsUpdate=true;scene.add(dashes);
  const edgeMat=new THREE.MeshBasicMaterial({color:0xe8e2d2,transparent:true,opacity:.75});
  for(let i=-4;i<=4;i++){const p=i*BLOCK;
    [-1,1].forEach(s=>{
      const e1=new THREE.Mesh(new THREE.PlaneGeometry(.24,CITY*2),edgeMat);
      e1.rotation.x=-Math.PI/2;e1.position.set(p+s*(ROAD/2-.5),.05,0);scene.add(e1);
      const e2=new THREE.Mesh(new THREE.PlaneGeometry(CITY*2,.24),edgeMat);
      e2.rotation.x=-Math.PI/2;e2.position.set(0,.05,p+s*(ROAD/2-.5));scene.add(e2);});
  }

  // zebra crosswalks at intersections (instanced stripes)
  const zebraMats=[];
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    const cx=i*BLOCK,cz=j*BLOCK;
    [-1,1].forEach(side=>{
      for(let k=-2;k<=2;k++){
        zebraMats.push([cx+k*2.5,cz+side*(ROAD/2+2.6),0]);   // across vertical road
        zebraMats.push([cx+side*(ROAD/2+2.6),cz+k*2.5,1]);   // across horizontal road
      }});
  }
  const zebras=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5,3.4),
    new THREE.MeshBasicMaterial({color:0xf7f4ea,transparent:true,opacity:.95}),zebraMats.length);
  zebraMats.forEach(([x,z,horiz],i)=>{dummy.position.set(x,.06,z);
    dummy.rotation.set(-Math.PI/2,0,horiz?Math.PI/2:0);dummy.scale.set(1,1,1);
    dummy.updateMatrix();zebras.setMatrixAt(i,dummy.matrix);});
  zebras.instanceMatrix.needsUpdate=true;scene.add(zebras);

  // puddles: mirror-shiny patches on the roads (instanced)
  const puddleCount=340;
  const puddles=new THREE.InstancedMesh(new THREE.CircleGeometry(1,18),
    new THREE.MeshStandardMaterial({color:0x39434f,roughness:.04,metalness:.9,envMapIntensity:2.2,
      transparent:true,opacity:.88}),puddleCount);
  for(let i=0;i<puddleCount;i++){
    const vertical=Math.random()<.5,road=pick([-4,-3,-2,-1,0,1,2,3,4])*BLOCK;
    const along=rand(-CITY*.96,CITY*.96),off=rand(-ROAD/2+1.4,ROAD/2-1.4);
    dummy.position.set(vertical?road+off:along,.045,vertical?along:road+off);
    dummy.rotation.set(-Math.PI/2,0,rand(0,Math.PI));
    dummy.scale.set(rand(.9,3.4),rand(.6,1.9),1);dummy.updateMatrix();
    puddles.setMatrixAt(i,dummy.matrix);
  }
  puddles.instanceMatrix.needsUpdate=true;puddles.receiveShadow=true;puddleGroup.add(puddles);

  // raised sidewalks / curbs per block
  const walkTex=concreteTex.clone();walkTex.needsUpdate=true;walkTex.repeat.set(9,9);
  const walkMat=new THREE.MeshStandardMaterial({map:walkTex,color:0xb8b2a6,roughness:.42,metalness:.12,envMapIntensity:.8});
  const curbMat=new THREE.MeshStandardMaterial({color:0x55534e,roughness:.6});
  const slabGeo=new THREE.BoxGeometry(BLOCK-ROAD+1.6,.3,BLOCK-ROAD+1.6);
  for(let bx=-4;bx<4;bx++)for(let bz=-4;bz<4;bz++){
    const slab=new THREE.Mesh(slabGeo,[curbMat,curbMat,walkMat,curbMat,curbMat,curbMat]);
    slab.position.set(bx*BLOCK+BLOCK/2,.15,bz*BLOCK+BLOCK/2);
    slab.receiveShadow=true;slab.castShadow=false;scene.add(slab);
  }

  // buildings: brick / glass / concrete / sand / dark facades, shopfronts, awnings
  const facadeMats={1:[],2:[],3:[]};
  ['brick','glass','concrete','sand','dark','brick','glass'].forEach(kind=>{
    const baseTex=facadeTex(kind);
    [1,2,3].forEach(rep=>{
      const tex=baseTex.clone();tex.needsUpdate=true;
      tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1,rep);
      [0xffffff,0xe8dcc8].forEach(tint=>facadeMats[rep].push(
        new THREE.MeshStandardMaterial({map:tex,color:tint,roughness:kind==='glass'?.22:.78,
          metalness:kind==='glass'?.55:.05,envMapIntensity:kind==='glass'?1.5:.45})));
    });
  });
  const roofMat=new THREE.MeshStandardMaterial({color:0x2c2c30,roughness:.9});
  const shopMat=new THREE.MeshStandardMaterial({map:shopTex,roughness:.3,metalness:.25,envMapIntensity:1.1,
    emissive:0xffc98a,emissiveMap:shopTex,emissiveIntensity:.38});
  const awningMats=[0xa62b2b,0x1e6e5a,0x2456a6,0xc77b1e,0x6e2b5a].map(c=>
    new THREE.MeshStandardMaterial({color:c,roughness:.8,side:THREE.DoubleSide}));
  const signNames=['CAFÉ','HOTEL','SAFARI','MARKET','BANK','PHARMACY','GRILL','BOOKS','MOBILE','FASHION'];
  const shopSignMats=signNames.map((n,i)=>new THREE.MeshBasicMaterial({map:canvasTex(256,64,(g,w,h)=>{
    g.fillStyle=['#101c3a','#3a1016','#0c2e24','#2e1c08'][i%4];g.fillRect(0,0,w,h);
    g.fillStyle=['#ffd23f','#ff8fa3','#7CFC9a','#ffb36b'][i%4];
    g.font='bold 34px Arial';g.textAlign='center';g.fillText(n,w/2,44);})}));
  for(let bx=-4;bx<4;bx++)for(let bz=-4;bz<4;bz++){
    const cx=bx*BLOCK+BLOCK/2,cz=bz*BLOCK+BLOCK/2;
    const central=Math.abs(cx)<BLOCK&&Math.abs(cz)<BLOCK;
    const nearAvenue=Math.abs(cx)<BLOCK;
    const n=central?2:2+Math.floor(Math.random()*3);
    for(let k=0;k<n;k++){
      const w=rand(10,16),d=rand(10,16);
      const h=central?rand(6,11):nearAvenue?rand(26,64):rand(13,48);
      const minX=bx*BLOCK+ROAD/2+2.6+w/2,maxX=(bx+1)*BLOCK-ROAD/2-2.6-w/2;
      const minZ=bz*BLOCK+ROAD/2+2.6+d/2,maxZ=(bz+1)*BLOCK-ROAD/2-2.6-d/2;
      if(minX>maxX||minZ>maxZ)continue;
      const x=clamp(cx+rand(-9,9),minX,maxX),z=clamp(cz+rand(-9,9),minZ,maxZ);
      const fm=pick(facadeMats[h>44?3:h>24?2:1]);
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[fm,fm,roofMat,roofMat,fm,fm]);
      m.position.set(x,h/2+.3,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);
      colliders.push({x,z,r:Math.max(w,d)*.62});
      // parapet + rooftop box
      const par=new THREE.Mesh(new THREE.BoxGeometry(w+.5,.7,d+.5),roofMat);
      par.position.set(x,h+.55,z);scene.add(par);
      if(Math.random()<.6){const rb=new THREE.Mesh(new THREE.BoxGeometry(w*.34,rand(1.4,2.6),d*.34),roofMat);
        rb.position.set(x+rand(-w/4,w/4),h+1.4,z+rand(-d/4,d/4));rb.castShadow=true;scene.add(rb);}
      if(h>9){ // ground-floor shopfront band + awning + sign on the street face
        const shop=new THREE.Mesh(new THREE.BoxGeometry(w+.24,3.6,d+.24),
          [shopMat,shopMat,roofMat,roofMat,shopMat,shopMat]);
        shop.position.set(x,2.1,z);shop.receiveShadow=true;scene.add(shop);
        const awn=new THREE.Mesh(new THREE.BoxGeometry(w+.9,.16,d+.9),pick(awningMats));
        awn.position.set(x,4.05,z);awn.castShadow=true;scene.add(awn);
        if(Math.random()<.75){
          const sgn=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w*.8,9),1.5),pick(shopSignMats));
          sgn.position.set(x,5.1,z+d/2+.16);scene.add(sgn);
          const gl=glowSprite(0xffc98a,7,2.2,.28);gl.position.set(x,5.1,z+d/2+1.1);scene.add(gl);
        }
      }
    }
  }

  // landmark tower terminating the avenue vista
  const towerMat=new THREE.MeshStandardMaterial({color:0xe8dcc4,roughness:.5,metalness:.1,envMapIntensity:.8});
  const tower=new THREE.Mesh(new THREE.CylinderGeometry(3.6,6.8,66,12),towerMat);
  tower.position.set(0,33,0);tower.castShadow=true;tower.receiveShadow=true;scene.add(tower);
  for(let i=0;i<7;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(6.4-i*.42,.22,8,24),
    new THREE.MeshStandardMaterial({color:0xc9a24d,roughness:.35,metalness:.8,envMapIntensity:1.4}));
    ring.rotation.x=Math.PI/2;ring.position.y=8+i*8.4;scene.add(ring);}
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(4.6,3.8,4.5,12),
    new THREE.MeshStandardMaterial({color:0xffd98f,emissive:0xff9d3c,emissiveIntensity:.9,roughness:.4}));
  crown.position.y=68;scene.add(crown);
  const crownGlow=glowSprite(0xffb36b,26,26,.5);crownGlow.position.y=68;scene.add(crownGlow);
  const spire=new THREE.Mesh(new THREE.ConeGeometry(2.6,17,12),
    new THREE.MeshStandardMaterial({color:0xf5b301,roughness:.3,metalness:.75,envMapIntensity:1.6}));
  spire.position.set(0,78,0);spire.castShadow=true;scene.add(spire);
  const plaza=new THREE.Mesh(new THREE.CylinderGeometry(11,11,.42,28),
    new THREE.MeshStandardMaterial({map:concreteTex,color:0xcabfa8,roughness:.4,envMapIntensity:.7}));
  plaza.position.y=.21;plaza.receiveShadow=true;scene.add(plaza);
  colliders.push({x:0,z:0,r:9.5});

  // distant skyline silhouettes for vista depth
  const skylineMat=new THREE.MeshBasicMaterial({color:0x4a3a44,fog:true});
  const skylineLit=new THREE.MeshBasicMaterial({map:facadeTex('dark'),color:0x8a6a72,fog:true});
  for(let i=0;i<72;i++){
    const a=i/72*Math.PI*2+rand(-.03,.03),r=rand(470,600);
    const w=rand(26,58),h=rand(55,175);
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),Math.random()<.5?skylineMat:skylineLit);
    b.position.set(Math.sin(a)*r,h/2-4,Math.cos(a)*r);b.rotation.y=a;scene.add(b);
  }

  // trees + streetlights with glow and wet reflection streaks
  const trunkM=new THREE.MeshStandardMaterial({color:0x4a3220,roughness:.95});
  const leafMats=[0x2e5d2a,0x3a7031,0x27502e,0x4a7d33].map(c=>
    new THREE.MeshStandardMaterial({color:c,roughness:.9}));
  const poleM=new THREE.MeshStandardMaterial({color:0x33383f,roughness:.45,metalness:.7});
  const lampM=new THREE.MeshBasicMaterial({color:0xffe2ae});
  const trunkGeo=new THREE.CylinderGeometry(.2,.34,3.6,7);
  const poleGeo=new THREE.CylinderGeometry(.11,.14,7.4,7);
  let lampCount=0;
  for(let i=-4;i<=4;i++)for(let s=-CITY+18;s<CITY-10;s+=30){
    [-1,1].forEach(side=>{
      const vertical=(i+s)%2===0;
      const x=vertical?i*BLOCK+side*(ROAD/2+1.7):s;
      const z=vertical?s:i*BLOCK+side*(ROAD/2+1.7);
      if(Math.abs(x)<13&&Math.abs(z)<13)return;
      if(lampCount%2===0){ // streetlight
        const pole=new THREE.Mesh(poleGeo,poleM);pole.position.set(x,4,z);pole.castShadow=true;scene.add(pole);
        const arm=new THREE.Mesh(new THREE.BoxGeometry(2.2,.14,.14),poleM);
        const towardRoad=vertical?-side:0;
        arm.position.set(x+towardRoad*1.05,7.65,z+(vertical?0:-side*1.05));
        if(!vertical)arm.rotation.y=Math.PI/2;
        scene.add(arm);
        const lx=x+towardRoad*2.1,lz=z+(vertical?0:-side*2.1);
        const lamp=new THREE.Mesh(new THREE.SphereGeometry(.34,10,8),lampM);
        lamp.position.set(lx,7.55,lz);scene.add(lamp);
        const gl=glowSprite(0xffc98a,4.6,4.6,.55);gl.position.copy(lamp.position);scene.add(gl);
        const st=streak(0xffa95e,1.5,11,.30);st.position.set(lx,.06,lz+4.6);streakGroup.add(st);
      }else{ // tree
        const trunk=new THREE.Mesh(trunkGeo,trunkM);trunk.position.set(x,2.05,z);trunk.castShadow=true;scene.add(trunk);
        const lm=pick(leafMats);
        for(let k=0;k<3;k++){
          const leaf=new THREE.Mesh(new THREE.SphereGeometry(rand(1.7,2.6),9,7),lm);
          leaf.position.set(x+rand(-.9,.9),5.1+k*1.05,z+rand(-.9,.9));
          leaf.scale.y=.85;leaf.castShadow=true;scene.add(leaf);
        }
        colliders.push({x,z,r:.65});
      }
      lampCount++;
    });
  }

  // construction barriers + cones (a roadworks patch by the avenue + scattered)
  const barrierMat=new THREE.MeshStandardMaterial({map:barrierTex,roughness:.6});
  const coneMat=new THREE.MeshStandardMaterial({color:0xe8541e,roughness:.55});
  const coneWhite=new THREE.MeshBasicMaterial({color:0xf4f1e6});
  function barrier(x,z,ry){
    const b=new THREE.Mesh(new THREE.BoxGeometry(3.2,1.05,.28),barrierMat);
    b.position.set(x,.85,z);b.rotation.y=ry;b.castShadow=true;scene.add(b);
    [-1.35,1.35].forEach(off=>{
      const leg=new THREE.Mesh(new THREE.BoxGeometry(.16,.85,.7),poleM);
      leg.position.set(x+Math.cos(ry)*off,.42,z-Math.sin(ry)*off);leg.rotation.y=ry;scene.add(leg);});
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.17,8,8),
      new THREE.MeshBasicMaterial({color:0xffa726}));
    lamp.position.set(x,1.62,z);scene.add(lamp);
    const gl=glowSprite(0xffa726,2.1,2.1,.6);gl.position.copy(lamp.position);scene.add(gl);
    colliders.push({x,z,r:1.5});
  }
  function cone(x,z){
    const c=new THREE.Mesh(new THREE.ConeGeometry(.34,.95,10),coneMat);
    c.position.set(x,.48,z);c.castShadow=true;scene.add(c);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(.21,.26,.22,10),coneWhite);
    band.position.set(x,.52,z);scene.add(band);
    const base=new THREE.Mesh(new THREE.BoxGeometry(.62,.07,.62),coneMat);
    base.position.set(x,.04,z);scene.add(base);
  }
  barrier(5.9,58,0);barrier(5.9,61.6,0);barrier(-5.9,-58,0);
  for(let k=0;k<5;k++)cone(4.7,52+k*3.1);
  for(let k=0;k<4;k++)cone(-4.7,-52-k*3.1);
  [[BLOCK+5.9,BLOCK*2],[ -BLOCK-5.9,-BLOCK],[BLOCK*2,5.9],[-BLOCK*2,-5.9]].forEach(([x,z])=>{
    barrier(x,z,Math.random()<.5?0:Math.PI/2);
    cone(x+2.2,z+1.6);cone(x-2.2,z-1.6);
  });

  buildTrafficLights();
}

// traffic lights at central intersections, cycling red/amber/green
const TL_MATS={
  redOn:new THREE.MeshBasicMaterial({color:0xff2a1e}),redOff:new THREE.MeshBasicMaterial({color:0x3a0f0c}),
  amberOn:new THREE.MeshBasicMaterial({color:0xffb300}),amberOff:new THREE.MeshBasicMaterial({color:0x3a2a08}),
  greenOn:new THREE.MeshBasicMaterial({color:0x2ee66b}),greenOff:new THREE.MeshBasicMaterial({color:0x0c3319}),
};
function buildTrafficLights(){
  const poleM=new THREE.MeshStandardMaterial({color:0x2e333a,roughness:.45,metalness:.7});
  const headM=new THREE.MeshStandardMaterial({color:0x17191d,roughness:.6});
  const lampGeo=new THREE.CircleGeometry(.30,16);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(i===0&&j===0)continue; // landmark plaza
    const cx=i*BLOCK,cz=j*BLOCK;
    // two diagonal corners per intersection, facing avenue traffic both ways
    [[-1,-1,'NS'],[1,1,'NS'],[1,-1,'EW'],[-1,1,'EW']].forEach(([sx,sz,axis],idx)=>{
      if((i+j)%2===0&&idx>1)return; // alternate 2 vs 4 heads to vary density
      const x=cx+sx*(ROAD/2+1.5),z=cz+sz*(ROAD/2+1.5);
      const g=new THREE.Group();g.position.set(x,.3,z);
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.13,.16,5.6,8),poleM);
      pole.position.y=2.8;pole.castShadow=true;g.add(pole);
      const head=new THREE.Mesh(new THREE.BoxGeometry(.95,2.5,.62),headM);
      head.position.y=6.15;head.castShadow=true;g.add(head);
      const lamps={};
      [['red',6.95],['amber',6.15],['green',5.35]].forEach(([name,y])=>{
        const lamp=new THREE.Mesh(lampGeo,TL_MATS[name+'Off']);
        lamp.position.set(0,y,.33);g.add(lamp);lamps[name]=lamp;
        const hood=new THREE.Mesh(new THREE.BoxGeometry(.78,.1,.5),headM);
        hood.position.set(0,y+.36,.42);g.add(hood);
      });
      const gl=glowSprite(0xff2a1e,3.4,3.4,.65);gl.position.set(0,6.15,.8);g.add(gl);
      // face the traffic it controls: NS heads face +/-z, EW heads face +/-x
      g.rotation.y=axis==='NS'?(sz<0?0:Math.PI):(sx<0?Math.PI/2:-Math.PI/2);
      scene.add(g);
      trafficLights.push({lamps,glow:gl,axis,x,z});
      colliders.push({x,z,r:.5});
    });
  }
}
let tlPhase=-1;
function updateTrafficLights(t){
  const cycle=t%16;
  const phase=cycle<6.5?0:cycle<8?1:cycle<14.5?2:3; // NS green, NS amber, EW green, EW amber
  if(phase===tlPhase)return;tlPhase=phase;
  trafficLights.forEach(tl=>{
    const green=(tl.axis==='NS'&&phase===0)||(tl.axis==='EW'&&phase===2);
    const amber=(tl.axis==='NS'&&phase===1)||(tl.axis==='EW'&&phase===3);
    tl.lamps.red.material=(!green&&!amber)?TL_MATS.redOn:TL_MATS.redOff;
    tl.lamps.amber.material=amber?TL_MATS.amberOn:TL_MATS.amberOff;
    tl.lamps.green.material=green?TL_MATS.greenOn:TL_MATS.greenOff;
    tl.glow.material.color.setHex(green?0x2ee66b:amber?0xffb300:0xff2a1e);
    tl.glow.position.y=green?5.35:amber?6.15:6.95;
  });
}
buildCity();

function makeSign(text,sub,x,z,ry,color='#f5b301'){
  const tex=canvasTex(512,160,(g,w,h)=>{g.fillStyle='#101c3a';g.fillRect(0,0,w,h);
    g.strokeStyle=color;g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);
    g.fillStyle=color;g.font='bold 52px Arial';g.textAlign='center';
    g.fillText(text,w/2,72);g.fillStyle='#fff';g.font='30px Arial';g.fillText(sub,w/2,122);});
  const board=new THREE.Mesh(new THREE.BoxGeometry(16,5,.5),
    new THREE.MeshBasicMaterial({map:tex}));
  board.position.set(x,9.5,z);board.rotation.y=ry;signGroup.add(board);
  const gl=glowSprite(0xffc98a,15,4.6,.30);
  gl.position.set(x+Math.sin(ry)*1.6,9.5,z+Math.cos(ry)*1.6);signGroup.add(gl);
  [-6,6].forEach(off=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,9.5),
    new THREE.MeshStandardMaterial({color:0x444a52,roughness:.5,metalness:.6}));
    p.position.set(x+Math.cos(ry)*off,4.75,z-Math.sin(ry)*off);signGroup.add(p);});
}
function themeCity(){
  while(signGroup.children.length)signGroup.remove(signGroup.children[0]);
  makeSign(country.capital.toUpperCase(),`${country.flag} ${country.name} • WHITE INC AFRICA`,-16.5,64,Math.PI/2);
  makeSign(country.landmark.slice(0,26),'Landmark • '+country.capital,16.5,24,-Math.PI/2,'#7CFC00');
  makeSign('WHITE INC AFRICA','Owner: Tylor White',-16.5,24,Math.PI/2,'#ff8c42');
  makeSign(country.currency+' BANK',country.name+' • drive '+(country.drive==='L'?'LEFT':'RIGHT'),16.5,64,-Math.PI/2,'#4fc3f7');
  makeSign(pick(['SAFARI MOTORS','AFRICA MALL','KARIBU HOTEL','SAVANNA AIR']),country.capital,BLOCK+16,-BLOCK,Math.PI/4);
  makeSign(pick(['MATATU STAGE','TAXI RANK','BUS TERMINAL','MARKET']),country.name,-BLOCK-16,BLOCK,-Math.PI/4,'#ff5c8a');
}

// ---------- cars (detailed: glossy body, LED bars, rims, spoiler, mirrors) ----------
const CAR_TYPES=[
 {name:'Sedan',len:4.6,wid:1.9,h:1.35,top:38,accel:16,color:0x3366cc},
 {name:'SUV',len:4.9,wid:2.1,h:1.8,top:34,accel:14,color:0x222831},
 {name:'Sports',len:4.5,wid:2.0,h:1.15,top:55,accel:24,color:0x2b2f36},
 {name:'Pickup',len:5.2,wid:2.1,h:1.75,top:33,accel:14,color:0x8a5a2b},
 {name:'Taxi Van',len:5.0,wid:2.1,h:2.0,top:30,accel:12,color:0xf5b301},
 {name:'Police',len:4.7,wid:1.95,h:1.45,top:50,accel:22,color:0xf2f2f2},
];
const CAR_COLORS=[0x8c1d24,0x2a4d8f,0x14665a,0xc98a12,0xd8dbe0,0x222831,0xb85a1e,0x4a2b7a,0x0e6e6e,0x9aa2ae,0x3a3f47,0x5a1e2e];
const glassMat=new THREE.MeshStandardMaterial({color:0x101c28,metalness:.9,roughness:.08,envMapIntensity:2.0});
const trimMat=new THREE.MeshStandardMaterial({color:0x14161a,metalness:.4,roughness:.5,envMapIntensity:.8});
const chromeMat=new THREE.MeshStandardMaterial({color:0xd7dde6,metalness:1,roughness:.18,envMapIntensity:1.8});
const tireMat=new THREE.MeshStandardMaterial({color:0x0c0c0e,roughness:.92});
const rimMat=new THREE.MeshStandardMaterial({color:0xc9d1dc,metalness:1,roughness:.25,envMapIntensity:1.7});
function plateTex(){return canvasTex(128,40,(g,w,h)=>{g.fillStyle='#f2f2ee';g.fillRect(0,0,w,h);
  g.strokeStyle='#14406e';g.lineWidth=3;g.strokeRect(2,2,w-4,h-4);
  g.fillStyle='#111';g.font='bold 25px Arial';g.textAlign='center';
  g.fillText(country.name.slice(0,3).toUpperCase()+' '+Math.floor(rand(100,999))+pick(['A','B','C','K','M','T']),w/2,29);});}
function box(w,h,d,mat,x,y,z,parent){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);m.castShadow=true;if(parent)parent.add(m);return m;
}
function makeWheel(radius,width){
  const pivot=new THREE.Group();          // steering yaw (front wheels)
  const spin=new THREE.Group();           // rolling rotation.x
  pivot.add(spin);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,width,20),tireMat);
  tire.rotation.z=Math.PI/2;tire.castShadow=true;spin.add(tire);
  [-1,1].forEach(s=>{
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(radius*.62,radius*.62,.05,18),rimMat);
    rim.rotation.z=Math.PI/2;rim.position.x=s*(width/2+.01);spin.add(rim);
    for(let k=0;k<3;k++){
      const spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,radius*1.14,radius*.2),rimMat);
      spoke.position.x=s*(width/2+.045);spoke.rotation.x=k*Math.PI/3;spin.add(spoke);
    }
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(radius*.17,radius*.17,.07,10),trimMat);
    hub.rotation.z=Math.PI/2;hub.position.x=s*(width/2+.05);spin.add(hub);
  });
  return {pivot,spin};
}
function makeCar(typeIdx,colorOverride){
  const t=CAR_TYPES[typeIdx],sports=typeIdx===2;
  const g=new THREE.Group();
  const color=colorOverride!==undefined?colorOverride:(typeIdx===4||typeIdx===5?t.color:pick(CAR_COLORS));
  const paint=new THREE.MeshPhysicalMaterial({color,metalness:.75,roughness:.30,
    clearcoat:.75,clearcoatRoughness:.22,envMapIntensity:1.55});
  const L=t.len,W=t.wid,H=t.h;
  // layered body: main shell, sloped hood, rear deck, haunches, skirts, bumpers
  box(W,H*.52,L*.96,paint,0,H*.44,0,g);
  const hood=box(W*.92,H*.16,L*.34,paint,0,H*.66,-L*.30,g);hood.rotation.x=sports?.16:.07;
  const deck=box(W*.94,H*.18,L*.26,paint,0,H*.68,L*.34,g);deck.rotation.x=sports?-.10:-.04;
  [-1,1].forEach(s=>{
    const haunch=box(W*.16,H*.34,L*.30,paint,s*W*.46,H*.52,L*.30,g);haunch.rotation.z=s*.10;
    box(W*.10,H*.20,L*.52,trimMat,s*W*.50,H*.24,0,g); // side skirt
    const fender=box(W*.13,H*.26,L*.24,paint,s*W*.47,H*.55,-L*.33,g);fender.rotation.z=s*.08;
  });
  box(W*.98,H*.30,.34,trimMat,0,H*.34,-L/2+.06,g);          // front bumper
  box(W*.98,H*.34,.36,trimMat,0,H*.32,L/2-.05,g);           // rear bumper/diffuser
  for(let k=-2;k<=2;k++)box(.07,H*.20,.30,trimMat,k*W*.16,H*.20,L/2+.10,g); // diffuser fins
  box(W*.62,H*.20,.10,trimMat,0,H*.50,-L/2-.06,g);          // grille
  // cabin: glossy glasshouse + painted roof + pillars
  const cabLen=typeIdx===3?L*.34:typeIdx===4?L*.72:sports?L*.42:L*.48;
  const cabZ=typeIdx===3?-L*.10:typeIdx===4?-L*.02:sports?L*.03:-L*.04;
  const cabin=box(W*.84,H*.52,cabLen,glassMat,0,H*.94,cabZ,g);
  cabin.rotation.x=sports?.05:0;
  const roof=box(W*.78,H*.09,cabLen*.82,paint,0,H*1.22,cabZ+(sports?L*.02:0),g);
  roof.rotation.x=sports?.05:0;
  [-1,1].forEach(s=>{
    const pillar=box(.09,H*.5,.12,paint,s*W*.40,H*.95,cabZ-cabLen*.44,g);pillar.rotation.x=.42;
    // mirrors on stalks
    box(.22,.05,.05,trimMat,s*W*.50,H*1.02,cabZ-cabLen*.40,g);
    box(.09,.20,.30,paint,s*W*.58,H*1.04,cabZ-cabLen*.40,g);
    box(.03,.16,.25,glassMat,s*W*.58,H*1.04,cabZ-cabLen*.40+.17,g);
  });
  if(typeIdx===3){ // pickup bed walls
    [-1,1].forEach(s=>box(.10,H*.42,L*.40,paint,s*W*.45,H*.72,L*.28,g));
    box(W*.92,H*.42,.10,paint,0,H*.72,L*.47,g);
    box(W*.84,.08,L*.38,trimMat,0,H*.55,L*.28,g);
  }
  // wheels with silver rims; front pair steers visually
  const wheelR=sports?.40:typeIdx===1||typeIdx===3||typeIdx===4?.46:.42;
  const wheels=[],frontPivots=[];
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{
    const {pivot,spin}=makeWheel(wheelR,sports?.34:.30);
    pivot.position.set(sx*W*.47,wheelR,sz*L*.335);
    g.add(pivot);wheels.push(spin);
    if(sz<0)frontPivots.push(pivot);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(wheelR+.09,.07,7,14,Math.PI),trimMat);
    arch.position.set(sx*W*.50,wheelR,sz*L*.335);arch.rotation.y=Math.PI/2;g.add(arch);
  });
  // full-width LED light bars + glow (the reference car's signature)
  const headBar=box(W*.86,.11,.07,new THREE.MeshBasicMaterial({color:0xfff3d0}),0,H*.58,-L/2-.10,g);
  headBar.castShadow=false;
  [-1,1].forEach(s=>{
    const lamp=box(W*.26,.15,.08,new THREE.MeshBasicMaterial({color:0xffffff}),s*W*.30,H*.58,-L/2-.11,g);
    lamp.castShadow=false;
  });
  const tailBar=box(W*.88,.13,.07,new THREE.MeshBasicMaterial({color:0xff1e2e}),0,H*.62,L/2+.10,g);
  tailBar.castShadow=false;
  const headGlow=glowSprite(0xffe9bb,W*1.5,.85,.55);headGlow.position.set(0,H*.58,-L/2-.45);g.add(headGlow);
  const tailGlow=glowSprite(0xff2436,W*1.55,.95,.8);tailGlow.position.set(0,H*.62,L/2+.5);g.add(tailGlow);
  // wet-road reflection streaks trailing the lights
  const tailStreak=streak(0xff2436,W*.8,4.6,.34);tailStreak.position.set(0,.06,L/2+2.4);g.add(tailStreak);
  const headStreak=streak(0xffe2ae,W*.75,5.2,.26);headStreak.position.set(0,.06,-L/2-2.7);
  headStreak.rotation.z=Math.PI;g.add(headStreak);
  // exhausts + plates
  (sports?[-.24,.24]:[-W*.32,W*.32]).forEach(x=>{
    const ex=new THREE.Mesh(new THREE.CylinderGeometry(sports?.11:.085,sports?.11:.085,.34,12),chromeMat);
    ex.rotation.x=Math.PI/2;ex.position.set(x,H*.30,L/2+.12);g.add(ex);
    const hole=new THREE.Mesh(new THREE.CircleGeometry(sports?.082:.06,12),
      new THREE.MeshBasicMaterial({color:0x050505}));
    hole.position.set(x,H*.30,L/2+.30);g.add(hole);
  });
  const plateMat=new THREE.MeshBasicMaterial({map:plateTex()});
  const plateR=new THREE.Mesh(new THREE.PlaneGeometry(1.02,.32),plateMat);
  plateR.position.set(0,H*.42,L/2+.15);g.add(plateR);
  const plateF=new THREE.Mesh(new THREE.PlaneGeometry(1.02,.32),plateMat);
  plateF.position.set(0,H*.40,-L/2-.16);plateF.rotation.y=Math.PI;g.add(plateF);
  if(sports){ // rear wing on struts
    [-1,1].forEach(s=>{const strut=box(.09,.42,.30,trimMat,s*W*.30,H*.98,L*.44,g);strut.rotation.x=-.18;});
    const wing=box(W*1.02,.08,.52,trimMat,0,H*1.22,L*.46,g);wing.rotation.x=-.14;
    [-1,1].forEach(s=>box(.06,.30,.56,trimMat,s*W*.51,H*1.18,L*.46,g));
  }
  if(typeIdx===5){ // police livery + light bar
    box(W+.04,H*.22,L*.97,new THREE.MeshStandardMaterial({color:0x1440a0,roughness:.4,metalness:.4}),0,H*.42,0,g);
    const bar=new THREE.Group();
    const red=box(.55,.22,.5,new THREE.MeshBasicMaterial({color:0xff2222}),-.32,0,0,bar);
    const blue=box(.55,.22,.5,new THREE.MeshBasicMaterial({color:0x2244ff}),.32,0,0,bar);
    red.castShadow=blue.castShadow=false;
    const gl=glowSprite(0xff3355,3.6,1.6,.7);bar.add(gl);
    bar.position.y=H*1.38;g.add(bar);g.userData.lightBar=bar;g.userData.policeGlow=gl;
  }
  if(typeIdx===4){const sign=box(1.3,.4,.7,new THREE.MeshBasicMaterial({color:0xffffff}),0,H*1.34,0,g);
    sign.castShadow=false;
    const gl=glowSprite(0xfff0c0,2.2,1,.5);gl.position.y=H*1.34;g.add(gl);}
  scene.add(g);
  return {mesh:g,type:t,typeIdx,speed:0,angle:0,ai:null,wheels,frontPivots,wheelR,
    police:typeIdx===5,flash:0,steerVis:0};
}
const cars=[],trafficCars=[],parkedCars=[];
// lane centre offset; sign chosen so traffic truly keeps left/right per country
function laneOffset(){return (country.drive==='L'?1:-1)*3.4;}
function placeOnRoad(car,avoidSpawn){
  for(let tries=0;tries<12;tries++){
    const vertical=Math.random()<.5;
    const road=pick([-3,-2,-1,0,1,2,3])*BLOCK;
    const along=rand(-CITY*.8,CITY*.8);
    const dir=pick([-1,1]);
    const x=vertical?road+laneOffset()*dir:along;
    const z=vertical?along:road-laneOffset()*dir;
    if(avoidSpawn&&Math.abs(x)<16&&z>18&&z<125)continue; // keep the spawn vista clear
    car.ai={vertical,road,dir,speed:rand(9,15)};
    car.mesh.position.set(x,0,z);
    car.angle=vertical?(dir>0?Math.PI:0):(dir>0?-Math.PI/2:Math.PI/2);
    car.mesh.rotation.y=car.angle;
    return;
  }
}
for(let i=0;i<28;i++){
  const c=makeCar(Math.floor(rand(0,5)));
  if(i<17){placeOnRoad(c,true);trafficCars.push(c);}
  else{
    const vertical=Math.random()<.5,road=pick([-3,-2,-1,0,1,2,3])*BLOCK;
    if(vertical){c.mesh.position.set(road+pick([-1,1])*(ROAD/2-1.7),0,rand(-CITY*.8,CITY*.8));c.angle=pick([0,Math.PI]);}
    else{c.mesh.position.set(rand(-CITY*.8,CITY*.8),0,road+pick([-1,1])*(ROAD/2-1.7));c.angle=pick([Math.PI/2,-Math.PI/2]);}
    c.mesh.rotation.y=c.angle;parkedCars.push(c);
  }
  cars.push(c);
}
const policeCars=[];
for(let i=0;i<3;i++){const p=makeCar(5);p.mesh.position.set(rand(-90,90),0,rand(-90,90));
  p.mesh.visible=false;policeCars.push(p);cars.push(p);}
// the player's dark-grey sports car (default spawn, like the reference)
const playerCar=makeCar(2,0x2b2f36);cars.push(playerCar);

// wheel spray / mist particles behind the player car at speed
const SPRAY_N=420;
const sprayPos=new Float32Array(SPRAY_N*3),sprayVel=new Float32Array(SPRAY_N*3),sprayLife=new Float32Array(SPRAY_N);
const sprayGeo=new THREE.BufferGeometry();
sprayGeo.setAttribute('position',new THREE.BufferAttribute(sprayPos,3));
const spray=new THREE.Points(sprayGeo,new THREE.PointsMaterial({map:glowTex,color:0xdfe8f2,size:.55,
  transparent:true,opacity:.5,depthWrite:false,sizeAttenuation:true}));
spray.frustumCulled=false;scene.add(spray);
let sprayIdx=0,qualityHigh=true;
function updateSpray(dt){
  const active=qualityHigh&&driving&&Math.abs(driving.speed)>7;
  if(active){
    const c=driving,fx=-Math.sin(c.angle),fz=-Math.cos(c.angle);
    const rx=Math.cos(c.angle),rz=-Math.sin(c.angle);
    const n=Math.min(14,Math.floor(Math.abs(c.speed)*dt*2.2)+2);
    for(let k=0;k<n;k++){
      const i=sprayIdx;sprayIdx=(sprayIdx+1)%SPRAY_N;
      const side=k%2?1:-1;
      sprayPos[i*3]=c.mesh.position.x-fx*c.type.len*.42+rx*side*c.type.wid*.42+rand(-.2,.2);
      sprayPos[i*3+1]=.25+rand(0,.3);
      sprayPos[i*3+2]=c.mesh.position.z-fz*c.type.len*.42+rz*side*c.type.wid*.42+rand(-.2,.2);
      const back=Math.abs(c.speed)*rand(.28,.5)*Math.sign(c.speed);
      sprayVel[i*3]=-fx*back+rx*side*rand(.4,1.6)+rand(-.6,.6);
      sprayVel[i*3+1]=rand(1.2,3.4);
      sprayVel[i*3+2]=-fz*back+rz*side*rand(.4,1.6)+rand(-.6,.6);
      sprayLife[i]=rand(.45,1.05);
    }
  }
  for(let i=0;i<SPRAY_N;i++){
    if(sprayLife[i]<=0){sprayPos[i*3+1]=-50;continue;}
    sprayLife[i]-=dt;
    sprayVel[i*3+1]-=5.5*dt;
    sprayPos[i*3]+=sprayVel[i*3]*dt;
    sprayPos[i*3+1]=Math.max(.08,sprayPos[i*3+1]+sprayVel[i*3+1]*dt);
    sprayPos[i*3+2]+=sprayVel[i*3+2]*dt;
  }
  sprayGeo.attributes.position.needsUpdate=true;
  spray.visible=qualityHigh;
}

// ---------- people (varied clothes, swinging limbs) ----------
const SKIN=[0x8d5524,0x6b3f1d,0xa0662c,0x54331a,0x7a4a26];
const SHIRTS=[0xd81f26,0x2a6ed8,0x18a058,0xf5b301,0xeeeeee,0xff7a1a,0x7b2ff7,0x00a8a8,0xe85d8a,0x33404d,0x8a5a2b,0x2456a6];
const PANTS=[0x222831,0x3a4a6b,0x6b4a2b,0x4a5568,0x7a8aa0,0x2e3a2e];
function makePerson(shirtColor){
  const g=new THREE.Group();
  const skin=new THREE.MeshStandardMaterial({color:pick(SKIN),roughness:.75});
  const shirt=new THREE.MeshStandardMaterial({color:shirtColor!==undefined?shirtColor:pick(SHIRTS),roughness:.85});
  const pants=new THREE.MeshStandardMaterial({color:pick(PANTS),roughness:.9});
  const torso=box(.56,.82,.32,shirt,0,1.24,0,g);
  const hips=box(.5,.3,.3,pants,0,.78,0,g);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),skin);
  head.position.y=1.9;head.castShadow=true;g.add(head);
  if(Math.random()<.55){ // cap or hair
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.30,.32,.17,12),
      new THREE.MeshStandardMaterial({color:pick(SHIRTS),roughness:.85}));
    cap.position.y=2.1;cap.castShadow=true;g.add(cap);
    box(.3,.05,.3,cap.material,0,2.03,-.34,g);
  }else{
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.285,12,8,0,Math.PI*2,0,Math.PI*.55),
      new THREE.MeshStandardMaterial({color:0x17120e,roughness:.95}));
    hair.position.y=1.94;g.add(hair);
  }
  if(Math.random()<.22){ // dress / long coat cone
    const dress=new THREE.Mesh(new THREE.CylinderGeometry(.3,.52,.95,10),shirt);
    dress.position.y=.82;dress.castShadow=true;g.add(dress);
  }
  const limbs={arms:[],legs:[]};
  [-1,1].forEach(s=>{
    const shoulder=new THREE.Group();shoulder.position.set(s*.36,1.56,0);g.add(shoulder);
    box(.17,.72,.2,Math.random()<.5?shirt:skin,0,-.32,0,shoulder);
    limbs.arms.push(shoulder);
    const hip=new THREE.Group();hip.position.set(s*.16,.72,0);g.add(hip);
    box(.21,.72,.25,pants,0,-.36,0,hip);
    box(.22,.11,.36,trimMat,0,-.70,-.05,hip); // shoe
    limbs.legs.push(hip);
  });
  g.userData.limbs=limbs;
  return g;
}
function swingLimbs(mesh,phase,amount){
  const l=mesh.userData.limbs;if(!l)return;
  l.legs[0].rotation.x=Math.sin(phase)*amount;
  l.legs[1].rotation.x=Math.sin(phase+Math.PI)*amount;
  l.arms[0].rotation.x=Math.sin(phase+Math.PI)*amount*.8;
  l.arms[1].rotation.x=Math.sin(phase)*amount*.8;
}
const playerMesh=makePerson(0xf5b301);
playerMesh.position.set(9.5,.3,104);scene.add(playerMesh);
let playerAngle=0, vy=0, onGround=true, walkPhase=0;
let driving=null;

const peds=[];
for(let i=0;i<30;i++){
  const g=makePerson();scene.add(g);
  const crossing=i>=24; // last few cross at crosswalks
  const ped={mesh:g,vertical:true,dir:pick([-1,1]),speed:rand(1.2,2.5),phase:rand(0,6),crossing,road:0};
  if(crossing){
    ped.road=pick([-BLOCK,BLOCK]); // cross the main avenue at z=+-45 crosswalks
    ped.vertical=false;
    g.position.set(rand(-9,9),0,ped.road-pick([-1,1])*(ROAD/2+2.6));
  }else{
    ped.vertical=Math.random()<.5;
    ped.road=pick([-3,-2,-1,0,1,2,3])*BLOCK;
    const side=pick([-1,1])*(ROAD/2+1.9);
    g.position.set(ped.vertical?ped.road+side:rand(-170,170),.3,
                   ped.vertical?rand(-170,170):ped.road+side);
  }
  peds.push(ped);
}

// ---------- missions ----------
let mission=null, marker=null;
function makeMarker(color=0xffd23f){
  if(marker)scene.remove(marker);
  marker=new THREE.Group();
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,30,18,1,true),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false}));
  beam.position.y=15;marker.add(beam);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.4,.22,8,28),
    new THREE.MeshBasicMaterial({color}));
  ring.rotation.x=Math.PI/2;ring.position.y=.3;marker.add(ring);
  const gl=glowSprite(color,9,9,.55);gl.position.y=3;marker.add(gl);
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
function missionTarget(){return mission.stage===0?mission.from:mission.to;}
function missionLabel(){
  if(!mission)return '';
  return mission.kind==='taxi'?(mission.stage===0?'PICK UP THE PASSENGER':'DROP THE PASSENGER OFF')
    :mission.kind==='delivery'?(mission.stage===0?'COLLECT THE PARCEL':'DELIVER THE PARCEL')
    :`CHECKPOINT ${5-mission.checkpoints}/4 • ${Math.ceil(mission.time)}s`;
}
function fmtDist(m){return m>=950?(m/1000).toFixed(1)+' km':Math.round(m)+' m';}
function updateMissionText(){
  if(!mission){$('mission').innerHTML=`<b>${country.flag} ${country.capital}, ${country.name}</b><br>Press <b>M</b> for a job • F enter/exit car • 1–6 spawn car`;return;}
  const d=Math.sqrt(dist2(playerPos(),missionTarget()));
  $('mission').innerHTML=`<b>${missionLabel()}</b><br>${fmtDist(d)} • reward ${country.currency} ${mission.reward}`;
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
let camYaw=0,camPitch=.20,camDist=10.5,dragging=false,lastMX=0,lastMY=0;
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
  camYaw-=(e.clientX-lastMX)*.006;camPitch=clamp(camPitch+(e.clientY-lastMY)*.004,.04,1.1);
  lastMX=e.clientX;lastMY=e.clientY;});
addEventListener('wheel',e=>camDist=clamp(camDist+e.deltaY*.02,6.5,26));

function nearestCar(maxD=5.5){
  let best=null,bd=maxD*maxD;
  cars.forEach(c=>{if(c.police&&wanted>0)return;const d=dist2(playerMesh.position,c.mesh.position);
    if(d<bd){bd=d;best=c;}});
  return best;
}
function toggleCar(){
  if(driving){
    const c=driving;driving=null;
    playerMesh.visible=true;
    playerMesh.position.set(c.mesh.position.x+Math.cos(c.angle)*2.6,.3,
      c.mesh.position.z-Math.sin(c.angle)*2.6);
    playerAngle=c.angle;
    c.speed=0;save.car=c.type.name;persist();click();return;
  }
  const c=nearestCar();
  if(!c)return;
  if(c.ai){c.ai=null;addWanted(1,'You took a car!');}
  driving=c;playerMesh.visible=false;audio();click();
  camYaw=c.angle;camPitch=.20;
  toast('🚗 '+c.type.name+' • '+country.name+' plates');
}
function spawnCar(typeIdx){
  if(driving)return;
  const c=makeCar(typeIdx,typeIdx===2?0x2b2f36:undefined);
  const p=playerMesh.position;
  c.mesh.position.set(p.x-Math.sin(camYaw)*7,0,p.z-Math.cos(camYaw)*7);
  c.angle=camYaw;c.mesh.rotation.y=c.angle;
  cars.push(c);save.car=c.type.name;persist();
  toast('🚙 '+c.type.name+' delivered');
}
// spawn vista: dark-grey sports car on the main avenue facing the landmark,
// traffic ahead + oncoming, pedestrians on the sidewalks (reference framing)
function spawnVista(){
  const lane=laneOffset(); // heading -z (angle 0): x=-lane keeps left/right correctly
  playerCar.ai=null;playerCar.speed=0;playerCar.angle=0;
  playerCar.mesh.position.set(-lane,0,104);
  playerCar.mesh.rotation.set(0,0,0);
  driving=playerCar;playerMesh.visible=false;
  playerMesh.position.set(-lane+3,.3,104);
  save.car='Sports';persist();
  camYaw=0;camPitch=.20;camDist=10.5;
  camera.position.set(-lane,3.4,104+10.5);
  // showcase traffic: same-direction ahead, oncoming, one crossing
  const showcase=[
    {x:-lane,z:62,dir:-1,vertical:true,speed:13},
    {x:-lane+(lane>0?-.4:.4),z:26,dir:-1,vertical:true,speed:12},
    {x:lane,z:56,dir:1,vertical:true,speed:12},
    {x:lane,z:30,dir:1,vertical:true,speed:10},
    {x:-lane,z:-26,dir:-1,vertical:true,speed:12},
    {x:lane,z:88,dir:1,vertical:true,speed:11},
    {x:-40,z:BLOCK-lane,dir:1,vertical:false,speed:10},
    {x:30,z:-BLOCK+lane,dir:-1,vertical:false,speed:10},
  ];
  showcase.forEach((s,i)=>{
    const c=trafficCars[i];if(!c)return;
    c.ai={vertical:s.vertical,road:s.vertical?0:(s.z>0?BLOCK:-BLOCK),dir:s.dir,speed:s.speed};
    c.mesh.position.set(s.x,0,s.z);
    c.angle=s.vertical?(s.dir>0?Math.PI:0):(s.dir>0?-Math.PI/2:Math.PI/2);
    c.mesh.rotation.y=c.angle;
  });
  // parked cars along the avenue curbs
  parkedCars.slice(0,6).forEach((c,i)=>{
    const side=i%2?1:-1;
    c.mesh.position.set(side*(ROAD/2-1.7),0,58+i*13);
    c.angle=side>0?Math.PI:0;c.mesh.rotation.y=c.angle;
  });
  // pedestrians on both sidewalks + crossing ahead
  let crossIdx=0;
  peds.forEach((p,i)=>{
    if(p.crossing){
      p.vertical=false;p.road=BLOCK;
      p.mesh.position.set(-8+(crossIdx++)*3.1,0,BLOCK-(ROAD/2+2.6));
      p.dir=1;
    }else if(i<12){
      p.vertical=true;p.road=0;p.dir=i%2?1:-1;
      p.mesh.position.set((i%2?1:-1)*(ROAD/2+1.9),.3,52+i*4.6);
    }
  });
}
function respawn(){
  health=100;wanted=0;
  if(driving){
    const lane=laneOffset();
    driving.speed=0;driving.mesh.position.set(-lane,0,104);
    driving.angle=0;driving.mesh.rotation.set(0,0,0);camYaw=0;
  }else playerMesh.position.set(ROAD/2+2.5,.3,104);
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

function applyQuality(){
  qualityHigh=$('quality').value==='high';
  renderer.setPixelRatio(qualityHigh?Math.min(devicePixelRatio||1,2):1);
  sun.castShadow=qualityHigh;
  const size=qualityHigh?2048:1024;
  if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  puddleGroup.visible=qualityHigh;
  streakGroup.visible=qualityHigh;
  spray.visible=qualityHigh;
  scene.fog.near=qualityHigh?70:45;
  scene.fog.far=qualityHigh?520:300;
}
$('play').onclick=()=>{
  audio();click();themeCity();applyQuality();
  $('menu').classList.add('hidden');$('hud').style.display='block';
  playing=true;paused=false;
  spawnVista();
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
let crashCooldown=0,speedWarn=0,steerInput=0;
function updateDriving(dt){
  const c=driving,t=c.type;
  const fwd=(keys.KeyW||keys.ArrowUp)?1:0, back=(keys.KeyS||keys.ArrowDown)?1:0;
  if(fwd)c.speed+=t.accel*dt*(1-Math.max(0,c.speed)/t.top);
  if(back)c.speed-= (c.speed>1?26:t.accel*.55)*dt;
  if(keys.Space)c.speed-=c.speed*2.6*dt; // handbrake
  c.speed-=c.speed*.55*dt; // drag
  c.speed=clamp(c.speed,-13,t.top);
  steerInput=((keys.KeyA||keys.ArrowLeft)?1:0)-((keys.KeyD||keys.ArrowRight)?1:0);
  if(Math.abs(c.speed)>.4)c.angle+=steerInput*dt*1.55*Math.sign(c.speed)*clamp(Math.abs(c.speed)/9,0,1);
  c.mesh.position.x-=Math.sin(c.angle)*c.speed*dt;
  c.mesh.position.z-=Math.cos(c.angle)*c.speed*dt;
  c.mesh.rotation.y=c.angle;
  c.mesh.rotation.z=steerInput*clamp(Math.abs(c.speed)/t.top,0,1)*.045;
  c.mesh.rotation.x=clamp((fwd?-1:back?1:0)*.012*(Math.abs(c.speed)/t.top),-.02,.02);
  c.wheels.forEach(w=>w.rotation.x+=c.speed*dt/c.wheelR);
  c.steerVis+=(steerInput*.42-c.steerVis)*clamp(dt*9,0,1);
  c.frontPivots.forEach(p=>p.rotation.y=c.steerVis);
  if(collide(c.mesh.position,1.7)&&Math.abs(c.speed)>7){
    if(crashCooldown<=0){thud();health=clamp(health-Math.abs(c.speed)*.35,5,100);
      addWanted(1,'Crash reported!');crashCooldown=2.5;toast('💥 Crash!');}
    c.speed*=-.25;
  }
  // hit traffic / peds (non-graphic: they jump aside, wanted rises)
  cars.forEach(o=>{if(o!==c&&o.mesh.visible&&dist2(c.mesh.position,o.mesh.position)<12){
    const dx=c.mesh.position.x-o.mesh.position.x,dz=c.mesh.position.z-o.mesh.position.z;
    const d=Math.hypot(dx,dz)||.01;
    if(Math.abs(c.speed)>7&&crashCooldown<=0){thud();addWanted(1,'You hit a car!');crashCooldown=2.5;
      c.speed*=.45;}
    else if(c.speed>0)c.speed=Math.min(c.speed,Math.max(3,(o.speed||0)+2.5));
    if(d<3.3){c.mesh.position.x=o.mesh.position.x+dx/d*3.3;
              c.mesh.position.z=o.mesh.position.z+dz/d*3.3;}
  }});
  peds.forEach(p=>{if(dist2(c.mesh.position,p.mesh.position)<7){
    p.mesh.position.x=(p.mesh.position.x<0?-1:1)*(ROAD/2+2.4);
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
    const wx=mx*cos+mz*sin, wz=-mx*sin+mz*cos; // W = away from camera
    const sp=7.2*run;
    playerMesh.position.x+=wx*sp*dt;playerMesh.position.z+=wz*sp*dt;
    playerAngle=Math.atan2(-wx,-wz);
    walkPhase+=dt*sp*1.55;
    swingLimbs(playerMesh,walkPhase,.68);
  }else swingLimbs(playerMesh,walkPhase,0);
  if(keys.Space&&onGround){vy=7.5;onGround=false;}
  vy-=22*dt;playerMesh.position.y+=vy*dt;
  const roadDist=v=>{const r=((v%BLOCK)+BLOCK)%BLOCK;return Math.min(r,BLOCK-r);};
  const floorY=(roadDist(playerMesh.position.x)>ROAD/2+.6&&
                roadDist(playerMesh.position.z)>ROAD/2+.6)?.3:0;
  if(playerMesh.position.y<=floorY){playerMesh.position.y=floorY;vy=0;onGround=true;}
  playerMesh.rotation.y=playerAngle;
  collide(playerMesh.position,.8);
  if(engineGain)engineGain.gain.value=0;
}
function updateTraffic(dt){
  cars.forEach(c=>{
    if(!c.ai||c===driving)return;
    const a=c.ai;
    // slow for a vehicle ahead in the same lane
    let speed=a.speed;
    const fx=a.vertical?0:a.dir,fz=a.vertical?a.dir:0;
    for(const o of cars){
      if(o===c||!o.mesh.visible)continue;
      const dx=o.mesh.position.x-c.mesh.position.x,dz=o.mesh.position.z-c.mesh.position.z;
      const ahead=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
      if(ahead>0&&ahead<9&&side<1.6){speed=Math.min(speed,Math.max(0,(ahead-5.5)*2.2));break;}
    }
    c.speed=speed;
    const step=speed*dt*a.dir;
    if(a.vertical)c.mesh.position.z+=step;else c.mesh.position.x+=step;
    // turn at intersections sometimes
    const along=a.vertical?c.mesh.position.z:c.mesh.position.x;
    const nearRoad=Math.round(along/BLOCK)*BLOCK;
    const toLandmark=a.road===0&&Math.abs(Math.abs(along)-BLOCK)<.9&&Math.sign(along)!==a.dir;
    if(Math.abs(along-nearRoad)<.6&&Math.abs(nearRoad)>1&&(toLandmark||Math.random()<.012)){
      a.vertical=!a.vertical;a.dir=pick([-1,1]);
      if(a.vertical){c.mesh.position.x=a.road+laneOffset()*a.dir;c.mesh.position.z=nearRoad;}
      else{c.mesh.position.z=a.road-laneOffset()*a.dir;c.mesh.position.x=nearRoad;}
      a.road=nearRoad;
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
    c.wheels.forEach(w=>w.rotation.x+=speed*dt/c.wheelR);
    c.frontPivots.forEach(p=>p.rotation.y*=.9);
  });
  peds.forEach(p=>{
    p.phase+=dt*6.4;
    swingLimbs(p.mesh,p.phase,.6);
    p.mesh.position.y=(p.crossing?0:.3)+Math.abs(Math.sin(p.phase))*.07;
    if(p.vertical)p.mesh.position.z+=p.dir*p.speed*dt;else p.mesh.position.x+=p.dir*p.speed*dt;
    p.mesh.rotation.y=p.vertical?(p.dir>0?Math.PI:0):(p.dir>0?-Math.PI/2:Math.PI/2);
    if(p.crossing){
      if(p.mesh.position.x>ROAD/2+2.6)p.dir=-1;
      if(p.mesh.position.x<-(ROAD/2+2.6))p.dir=1;
    }else if(Math.abs(p.mesh.position.x)>CITY*.9||Math.abs(p.mesh.position.z)>CITY*.9)p.dir*=-1;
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
    p.angle+=clamp(wrapAngle(desired-p.angle),-1.7*dt,1.7*dt);
    const sp=d>9?clamp(d*.55,10,34):0;
    p.mesh.position.x-=Math.sin(p.angle)*sp*dt;
    p.mesh.position.z-=Math.cos(p.angle)*sp*dt;
    p.mesh.rotation.y=p.angle;
    p.wheels.forEach(w=>w.rotation.x+=sp*dt/p.wheelR);
    collide(p.mesh.position,1.7);
    if(p.mesh.userData.lightBar){
      const on=Math.sin(t*14+i)>0;
      p.mesh.userData.lightBar.children[0].material.color.setHex(on?0xff2222:0x660000);
      p.mesh.userData.lightBar.children[1].material.color.setHex(on?0x2244ff:0x000066);
      p.mesh.userData.policeGlow.material.color.setHex(on?0xff3355:0x3355ff);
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
  if(dist2(playerPos(),missionTarget())<30){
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

// ---------- HUD: objective, circular minimap, speedo + gear + RPM ----------
const mm=$('minimap').getContext('2d');
let clockMin=18*60+22; // golden hour
const GEAR_TOPS=[0,28,50,78,112,150,999]; // km/h at top of gears 1..6
function gearAndRpm(){
  if(!driving)return{gear:'N',rpm:.14};
  const kmh=driving.speed*3.6;
  if(kmh<-1)return{gear:'R',rpm:clamp(.3+Math.abs(kmh)/47*.65,0,1)};
  if(Math.abs(kmh)<1&&!(keys.KeyW||keys.ArrowUp))return{gear:'N',rpm:.16};
  let g=1;while(g<6&&kmh>GEAR_TOPS[g])g++;
  const lo=g===1?0:GEAR_TOPS[g-1]*.62,hi=GEAR_TOPS[g];
  return{gear:String(g),rpm:clamp(.24+(Math.abs(kmh)-lo)/Math.max(1,hi-lo)*.72,0,1)};
}
function drawHUD(dt){
  clockMin=(clockMin+dt*1.2)%(24*60);
  const hh=String(Math.floor(clockMin/60)).padStart(2,'0'),mi=String(Math.floor(clockMin%60)).padStart(2,'0');
  $('clock').textContent=`${hh}:${mi} • ${country.capital}`;
  $('stars').textContent=wanted?'★'.repeat(wanted)+'☆'.repeat(5-wanted):'';
  $('money').textContent=`${country.currency} ${money.toLocaleString()}`;
  $('health').style.width=health+'%';
  const p=playerPos();
  // objective banner
  if(mission){
    const d=Math.sqrt(dist2(p,missionTarget()));
    $('objective').textContent=`${missionLabel()} • ${fmtDist(d)}`;
  }else{
    const d=Math.sqrt(dist2(p,{x:0,z:0}));
    $('objective').textContent=d<16
      ?`LANDMARK REACHED • PRESS M FOR A JOB`
      :`REACH THE LANDMARK • ${(d/1000).toFixed(1)} km`;
  }
  // speedometer
  const {gear,rpm}=gearAndRpm();
  $('speednum').textContent=driving?Math.abs(Math.round(driving.speed*3.6)):0;
  $('gear').innerHTML=/^[1-6]$/.test(gear)?gear+'<sup>'+(['st','nd','rd','th','th','th'][gear-1])+'</sup>':gear;
  $('rpmfill').style.width=Math.round(rpm*100)+'%';
  $('carname').textContent=driving?`${driving.type.name.toUpperCase()} • F EXIT • H HORN`
    :`${country.flag} ${country.name.toUpperCase()} • F ENTER CAR`;
  const near=!driving&&nearestCar();
  $('prompt').classList.toggle('hidden',!near);
  if(near)$('prompt').textContent=`Press F to drive the ${near.type.name}`;

  // circular minimap, north-up, player arrow shows heading
  const S=396,C=S/2,R=C-6,scale=S/(BLOCK*4.6);
  mm.clearRect(0,0,S,S);
  mm.save();
  mm.beginPath();mm.arc(C,C,R,0,7);mm.clip();
  mm.fillStyle='#171d18';mm.fillRect(0,0,S,S);
  // blocks
  mm.fillStyle='#20291f';
  for(let i=-5;i<5;i++)for(let j=-5;j<5;j++){
    const x=C+(i*BLOCK+BLOCK/2-p.x)*scale,z=C+(j*BLOCK+BLOCK/2-p.z)*scale;
    const s=(BLOCK-ROAD)*scale;
    mm.fillRect(x-s/2,z-s/2,s,s);
  }
  // roads
  mm.strokeStyle='#5b6068';mm.lineWidth=ROAD*scale;mm.lineCap='square';
  for(let i=-5;i<=5;i++){
    const o=C+(i*BLOCK-p.x)*scale,o2=C+(i*BLOCK-p.z)*scale;
    mm.beginPath();mm.moveTo(o,-10);mm.lineTo(o,S+10);mm.stroke();
    mm.beginPath();mm.moveTo(-10,o2);mm.lineTo(S+10,o2);mm.stroke();
  }
  mm.strokeStyle='rgba(244,241,230,.5)';mm.lineWidth=1.6;mm.setLineDash([7,9]);
  for(let i=-5;i<=5;i++){
    const o=C+(i*BLOCK-p.x)*scale,o2=C+(i*BLOCK-p.z)*scale;
    mm.beginPath();mm.moveTo(o,-10);mm.lineTo(o,S+10);mm.stroke();
    mm.beginPath();mm.moveTo(-10,o2);mm.lineTo(S+10,o2);mm.stroke();
  }
  mm.setLineDash([]);
  const clamped=(pos)=>{
    let x=(pos.x-p.x)*scale,y=(pos.z-p.z)*scale;
    const len=Math.hypot(x,y),max=R-24;
    if(len>max){x*=max/len;y*=max/len;}
    return[C+x,C+y,len>max];
  };
  const blip=(pos,color,r,clampEdge)=>{
    let x=C+(pos.x-p.x)*scale,y=C+(pos.z-p.z)*scale;
    if(clampEdge)[x,y]=clamped(pos);
    else if(Math.hypot(x-C,y-C)>R-8)return;
    mm.fillStyle=color;mm.beginPath();mm.arc(x,y,r,0,7);mm.fill();
    mm.strokeStyle='rgba(0,0,0,.6)';mm.lineWidth=1.6;mm.stroke();
  };
  cars.forEach(c=>{if(c!==driving&&c.mesh.visible)
    blip(c.mesh.position,c.police?'#3b82f6':'rgba(220,228,238,.85)',c.police?7:4.6,false);});
  blip({x:0,z:0},'#ff8c42',7,true); // landmark
  if(mission){ // gold diamond, clamped to the rim when far
    const [x,y]=clamped(missionTarget());
    mm.save();mm.translate(x,y);mm.rotate(Math.PI/4);
    mm.fillStyle='#ffd23f';mm.fillRect(-8,-8,16,16);
    mm.strokeStyle='#111';mm.lineWidth=2.4;mm.strokeRect(-8,-8,16,16);
    mm.restore();
  }
  // player arrow by heading
  const heading=driving?driving.angle:playerAngle;
  const hx=-Math.sin(heading),hy=-Math.cos(heading);
  mm.save();mm.translate(C,C);mm.rotate(Math.atan2(hy,hx)+Math.PI/2);
  mm.fillStyle='#fff';mm.strokeStyle='rgba(0,0,0,.65)';mm.lineWidth=2;
  mm.beginPath();mm.moveTo(0,-17);mm.lineTo(11,13);mm.lineTo(0,6);mm.lineTo(-11,13);mm.closePath();
  mm.fill();mm.stroke();mm.restore();
  // N marker
  mm.fillStyle='rgba(10,12,14,.65)';mm.beginPath();mm.arc(C,30,17,0,7);mm.fill();
  mm.strokeStyle='rgba(255,255,255,.8)';mm.lineWidth=1.6;mm.stroke();
  mm.fillStyle='#fff';mm.font='bold 21px Arial';mm.textAlign='center';mm.textBaseline='middle';
  mm.fillText('N',C,31);
  mm.restore();
  mm.strokeStyle='rgba(255,255,255,.35)';mm.lineWidth=2;
  mm.beginPath();mm.arc(C,C,R-3,0,7);mm.stroke();
}

// ---------- main loop: low chase camera with speed FOV kick ----------
let last=performance.now(),wantedDecay=0,curFov=62;
const camTargetPos=new THREE.Vector3(),lookPos=new THREE.Vector3();
function loop(now){
  requestAnimationFrame(loop);
  const dt=clamp((now-last)/1000,0,.05);last=now;
  const t=now/1000;
  if(playing&&!paused){
    crashCooldown-=dt;speedWarn-=dt;
    if(driving)updateDriving(dt);else updateOnFoot(dt);
    updateTraffic(dt);updatePolice(dt,t);updateMission(dt);updateSpray(dt);
    if(wanted>0){wantedDecay+=dt;
      const nearestPolice=Math.min(...policeCars.filter(p=>p.mesh.visible)
        .map(p=>Math.sqrt(dist2(p.mesh.position,playerPos()))),999);
      if(wantedDecay>18&&nearestPolice>85){wanted--;wantedDecay=0;toast('⭐ Police lost you');}
    }else wantedDecay=0;
    health=clamp(health+dt*.7,0,100);
    drawHUD(dt);
  }
  updateTrafficLights(t);
  if(!playing){
    // menu backdrop: slow orbit over the avenue at golden hour
    const a=t*.07;
    camera.position.set(Math.sin(a)*70,26+Math.sin(t*.13)*5,86+Math.cos(a)*26);
    camera.lookAt(0,16,20);
    if(Math.abs(camera.fov-58)>.05){camera.fov=58;camera.updateProjectionMatrix();}
  }else{
    const p=playerPos();
    const speedFrac=driving?clamp(Math.abs(driving.speed)/driving.type.top,0,1):0;
    if(driving&&!dragging){
      camYaw+=wrapAngle(driving.angle-camYaw)*clamp(dt*(1.6+speedFrac*1.6),0,1);
      camPitch+=(.20-camPitch)*clamp(dt*1.4,0,1);
    }
    const dist=camDist+speedFrac*2.6;
    camTargetPos.set(
      p.x+Math.sin(camYaw)*Math.cos(camPitch)*dist,
      (driving?1.55:2.1)+Math.sin(camPitch)*dist,
      p.z+Math.cos(camYaw)*Math.cos(camPitch)*dist);
    camTargetPos.y=Math.max(camTargetPos.y,1.35);
    camera.position.lerp(camTargetPos,1-Math.exp(-dt*(driving?5.2:7)));
    const fwdX=driving?-Math.sin(driving.angle):-Math.sin(playerAngle);
    const fwdZ=driving?-Math.cos(driving.angle):-Math.cos(playerAngle);
    lookPos.set(p.x+fwdX*(driving?7:2.5),(driving?1.35:1.8),p.z+fwdZ*(driving?7:2.5));
    camera.lookAt(lookPos);
    const targetFov=62+speedFrac*15;
    if(Math.abs(targetFov-curFov)>.04){
      curFov+=(targetFov-curFov)*clamp(dt*3.2,0,1);
      camera.fov=curFov;camera.updateProjectionMatrix();
    }
  }
  // sun + shadows follow the player, low in the west-northwest
  const focus=playerPos();
  sun.position.set(focus.x+SUN_DIR.x*320,SUN_DIR.y*320,focus.z+SUN_DIR.z*320);
  sun.target.position.copy(focus);sun.target.updateMatrixWorld();
  sky.position.copy(camera.position);
  renderer.render(scene,camera);
}
themeCity();
applyQuality();
spawnVista();driving=null;playerMesh.visible=true;
playerMesh.position.set(playerCar.mesh.position.x+2.6,.3,104);
requestAnimationFrame(loop);
