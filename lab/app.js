(() => {
  'use strict';
  const projects=window.portfolioCases;
  const home=document.querySelector('#home-view');
  const details=document.querySelector('#detail-view');
  const grid=document.querySelector('#project-grid');
  const jobRoles=home.querySelector('.job-roles ul');
  for(const role of window.portfolioJobRoles){
    const item=document.createElement('li');
    item.textContent=role;
    jobRoles.append(item);
  }
  let mounted=null;
  let detachFlow;
  document.querySelector('.skip').addEventListener('click',event=>{
    event.preventDefault();document.querySelector('#main').focus();document.querySelector('#main').scrollIntoView();
  });
  const coreTech=project=>window.portfolioProjectTech?.[project.id]||[];
  const escapeText=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function techNames(project){
    const entries=coreTech(project);
    const names=entries.length?entries.map(item=>item.name):project.tags;
    return '<div class="lab-tech-names"><strong>核心技术</strong><ul aria-label="核心技术">'+
      names.map(name=>'<li>'+escapeText(name)+'</li>').join('')+'</ul></div>';
  }
  function techBreakdown(project){
    const entries=coreTech(project);
    if(!entries.length)return '';
    return '<section class="tech-section lab-tech-breakdown"><h3>核心技术与应用</h3><dl>'+
      entries.map(({name,detail})=>'<div><dt>'+escapeText(name)+'</dt><dd>'+escapeText(detail)+'</dd></div>').join('')+
      '</dl></section>';
  }
  const thumbnail=project=>{
    if(project.id==='pallet')return '<img class="pallet-card-image" src="../preview/media/project-pallet.webp" width="827" height="475" loading="lazy" alt="现场检测画面中的托盘前沿和三个脚块">';
    if(project.id==='vision' && window.fgStudy?.samples?.length){
      const study=window.fgStudy;
      const cover=study.coverIds?.map(id=>study.samples.find(s=>s.id===id)).filter(Boolean)||[];
      if(cover.length)return '<div class="fg-cover" aria-hidden="true">'+cover.map(s=>'<img loading="lazy" alt="" src="'+(window.studyOfflineImages?.[s.image.path]||s.image.path)+'">').join('')+'</div>';
    }
    if(project.id!=='retail')return '<canvas data-art="'+project.id+'" width="760" height="324" aria-hidden="true"></canvas>';
    const study=window.productStudy;
    return '<div class="rr-thumb" aria-hidden="true">'+study.samples.slice(0,3).map(s=>{
      const img=study.images[s.id].path;
      return '<img loading="lazy" alt="" src="'+(window.studyOfflineImages?.[img]||img)+'">';
    }).join('')+'</div>';
  };
  const card=project=>'<article class="project-card" data-group="'+project.group+'">'+
    '<a class="thumb-link" href="#project/'+project.id+'/demo" aria-label="体验'+project.title+'">'+thumbnail(project)+'</a>'+
    '<div class="card-body"><div class="card-meta"><span>'+project.type+'</span><span>'+project.org+'</span></div><h3><a href="#project/'+project.id+'/demo">'+project.title+'</a></h3><p>'+project.summary+'</p>'+
    techNames(project)+'</div><div class="card-actions"><a href="#project/'+project.id+'/demo"><span class="play-icon" aria-hidden="true"></span>'+(project.id==='pallet'?'观看现场演示':'运行演示')+'</a><a href="#project/'+project.id+'/tech">技术拆解</a></div></article>';
  grid.innerHTML=projects.map(card).join('');
  function illustration(canvas){
    const g=canvas.getContext('2d'); if(!g)return;
    const w=380,h=162; g.scale(2,2);
    const rect=(x,y,width,height,color,r=0)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,width,height,r);g.fill();};
    const pen=(x,y,ex,ey,color,width=1)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();};
    const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
    const label=(s,x,y,color,size=10,bold=false)=>{g.fillStyle=color;g.font=(bold?'600 ':'')+size+'px Consolas, monospace';g.fillText(s,x,y);};
    const mesh=(color,pitch)=>{for(let x=0;x<w;x+=pitch)for(let y=0;y<h;y+=pitch)dot(x,y,.68,color);};
    const kind=canvas.dataset.art;
    if(kind==='service'){
      rect(0,0,w,h,'#222a2c');mesh('#465054',13);
      const paths=[[[13,83],[65,83]],[[126,83],[150,83],[150,46],[199,46]],[[126,83],[150,83],[150,112],[199,112]],[[259,46],[290,46],[290,82],[330,82]],[[259,112],[290,112],[290,82]]];
      paths.forEach((points,i)=>{for(let j=1;j<points.length;j++)pen(...points[j-1],...points[j],i===2||i===4?'#9aa3a2':'#f38450',1.4);});
      function node(x,y,ww,s,on){rect(x,y,ww,29,on?'#ed692c':'#536266',4);rect(x+1,y+1,ww-2,27,on?'#ed692c':'#293438',3);label(s,x+8,y+18,on?'#191f21':'#d6e0dd',9,true);}
      node(62,68,65,'PLANNER',true);node(199,31,64,'SKILLS',false);node(199,97,70,'CONTEXT',false);dot(332,82,6,'#ef8a5a');dot(12,83,4,'#f89966');
      label('AGENT ROUTER',17,22,'#bdc5c0',9);label('EXECUTION TRACE',266,148,'#a7b3b1',8);
    }else if(kind==='energy'){
      rect(0,0,w,h,'#e0eee7');for(let y=37;y<147;y+=25)pen(25,y,354,y,'#b5cfc2',.7);for(let x=28;x<355;x+=46)pen(x,31,x,137,'#c7dbd0',.7);
      label('STATION / OUTPUT',19,19,'#395f53',9,true);
      const vals=[115,120,108,112,95,100,82,88,75,77,86,61,68,56,68,48,57,46,63,54,61,40];
      g.beginPath();g.moveTo(25,136);vals.forEach((v,i)=>g.lineTo(25+i*15.6,v));g.lineTo(352.6,136);g.closePath();const grad=g.createLinearGradient(0,45,0,137);grad.addColorStop(0,'#6ca78caf');grad.addColorStop(1,'#6ca78c04');g.fillStyle=grad;g.fill();
      vals.slice(1).forEach((v,i)=>pen(25+i*15.6,vals[i],25+(i+1)*15.6,v,'#26765f',2.4));dot(352.6,40,4,'#e96e36');label('00:00',25,152,'#476a5f',8);label('24:00',327,152,'#476a5f',8);
    }else if(kind==='search'){
      rect(0,0,w,h,'#dee6ef');mesh('#afb9c6',15);
      function sheet(x,y,angle,tint){g.save();g.translate(x,y);g.rotate(angle);g.shadowColor='#40516d38';g.shadowBlur=8;g.shadowOffsetY=3;rect(0,0,102,110,'#fafaf5',3);g.shadowBlur=0;g.shadowOffsetY=0;rect(12,11,26,4,tint);rect(12,24,67,5,'#3a4651');for(let i=0;i<6;i++)rect(12,39+i*8,i%3===0?61:76,2,'#bdc3c4');g.restore();}
      sheet(43,35,-.15,'#8196b2');sheet(101,23,-.06,'#8196b2');sheet(161,22,.08,'#fb783e');
      pen(244,87,286,87,'#53697c',1.4);pen(286,56,286,113,'#53697c',1.4);pen(286,56,322,56,'#53697c',1.4);pen(286,113,319,113,'#53697c',1.4);dot(286,87,4,'#53697c');dot(323,56,5,'#ea713b');dot(319,113,5,'#718aa3');
    }else if(kind==='vision'){
      rect(0,0,w,h,'#e6e3ee');mesh('#c1bacd',13);
      g.save();g.translate(185,83);g.rotate(-.34);
      for(let i=0;i<43;i++){const x=-73+i*3.15;const length=Math.sin((i+1)/45*Math.PI)*53;pen(x,4,x+length*.45,4-length,i%4===0?'#f37f4b':'#6c6184',2);pen(x,4,x+length*.55,4+length*.69,'#9386ab',2);}
      pen(-83,4,78,4,'#463d59',2);g.restore();
      for(const [x,y,dx,dy] of [[103,31,1,1],[266,31,-1,1],[103,132,1,-1],[266,132,-1,-1]]){pen(x,y,x+dx*14,y,'#675a77',1.2);pen(x,y,x,y+dy*14,'#675a77',1.2);}
      label('ATTRIBUTE MATCH',16,19,'#695d7b',9,true);
    }
  }
  grid.querySelectorAll('canvas').forEach(illustration);
  document.querySelector('.filters').addEventListener('click',event=>{
    const button=event.target.closest('button[data-filter]'); if(!button)return;
    document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    grid.querySelectorAll('.project-card').forEach(el=>{el.hidden=button.dataset.filter!=='all'&&el.dataset.group!==button.dataset.filter;});
  });
  function technical(q){
    return '<section class="tech-section"><h3>系统如何运转</h3><div class="stage-grid">'+q.stages.map(([a,b])=>'<div><strong>'+a+'</strong><p>'+b+'</p></div>').join('')+'</div></section>'+
    '<section class="tech-section"><h3>我的技术工作</h3>'+q.decisions.map(([a,b])=>'<div class="decision"><h4>'+a+'</h4><p>'+b+'</p></div>').join('')+'</section>'+
    '<section class="evidence"><div class="eyebrow"><i></i>项目记录</div><h3>'+q.evidenceTitle+'</h3><p>'+q.evaluation+'</p></section>'+
    '<details class="code-reading"><summary>查看本页演示的关键代码</summary><p class="code-caption"></p><pre class="demo-code"><code></code></pre></details>';
  }
  function showProject(q,tab){
    home.hidden=true; details.hidden=false;
    const newProject=mounted!==q.id;
    if(newProject){
      detachFlow?.();
      mounted=q.id;
      details.innerHTML='<a class="back-link" href="#projects">返回项目索引</a><div class="detail-top"><div class="eyebrow"><i></i>'+q.en+'</div><h1>'+q.title+'</h1><div class="detail-meta">'+q.org+'<b>·</b>'+q.time+'<b>·</b>'+q.role+'</div><p>'+q.intro+'</p>'+techNames(q)+'</div>'+
      '<nav class="view-tabs" aria-label="项目内容"><a data-tab="demo" href="#project/'+q.id+'/demo"><span class="play-icon" aria-hidden="true"></span>交互演示</a><a data-tab="tech" href="#project/'+q.id+'/tech">流程图与技术拆解</a></nav>'+
      '<div id="demo-view"><div class="demo-heading"><div><h2>'+q.demoTitle+'</h2><p>'+q.demoLead+'</p></div><span class="local-label">'+(q.id==='pallet'?'现场实录 · 2026.12.10':q.id==='search'?'公开文献 · 检索记录':q.id==='vision'?'8 张照片 · 实测结果':q.id==='retail'?'实测记录 · 2026.12.04':'本地样例演示')+'</span></div><div id="demo-mount"></div></div>'+
      '<div id="tech-view" hidden>'+technical(q)+'</div><div class="more-projects"><h3>继续探索</h3>'+projects.filter(p=>p.id!==q.id).map(p=>'<a href="#project/'+p.id+'/demo">'+p.title+'</a>').join('')+'</div>';
      const demo=window.demos&&window.demos[q.id];
      const mount=details.querySelector('#demo-mount');
      if(q.id==='vision')mount.addEventListener('fg:select',event=>window.showFgPrediction(mount,event.detail.id));
      if(typeof demo==='function')demo(mount);
      else document.querySelector('#demo-mount').textContent='演示加载失败，请重新打开网页。';
      const excerpt=q.id==='pallet'?window.palletExcerpt:q.id==='retail'?window.productStudy.snippet:q.id==='vision'?window.fgStudy.snippet:window.demoExcerpts[q.id];
      details.querySelector('.code-caption').textContent=excerpt.caption;
      details.querySelector('.code-reading code').textContent=excerpt.code;
      if(q.id==='retail')window.retailSources(details.querySelector('#tech-view'));
      if(q.id==='vision')window.fgTechnical(details.querySelector('#tech-view'));
      if(q.id==='energy')window.energyDesign(details.querySelector('#tech-view'));
      if(q.id==='service'){
        const free=document.createElement('details');
        free.className='sv-free';
        const summary=document.createElement('summary');
        summary.textContent='自己输入商家问题，检查分流结果';
        free.append(summary,...Array.from(mount.children));
        mount.append(free);
        window.serviceLab(mount);
        window.serviceDesign(details.querySelector('#tech-view'));
      }
      if(q.id==='search'){
        if(window.scoutStudy?.cases?.length)window.scoutExplore(mount);
        const tech=details.querySelector('#tech-view');
        window.scoutTraining(tech);
        const foot=document.createElement('p');
        foot.className='ps-download';
        foot.innerHTML='<a href="scout-experiment.zip" download>下载检索快照、回放记录与运行脚本（ZIP）</a>';
        tech.append(foot);
        const jump=document.createElement('p');
        jump.className='ps-download';
        jump.innerHTML='<a href="#project/search/tech/rewards">调整过程奖励，查看每轮动作的优势值</a>';
        mount.append(jump);
      }
      const technicalView=details.querySelector('#tech-view');
      technicalView.insertAdjacentHTML('afterbegin',techBreakdown(q));
      detachFlow=window.mountProjectFlow(technicalView,q.id);
    }
    document.querySelector('#demo-view').hidden=tab!=='demo';
    document.querySelector('#tech-view').hidden=tab!=='tech';
    details.querySelectorAll('[data-tab]').forEach(link=>{if(link.dataset.tab===tab)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
    document.title=q.title+' · '+(tab==='demo'?'交互演示':'技术拆解')+' | 魏李武';
    if(newProject)window.scrollTo({top:0,behavior:'instant'});
  }
  function route(){
    const loc=location.hash.slice(1);const parts=loc.split('/');
    if(parts[0]==='project'){
      const q=projects.find(p=>p.id===parts[1]);
      if(q){
        showProject(q,parts[2]==='tech'?'tech':'demo');
        if(parts[2]==='tech' && parts[3]==='flow'){
          details.querySelector('.pf-flow')?.scrollIntoView({block:'start'});
        }
        if(q.id==='search' && parts[2]==='tech' && parts[3]==='rewards'){
          requestAnimationFrame(()=>details.querySelector('.scout-training')?.scrollIntoView({block:'start'}));
        }
        return;
      }
    }
    detachFlow?.();
    detachFlow=null;
    home.hidden=false;details.hidden=true;mounted=null;
    document.title='魏李武 · Agent 与多模态项目实验室';
    const target=['projects','skills','about','main'].includes(loc)?document.getElementById(loc):null;
    if(target)requestAnimationFrame(()=>{target.scrollIntoView({block:'start',behavior:'instant'});});
    else window.scrollTo({top:0,behavior:'instant'});
  }
  window.addEventListener('hashchange',route);route();
})();
