(() => {
'use strict';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const W=960,H=540,GRAVITY=.58;
let state='menu',level=1,score=0,timeLeft=0,lastTime=0,elapsed=0,muted=true,audioCtx=null;
let player,boomerang,enemies,items,platforms,particles,keys=new Set(),rescued=0,required=2;
const levelData={
1:{name:'Sunny Clearing',time:0,ground:470,platforms:[{x:0,y:470,w:960,h:70},{x:260,y:365,w:150,h:18},{x:560,y:330,w:150,h:18}],enemies:[{x:390,y:438,range:55},{x:700,y:438,range:65}],items:[{x:315,y:330},{x:620,y:295}]},
2:{name:'Shifting Ruins',time:75,ground:470,platforms:[{x:0,y:470,w:960,h:70},{x:170,y:370,w:140,h:18,moving:true,baseY:370,amp:48,speed:1.2},{x:430,y:310,w:140,h:18,moving:true,baseY:310,amp:35,speed:1.7},{x:700,y:370,w:140,h:18,moving:true,baseY:370,amp:55,speed:1.1}],enemies:[{x:350,y:438,range:45},{x:590,y:438,range:50},{x:800,y:438,range:45}],items:[{x:235,y:335},{x:500,y:275}]}
};
function resetLevel(){
 const d=levelData[level];player={x:70,y:410,w:34,h:48,vx:0,vy:0,face:1,onGround:false,invuln:0,dashCooldown:0,dashTime:0,lives:3};
 boomerang=null;enemies=d.enemies.map((e,i)=>({...e,home:e.x,alive:true,phase:i*1.7,hp:1}));items=d.items.map((it,i)=>({...it,got:false,id:i}));
 platforms=d.platforms.map(p=>({...p}));particles=[];rescued=0;timeLeft=d.time;elapsed=0;
 updateHud();state='playing';hideOverlay();
}
function startMission(){level=1;score=0;resetLevel();}
function restart(){keys.clear();score=level===1?0:score;resetLevel();}
function showOverlay(title,desc,button,fn){$('overlayTitle').textContent=title;$('overlayText').textContent=desc;$('startBtn').textContent=button;$('startBtn').onclick=fn;$('overlay').classList.remove('hidden');}
function hideOverlay(){$('overlay').classList.add('hidden');}
function pauseGame(){if(state==='playing'){state='paused';showOverlay('Paused','Take a breath. Your mission is waiting.','Resume mission',()=>{state='playing';hideOverlay();});}else if(state==='paused'){state='playing';hideOverlay();}}
function updateHud(){$('level').textContent=level+' / 2';$('score').textContent=String(score).padStart(4,'0');$('rescued').textContent=rescued+' / '+required;$('time').textContent=timeLeft?Math.ceil(timeLeft)+'s':'∞';}
function saveBestScore(){try{const best=Number(localStorage.getItem('boomerangRescueBest')||0);if(score>best)localStorage.setItem('boomerangRescueBest',String(score));}catch{}}
function beep(freq=500,dur=.07){if(muted)return;try{audioCtx??=new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=freq;g.gain.value=.045;o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur);}catch{}}
function dash(){if(state==='playing'&&player.dashCooldown<=0){player.dashTime=.16;player.dashCooldown=.85;player.vy*=.35;beep(880);}}
function throwBoomerang(){if(state!=='playing'||boomerang||!player)return;boomerang={x:player.x+player.w/2+player.face*20,y:player.y+20,vx:player.face*8.8,vy:-1.8,angle:0,phase:'out',age:0};beep(740);}
function jump(){if(player&&player.onGround&&state==='playing'){player.vy=-12.3;player.onGround=false;beep(300);}}
function hitPlayer(){if(player.invuln>0)return;player.lives--;if(player.lives<=0){state='lost';showOverlay('Mission failed','You ran out of hearts. Restart and avoid enemy contact.','Try again',restart);return;}player.invuln=1.2;player.vy=-7;player.x=Math.max(10,player.x- player.face*30);beep(140,.15);}
function spawnBurst(x,y,color,count=10){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*4;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.5+Math.random()*.4,color});}}
function update(dt){
 if(state!=='playing')return;
 elapsed+=dt;const d=levelData[level];if(timeLeft>0){timeLeft-=dt;if(timeLeft<=0){timeLeft=0;state='lost';showOverlay('Time ran out','The ruins are still unsafe. Try again and rescue everyone before the timer ends.','Retry level',restart);}}
 if(state!=='playing')return;
 platforms.forEach(p=>{if(p.moving)p.y=p.baseY+Math.sin(elapsed*p.speed)*p.amp;});
 if(player.dashCooldown>0)player.dashCooldown-=dt;if(player.dashTime>0)player.dashTime-=dt;if(player.dashTime>0){player.vx=player.face*13;}else{player.vx=0;if(keys.has('arrowleft')||keys.has('a')){player.vx=-4.2;player.face=-1;}if(keys.has('arrowright')||keys.has('d')){player.vx=4.2;player.face=1;}}
 player.x+=player.vx;player.x=Math.max(0,Math.min(W-player.w,player.x));player.vy+=GRAVITY;player.y+=player.vy;player.onGround=false;
 for(const p of platforms){if(player.vy>=0&&player.x+player.w>p.x&&player.x<p.x+p.w&&player.y+player.h>=p.y&&player.y+player.h-player.vy<=p.y+8){player.y=p.y-player.h;player.vy=0;player.onGround=true;}}
 if(player.y+player.h>=H){player.y=H-player.h;player.vy=0;player.onGround=true;}
 if(player.invuln>0)player.invuln-=dt;
 enemies.forEach(e=>{if(!e.alive)return;e.x=e.home+Math.sin(elapsed*1.5+e.phase)*e.range;if(overlap(player,e,30,42))hitPlayer();});
 if(boomerang){const b=boomerang;b.age+=dt;b.angle+=dt*15;
 if(b.phase==='out'){b.x+=b.vx;b.y+=b.vy+Math.sin(b.age*8)*1.3;if(b.x<0||b.x>W||b.age>1.1)b.phase='return';}
 if(b.phase==='return'){const dx=player.x+player.w/2-b.x,dy=player.y+player.h/2-b.y,dist=Math.hypot(dx,dy)||1;b.x+=dx/dist*10;b.y+=dy/dist*10;if(dist<24){boomerang=null;beep(620);}}
 enemies.forEach(e=>{if(e.alive&&Math.hypot(b.x-e.x,b.y-(e.y+18))<31){e.alive=false;score+=100;spawnBurst(e.x,e.y,'#ff6b9a',15);beep(190);}});
 items.forEach(it=>{if(!it.got&&Math.hypot(b.x-it.x,b.y-it.y)<30){it.got=true;rescued++;score+=250;spawnBurst(it.x,it.y,'#61e7e1',18);beep(900);}});
 if(b.age>4)boomerang=null;
 }
 items.forEach(it=>{if(!it.got&&Math.hypot(player.x+player.w/2-it.x,player.y+player.h/2-it.y)<30){it.got=true;rescued++;score+=250;spawnBurst(it.x,it.y,'#61e7e1',18);beep(900);}});
 particles=particles.filter(p=>p.life>0);particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.12;p.life-=dt;});
 updateHud();
 if(rescued>=required&&enemies.every(e=>!e.alive)){
 if(level===1){state='between';showOverlay('Level 1 cleared!','Great boomerang control. Level 2 adds moving platforms and a 75-second countdown.','Enter level 2',()=>{level=2;resetLevel();});}
 else{state='won';saveBestScore();const best=Math.max(score,Number(localStorage.getItem('boomerangRescueBest')||0));showOverlay('Rescue complete!','You defeated every enemy and rescued all trapped friends. Score: '+score+' · Best: '+best,'Play again',startMission);}
 }
}
function overlap(a,b,padX=0,padY=0){return a.x<b.x+(b.w||30)+padX&&a.x+a.w>b.x-padX&&a.y<b.y+(b.h||36)+padY&&a.y+a.h>b.y-padY;}
function draw(){
 ctx.clearRect(0,0,W,H);
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,level===1?'#182d4a':'#211f3d');sky.addColorStop(1,'#0d1726');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // distant silhouettes and stars
 for(let i=0;i<30;i++){ctx.fillStyle='#d9e8ff';ctx.globalAlpha=.12+(i%4)*.05;ctx.beginPath();ctx.arc((i*137)%W,(i*71)%300,1.5,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 ctx.fillStyle='#172b3a';ctx.beginPath();ctx.moveTo(0,420);for(let x=0;x<=W;x+=80)ctx.lineTo(x,390+Math.sin(x*.013)*30);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
 platforms.forEach((p,i)=>{ctx.fillStyle=p.moving?'#5b607d':'#344c5a';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle='#61e7e1';ctx.fillRect(p.x,p.y,p.w,4);});
 // rescued object
 items.forEach(it=>{if(it.got)return;ctx.save();ctx.translate(it.x,it.y);ctx.shadowColor='#61e7e1';ctx.shadowBlur=18;ctx.fillStyle='#61e7e1';ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#14313a';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText('!',0,6);ctx.restore();});
 enemies.forEach(e=>{if(!e.alive)return;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='#ff6b9a';ctx.beginPath();ctx.roundRect(-16,0,32,38,10);ctx.fill();ctx.fillStyle='#331c34';ctx.fillRect(-9,10,5,7);ctx.fillRect(4,10,5,7);ctx.fillStyle='#ffd166';ctx.fillRect(-6,25,12,4);ctx.restore();});
 // player flickers briefly after taking damage
 if(player&&player.dashTime>0){ctx.globalAlpha=.25;ctx.fillStyle='#61e7e1';ctx.fillRect(player.x-8,player.y+4,player.w+8,player.h-8);ctx.globalAlpha=1;}
 if(player&&!(player.invuln>0&&Math.floor(elapsed*15)%2===0)){ctx.save();ctx.translate(player.x+player.w/2,player.y+player.h/2);ctx.scale(player.face,1);ctx.fillStyle='#f3f7ff';ctx.beginPath();ctx.roundRect(-17,-24,34,48,9);ctx.fill();ctx.fillStyle='#61e7e1';ctx.fillRect(-10,-12,20,9);ctx.fillStyle='#26364a';ctx.fillRect(4,-10,4,5);ctx.fillStyle='#ffd166';ctx.fillRect(-15,16,12,8);ctx.fillRect(3,16,12,8);ctx.restore();}
 if(boomerang){ctx.save();ctx.translate(boomerang.x,boomerang.y);ctx.rotate(boomerang.angle);ctx.strokeStyle='#ffd166';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.arc(0,0,17,-.85,.85);ctx.stroke();ctx.restore();}
 particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,5,5);});ctx.globalAlpha=1;
 // subtle level label
 ctx.fillStyle='#dce7f7';ctx.globalAlpha=.65;ctx.font='14px system-ui';ctx.fillText(level===1?'LEVEL 1 · TRAINING GROVE':'LEVEL 2 · TIMED RUINS',22,28);ctx.fillStyle='#ff6b9a';ctx.font='bold 18px system-ui';ctx.fillText('♥ '.repeat(Math.max(0,player.lives)),W-100,30);ctx.globalAlpha=1;ctx.fillStyle='#dce7f7';ctx.globalAlpha=.5;ctx.font='12px system-ui';ctx.fillText('SHIFT DASH · ESC PAUSE',22,48);ctx.globalAlpha=1;
}
function loop(t){const dt=Math.min((t-lastTime)/1000||0,.033);lastTime=t;if(state==='playing')update(dt);draw();requestAnimationFrame(loop);}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup',' '].includes(k))e.preventDefault();if(k==='escape'){pauseGame();return;}keys.add(k);if([' ','arrowup','w'].includes(k))jump();if(k==='j')throwBoomerang();if(k==='shift')dash();if(k==='r'&&state!=='menu')restart();});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
canvas.addEventListener('pointerdown',e=>{if(state==='playing'){const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*W;if(x<player.x)player.face=-1;else if(x>player.x+player.w)player.face=1;throwBoomerang();}});
$('startBtn').onclick=startMission;$('restartBtn').onclick=restart;
$('muteBtn').onclick=()=>{muted=!muted;$('muteBtn').textContent='Sound: '+(muted?'Off':'On');$('muteBtn').setAttribute('aria-pressed',String(!muted));if(!muted)beep(520);};
resetLevel();state='menu';showOverlay('Boomerang Rescue','Use your boomerang to defeat every enemy and recover the trapped objects. Complete both levels!','Start mission',startMission);
requestAnimationFrame(loop);
})();
