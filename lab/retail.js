(() => {
  'use strict';
  const study=window.productStudy;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const str=value=>Array.isArray(value)?value.join('、'):(value??'—');
  const pct=item=>(100*item.correct/item.total).toFixed(2)+'%';
  const paper='https://openaccess.thecvf.com/content/CVPR2025W/FGVC/html/Lamm_A_Visual_RAG_Pipeline_for_Few-Shot_Fine-Grained_Product_Classification_CVPRW_2025_paper.html';
  const license='https://creativecommons.org/licenses/by-nc-nd/4.0/';
  const paperName='A Visual RAG Pipeline for Few-Shot Fine-Grained Product Classification';
  const short=s=>String(s||'').split(',')[0].trim();
  const imageById=id=>study.images[id];
  const imageSrc=id=>{
    const img=imageById(id);
    return (window.studyOfflineImages&&window.studyOfflineImages[img.path])||img.path;
  };
  const original=id=>study.dataset+'/blob/'+study.revision+'/'+id;
  const preview=document.querySelector('.retail-preview');
  if(preview){
    const sample=study.samples[0];
    const match=sample.image.neighbors[0];
    preview.querySelector('[data-query-photo]').src=imageSrc(sample.id);
    preview.querySelector('[data-match-photo]').src=imageSrc(match.id);
    preview.querySelector('[data-match-score]').textContent=Number(match.score).toFixed(3);
  }
  const link=(url,txt)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(txt)+'</a>';
  window.retailSources=function(root){
    const div=document.createElement('section');div.className='tech-section study-sources';
    div.innerHTML='<h3>数据、模型与方法资料</h3><p>广告图片及商品标注来自 Bianca Lamm 与 Janis Keuper 发布的 Retail Visual RAG Pipeline 数据集。展示图片保留原始 JPEG，沿用作者的数据划分。</p>'+
      '<p>'+link(study.dataset,'作者数据集')+' · '+link(license,'CC BY-NC-ND 4.0 许可')+'</p>'+
      '<p>技术参考文献 · Bianca Lamm、Janis Keuper，CVPR Workshops / FGVC12，2025。'+link(paper,paperName)+'</p>'+
      '<p>本页实测使用 '+link('https://huggingface.co/laion/CLIP-ViT-B-32-laion2B-s34B-b79K','LAION OpenCLIP ViT-B/32')+'、德语 Tesseract OCR、精确余弦检索与 '+link('https://huggingface.co/Qwen/Qwen2-VL-2B-Instruct','Qwen2-VL-2B-Instruct')+'。视觉输入使用整张广告，文本索引采用字符 TF-IDF。结果表中的每个数字均取自本次运行记录。</p><p><a href="rag-study-source.zip" download>下载实验代码、运行说明与逐图结果（ZIP）</a></p>';
    root.append(div);
  };
  window.demos.retail=function(root){
    let index=0,branch='image',mode='few_shot';
    const fields=[['brand','品牌','brand'],['product_category','商品类别','product_category'],['price','促销价（€）','price'],['GTINs','GTIN 集合','gtin_set_exact'],['weight','包装规格','weight'],['regular_price','原价（€）','regular_price'],['relative_discount','折扣（%）','relative_discount'],['absolute_discount','优惠额（€）','absolute_discount'],['different_sorts','多款任选','different_sorts']];
    const opts=study.samples.map((s,i)=>{const img=imageById(s.id);return '<option value="'+i+'">'+esc(short(img.brand)+' · '+short(img.category)+' / '+s.id.split('/').pop().replace('.jpg','')+' · '+s.selection)+'</option>';}).join('');
    root.innerHTML='<div class="rag-report"><div class="rr-metrics"><div><strong>'+study.classes+'</strong><span>商品类别</span></div><div><strong>'+study.train.toLocaleString()+'</strong><span>训练库广告</span></div><div><strong>'+study.test.toLocaleString()+'</strong><span>独立测试广告</span></div><div><strong>'+study.generationCount+' × 3</strong><span>生成样本 × 对照条件</span></div></div>'+
      '<div class="rr-select"><label>选择测试广告<select data-rag="case">'+opts+'</select></label><span>固定样本按 ID 散列选取，另含诊断案例。</span></div>'+
      '<div class="rr-body"></div><section class="rr-summary"><h3>完整测试集上的商品检索</h3><p>类别准确率以测试图总数为分母；前五命中率统计前五个近邻里是否出现过正确类别。</p><div class="rr-measures"></div></section>'+
      '<section class="rr-summary"><h3>字段生成对照</h3><p>在同一批 '+study.generationCount+' 张广告上比较无示例、图像选例和图文选例。下表列出命中数与有标注的样本数，结构校验失败计为未命中。</p><div class="rr-gen-measures"></div></section>'+
      '<p class="rr-credit">图像与标注来自 Bianca Lamm、Janis Keuper 发布的广告数据集。'+link(study.dataset,'数据集')+' · '+link(license,'CC BY-NC-ND 4.0')+' · <a href="#project/retail/tech">技术资料与来源</a></p></div>';
    const host=root.querySelector('.rr-body');
    function fieldValue(obj,key){if(!obj)return '—';if(key==='weight')return obj.weight_number==null?'—':str(obj.weight_number)+' '+str(obj.weight_unit);return str(obj[key]);}
    function results(sample){
      const g=sample.generation;
      if(!g)return '<p class="rr-note">这张图用于诊断检索排序。选择标有「固定生成样本」的广告，可查看同一模型在三种提示条件下的实际输出。</p>';
      const predicted=g[mode==='few_shot'&&branch==='fusion'?'fusion_shot':mode];
      const ctx=predicted.context_ids.map(id=>{const r=imageById(id);return '<a class="rr-context" href="'+esc(original(id))+'" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="'+esc(imageSrc(id))+'" alt="随提示提供的训练广告"><span><b>实际入模的训练示例</b><small>'+esc(short(r.brand)+' · '+short(r.category)+' · 类别 '+r.class_id)+'</small><small>'+esc(id)+'</small></span></a>';}).join('');
      const controls='<div class="rr-mode" role="group" aria-label="生成条件"><button data-mode="few_shot" aria-pressed="'+(mode==='few_shot')+'">带一个检索示例</button><button data-mode="zero_shot" aria-pressed="'+(mode==='zero_shot')+'">无示例</button></div>';
      const lines=fields.map(([key,label,check])=>{const correct=predicted.checks[check];return '<tr><th scope="row">'+esc(label)+'</th><td>'+esc(fieldValue(predicted.parsed,key))+'</td><td>'+esc(fieldValue(g.truth,key))+'</td><td><span class="rr-mark '+(correct===true?'yes':correct===false?'no':'na')+'">'+(correct===true?'命中':correct===false?'未命中':'缺标注')+'</span></td></tr>';}).join('');
      let observation='';
      if(predicted.schema_valid && predicted.checks.price===false && predicted.context_ids.length){
        const historical=imageById(predicted.context_ids[0]).price;
        if(typeof historical==='number' && predicted.parsed.price===historical && typeof g.truth.price==='number'){
          observation='<p class="rr-observation"><b>价格误差</b>　模型给出的 '+historical.toFixed(2)+' 欧元与训练示例的价格相同。本张测试广告的标注价为 '+g.truth.price.toFixed(2)+' 欧元。</p>';
        }
      }else if(!predicted.schema_valid && predicted.hit_token_limit){
        observation='<p class="rr-observation"><b>输出截断</b>　生成达到 '+predicted.output_tokens+' 个输出 token 的上限，未得到通过结构校验的完整记录。</p>';
      }
      return controls+'<p class="rr-note">'+(mode==='few_shot'?'此条件将当前检索分支选出的训练图及其已知字段一并放入提示。':'此条件仅向同一模型提供查询原图和字段要求。')+'</p>'+ctx+
        '<div class="rr-json-summary"><b>'+esc(study.generator.split('/').pop())+'</b><span>'+ (predicted.schema_valid?'JSON 通过结构校验':'JSON 未通过结构校验')+'</span></div>'+observation+
        '<div class="rr-table-wrap"><table><thead><tr><th>字段</th><th>模型输出</th><th>人工标注</th><th>核对</th></tr></thead><tbody>'+lines+'</tbody></table></div>'+
        '<details><summary>查看模型原始输出</summary><pre class="demo-code">'+esc(predicted.raw)+'</pre></details>';
    }
    function render(){
      const sample=study.samples[index],img=imageById(sample.id),rank=sample[branch];
      const counts=new Map();rank.neighbors.forEach(n=>counts.set(n.class_id,1+(counts.get(n.class_id)||0)));
      const votes=Array.from(counts.entries()).map(([k,n])=>'类别 '+k+' × '+n).join('　');
      const cards=rank.neighbors.map((n,i)=>{const t=imageById(n.id);return '<div class="rr-neighbor"><img src="'+esc(imageSrc(n.id))+'" loading="lazy" alt="第 '+(i+1)+' 个训练近邻"><div><b>'+esc(short(t.brand)||short(t.category))+'</b><small>类别 '+esc(n.class_id)+'</small><small>相似度 '+Number(n.score).toFixed(3)+'</small></div></div>';}).join('');
      host.innerHTML='<section class="rr-inspect"><div class="rr-photo"><img src="'+esc(imageSrc(sample.id))+'" alt="当前测试广告原图"><div><b>测试原图</b>'+link(original(sample.id),'查看原始记录')+'</div></div>'+
        '<div class="rr-query"><div class="eyebrow minor"><i></i> QUERY IMAGE</div><h3>'+esc(short(img.brand)||short(img.category))+'</h3><p>'+esc(short(img.category))+'</p><span class="rr-id">'+esc(sample.id)+'</span>'+
        '<p class="rr-note">广告名称用于导航。模型接收测试图像像素，人工标注仅用于结果核对。</p><details><summary>查看从图中识别的德语文字</summary><pre>'+esc(sample.ocr||'此图未检出文字。')+'</pre></details></div></section>'+
        '<section class="rr-stage"><h3>训练库里的五个近邻</h3><div class="rr-mode" role="group" aria-label="检索方式"><button data-branch="image" aria-pressed="'+(branch==='image')+'">图像检索</button><button data-branch="fusion" aria-pressed="'+(branch==='fusion')+'">图像 + OCR</button></div>'+
        '<p class="rr-note">'+(branch==='image'?'按 OpenCLIP 图像向量的余弦相似度排序。':'图像余弦与 OCR 字符向量余弦按 7∶3 加权；无有效文字时用图像分数。')+'</p><div class="rr-neighbors">'+cards+'</div>'+
        '<p class="rr-votes">'+esc(votes)+'</p><div class="rr-verdict"><b>投票类别 '+esc(rank.pred)+'</b><span>标注类别 '+esc(sample.truth)+'</span><span class="rr-mark '+(rank.pred===sample.truth?'yes':'no')+'">'+(rank.pred===sample.truth?'命中':'未命中')+'</span></div></section>'+
        '<section class="rr-stage"><h3>价格、规格与商品条码</h3>'+results(sample)+'</section>';
    }
    root.querySelector('[data-rag=case]').addEventListener('change',event=>{index=Number(event.target.value);render();});
    host.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;
      const key=b.dataset.branch?'branch':b.dataset.mode?'mode':null;if(!key)return;
      if(key==='branch')branch=b.dataset.branch;else mode=b.dataset.mode;
      render();host.querySelector('button[data-'+key+'="'+(key==='branch'?branch:mode)+'"]').focus({preventScroll:true});});
    const measures=[['图像最近邻 · 类别正确','imageTop1'],['图像五邻居投票 · 类别正确','imageVote'],['OCR 五邻居投票 · 类别正确','textVote'],['图文五邻居投票 · 类别正确','fusionVote'],['图文前五候选 · 含正确类别','fusionHit5']];
    root.querySelector('.rr-measures').innerHTML=measures.map(([name,key])=>{const n=study.metrics[key];return '<div><span>'+name+'</span><i aria-hidden="true"><b style="width:'+pct(n)+'"></b></i><strong>'+pct(n)+'</strong><small>'+n.correct+' / '+n.total+'</small></div>';}).join('');
    const dataset=study.generationMetrics;
    const gm=[['品牌匹配','brand'],['促销价正确','price'],['GTIN 集合完全一致','gtin_set_exact'],['至少一个 GTIN 命中','gtin_any_overlap']];
    const fraction=(mode,k)=>{const n=dataset[mode].fields[k];return n.correct+' / '+n.denominator;};
    root.querySelector('.rr-gen-measures').innerHTML='<div class="rr-table-wrap"><table><thead><tr><th>指标</th><th>无示例</th><th>图像选例</th><th>图文选例</th></tr></thead><tbody>'+gm.map(([name,key])=>'<tr><th>'+name+'</th><td>'+fraction('zero_shot',key)+'</td><td>'+fraction('few_shot',key)+'</td><td>'+fraction('fusion_shot',key)+'</td></tr>').join('')+'</tbody></table></div>';
    render();
  };
})();
