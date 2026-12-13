(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const WORLD = { w: 1000, h: 550 };
  const COLORS = ['#71875d', '#a75e46', '#b68c4a', '#768b83', '#8d8060'];
  const state = {
    agents: [], food: [], patches: [], history: [], champions: [],
    paused: false, speed: 2, selected: null, generation: 1, births: 0, deaths: 0,
    elapsed: 0, simTime: 0, lastFrame: 0, foodClock: 0, serial: 1,
    imported: null, view: 'habitat', peakAge: 0, runNo: 1, season: 0,
    lastUI: 0,
  };
  const canvas = $('#world');
  const ctx = canvas.getContext('2d');
  const chart = $('#population-chart');
  const chartCtx = chart.getContext('2d');
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const sigmoid = n => 1 / (1 + Math.exp(-clamp(n, -12, 12)));
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const palette = ['#71875d','#a75e46','#b68c4a','#768b83','#8d8060'];

  function randomGenome() {
    return {
      version: 1,
      name: pick(['Mossback','Amberling','Riverkin','Fernrunner','Redcap','Siltwalker','Thornlet']),
      morphology: { size: rand(4.5, 7.8), speed: rand(1.05, 2.1), vision: rand(85, 175), color: Math.floor(rand(0, palette.length)), pattern: Math.random() },
      physiology: { metabolism: rand(.62, 1.18), efficiency: rand(.75, 1.2), longevity: rand(1.05, 1.9) },
      diet: { aggression: rand(.08, .73), forage: rand(.45, .95) },
      brain: { input: 6, hidden: 8, output: 4, w1: Array.from({length:48},()=>rand(-1.15,1.15)), b1: Array.from({length:8},()=>rand(-.4,.4)), w2: Array.from({length:32},()=>rand(-1.15,1.15)), b2: Array.from({length:4},()=>rand(-.4,.4)) }
    };
  }
  function mutate(parent) {
    const g = JSON.parse(JSON.stringify(parent));
    g.name = Math.random() < .22 ? pick(['Mossback','Amberling','Riverkin','Fernrunner','Redcap','Siltwalker','Thornlet']) : g.name;
    const scalar = (obj,key,amount,min,max) => { if(Math.random()<.32) obj[key]=clamp(obj[key]+rand(-amount,amount),min,max); };
    scalar(g.morphology,'size',.8,3.7,10);
    scalar(g.morphology,'speed',.22,.65,2.8);
    scalar(g.morphology,'vision',19,55,230);
    scalar(g.morphology,'pattern',.2,0,1);
    scalar(g.physiology,'metabolism',.12,.48,1.5);
    scalar(g.physiology,'efficiency',.13,.55,1.5);
    scalar(g.physiology,'longevity',.18,.7,2.5);
    scalar(g.diet,'aggression',.14,0,1);
    scalar(g.diet,'forage',.12,.1,1);
    if(Math.random()<.12) g.morphology.color=Math.floor(rand(0,palette.length));
    for(const key of ['w1','b1','w2','b2']) g.brain[key]=g.brain[key].map(v=>Math.random()<.22?clamp(v+rand(-.55,.55),-2.8,2.8):v);
    return g;
  }
  function randomSpot(pad=18) { return {x:rand(pad,WORLD.w-pad),y:rand(pad,WORLD.h-pad)}; }
  function addFood(x,y,kind='berry') { state.food.push({x,y,kind,age:0,phase:rand(0,6.28)}); }
  function addAgent(genome=randomGenome(),generation=1,position=randomSpot()) {
    const g = genome;
    const a = { id:state.serial++,genome:g,x:position.x,y:position.y,vx:rand(-.3,.3),vy:rand(-.3,.3),energy:rand(.68,.86),age:0,children:0,generation,cooldown:rand(1,6),heading:rand(0,6.28),selected:false,fitness:0 };
    state.agents.push(a); return a;
  }
  function seedWorld() {
    state.agents=[];state.food=[];state.champions=[];state.history=[];state.births=0;state.deaths=0;state.elapsed=0;state.simTime=0;state.foodClock=0;state.serial=1;state.selected=null;state.peakAge=0;state.generation=1;
    state.patches=Array.from({length:17},()=>({x:rand(20,WORLD.w-20),y:rand(20,WORLD.h-20),rx:rand(22,76),ry:rand(14,51),tone:Math.random(),rotation:rand(-.2,.2)}));
    for(let i=0;i<42;i++){
      const g=randomGenome();
      if(i<27)g.diet.aggression=rand(.05,.38); else if(i<36)g.diet.aggression=rand(.34,.62); else g.diet.aggression=rand(.65,.9);
      addAgent(g,1);
    }
    for(let i=0;i<58;i++){const p=randomSpot();addFood(p.x,p.y,Math.random()<.18?'seed':'berry')}
    state.history.push({time:0,pop:state.agents.length});
    $('#run-id').textContent=`BW—${String(state.runNo).padStart(2,'0')}`;
    updateUI();
  }
  function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
  function think(a,foods,threats){
    let nearFood=null,fd=Infinity;for(const f of foods){const d=distance(a,f);if(d<fd){fd=d;nearFood=f}}
    let nearThreat=null,td=Infinity;const hunting=a.genome.diet.aggression>.62;
    for(const t of threats){if(t===a)continue;const related=hunting?t.genome.diet.aggression<.52:t.genome.diet.aggression>.62;if(!related)continue;const d=distance(a,t);if(d<td){td=d;nearThreat=t}}
    const g=a.genome, vision=g.morphology.vision;
    const input=[a.energy/1.6,nearFood?clamp((nearFood.x-a.x)/vision,-1,1):0,nearFood?clamp((nearFood.y-a.y)/vision,-1,1):0,nearThreat?clamp((nearThreat.x-a.x)/vision,-1,1):0,nearThreat?clamp((nearThreat.y-a.y)/vision,-1,1):0,clamp(a.age/(g.physiology.longevity*100),0,1)];
    const hidden=g.brain.b1.map((b,j)=>Math.tanh(b+input.reduce((s,v,i)=>s+v*g.brain.w1[j*6+i],0)));
    const out=g.brain.b2.map((b,j)=>Math.tanh(b+hidden.reduce((s,v,i)=>s+v*g.brain.w2[j*4+i],0)));
    const steerX=out[0]+(nearFood&&fd<vision?((nearFood.x-a.x)/Math.max(fd,1))*.65:0)-(nearThreat&&td<vision*.7?((nearThreat.x-a.x)/Math.max(td,1))*.9:0);
    const steerY=out[1]+(nearFood&&fd<vision?((nearFood.y-a.y)/Math.max(fd,1))*.65:0)-(nearThreat&&td<vision*.7?((nearThreat.y-a.y)/Math.max(td,1))*.9:0);
    return {x:clamp(steerX,-1,1),y:clamp(steerY,-1,1),eat:sigmoid(out[2]*2),mate:sigmoid(out[3]*2),food:nearFood,foodDistance:fd,threat:nearThreat,threatDistance:td};
  }
  function updateAgent(a,dt,food,stateObj=state){
    const g=a.genome; a.age+=dt; a.cooldown=Math.max(0,a.cooldown-dt);
    const thought=think(a,food,stateObj.agents);
    const acceleration=g.morphology.speed*.8;
    a.vx=(a.vx+thought.x*acceleration*dt*7)*.965;
    a.vy=(a.vy+thought.y*acceleration*dt*7)*.965;
    const vmax=g.morphology.speed*1.8;
    const vel=Math.hypot(a.vx,a.vy);if(vel>vmax){a.vx=a.vx/vel*vmax;a.vy=a.vy/vel*vmax}
    a.x=clamp(a.x+a.vx*dt*23,7,WORLD.w-7);a.y=clamp(a.y+a.vy*dt*23,7,WORLD.h-7);
    if(vel>.04)a.heading=Math.atan2(a.vy,a.vx);
    a.energy-=dt*(.0078*g.physiology.metabolism+g.morphology.size*.00055);
    const mouth=g.morphology.size+4;
    if(thought.food&&thought.foodDistance<mouth+3&&thought.eat>.28&&a.energy<1.7){
      const index=food.indexOf(thought.food);if(index>=0){food.splice(index,1);a.energy=Math.min(2,a.energy+(.29+g.physiology.efficiency*.17)*(.75+g.diet.forage*.5)*(thought.food.kind==='seed'?1.16:1));a.fitness+=2}
    }
    if(g.diet.aggression>.62&&thought.threat&&thought.threatDistance<mouth+5&&thought.eat>.58){
      const prey=thought.threat;prey.energy-=dt*.38;a.energy=Math.min(2,a.energy+dt*.16);if(prey.energy<=0) a.fitness+=8;
    }
    if(a.energy>1.15&&a.cooldown===0&&stateObj.agents.length<120&&(thought.mate>.53||a.energy>1.72)){
      a.energy-=.47; a.children++;a.cooldown=rand(8,14);
      const babyGenome=mutate(g);const baby=addAgentTo(stateObj,babyGenome,a.generation+1,{x:clamp(a.x+rand(-15,15),10,WORLD.w-10),y:clamp(a.y+rand(-15,15),10,WORLD.h-10)});
      baby.energy=.58;stateObj.births++;stateObj.generation=Math.max(stateObj.generation,baby.generation);a.fitness+=12;
      trackChampion(a,stateObj);
    }
    if(a.age>g.physiology.longevity*190||a.energy<=0){a.energy=-1;}
  }
  function addAgentTo(s,genome,generation,pos){
    const a={id:s.serial++,genome,x:pos.x,y:pos.y,vx:rand(-.3,.3),vy:rand(-.3,.3),energy:.62,age:0,children:0,generation,cooldown:rand(4,10),heading:rand(0,6.28),fitness:0};s.agents.push(a);return a;
  }
  function trackChampion(a,s=state){
    const item={genome:JSON.parse(JSON.stringify(a.genome)),generation:a.generation,fitness:a.fitness+a.age*.1,age:a.age,children:a.children,color:a.genome.morphology.color,name:a.genome.name,id:a.id};
    if(!s.champions.some(x=>x.id===a.id))s.champions.push(item);else{const idx=s.champions.findIndex(x=>x.id===a.id);if(item.fitness>s.champions[idx].fitness)s.champions[idx]=item}
    s.champions.sort((x,y)=>y.fitness-x.fitness);s.champions=s.champions.slice(0,12);
  }
  function tick(dt){
    state.simTime+=dt;state.elapsed+=dt;
    for(let i=state.agents.length-1;i>=0;i--){
      const a=state.agents[i];updateAgent(a,dt,state.food,state);
      if(a.energy<=0){trackChampion(a);state.deaths++;state.peakAge=Math.max(state.peakAge,a.age);if(state.selected===a)state.selected=null;state.agents.splice(i,1)}
    }
    state.foodClock+=dt;
    while(state.foodClock>=1){state.foodClock--;if(state.food.length<105){const count=state.food.length<30?3:2;for(let i=0;i<count;i++){const p=randomSpot();addFood(p.x,p.y,Math.random()<.12?'seed':'berry')}}}
    if(!stateObj.arena&&state.agents.length<8&&state.food.length>10){const parent=state.champions[0]?.genome||randomGenome();for(let i=0;i<5;i++){const g=mutate(parent);addAgent(g,(state.generation||1)+1,randomSpot())}state.generation++;}
    if(state.simTime%2<dt){state.history.push({time:state.simTime,pop:state.agents.length});if(state.history.length>100)state.history.shift();}
    state.season=Math.floor(state.simTime/90)%4;
  }
  function paintTerrain(){
    ctx.fillStyle='#dce2d1';ctx.fillRect(0,0,WORLD.w,WORLD.h);
    for(const p of state.patches){ctx.beginPath();ctx.ellipse(p.x,p.y,p.rx,p.ry,p.rotation,0,Math.PI*2);ctx.fillStyle=p.tone<.35?'rgba(120,139,100,.12)':p.tone<.7?'rgba(245,241,220,.25)':'rgba(171,154,111,.10)';ctx.fill()}
    ctx.strokeStyle='rgba(83,111,72,.16)';ctx.lineWidth=1;
    for(let i=0;i<145;i++){const x=(i*137.51)%WORLD.w,y=(i*79.91)%WORLD.h;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand(-2,2),y-rand(2,7));ctx.stroke()}
    ctx.strokeStyle='rgba(110,121,96,.2)';ctx.setLineDash([2,9]);ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(WORLD.w*.49,WORLD.h*.5,WORLD.w*.43,WORLD.h*.43,.04,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  }
  function drawFood(f){
    ctx.save();ctx.translate(f.x,f.y);
    if(f.kind==='seed'){ctx.rotate(.65);ctx.fillStyle='#b68c4a';ctx.beginPath();ctx.ellipse(0,0,3,5,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(0,3);ctx.stroke()}
    else{ctx.fillStyle='#a75e46';ctx.beginPath();ctx.arc(0,0,4.2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e9cfaa';ctx.beginPath();ctx.arc(-1.2,-1.2,1.1,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#71875d';ctx.beginPath();ctx.moveTo(0,-4);ctx.quadraticCurveTo(1,-7,4,-6);ctx.stroke()}
    ctx.restore();
  }
  function drawAgent(a){
    const g=a.genome, size=g.morphology.size, color=palette[g.morphology.color%palette.length];
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.heading);
    if(g.diet.aggression>.62){ctx.strokeStyle='rgba(70,61,43,.5)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,size+3,0,Math.PI*2);ctx.stroke()}
    ctx.fillStyle=color;ctx.strokeStyle='rgba(40,53,45,.54)';ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(0,0,size*1.25,size*.86,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(g.morphology.pattern>.52){ctx.strokeStyle='rgba(244,235,210,.72)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-size*.5,-size*.48);ctx.lineTo(-size*.15,size*.48);ctx.moveTo(size*.12,-size*.5);ctx.lineTo(size*.45,size*.35);ctx.stroke()}
    ctx.fillStyle='#27352d';ctx.beginPath();ctx.arc(size*.58,-size*.22,Math.max(1,size*.12),0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,size*.2);ctx.beginPath();ctx.moveTo(-size,0);ctx.lineTo(-size*1.75,Math.sin(a.age*1.6)*size*.3);ctx.stroke();
    if(a===state.selected){ctx.strokeStyle='#f5f0df';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,size*1.8,size*1.45,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#495c43';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,size*2.05,size*1.67,0,0,Math.PI*2);ctx.stroke()}
    ctx.restore();
  }
  function draw(){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.setTransform(w/WORLD.w,0,0,h/WORLD.h,0,0);paintTerrain();for(const f of state.food)drawFood(f);for(const a of state.agents)drawAgent(a);
    drawChart();
  }
  function drawChart(){
    const r=chart.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!r.width)return;
    if(chart.width!==Math.round(r.width*d)||chart.height!==Math.round(r.height*d)){chart.width=Math.round(r.width*d);chart.height=Math.round(r.height*d)}
    chartCtx.setTransform(d,0,0,d,0,0);chartCtx.clearRect(0,0,r.width,r.height);
    const points=state.history;if(points.length<2){chartCtx.strokeStyle='#a75e46';chartCtx.beginPath();chartCtx.moveTo(0,r.height*.68);chartCtx.lineTo(r.width,r.height*.68);chartCtx.stroke();return}
    const max=Math.max(12,...points.map(x=>x.pop));chartCtx.beginPath();points.forEach((p,i)=>{const x=i/(points.length-1)*r.width,y=r.height-4-(p.pop/max)*(r.height-9);if(i===0)chartCtx.moveTo(x,y);else chartCtx.lineTo(x,y)});chartCtx.strokeStyle='#71875d';chartCtx.lineWidth=1.7;chartCtx.stroke();
    const p=points[points.length-1];chartCtx.fillStyle='#a75e46';chartCtx.beginPath();chartCtx.arc(r.width-1,r.height-4-(p.pop/max)*(r.height-9),2.5,0,Math.PI*2);chartCtx.fill();
  }
  function frame(now){
    if(!state.lastFrame)state.lastFrame=now;
    const delta=Math.min(.05,(now-state.lastFrame)/1000);state.lastFrame=now;
    if(!state.paused){const steps=Math.ceil(state.speed);for(let i=0;i<steps;i++)tick(delta*state.speed/steps)}
    if(now-state.lastUI>350){updateUI();state.lastUI=now}
    draw();requestAnimationFrame(frame);
  }
  function fitness(a){return Math.round((a.fitness||0)+(a.age||0)*.12+(a.children||0)*8+(a.energy||0)*9)}
  function bestAgent(){return [...state.agents].sort((a,b)=>fitness(b)-fitness(a))[0]||null}
  function updateUI(){
    const n=state.agents.length;$('#rail-pop').textContent=n;$('#metric-pop').innerHTML=`${n} <small>indivíduos</small>`;
    $('#generation-value').textContent=String(state.generation).padStart(2,'0');$('#metric-generation').textContent=String(state.generation).padStart(2,'0');
    $('#seed-count').textContent=state.food.length;$('#food-ratio').textContent=`${Math.round(clamp(state.food.length/Math.max(n*2.8,1)*100,0,99))}%`;
    const colors=palette.map((_,i)=>state.agents.filter(a=>a.genome.morphology.color%palette.length===i).length);
    $('#population-bars').replaceChildren(...colors.filter(Boolean).map(c=>{const e=document.createElement('i');e.style.flex=String(c);return e}));
    const lineages=new Set(state.agents.map(a=>a.genome.morphology.color));$('#lineage-count').textContent=String(lineages.size).padStart(2,'0');
    $('#metric-age').innerHTML=`${Math.floor(state.peakAge)} <small>seg</small>`;$('#metric-births').textContent=`+${state.births}`;
    const min=Math.floor(state.simTime/60),sec=Math.floor(state.simTime%60);$('#clock-value').textContent=`${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
    const day=Math.floor(state.simTime/90)+1,part=['MANHÃ','TARDE','ENTARDECER','NOITE'][Math.floor((state.simTime%90)/22.5)];$('#season-label').textContent=`DIA ${String(day).padStart(2,'0')} · ${part}`;
    $('#population-delta').textContent=state.births?`${state.births} nascimentos · ${state.deaths} perdas`:'equilíbrio em observação';
    $('#run-status').textContent=state.paused?'CAMPO EM PAUSA':'OBSERVANDO O CAMPO';
    $('#play-toggle').textContent=state.paused?'▶':'Ⅱ';
    renderInspector();
    if(state.view==='lineage')renderLineages();
    updateArenaLabel();
  }
  function renderInspector(){
    const a=state.selected;
    if(!a){$('#inspector-title').innerHTML='Uma população,<br>várias apostas.';$('#inspector-intro').textContent='Selecione uma criatura no campo para ler seu genoma e observar o cérebro em funcionamento.';$('#specimen-card').innerHTML='<div class="specimen-empty"><div class="empty-orbit">✳</div><span>ESCOLHA UM ORGANISMO<br>PARA ABRIR O REGISTRO</span></div>';$('#trait-list').innerHTML='<div class="trait-placeholder">Os dados aparecem quando você seleciona uma criatura.</div>';return}
    $('#inspector-title').textContent=a.genome.name;$('#inspector-intro').textContent=`Indivíduo #${String(a.id).padStart(3,'0')} · geração ${a.generation} · ${a.age<1?'recém-nascido':Math.floor(a.age)+' s no campo'}`;
    const col=palette[a.genome.morphology.color%palette.length],size=36+a.genome.morphology.size*3;
    $('#specimen-card').innerHTML=`<div class="creature-portrait"><div class="portrait-body" style="width:${size}px;height:${size*.78}px;background:${esc(col)};transform:rotate(${Math.round(a.heading*18)}deg)"><i class="portrait-eye"></i></div><span class="portrait-caption">BW-G${String(a.generation).padStart(2,'0')} · #${String(a.id).padStart(3,'0')}</span></div>`;
    const g=a.genome,traits=[['VISÃO',g.morphology.vision/2.3,Math.round(g.morphology.vision)],['VELOCIDADE',g.morphology.speed/2.8*100,g.morphology.speed.toFixed(1)],['EFICIÊNCIA',g.physiology.efficiency/1.5*100,Math.round(g.physiology.efficiency*100)+'%'],['AGRESSIVIDADE',g.diet.aggression*100,Math.round(g.diet.aggression*100)+'%'],['LONGEVIDADE',g.physiology.longevity/2.5*100,Math.round(g.physiology.longevity*100)+'%']];
    $('#trait-list').innerHTML=traits.map(([name,v,label])=>`<div class="trait-row"><span class="trait-label">${name}</span><div class="trait-track"><i style="width:${clamp(v,3,100)}%;background:${name==='AGRESSIVIDADE'? '#a75e46':'#71875d'}"></i></div><span class="trait-value">${label}</span></div>`).join('');
    $$('.brain-links path').forEach((path,i)=>{path.style.opacity=String(.22+Math.abs(g.brain.w1[i%g.brain.w1.length])*.45);path.style.stroke=(g.brain.w1[i%g.brain.w1.length]>0)?'#71875d':'#a75e46'});
  }
  function downloadGenome(a){
    if(!a){toast('Ainda não há uma criatura para exportar.');return}
    const documentData={format:'bioweave-genome',version:1,createdAt:new Date().toISOString(),creature:{name:a.genome.name,generation:a.generation,fitness:fitness(a),ageSeconds:Math.floor(a.age),offspring:a.children,genome:a.genome}};
    const blob=new Blob([JSON.stringify(documentData,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`bioweave-${a.genome.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-g${a.generation}.json`;link.click();URL.revokeObjectURL(url);toast('Genoma salvo em JSON.');
  }
  function validateGenome(data){
    const g=data?.creature?.genome||data?.genome;
    if(data?.format!=='bioweave-genome'||data?.version!==1||!g||g.brain?.w1?.length!==48||g.brain?.w2?.length!==32||g.brain?.b1?.length!==8||g.brain?.b2?.length!==4||!g.morphology||!g.physiology||!g.diet)throw new Error('Arquivo não corresponde a um genoma BioWeave v1.');
    return {genome:g,name:data.creature?.name||g.name||'Visitante'};
  }
  function loadGenomeFile(file){
    const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(reader.result),valid=validateGenome(parsed);state.imported=valid;$('#arena-imported-name').textContent=valid.name;$('#arena-imported-detail').textContent=`Genoma v1 · ${Math.round(valid.genome.morphology.vision)} de visão · mutações preservadas.`;$('#arena-imported').textContent='✳';$('#arena-imported').style.color=palette[valid.genome.morphology.color%palette.length];$('#arena-run').disabled=false;showView('arena');toast('Genoma importado para a arena.')}catch(e){toast(e.message||'Falha ao ler o arquivo.')}finally{$('#genome-file').value=''}};reader.readAsText(file);
  }
  function renderLineages(){
    const host=$('#lineage-list'),entries=[...state.champions];
    for(const a of state.agents)if(!entries.some(c=>c.id===a.id))entries.push({id:a.id,genome:a.genome,generation:a.generation,fitness:fitness(a),age:a.age,children:a.children,name:a.genome.name,color:a.genome.morphology.color});
    entries.sort((a,b)=>b.fitness-a.fitness);
    if(!entries.length){host.innerHTML='<div class="trait-placeholder">Nenhuma linhagem registrada nesta sessão.</div>';return}
    host.innerHTML=entries.slice(0,12).map((a,i)=>`<article class="lineage-card"><div class="lineage-card-top"><span>REGISTRO ${String(i+1).padStart(2,'0')}</span><span>G${String(a.generation).padStart(2,'0')} · BW-${String(a.id).padStart(3,'0')}</span></div><div class="lineage-mark" style="color:${palette[a.color%palette.length]}">✳</div><h3>${esc(a.name)}</h3><p>Índice de adaptação ${Math.round(a.fitness)} · ${a.children||0} descendentes</p><button data-export-id="${a.id}">EXPORTAR GENOMA ↓</button></article>`).join('');
    $$('[data-export-id]',host).forEach(btn=>btn.addEventListener('click',()=>{const id=Number(btn.dataset.exportId);const a=state.agents.find(x=>x.id===id);const c=state.champions.find(x=>x.id===id);downloadGenome(a|| (c?{genome:c.genome,id:c.id,generation:c.generation,age:c.age,children:c.children,fitness:c.fitness}:null))}));
  }
  function updateArenaLabel(){const b=bestAgent();$('#arena-local-detail').textContent=b?`${b.genome.name} · ${b.children} descendentes · G${b.generation}.`:'A reserva está sem organismos.'}
  function isolatedArena(gA,gB){
    const s={agents:[],food:[],serial:1,champions:[],generation:1,births:0,arena:true};
    const aa=addAgentTo(s,JSON.parse(JSON.stringify(gA)),1,{x:315,y:275}),bb=addAgentTo(s,JSON.parse(JSON.stringify(gB)),1,{x:685,y:275});aa.energy=bb.energy=1.25;aa.cooldown=bb.cooldown=10000;
    for(let i=0;i<95;i++)s.food.push({x:rand(110,890),y:rand(55,495),kind:Math.random()<.15?'seed':'berry'});
    for(let t=0;t<1500;t++){
      for(const a of [...s.agents]){updateAgent(a,.08,s.food,s);if(a.energy<=0){const ix=s.agents.indexOf(a);if(ix>=0)s.agents.splice(ix,1)}}
      if(t%18===0&&s.food.length<75)for(let j=0;j<3;j++)s.food.push({x:rand(60,940),y:rand(40,510),kind:'berry'});
    }
    const score=a=>Math.max(0,Math.round(a.fitness+a.energy*28+a.age*.24+a.children*11));
    return {a:score(aa),b:score(bb),aliveA:aa.energy>0,aliveB:bb.energy>0};
  }
  function runArena(){
    const a=bestAgent();if(!state.imported||!a){toast('A arena precisa de uma criatura local e um DNA importado.');return}
    const btn=$('#arena-run');btn.disabled=true;btn.textContent='COMPARANDO…';$('#arena-result').textContent='Dois organismos, mesma reserva e as mesmas condições iniciais.';
    setTimeout(()=>{const r=isolatedArena(a.genome,state.imported.genome);let winner=r.a===r.b?'empate':r.a>r.b?'linhagem local':'genoma importado';$('#arena-result').textContent=`Resultado desta rodada: ${winner.toUpperCase()} · local ${r.a} pts${r.aliveA?' (sobreviveu)':' (não sobreviveu)'} · importado ${r.b} pts${r.aliveB?' (sobreviveu)':' (não sobreviveu)'}. Pontuação é heurística, não mede aptidão biológica real.`;btn.disabled=false;btn.textContent='RODAR NOVA COMPARAÇÃO ↗'},30);
  }
  function showView(view){state.view=view;$('#habitat-page').classList.toggle('hidden',view!=='habitat');$('#lineage-page').classList.toggle('hidden',view!=='lineage');$('#arena-page').classList.toggle('hidden',view!=='arena');$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===view));if(view==='lineage')renderLineages();if(view==='arena')updateArenaLabel()}
  function toast(message){const node=$('#toast');node.textContent=message;node.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>node.classList.remove('show'),2700)}
  $('#play-toggle').addEventListener('click',()=>{state.paused=!state.paused;updateUI()});
  $('#step-button').addEventListener('click',()=>{if(!state.paused)state.paused=true;for(let i=0;i<18;i++)tick(.04);updateUI();draw()});
  $$('.speed-option').forEach(b=>b.addEventListener('click',()=>{state.speed=Number(b.dataset.speed);$$('.speed-option').forEach(x=>x.classList.toggle('selected',x===b))}));
  $('#reset-button').addEventListener('click',()=>{state.runNo++;seedWorld();toast('Novo ecossistema iniciado.')});
  $('#export-button').addEventListener('click',()=>{const a=bestAgent();if(a)downloadGenome(a);else if(state.champions[0]){const c=state.champions[0];downloadGenome({genome:c.genome,generation:c.generation,age:c.age,children:c.children,fitness:c.fitness,id:c.id})}else toast('Ainda não há linhagens para exportar.')});
  $('#export-selected').addEventListener('click',()=>downloadGenome(state.selected));
  $('#genome-file').addEventListener('change',e=>{const f=e.target.files?.[0];if(f)loadGenomeFile(f)});
  $('#help-button').addEventListener('click',()=>$('#field-dialog').showModal());
  $('#clear-selection').addEventListener('click',()=>{state.selected=null;renderInspector();draw()});
  $('#arena-run').addEventListener('click',runArena);
  $$('.nav-item').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.page)));
  canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*WORLD.w,y=(e.clientY-r.top)/r.height*WORLD.h;let best=null,dmin=25;for(const a of state.agents){const d=Math.hypot(a.x-x,a.y-y);if(d<dmin){dmin=d;best=a}}state.selected=best;renderInspector();draw()});
  window.addEventListener('resize',draw);
  seedWorld();requestAnimationFrame(frame);
})();
