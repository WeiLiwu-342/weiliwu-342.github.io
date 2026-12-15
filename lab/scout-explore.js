(() => {
  'use strict';
  const stopwords=new Set('a an the for with in of to and by via using on at is from'.split(' '));
  const words=value=>(value.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(word=>!stopwords.has(word));
  function searchTitles(query, papers) {
    const terms=[...new Set(words(query))].sort();
    const titles=papers.map(paper=>words(paper.title));
    const meanLength=titles.reduce((sum,title)=>sum+title.length,0)/titles.length;
    const idf=new Map(terms.map(term=>{
      const n=titles.filter(title=>title.includes(term)).length;
      return [term,Math.log(1+(papers.length-n+.5)/(n+.5))];
    }));
    return papers.map((paper,i)=>{
      const title=titles[i], norm=1.2*(.25+.75*title.length/meanLength);
      let score=0;
      for(const term of terms){
        const count=title.filter(word=>word===term).length;
        score+=idf.get(term)*count*2.2/(count+norm);
      }
      return {paper,score};
    }).filter(row=>row.score>0)
      .sort((a,b)=>b.score-a.score||(a.paper.id<b.paper.id?-1:a.paper.id>b.paper.id?1:0))
      .slice(0,5).map(row => row.paper.id);
  }
  function mountExplorer(root) {
    const {papers} = window.scoutStudy;
    const records = Object.values(papers);
    const panel = document.createElement('details');
    panel.className = 'paper-explorer';
    panel.innerHTML = '<summary>自己试一次检索与追引</summary><p>用英文标题词检索当前快照的 '+records.length+' 篇论文。每次用 BM25 返回前五篇，按 OpenAlex ID 去重。选一篇可以继续追查它在快照内引用的文献。</p>'+
      '<form><label>标题关键词<input name="query" type="search" required maxlength="150"></label><button type="submit">检索</button></form>'+
      '<div class="px-state" role="status"></div><ol class="px-list"></ol><div class="px-actions"><button type="button" data-px-stop>停止检索</button><button type="button" data-px-reset>重新开始</button></div>';
    const input=panel.querySelector('input');
    const status=panel.querySelector('.px-state');
    const list=panel.querySelector('ol');
    const defaultQuery=window.scoutStudy.cases[0].steps.find(s=>s.action==='search')?.input;
    input.value=typeof defaultQuery==='string'&&defaultQuery.trim()?defaultQuery:words(records[0].title).filter(w=>w.length>4).slice(0,2).join(' ');
    const pool=new Set(), expanded=new Set();
    let stopped=false;
    function render(message) {
      list.replaceChildren();
      for(const id of pool) {
        const paper=papers[id], item=document.createElement('li'), link=document.createElement('a');
        item.dataset.paperId=id;
        link.textContent=paper.title;
        link.href=paper.url;
        link.target='_blank'; link.rel='noopener noreferrer';
        item.append(link);
        const button=document.createElement('button');
        const references=(paper.referenceIds||[]).filter(ref=>papers[ref]);
        button.type='button';
        button.textContent=expanded.has(id)?'已追引':'追引（'+references.length+'）';
        button.disabled=stopped||expanded.has(id)||references.length===0;
        button.addEventListener('click',()=>{
          expanded.add(id);
          add(references,'追引《'+paper.title+'》');
        });
        item.append(button); list.append(item);
      }
      status.textContent=message+'　论文池 '+pool.size+' 篇';
      panel.querySelector('[data-px-stop]').disabled=stopped||!pool.size;
      panel.querySelector('button[type=submit]').disabled=stopped;
      input.disabled=stopped;
    }
    function add(ids,action){
      const before=pool.size;
      ids.forEach(id=>pool.add(id));
      render(action+'返回 '+ids.length+' 篇，新增 '+(pool.size-before)+' 篇。');
    }
    panel.querySelector('form').addEventListener('submit',event=>{
      event.preventDefault();
      if(!stopped && input.value.trim())add(searchTitles(input.value,records),'标题检索');
    });
    panel.querySelector('[data-px-stop]').addEventListener('click',()=>{stopped=true;render('本次检索已结束。');});
    panel.querySelector('[data-px-reset]').addEventListener('click',()=>{pool.clear();expanded.clear();stopped=false;render('等待检索。');input.focus();});
    render('等待检索。'); root.append(panel);
  }
  window.scoutExplore=mountExplorer;
})();
