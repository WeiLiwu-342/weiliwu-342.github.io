(() => {
  'use strict';
  const publication='https://proceedings.iclr.cc/paper_files/paper/2025/hash/dfa2f1555d46b553827af4e1557f3c9a-Abstract-Conference.html';
  const repository='https://github.com/PKU-ICST-MIPL/Finedefics_ICLR2025';
  const benchmarks=[['犬类','Dog-120',57.96,72.86],['鸟类','Bird-200',47.17,57.61],['飞机','Aircraft-102',56.23,63.82],['花卉','Flower-102',72.78,89.88],['宠物','Pet-37',81.28,92.18],['汽车','Car-196',80.25,84.67]];
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
  function benchmarkRow([label,code,base,fine]){
    return '<tr><th scope="row">'+label+' <small>'+code+'</small></th><td>'+base.toFixed(2)+'%</td><td>'+fine.toFixed(2)+'%</td><td>+'+(fine-base).toFixed(2)+'</td></tr>';
  }
  window.fgTechnical=function(root){
    const study=window.fgStudy;
    const panel=document.createElement('section');panel.className='tech-section fg-technical';
    panel.innerHTML='<h3>六个公开基准的识别准确率</h3><p>同一组多项选择评测，比较基础模型 Idefics2 和两阶段微调后的 Finedefics。六个数据集等权平均。数值来自 ICLR 2025 论文表 2。</p>'+
      '<div class="fg-table-scroll"><table><thead><tr><th scope="col">基准</th><th scope="col">Idefics2</th><th scope="col">Finedefics</th><th scope="col">差值（百分点）</th></tr></thead><tbody>'+benchmarks.map(benchmarkRow).join('')+'</tbody><tfoot>'+benchmarkRow(['平均','',65.95,76.84])+'</tfoot></table></div>'+
      '<p>'+link(publication,'He 等，ICLR 2025 · 论文与评测表')+' · '+link(repository,'训练方法与官方评测代码')+'</p>';
    root.querySelector('.code-reading').before(panel);
    const sources=document.createElement('section');sources.className='tech-section fg-technical';
    sources.innerHTML='<h3>展示样本与实验记录</h3><p>样本取自 '+esc(study.dataset.name)+'，共 '+study.samples.length+' 张照片。每张照片在固定的 '+Object.keys(study.classes).length+' 类候选中打分。实际提示和逐项得分可在工作台展开，也可下载核对。</p>'+
      '<p>'+link(study.dataset.url,'Oxford 原始数据与标注')+' · '+link(study.dataset.licenseUrl,study.dataset.license)+' · '+link(study.model.url,'视觉编码器权重')+'</p>'+
      '<p><a href="fg-experiment.zip" download>下载样例、推理代码与逐图结果（ZIP）</a></p>';
    root.append(sources);
  };
  window.showFgPrediction=function(root,id){
    const target=root.querySelector('[data-fg-vlm]');
    if(!target)return;
    const sample=window.fgStudy.samples.find(s=>s.id===id);
    const result=sample?.vlm;
    if(!result){target.replaceChildren();target.hidden=true;return;}
    target.hidden=false;
    const classes=window.fgStudy.classes;
    target.innerHTML='<section class="fg-vlm-card"><div class="fg-vlm-head"><div><span>FINEDEFICS · 8B</span><h3>微调模型会选哪一类？</h3></div><b class="fg-vlm-mark '+(result.pred===sample.truth?'hit':'miss')+'">'+(result.pred===sample.truth?'命中标注':'与标注不同')+'</b></div>'+
      '<p>模型选择 <strong>'+esc(classes[result.pred]?.name||result.pred)+'</strong>，照片标注为 <strong>'+esc(classes[sample.truth]?.name||sample.truth)+'</strong>。</p>'+
      '<small>本次固定样本命中 '+window.fgStudy.vlmMetrics.correct+' / '+window.fgStudy.vlmMetrics.total+' 张。</small>'+
      '<details><summary>查看实际提问与四个候选的得分</summary><p>'+esc(window.fgStudy.vlmMethod)+'</p><pre>'+esc(result.prompt)+'</pre><ol>'+result.candidates.map(c=>'<li>'+esc(classes[c.class_id].name)+'　'+Number(c.mean_logprob).toFixed(4)+'</li>').join('')+'</ol></details></section>';
  };
})();
