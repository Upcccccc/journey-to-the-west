import {animateChange} from './motion.js';
const labels = [null, 'S vs L: full-attention and sliding-window replacements', 'Five vs six full-attention layers', 'Value source: token embeddings vs current hidden states', 'Attention to first token vs median key: six-L model', 'Attention to first token vs median key: baseline', 'Learnable attention sink added to the baseline', 'Learnable attention sink added to the six-L model'];
function chooseFigure(id, sync=true){
  if(!Number.isInteger(id)||id<1||id>7) id=1;
  document.querySelectorAll('[data-figure]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.figure===id)));
  document.querySelector('#result-figure').src=`./assets/attention-figure-${id}.png`;
  document.querySelector('#result-figure').alt=`Original Notion result figure: ${labels[id]}.`;
  document.querySelector('#figure-open').href=`./assets/attention-figure-${id}.png`;
  const detail=[4,5].includes(id)?'Layer-wise attention comparison. These plots describe attention patterns, not causal importance.':'X: training completion (step / planned steps). Y: validation BPB, lower is better. L: full attention; S: sliding-window attention.';
  document.querySelector('#figure-caption').textContent=`${labels[id]}. ${detail} Static capture of the original Notion figure; click to open full size.`;
  if(sync){animateChange(document.querySelector('.original-figure'),3);const u=new URL(location.href);u.searchParams.set('figure',id);history.replaceState(null,'',u);}
}
document.querySelectorAll('[data-figure]').forEach(b=>b.addEventListener('click',()=>chooseFigure(+b.dataset.figure)));
chooseFigure(+(new URLSearchParams(location.search).get('figure')||1),false);
const shortNames={1:'Baseline',4:'Six sliding-window layers',5:'First five full-attention layers',6:'All six full-attention layers + embedding values',7:'All six full-attention layers + current input',8:'All six full-attention layers + embedding values + sink',9:'Baseline + sink on six full-attention layers'};
try{
 const r=await fetch('./attention-results.json');if(!r.ok)throw new Error('Results unavailable');const data=await r.json();
 data.models.forEach((m,i)=>{
  function row(values,target){const tr=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=value;tr.append(td);}document.querySelector(target).append(tr);}
  const steps=m.steps == null ? 'Pending' : new Intl.NumberFormat('en-US').format(m.steps) + (m.bpb == null ? ' planned' : ''),bpb=m.bpb==null?'Not run':m.bpb.toFixed(6);
  row([m.name,steps,m.status,bpb],'#attention-all');
  if(shortNames[i]) row([shortNames[i],steps,bpb],'#attention-primary');
 });
}catch(e){document.querySelector('#attention-primary').textContent='Results unavailable. Reload this page or read the linked blog.';console.error(e);}
