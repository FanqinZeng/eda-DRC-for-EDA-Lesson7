// DRC 07. Input and semantics follow tiny_drc.json and common/solvers.py.
export const meta={
 kicker:'DRC   /   07',
 title:['通孔碰到金属，就算包围合格吗？','Does overlap guarantee enclosure?'],
 intro:['用同一个通孔读懂八条规则。移动紫色金属，看看重叠、包含和四边留量有何不同。','Explore eight rules with one via. Move the purple metal to compare overlap, containment and margins.'],
 hint:['拖动金色 V 或紫色 C，也可以点下方三个位置。V 在芯片边界内保留一格活动余量。','Drag gold V or purple C, or try the three presets. V stays one unit inside the chip boundary.'],
 source:'https://github.com/yongfu-li/eda-learning/tree/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_drc/module03-01-multi-layer-deck'
};
export function initial(){return {"chip":{"x0":0,"y0":0,"x1":24,"y1":16},"layers":["M1","M2","VIA"],"shapes":[{"id":"A","layer":"M1","x0":2,"y0":2,"x1":10,"y1":6},{"id":"B","layer":"M1","x0":11,"y0":2,"x1":15,"y1":5},{"id":"D","layer":"M1","x0":18,"y0":2,"x1":19,"y1":8},{"id":"C","layer":"M2","x0":4,"y0":8,"x1":14,"y1":12},{"id":"V","layer":"VIA","x0":5,"y0":3,"x1":7,"y1":5}],"deck":[{"id":"W.M1","type":"width","layer":"M1","limit":3},{"id":"W.M2","type":"width","layer":"M2","limit":3},{"id":"W.VIA","type":"width","layer":"VIA","limit":2},{"id":"S.M1","type":"space","layer":"M1","limit":2},{"id":"S.M2","type":"space","layer":"M2","limit":2},{"id":"E.VIA_M1","type":"enclosure","inner":"VIA","outer":"M1","limit":1},{"id":"E.VIA_M2","type":"enclosure","inner":"VIA","outer":"M2","limit":1},{"id":"B.VIA_M1_not_M2","type":"boolean","mode":"and_not","inner":"VIA","must":"M1","must_not":"M2"}]}}
const copy=s=>JSON.parse(JSON.stringify(s)), find=(s,id)=>s.shapes.find(a=>a.id===id);
const cross=(a,b)=>[Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)];
const overlap=(a,b)=>cross(a,b).every(n=>n>0);
export function solve(s){
 const on=l=>s.shapes.filter(a=>a.layer===l);
 const width=[],space=[],enclosure=[],boolean=[];
 for(const r of s.deck){
  if(r.type==='width')for(const a of on(r.layer)){
   const value=Math.min(a.x1-a.x0,a.y1-a.y0);
   width.push({rule:r.id,shape:a.id,value,limit:r.limit,fail:value<r.limit});
  }
  if(r.type==='space'){
   const shapes=on(r.layer);
   shapes.forEach((a,i)=>shapes.slice(i+1).forEach(b=>{
    const [dx,dy]=cross(a,b);
    if(dy<=0)return;
    const value=Math.max(0,-dx);
    space.push({rule:r.id,pair:(a.x0<=b.x0?[a,b]:[b,a]).map(p=>p.id),value,limit:r.limit,fail:value<r.limit});
   }));
  }
  if(r.type==='enclosure')for(const via of on(r.inner)){
   const candidates=on(r.outer).map(a=>{
    const m=[via.x0-a.x0,a.x1-via.x1,via.y0-a.y0,a.y1-via.y1],least=Math.min(...m);
    return {shape:a.id,overlap:overlap(a,via),margins:least<0?null:m,ok:least>=r.limit};
   });
   const match=candidates.find(a=>a.ok)||candidates.find(a=>a.margins);
   enclosure.push({rule:r.id,inner:via.id,layer:r.outer,candidates,container:match?.shape||null,
    overlap:candidates.some(a=>a.overlap),margins:match?.margins||null,limit:r.limit,fail:!match?.ok});
  }
  if(r.type==='boolean'&&r.mode==='and_not')for(const via of on(r.inner)){
   const must=on(r.must).some(a=>overlap(via,a)),except=on(r.must_not).some(a=>overlap(via,a));
   boolean.push({rule:r.id,inner:via.id,must,except,hit:must&&!except});
  }
 }
 return {width,space,enclosure,boolean,violations:[...width,...space,...enclosure].filter(r=>r.fail),hits:boolean.filter(r=>r.hit)};
}
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const ease=t=>{const u=clamp(t,0,1);return u*u*(3-2*u)};
function move(r,x,y){
 const w=r.x1-r.x0,h=r.y1-r.y0;
 Object.assign(r,{x0:x,y0:y,x1:x+w,y1:y+h});
}
// Every new scene starts at the previous scene's final pose. Editing freezes
// the displayed geometry and removes all later demonstration moves.
const shifts={touch:[8,5],bet:[5,5],partial:[5,4],symptom:[4,4],inside:[4,3],zero:[3,3],
 fit:[3,2],room:[2,2],height:[2,2],range:[2,2],slide:[2,2,4,5],return:[2,2,5,4],
 transfer:[2,2,4,6],bounds:[2,2,6,4],verdict:[2,2]};
// A trial is always relative to the displayed via. Leave a one-cell guard
// inside the chip, just as the drag handler does, even at the right edge.
function trialVia(state){
 const next=copy(state),v=find(next,'V');
 const dx=v.x1+3<=next.chip.x1-1?3:-3;
 move(v,v.x0+dx,v.y0);
 return next;
}
// Input handlers have no beat argument. Resolve the same canonical audio
// position as the canvas renderer before freezing an in-flight move.
// Standalone solver calls without media retain a normalized rehearsal path.
let trialTake=()=>null;
export function bindTrialClock(track,locate){
 const takes=new Map(track.cues.filter(q=>q.recordedParts&&['slide','return','report','inside','fit'].includes(q.cueId))
  .map(q=>[q.cueId,q]));
 trialTake=(id,t)=>takes.has(id)?locate(takes.get(id),t):null;
}
function pose(s,id,t,beat=trialTake(id,t)){
 const view=copy(s);
 if(!s.edited&&shifts[id]){
  const c=find(view,'C'),[a,b,x=c.x0,y=c.x0]=shifts[id];
  // Finish the move before the narration evaluates the new arrangement.
  const p=id==='transfer'?ease((t-.13)/.23):id==='bounds'?ease((t-.02)/.24):
   id==='slide'?(beat?beat.id==='move'?ease(beat.phase/.48):1:ease((t-.02)/.18)):
   id==='return'?(beat?beat.id==='restore'?ease(beat.phase/.80):0:ease((t-.81)/.15)):
   id==='inside'||id==='fit'?(beat?beat.id==='move'?ease(beat.phase/.62):1:ease((t-.018)/.18)):ease((t-.07)*2);
  move(c,x+(y-x)*p,a+(b-a)*p);
  if(id==='return'){
   const v=find(view,'V');
   // Pause at x=6, where neither enclosure fails. Only after showing x=8
   // restore the two shapes for the next worked exercise.
   const steps=beat?(beat.id==='via6'?ease(beat.phase/.43):beat.id==='via8'?1+2*ease(beat.phase/.58):3)
    :ease((t-.01)/.10)+2*ease((t-.24)/.14);
   move(v,v.x0+steps*(1-p),v.y0);
  }
 }
 return view;
}
function snap(s){
 const view=copy(s);
 // A translation on this integer grid cannot resize a shape. Reusing the
 // interpolated extent can turn a two-unit via into 1.9999999999999991.
 // Snap one origin and its size, never the two endpoints independently.
 for(const r of view.shapes){
  const w=Math.round(r.x1-r.x0),h=Math.round(r.y1-r.y0);
  r.x0=Math.round(r.x0);r.y0=Math.round(r.y0);
  r.x1=r.x0+w;r.y1=r.y0+h;
 }
 return view;
}
export function labSnapshot(s,id,t){
 const state=snap(pose(s,id,t));
 state.edited=true;
 return state;
}
export function labBoard(state,L=0){
 return left(state,state,'feedback',1,L,solve(snap(state)));
}
export function interact(s,id,t,target,dx,dy,commit){
 const view=pose(s,id,t),v=find(view,'V'),c=find(view,'C');
 // During a live comparison, use the actual pointer-down pose as baseline.
 // On release the player supplies the same snapshot with the undo record.
 if(!commit&&['feedback','symptom','inside'].includes(id))view.priorShapes=snap(view).shapes;
 if(target==='V'||target==='C'){
  const r=target==='V'?v:c,pad=r===v?1:0;
  move(r,clamp(r.x0+dx/20,pad,24-pad-r.x1+r.x0),clamp(r.y0-dy/20,pad,16-pad-r.y1+r.y0));
 }else if(['touch','partial','fit'].includes(target)){
  const fromAbove=v.y1+4<=16;
  let y=target==='fit'?v.y0-1:fromAbove?v.y1:v.y0-4;
  if(target==='partial')y+=fromAbove?-1:1;
  move(c,clamp(v.x0-1,0,14),y);
 }else return copy(s);
 view.edited=true;
 return commit?snap(view):view;
}
const verdict=(m,l)=>!m.fail?['通过','Pass'][l]:m.container?['留量不足','Too little margin'][l]:m.overlap?['部分重叠','Partial overlap'][l]:['无面积重叠','No overlap'][l];
function proof(r){
 const [zh,en]=r.layer==='M1'?['第一层','Metal one']:['第二层','Metal two'];
 if(!r.container)return [zh+(r.overlap?'有重叠，但没有一块金属完整包住通孔。':'没有金属与通孔形成面积重叠，包围检查失败。'),
  en+(r.overlap?' overlaps the via, but no single shape contains it.':' has no overlap area with the via. Enclosure fails.')];
 const low=Math.min(...r.margins);
 return [zh+'的 '+r.container+' 包住了通孔，最小留量为 '+low+' 格。'+(r.fail?'低于一格，不合格。':'达到一格下限，合格。'),
  r.container+' on '+en.toLowerCase()+' contains the via. The smallest margin is '+low+(r.fail?', below one.':', so the rule passes.')];
}
const status=(r,l)=>r.fail?['未通过','fails'][l]:['通过','passes'][l];
function area(s){const [x,y]=cross(find(s,'V'),find(s,'C'));return Math.max(0,x)*Math.max(0,y)}
// An unchanged violation count can hide a completely different cause.
function overlapUpdate(state,c){
 const now=area(state),old=state.priorShapes?area({shapes:state.priorShapes}):null;
 const changed=old!==null&&old!==now;
 const lead={id:'area',
  zh:changed?'通孔和紫色金属的重叠面积从 '+old+' 变成 '+now+' 平方格。':'通孔和紫色金属重叠 '+now+' 平方格。',
  en:changed?'The shared area with purple went from '+old+' to '+now+' square units. ':'The shared area with purple is '+now+' square units. '};
 if(c.margins){
  const short=c.margins.flatMap((n,k)=>n<c.limit?[k]:[]);
  if(!short.length)return [lead,{id:'margin',zh:'四边都留足了一格。',en:'All four margins meet the minimum. '}];
  const which=short.map(k=>['左','右','下','上'][k]).join('、');
  const where=short.map(k=>['left','right','bottom','top'][k]).join(' and ');
  return [lead,{id:'margin',zh:'已完整覆盖，但'+which+'侧没有留量。',
   en:'The via fits, but the '+where+' margin'+(short.length>1?'s are':' is')+' zero. '}];
 }
 if(now)return [lead,{id:'exposed',zh:'还有 '+(4-now)+' 格露在外面。',en:(4-now)+' squares of the via are still exposed. '}];
 const [x,y]=cross(find(state,'V'),find(state,'C'));
 return x>=0&&y>=0?[
  {id:'touch',zh:'通孔和紫色金属只在边界相接，',en:'The via touches purple at the boundary. '},
  {id:'area',zh:'重叠面积为零。',en:'The shared area is zero. '}]:
  [{id:'gap',zh:'通孔和紫色金属之间还有空隙。',en:'There is a gap between the via and purple. '}];
}
// Both lab cues describe the submitted geometry without moving either shape.
// A Boolean miss alone says nothing about the first metal's enclosure.
function halfWords(state,a){
 const [w,h]=cross(find(state,'V'),find(state,'C')).map(n=>Math.max(0,n));
 const n=w*h;
 if(a.fail)return [
  '当前交集是 '+n+' 平方格，但第一层包围没通过。先把通孔放回足够大的金属内，四边留一格，再把交集调到两格。',
  'The shared area is '+n+', but metal one fails. Give the via a unit of clearance on all sides in one shape, then aim for an area of two.'];
 if(!n)return [
  '第一层合格。当前交集为零，所以布尔命中。试着只盖住通孔的一行或一列，让交集变成两平方格。',
  'Metal one passes. A shared area of zero gives a Boolean match. Cover just one row or one column of the via to get two square units.'];
 if(n===2)return [
  '第一层合格。现在重叠宽 '+w+'，高 '+h+'，正好两平方格。已有重叠，布尔不命中。通孔露出一半，第二层包围仍失败。',
  'Metal one passes. The overlap is '+w+' by '+h+', exactly two square units. That excludes the via from the Boolean result, yet half is exposed. Metal two fails.'];
 return [
  '第一层合格。当前交集是 '+n+' 平方格，有重叠，布尔不命中。试着把交集'+(n<2?'增加':'减少')+'到两平方格，看看第二层的包围。',
  'Metal one passes. Your shared area of '+n+' rules out a Boolean match. '+(n<2?'Increase':'Reduce')+' the area to two and check enclosure on metal two.'];
}
function bothWords(a,c){
 if(a.fail)return [
  '你的第一层包围没有通过，第二层'+status(c,0)+'。移动通孔会影响两层。每一层都要有一块金属在四边各留一格。',
  'Metal one fails and metal two '+status(c,1)+'. Moving the via affects both. Each layer needs a single shape with a unit of margin on every side.'];
 if(c.fail)return c.container?[
  '第一层通过。第二层已经盖住通孔，但最小留量只有 '+Math.min(...c.margins)+' 格。试着补足短缺的一边，再查其余三边。',
  'Metal one passes. Metal two contains the via but the minimum margin is '+Math.min(...c.margins)+'. Fix that side, then check the other three.']:[
  '第一层通过。紫色金属还没完整盖住通孔。让它包住通孔和外面一圈虚框，再核对两层。',
  'Metal one passes. Purple still leaves part of the via exposed. Cover the via and the dashed box, then check both layers.'];
 return [
  '两层都合格了。第一层最小留量为 '+Math.min(...a.margins)+' 格，第二层为 '+Math.min(...c.margins)+' 格。还能找到别的合法位置吗？',
  'Both layers pass. The minimum margin on metal one is '+Math.min(...a.margins)+' and on metal two it is '+Math.min(...c.margins)+'. Can you find another legal position?'];
}
const topics=[
 ['读懂规则表','Read the deck'],['逐层量四边','Enclosure'],['识别布尔命中','Boolean tests'],
 ['分清三种统计','Read the reports'],['向下试移一格','Boundary cases'],['推导可行范围','Find legal positions']];
function limits(v,o,chip){
 return ['x','y'].map(k=>{
  const lo=k+'0',hi=k+'1',w=o[hi]-o[lo];
  return [Math.max(chip[lo],v[hi]+1-w),Math.min(chip[hi]-w,v[lo]-1)];
 });
}
// Y denotes a possible bottom of C, independent of the student's actual C.
// This deck's fixed heights make the two vertical bounds meet exactly.
function heightSteps(v,c){
 const top=v.y1+1,bottom=v.y0-1,h=c.y1-c.y0;
 return [
  {id:'pad',text:['通孔高两格，上下各加一格，虚框高四格。','The via is two units tall. Add one above and one below to get four. ']},
  {id:'metal',text:['紫色金属也高四格。设它的底边坐标为 Y。','Purple is also four units tall. Call its bottom Y. ']},
  {id:'lower',text:['要盖住虚框下沿，Y 不能高于 '+bottom+'。','To cover the lower edge, Y must be at most '+bottom+'. ']},
  {id:'upper',text:['顶边至少要到 '+top+'。减去高度 '+h+'，Y 不能低于 '+(top-h)+'。','The top must reach '+top+'. Subtract '+h+' for the height. Y must be at least '+(top-h)+'. ']},
  {id:'only',text:['所以底边只能放在 '+bottom+'。左右还得另查。','So the bottom has to be at '+bottom+'. Check left and right separately.']}
 ];
}
// Keep the solid board at the student's last edit. A trial changes only C,
// using the closest allowed coordinate on each axis. If C already passes,
// move it out by one vertical unit to exhibit a zero margin.
function trialPlate(view){
 const c={...find(view,'C')},[rx,ry]=limits(find(view,'V'),c,view.chip);
 const x=clamp(c.x0,...rx),y=ry[0];
 move(c,x,x===c.x0&&y===c.y0?y+(c.y1===view.chip.y1?-1:1):y);
 return c;
}
// Predict exactly the same counterfactual as the following explanation.
// The horizontal clamp always leaves a margin on each side. A plate that
// already passes tests a flush edge instead, including at the chip ceiling.
function platePrediction(view){
 const {v,m,rule}=coverPair(view,'fit')[1];
 const [left,right,bottom,top]=rule.margins,limit=rule.limit;
 const coords=m.x0+', '+m.y0;
 const pair=v.y0+' − '+m.y0+' = '+bottom,other=m.y1+' − '+v.y1+' = '+top;
 const correct=bottom<limit?0:top<limit?1:2;
 return {
  text:['实线不动。把紫色金属试放到白色虚框，左下角在 '+coords+'。哪一边会少于一格？',
    'Keep the solid shapes in place. Try the white outline with its lower left corner at '+coords+'. Which margin falls below one?'],
  quiz:{
   live:true,
   ask:['只看虚框 C′ 对 V 的包围。哪边不足一格？','For the dashed C′ around V, which margin is below one?'],
   choices:[['下边','Bottom'],['上边','Top'],['四边都够','All four meet the rule']],
   correct,
   note:['下边 '+pair+'，上边 '+other+'。左右分别为 '+left+' 和 '+right+'。'+
    ['下边贴齐，包围失败。','上边贴齐，包围失败。','四边都至少一格，包围通过。'][correct],
    'Bottom '+pair+', top '+other+'. Left and right are '+left+' and '+right+'. '+
    ['The bottom is flush, so enclosure fails.','The top is flush, so enclosure fails.','Every margin is at least one, so enclosure passes.'][correct]]
  }
 };
}
function coverPair(view,id,source){
 const trial=view.edited&&id==='fit';
 const before=trial?view:!view.edited?labSnapshot(source,id,0):
  view.priorShapes?{...view,shapes:view.priorShapes}:initial();
 const after=trial?{...view,shapes:view.shapes.map(r=>r.id==='C'?trialPlate(view):r)}:view;
 return [before,after].map(s=>({v:find(s,'V'),m:find(s,'C'),area:area(s),rule:solve(s).enclosure[1]}));
}
const coverLines={
 inside:[
  {id:'move',text:['再下一格，覆盖从两格变成四格。','Move down one unit. Coverage rises from two squares to four. ']},
  {id:'before',text:['刚才没盖全，留量无从计算。','Before, the via stuck out. There was no margin to measure. ']},
  {id:'after',text:['现在底边贴齐，量得零格，仍然失败。','Now the bottom edges meet. The margin is zero, still a failure.']}
 ],
 fit:[
  {id:'move',text:['再下一格，覆盖仍是四格。','Move down one more unit. All four squares stay covered. ']},
  {id:'bottom',text:['底边从零增到一。','The bottom margin grows from zero to one. ']},
  {id:'top',text:['顶边从二减到一。','The top drops from two to one. ']},
  {id:'all',text:['四边都达标，第二层通过。','All four sides now pass on metal two.']}
 ]
};
function coverBeats(view,id){
 if(!view.edited)return coverLines[id];
 const [p,q]=coverPair(view,id),r=q.rule;
 const low=rule=>rule.margins?Math.min(...rule.margins):null;
 const least=low(r),old=low(p.rule);
 if(id==='inside')return [
  {id:'move',text:[(view.priorShapes?'改动前':'原例中')+'覆盖 '+p.area+' 格，现在覆盖 '+q.area+' 格。',
   (view.priorShapes?'Before your edit':'In the original example')+', purple covered '+p.area+' of the four squares. Now it covers '+q.area+'. ']},
  {id:'before',text:old===null?
   ['之前没盖全，留量无法测量。','Previously, incomplete coverage left no margin to measure. ']:
   ['之前的最小留量是 '+old+' 格。','The previous minimum margin was '+old+'. ']},
  {id:'after',text:least===null?
   ['现在有 '+(4-q.area)+' 格露在外面，无法测四边留量，第二层失败。','Now '+(4-q.area)+' squares remain exposed. There are no margins to measure, so metal two fails.']:
   ['现在通孔已盖全，最小留量为 '+least+' 格，第二层'+status(r,0)+'。',
    'Now all four squares are covered. The minimum margin is '+least+', so metal two '+status(r,1)+'.']}
 ];
 // The trial always contains V. A missing margin on the current board
 // cannot be used as a numeric baseline, even when the trial ends flush.
 const edge=(k,zh,en)=>{
  const from=p.rule.margins?.[k],to=r.margins[k];
  if(from==null)return ['试算'+zh+'留量为 '+to+' 格。','The trial '+en+' margin is '+to+'. '];
  return [zh+'留量'+(from===to?'仍是 '+to:'从 '+from+' 变为 '+to)+' 格。',
   'The '+en+' margin '+(from===to?'stays at '+to:'changes from '+from+' to '+to)+'. '];
 };
 return [
  {id:'move',text:['看白色虚框。试把紫色金属左下角移到横坐标 '+q.m.x0+'，纵坐标 '+q.m.y0+'。',
   'The white outline previews purple with its lower left corner at '+q.m.x0+', '+q.m.y0+'. ']},
  {id:'bottom',text:edge(2,'下边','bottom')},
  {id:'top',text:edge(3,'上边','top')},
  {id:'all',text:['试算的最小留量为 '+least+' 格，第二层'+status(r,0)+'。',
   'The trial minimum is '+least+', so metal two '+status(r,1)+'.']}
 ];
}
function tallyBeats(view,res){
 const [a,c]=res.enclosure,via=+a.fail + +c.fail;
 const n=res.violations.length,h=res.hits.length;
 return [
  {id:'width',text:['细条太窄，记一条。','One width error on D. ']},
  {id:'gap',text:['左边间距违规，再记一条。','One gap error between A and B. ']},
  {id:'via',pauseMs:view.edited?0:1000,text:[
   (via===1?'第'+(a.fail?'一':'二')+'层包围失败。':via?'两层包围各失败一次。':'两层包围都通过。')+(view.edited?'':'合计几条？'),
   (via===1?'Enclosure fails on metal '+(a.fail?'one':'two')+'. ':via?'Both enclosures fail. ':'Both enclosures pass. ')+(view.edited?'':'How many errors in all? ')]},
  {id:'sum',text:['共 '+n+' 条违规。','That makes '+n+' violations. ']},
  {id:'boolean',text:['布尔命中 '+h+' 次，单独报告。','Report Boolean matches separately. Here the count is '+h+'.']}
 ];
}
function sideWords(m,k){
 if(!m.container)return proof(m);
 const [lo,hi]=m.margins.slice(k,k+2);
 return k?['往下量有 '+lo+' 格，往上量有 '+hi+' 格。要让上下两边同时达标，两项都得至少是一。',
  'The bottom margin is '+lo+' and the top margin is '+hi+'. Each must reach one.']:
 ['从通孔左端减去外框左端，得 '+lo+' 格。换到右边，要用外框右端减去通孔右端，得 '+hi+' 格。',
  'Subtract the outer left edge from the via’s left edge to get '+lo+'. Reverse the subtraction on the right to get '+hi+'.'];
}
function spanWords(v,m,k){
 const hi=Math.min(v[k+'1'],m[k+'1']),lo=Math.max(v[k+'0'],m[k+'0']),n=Math.max(0,hi-lo);
 return ['取'+(k==='x'?'横向':'纵向')+'投影。较小的终点是 '+hi+'，较大的起点是 '+lo+'。'+(n?'相减得到公共长度 '+n+' 格。':'差值不为正，公共长度记为零。'),
  'Project onto '+k+'. The smaller end is '+hi+' and the larger start is '+lo+'. '+(n?'The shared length is '+n+'.':'The difference is not positive, so use zero.')];
}
// For the single M2 rectangle in this lesson, distinguish the four possible
// relations. A missing container has no margin value (it is not zero).
function relationQuestion(v,m,check){
 const [x,y]=cross(v,m).map(n=>Math.max(0,n)),shared=x*y,size=(v.x1-v.x0)*(v.y1-v.y0);
 const correct=!check.overlap?0:!check.container?1:check.fail?2:3;
 const min=check.margins?Math.min(...check.margins):null;
 const dimensions=x+' × '+y+' = '+shared;
 const margins=check.margins?.join(', ');
 const note=[
  ['交集面积为 '+dimensions+' 平方格。至少一个方向没有公共长度，接触边界也不算面积重叠。',
   'Shared area is '+dimensions+' square units. At least one projection has zero shared length. Touching an edge adds no area.'],
  ['交集面积为 '+dimensions+' 平方格。通孔有 '+size+' 平方格，仍有 '+(size-shared)+' 平方格露在外面。',
   'Shared area is '+dimensions+' square units. Of the '+size+' square units of the via, '+(size-shared)+' remain exposed.'],
  ['交集面积为 '+shared+' 平方格。左、右、下、上留量依次为 '+margins+'。最小值 '+min+'，低于下限 '+check.limit+'。',
   'Shared area is '+shared+'. Left, right, bottom and top margins are '+margins+'. The minimum of '+min+' falls below '+check.limit+'.'],
  ['交集面积为 '+shared+' 平方格。左、右、下、上留量依次为 '+margins+'。最小值 '+min+'，达到下限 '+check.limit+'。',
   'Shared area is '+shared+'. Left, right, bottom and top margins are '+margins+'. The minimum of '+min+' meets the limit of '+check.limit+'.']
 ][correct];
 return {
  ask:['当前第二层金属 C 与通孔 V 属于哪种情况？','How does metal two (C) cover the via (V) in your layout?'],
  choices:[['无面积重叠','No shared area'],['仅部分重叠','Partial overlap'],
   ['完整包含，留量不足','Contained, too little margin'],['四边留量都达标','All four margins pass']],
  correct,note
 };
}
function checkpoints(state){
 const start=snap(pose(state,'slide',1)),end=trialVia(start),middle=copy(start);
 const via=find(middle,'V');
 move(via,via.x0+Math.sign(find(end,'V').x0-via.x0),via.y0);
 return [start,middle,end].map(layout=>{
  const checks=solve(layout).enclosure;
  return {x:find(layout,'V').x0,c:find(layout,'C').x0,checks,
   flags:checks.filter(check=>check.fail).map(check=>check.layer)};
 });
}
const trialLines=[
 {id:'move',text:['紫色右移一格，左边贴齐，第二层失败。','Move purple right one unit. Its flush left edge fails metal two. ']},
 {id:'ask',text:['紫色不动。把通孔右移三格，哪层会失败？','Shift only the via three units right. Which layer fails?']}
];
const checkLines=[
 {id:'via6',text:['左端到六，第二层左边空出一格，两层都通过。','At six, the via clears the left edge of metal two by one. Both layers pass. ']},
 {id:'via8',text:['左端到八，右端到十，刚好贴住第一层。','At eight, the right edge reaches ten. It meets the edge of metal one. ']},
 {id:'change',text:['和起点相比，仍是一条包围违规。失败的层换了。','Still one enclosure error, now on metal one instead of two. ']},
 {id:'restore',text:['现在复原。','Restore the layout.']}
];
function layerTrial(state){
 const [head,mid,tail]=checkpoints(state);
 const {x}=head,u=tail.x,right=u>x;
 const before=head.flags.length,after=tail.flags.length;
 const [a,c]=tail.checks;
 const direction=right?['右','right']:['左','left'];
 const explain=(r,l)=>r.container?
  [r.container+' 最小留量为 '+Math.min(...r.margins)+' 格',r.container+' has a minimum margin of '+Math.min(...r.margins)][l]:
  ['没有完整外框','no shape contains the via'][l];
 const evidence=[
  '第一层，'+explain(a,0)+'。第二层，'+explain(c,0)+'。',
  'Metal one: '+explain(a,1)+'. Metal two: '+explain(c,1)+'.'];
 return {
  words:['在你的版图上试算。只把通孔向'+direction[0]+'移三格，左端从 '+x+' 到 '+u+'。哪一层会包围失败？',
   'Try a move on your layout. Shift just the via three units '+direction[1]+', from '+x+' to '+u+'. Which enclosure checks would fail?'],
  lines:[
   {id:'path',text:['虚框只作试算。移到 '+mid.x+'，有 '+mid.flags.length+' 条包围违规。',
    'The outline is only a preview. At '+mid.x+', enclosure errors total '+mid.flags.length+'. ']},
   {id:'first',text:['到 '+u+'，第一层，'+explain(a,0)+'。','At '+u+', on metal one, '+explain(a,1)+'. ']},
   {id:'second',text:['第二层，'+explain(c,0)+'。','On metal two, '+explain(c,1)+'. ']},
   {id:'change',text:before===after&&head.flags[0]!==tail.flags[0]?
    ['还是一条包围违规，从第'+head.flags[0][1]+'层换到第'+tail.flags[0][1]+'层。',
     'Still one enclosure error, now on metal '+tail.flags[0][1]+' instead of '+head.flags[0][1]+'.']:
    ['包围违规'+(before===after?'仍有 '+after+' 条。':'从 '+before+' 条变为 '+after+' 条。'),
     'Enclosure errors '+(before===after?'stay at '+after:'go from '+before+' to '+after)+'.']}
  ],
  quiz:{
   ask:['只把通孔向'+direction[0]+'移三格，到 x = '+u+'，哪层包围失败？',
    'Shift only V three units '+direction[1]+' to x = '+u+'. Which enclosure checks fail?'],
   choices:[['仅第一层','M1 only'],['仅第二层','M2 only'],['两层都失败','Both fail'],['两层都通过','Both pass']],
   correct:a.fail?(c.fail?2:0):(c.fail?1:3),
   note:state.edited?[evidence[0]+'每层都要有一块金属完整包住通孔，最小留量至少为一。',
    evidence[1]+' Each layer needs one shape with at least one unit of margin on every side.']:
    ['通孔右端到 10，与 A 的右边重合，第一层留量为零。C 的四边留量是 3、5、1、1，第二层通过。',
     'V ends at 10, flush with the right edge of A. Metal one has zero margin there. The margins in C are 3, 5, 1 and 1, so metal two passes.']
  }
 };
}
// The same four rules always read the same layers, but the two enclosure
// results and the Boolean selection must be recomputed after an edit.
function crossBeats(state,res){
 const beats=[
  {id:'width',text:['数一数亮点。通孔宽度只读一层。','Count the dots. Via width reads just one layer. ']},
  {id:'first',text:['包围要读两层。第一层金属包得住。','Enclosure reads two layers. Metal one encloses the via. ']},
  {id:'second',text:['换成第二层金属，包围失败。','Switch to metal two. Enclosure fails. ']},
  {id:'boolean',text:['布尔规则读三层。只和第一层重叠，命中。','The Boolean rule reads all three layers. Only metal one overlaps the via, so it matches. ']},
  {id:'total',text:['三条跨层规则，包围违规一条。布尔命中另记。','Three rules cross layers. One enclosure fails. Record the Boolean hit separately.']}
 ];
 if(!state.edited)return beats;
 const [a,c]=res.enclosure,b=res.boolean[0],n=Number(a.fail)+Number(c.fail);
 beats[1].text=['包围要读两层。第一层包围'+status(a,0)+'。','Enclosure reads two layers. Metal one '+status(a,1)+' enclosure. '];
 beats[2].text=['换成第二层金属，包围'+status(c,0)+'。','Switch to metal two. Enclosure '+status(c,1)+'. '];
 if(!b.hit)beats[3].text=!b.must?
  ['布尔规则读三层。和第一层没有面积重叠，不命中。','The Boolean rule reads all three layers. No area overlaps metal one, so there is no match. ']:
  ['布尔规则读三层。第二层也有面积重叠，不命中。','The Boolean rule reads all three layers. Metal two overlaps too, so there is no match. '];
 beats[4].text=['三条跨层规则，包围违规'+n+'条。布尔命中另记'+Number(b.hit)+'次。',
  'Three rules cross layers. '+n+' enclosure '+(n===1?'failure':'failures')+'. Separate Boolean count, '+Number(b.hit)+'.'];
 return beats;
}
// Compare coverage per grid cell with records per (rule, via). Only the
// default route compares the two demonstration positions. After an edit the
// previous and current plates are each measured against their own via.
function reportPair(view,res){
 const before=view.edited?(view.priorShapes?{...view,shapes:view.priorShapes}:initial()):pose(view,'bet',1);
 const old=solve(before),[a,c]=res.enclosure;
 const badCount=rows=>rows.filter(q=>q.fail).length;
 return {before,covered:[area(before),area(view)],hits:[old.hits.length,res.hits.length],
  layers:[+a.fail,+c.fail],counts:[badCount(res.width),badCount(res.space),badCount(res.enclosure)]};
}
function reportBeats(view,res){
 if(!view.edited)return [
  {id:'ask',pauseMs:1000,text:['露出两格，要记两条包围违规吗？','Two squares are exposed. Does that mean two enclosure errors? ']},
  {id:'area',text:['刚才相接，面积为零。现在重叠两格。','The touching edge covered nothing. One row covers two squares. ']},
  {id:'enclosure',text:['每条规则按通孔计数。只有第二层失败，记一条。','Count once per rule and via. Only metal two fails, so count one. ']},
  {id:'total',text:['再加宽度和间距，各一条，共三条。','Add one width error and one gap error. The total stays at three. ']},
  {id:'boolean',text:['布尔命中另算，从一变零。','With overlap, the separate Boolean count drops from one to zero.']}
 ];
 const {covered:[from,to],hits:[old,now],layers:[a,c],counts:[w,g,e]}=reportPair(view,res);
 return [
  {id:'area',text:[from===to?'交集仍是 '+to+' 平方格。':'交集从 '+from+' 变成 '+to+' 平方格。',
   from===to?'The shared area stays at '+to+'. ':'Shared area goes from '+from+' to '+to+'. ']},
  {id:'enclosure',text:['每层对通孔只查一次。第一层违规 '+a+' 条，第二层 '+c+' 条。',
   'Check the via once per layer. Metal one has '+a+', metal two has '+c+'. ']},
  {id:'total',text:['宽度 '+w+' 条，间距 '+g+' 条，加上包围 '+e+' 条，共 '+res.violations.length+' 条违规。',
   'Width '+w+', gap '+g+', enclosure '+e+'. Total errors, '+res.violations.length+'. ']},
  {id:'boolean',text:[old===now?'布尔命中另计，仍是 '+now+' 次。':'布尔命中另计，从 '+old+' 次变成 '+now+' 次。',
   old===now?'The separate Boolean count stays at '+now+'.':'The separate Boolean count goes from '+old+' to '+now+'.']}
 ];
}
export function cues(s){
 const state=snap(s),v=find(state,'V'),purple=find(state,'C');
 const current=solve(state),[a,c]=current.enclosure,b=current.boolean[0],n=current.violations.length;
 const failures=current.enclosure.filter(r=>r.fail);
 const q=[];let section=0;
 const add=(id,zh,en,words,pauseMs=420)=>q.push({id,title:[zh,en],text:words,section:topics[section],pauseMs});
 const narrated=(id,zh,en,beats,pauseMs)=>{
  add(id,zh,en,[0,1].map(L=>beats.map(b=>b.text[L]).join('')),pauseMs);
  if(!state.edited)q.at(-1).beats=beats;
  else q.at(-1).facts=beats.map(({id,text:[zh,en]})=>({id,zh,en}));
 };
 if(s.edited){
  const facts=[...overlapUpdate(state,c),
   {id:'first',zh:'第一层包围'+status(a,0)+'，',en:'Metal one '+status(a,1)+' enclosure. '},
   {id:'second',zh:'第二层'+status(c,0)+'。',en:'Metal two '+status(c,1)+'. '},
   {id:'boolean',zh:'布尔筛选'+(b.hit?'命中通孔。':'没有命中。'),en:'The Boolean test '+(b.hit?'matches.':'does not match.')}];
  add('feedback','修改后的两层','Your edit',['zh','en'].map(lang=>facts.map(f=>f[lang]).join('')));
  q.at(-1).facts=facts;
 }
 add('via','先看一个通孔','Start with a via',[
  '金色方块是通孔。只要碰到一层金属，就能安全地接到另一层吗？',
  'The gold square is a via. Is touching one metal enough to reach the other?']);
 add('coords','从俯视图读坐标','Read the coordinates',[
  '从上往下看，通孔左下角在横坐标 '+v.x0+'，纵坐标 '+v.y0+'。向右两格，向上两格，找到它的右上角。',
  'Look down on the via. Its lower left corner is at '+v.x0+', '+v.y0+'. Move two units right and two up to reach the opposite corner.']);
 add('deck','八条规则如何分类','Sort the eight rules',[
  '八条规则，三条查宽度，两条查间距。比较同层两个图形，仍是单层检查。',
  'Of eight rules, three check width and two check spacing. Comparing shapes on one layer is still a single-layer check.'],429);
 add('guess','看到通孔就跨层吗？','Which rules cross layers?',[
  '下面四条规则都提到了通孔。先别看名字，想一想，哪几条必须同时读取别的图层？',
  'All four rules mention vias. Which ones actually need to look at another layer?'],2100);
 narrated('cross','找出跨层规则','Cross-layer rules',crossBeats(state,current),415);
 add('fields','看规则读取的图层','Read the layer fields',[
  '内层都是通孔。外层金属不同，分两次查。',
  'Both rules enclose a via. Test each outer metal separately.']);
 section=1;
 add('loop','先找外框，再量边','Find a container first',[
  '逐块找金属。能装下整个通孔，才量四边。',
  'Try one metal shape at a time. If it contains the whole via, measure all four margins.']);
 add('candidates','第一层的三个候选','Three candidates',[
  '第一层有三块金属。'+(a.container?'其中 '+a.container+' 包含通孔。能否通过，还要看这一块的实际留量。':'当前没有一块完整包住通孔。即使局部有重叠，也不能拼几块金属来补边。'),
  'Metal one has three candidates. '+(a.container?a.container+' contains the via. Now test that shape’s margins.':'None contains the via. Pieces of different shapes cannot be combined here.')]);
 add('sidesX','左右的减法次序','Left and right',a.container?sideWords(a,0):[
  '横向检查时，金属左端不能比通孔左端靠右，金属右端也不能落在通孔里面。',
  'Along x, the metal must start at or before the via and end at or beyond it.']);
 add('sidesY','上下也要达标','Bottom and top',a.container?sideWords(a,2):[
  '纵向同样要检查两个端点。没有一块同时满足横纵条件，四边留量就没有定义。',
  'Check both vertical endpoints as well. Without one shape that contains both projections, no margins are measured.']);
 add('margin','四边都要留够','Four margins',s.edited?proof(a):[
  '四边取最小值，恰好一格，第一层通过。',
  'The smallest of the four margins is exactly one. Metal one passes.']);
 add('weakest','为何取最小值','Why the minimum?',[
  '为什么取最小值？右边再宽，也补不了底边的缺口。',
  'Why the minimum? Extra room on the right cannot cover a shortfall at the bottom.']);
 add('second','换一层再查','Check the next layer',s.edited?proof(c):[
  '紫色金属没盖住通孔，第二层不用量就失败了。',
  'The purple metal misses the via. Metal two fails before we measure any margins.']);
 add('fires','两条规则，几条触发？','Which rules fire?',[
  '包围规则固定有两条。当前'+(failures.length===0?'两条都通过，没有包围违规。':failures.length===2?'两层都失败，触发两条。':'只有第'+(a.fail?'一':'二')+'层失败，触发一条。')+'规则数和违规数要分开读。',
  'There are always two enclosure rules. '+(failures.length===1?'Only metal '+(a.fail?'one':'two')+' fails.':failures.length?'Both fail.':'Both pass.')+' Count rules and failures separately.']);
 section=2;
 add('mask','布尔条件检查什么','The Boolean condition',[
  '布尔规则换了一个问题。先找与第一层有面积重叠的通孔，再排除与第二层有面积重叠的通孔。',
  'For the Boolean rule, keep vias overlapping metal one in area. Then remove those that also overlap metal two.']);
 add('spanX','横向公共长度','Horizontal overlap',spanWords(v,purple,'x'));
 add('spanY','纵向公共长度','Vertical overlap',spanWords(v,purple,'y'));
 add('product','算出重叠面积','The shared area',[
  '两段公共长度相乘，得到 '+area(state)+' 平方格。'+(b.except?'结果大于零，第二层能排除这个通孔。':'一个方向为零，面积就为零。'),
  'Multiply both lengths to get '+area(state)+' square units. '+(b.except?'This is positive, so metal two excludes the via.':'A zero length on either axis makes the area zero.')]);
 add('boolean','布尔筛选看重叠','Boolean overlap',[
  '布尔筛选要求与第一层有面积重叠，同时与第二层没有面积重叠。当前'+(b.hit?'命中。':'未命中。'),
  'The Boolean rule asks for overlap with metal one and no overlap with metal two. This via '+(b.hit?'matches.':'does not match.')]);
 add('truth','四种组合，只有一种命中','One of four cases',[
  '列出两层的四种组合。一代表重叠，零代表没有。只有第一层为一、第二层为零时才命中。',
  'List the four pairs of overlap flags. One means overlap, zero means none. Only one followed by zero produces a match.']);
 section=3;
 const failedLayer=a.fail?['第一层','metal one']:['第二层','metal two'];
 add('separate','哪一列属于包围检查？','Keep the outputs apart',[
  (failures.length===1?'只有'+failedLayer[0]+'包围失败，触发列表记一条。':failures.length?'两层包围都失败，触发列表记两条。':'两层包围都通过，触发列表为空。')+
   (b.hit?'布尔筛选命中的是通孔，单独记一次，不能算作包围违规。':'布尔筛选没有命中通孔，单独记为零。它只看重叠，不检查留量。'),
  (failures.length===1?'Only '+failedLayer[1]+' fails enclosure. The fires list has one entry.':failures.length?'Both metals fail enclosure. The fires list has two entries.':'Both metals pass enclosure. The fires list is empty.')+
   (b.hit?' The Boolean rule selects the via. Record that match separately, outside the fires list.':' The separate Boolean count is zero. This test looks at overlap, not margins.')],403);
 add('width','为什么还有宽度违规','A width violation',[
  '看右边的细条。短边一格，宽度至少要三格。',
  'The bar on the right is one unit wide. Metal one requires at least three.']);
 add('gap','为什么还有间距违规','A spacing violation',[
  '再看左边两块金属。它们纵向投影重叠，横向间距是十一减十，只有一格，低于两格。',
  'The two left shapes overlap vertically. The horizontal gap is eleven minus ten, just one unit, below the required two.']);
 narrated('report','逐条核对违规来源','Trace every violation',tallyBeats(state,current));
 section=4;
 if(!s.edited){
  add('touch','相接时面积为零','Touching edges',[
   '把紫色金属向下拖到刚好相接。公共边没有面积，布尔筛选仍然命中。',
   'Slide the purple metal down to the via. A shared edge has zero area. The Boolean rule still matches.']);
  add('bet','再移一格，谁先改变？','Predict the next step',[
   '紫色金属的底边在第五格。再往下一格，你猜，布尔命中和包围违规会同时消失吗？',
   'The purple bottom edge is at five. Move it down one unit. Will both the Boolean match and the enclosure violation disappear?'],2400);
  add('partial','重叠不等于包含','Partial overlap',[
   '下移一格，布尔命中消失。通孔还露着一半，包围失败。',
   'Move down one. The Boolean match disappears. Half the via is still exposed, so enclosure fails.']);
  narrated('symptom','露出两格，记几条？','Count squares or errors?',reportBeats(state,current));
  narrated('inside','没包全，还是贴边？','Exposed or flush?',coverLines.inside);
  add('zero','平均值会给出错觉','The average misleads',[
   '四边平均留了两格半。平均值能看出底边贴齐吗？',
   'The average margin is two and a half. Does that reveal the flush bottom edge?']);
  narrated('fit','盖住的面积没变','Same covered area',coverLines.fit);
 }else{
  add('touch','对照两组坐标','Compare coordinates',[
   '看你刚摆好的图形。先读通孔和紫色金属的横向范围，再读纵向范围。算算它们共享多少面积。',
   'Use your layout. Read both horizontal spans, then both vertical spans. How much area do they share?']);
  add('bet','判断你的版图','Classify your layout',[
   '保持现在的位置。交集有多大？通孔是否完全在紫色金属内？如果在，四边都留够一格了吗？',
   'Keep both shapes in place. What area do they share? Is the via entirely inside purple? If so, does each margin reach one?'],1800);
  add('partial','核对面积与留量','Check area and margins',c.container?proof(c):[
   c.overlap?'共享面积是 '+area(state)+' 平方格，小于通孔的四平方格。通孔还有一部分露在外面。':'共享面积为零。第二层没有包住通孔，所以不用计算四边留量。',
   c.overlap?'The shared area is '+area(state)+', less than the four square units of the via. Part of the via is exposed.':'The shared area is zero. Metal two does not contain the via, so no margins are measured.']);
  narrated('symptom','核对你的两份报告','Compare your reports',reportBeats(state,current));
  narrated('inside','对比覆盖与留量','Coverage and margins',coverBeats(state,'inside'));
  add('zero','平均值有用吗？','Can we use an average?',c.margins?[
   '最小留量是 '+Math.min(...c.margins)+' 格。即使平均值超过一，也不能省去这个最小值检查。',
   'The smallest margin is '+Math.min(...c.margins)+'. Even a large average cannot replace this test.']:proof(c));
  const prediction=platePrediction(state);
  add('fitPredict','先量虚框的四边','Measure the dashed outline',prediction.text,1900);
  q.at(-1).quiz=prediction.quiz;
  narrated('fit','试移紫色金属','Try moving C alone',coverBeats(state,'fit'));
 }
 section=5;
 const [rx,ry]=limits(v,purple,state.chip);
 add('room','能反推可行位置吗？','Where can C go?',[
  '现在固定通孔，反过来找紫色金属能放的位置。把通孔四周各扩一格，得到多大的方框？',
  'Hold the via fixed and work backwards. Extend the via by one unit on every side. How large is the new box?'],1800);
 if(state.edited)narrated('height','上下能移动多少？','Vertical freedom',heightSteps(v,purple));
 else add('height','上下能移动多少？','Vertical freedom',[
  '两格加上下各一格，扩成四格高。紫色金属正好也是四格高，所以它的底边只能放在 '+ry[0]+'。',
  'Two plus one above and one below gives a height of four. Purple is exactly four units tall, so its bottom must sit at '+ry[0]+'.']);
 add('range','左右能移动多少？','Horizontal freedom',[
  '紫色金属宽十格。左边不能越过虚框左边，右边要够到虚框右边。算上芯片边界，左端可从 '+rx[0]+' 到 '+rx[1]+'。',
  'Purple is ten wide. Cover both edges of the dashed box and stay inside the chip. Its left edge can range from '+rx[0]+' to '+rx[1]+'.']);
 const trial=layerTrial(state);
 if(s.edited)add('slide','移动通孔，哪层会失败？','Which layer would fail?',trial.words,2101);
 else narrated('slide','移动通孔，哪层会失败？','Which layer would fail?',trialLines,2101);
 q.at(-1).quiz=trial.quiz;
 narrated('return','沿途逐层核对','Check along the way',s.edited?trial.lines:checkLines,404);
 add('transfer','实验一 · 覆盖一半','Lab 1 · Half coverage',s.edited?halfWords(state,a):[
  '紫色金属右移两格，盖住右边一列。一乘二，重叠两格，布尔不命中。通孔还有一半在外面，第二层包围失败。',
  'Shift purple two units right to cover the right column. One times two gives two shared squares, ruling out a Boolean match. Half the via is exposed, so metal two fails.']);
 add('bounds','实验二 · 核对两层','Lab 2 · Check both layers',s.edited?bothWords(a,c):[
  '向左移两格，两层都通过了。本例要求每层都有一块矩形，四边各留至少一格。去实验里找另一组解吧。',
  'Shift purple two units left. Both layers pass. Each layer needs one rectangle with a margin of at least one on all sides. Find another solution in the lab.']);
 add('verdict','能区分三种判断吗？','What changed?',s.edited?[
  '你的版图里还有 '+n+' 条违规。'+(a.fail?'先把通孔移回第一层金属内，四边留一格。然后再查第二层。':c.fail?'第一层通过了。只移动紫色金属，能让第二层也通过吗？':'两层包围都已通过。剩余的单层违规分别属于哪条规则？'),
  'Your layout has '+n+' violations. '+(a.fail?'Move the via back inside metal one with a unit on all sides. Then check metal two.':c.fail?'Metal one passes. Can you fix metal two by moving only the purple metal?':'Both enclosures pass. Which rules explain the remaining single-layer violations?')]:[
  '两层包围都通过，仍有两条单层违规。换一个通孔位置，你能分别预测重叠、包含和留量吗？',
  'Both enclosures pass, but two single-layer violations remain. Move the via. Predict overlap, containment and margins.']);
 q.find(m=>m.id==='guess').quiz={
  ask:['四条规则都读通孔。几条还读取其他图层？','Four rules read vias. How many also read another layer?'],
  choices:[['两条','Two'],['三条','Three'],['四条','Four']],correct:1,
  note:['通孔宽度只读通孔层。两条包围规则和一条布尔规则还要读金属层。','Via width needs only the via layer. Two enclosure rules and one Boolean rule also read metal.']};
 q.find(m=>m.id==='bet').quiz=s.edited?relationQuestion(v,purple,c):{
  ask:['紫色金属再下一格，哪条记录会消失？','Move purple down one more unit. What disappears?'],
  choices:[['仅布尔命中','Only the Boolean match'],['仅包围违规','Only the enclosure violation'],['两者都消失','Both']],correct:0,
  note:['共享面积从零变成两平方格，第二层已能排除通孔。通孔仍有一半在外面。','The shared area rises from zero to two. Metal two excludes the via, yet half the via remains outside.']};
 q.find(m=>m.id==='room').quiz={
  ask:['通孔为两格见方，四边各留一格，外框最小多大？','A two by two via needs one unit on each side. How small can its container be?'],
  choices:[['2 × 2','2 × 2'],['3 × 3','3 × 3'],['4 × 4','4 × 4']],correct:2,
  note:['每个方向都要加两次。左、右各一格，上、下也各一格。','Add two margins to each dimension. One on the left and right, one above and below.']};
 return q;
}
const aqua='#84ecd1',violet='#b9abff',gold='#ffd373',bad='#ff9f86',white='#eff8ff',soft='#aac2d3',ink='#0e2938';
const X=x=>32+20*x,Y=y=>340-y*20;
const rect=(x,y,w,h,c,attr='',r=6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" '+attr+'/>';
const txt=(x,y,s,c=white,size=20,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" dominant-baseline="central" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif" font-weight="600" font-size="'+size+'" fill="'+c+'" pointer-events="none">'+s+'</text>';
const line=(x,y,X,Y,c,w=1,more='')=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" '+more+'/>';
const group=(s,attr)=>'<g '+attr+'>'+s+'</g>';
function metal(r,hot,alpha=1,showTag=true){
 const [x,y,w,h]=[X(r.x0),Y(r.y1),20*(r.x1-r.x0),20*(r.y1-r.y0)];
 const c=r.layer==='M1'?aqua:r.id==='C'?violet:gold;
 let body=rect(0,0,w,h,c,'fill-opacity="'+(r.id==='V'?.94:hot?.4:.2)+'" stroke="'+c+'" stroke-width="'+(hot?3:2)+'"',4);
 if(r.id==='C')for(let i=12;i<w;i+=12)body+=line(i,4,i,h-4,c,1.5,'opacity=".55"');
 if(showTag&&r.id==='V')body+=txt(w/2,h/2,'V',ink,24);
 else if(showTag&&r.id==='A'){
  body+=txt(20,27,'A',white,21)+txt(20,54,'M1',c,16);
 }else if(showTag&&r.id==='C'&&r.y1<=8){
  // Keep the layer tag out of the overlaid M1 shapes and measurement lines.
  body+=rect(w-94,-31,90,29,'#342f57','pointer-events="none"')+
    txt(w-49,-17,'C · M2',violet,17);
 }else if(showTag){
  if(w>88)body+=txt(w-31,19,r.layer,c,18);
  body+=txt(w/2,r.id==='C'?20:h/2,r.id,white,w>25?22:18);
 }
 return group(body,'transform="translate('+x+' '+y+')" opacity="'+alpha+'"'+(['V','C'].includes(r.id)?' data-edit="'+r.id+'" cursor="grab"':''));
}
const cycle=(t,n)=>Math.min(n-1,Math.floor(t*n));
const phase=(t,i,n)=>ease(t*n-i);
const pin=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
// A spacing rule may compare two shapes on one layer. A Boolean exclusion
// still reads the excluded layer, even when there is no overlap.
function layerReads(r){
 return r.layer?[r.layer]:r.outer?[r.inner,r.outer]:[r.inner,r.must,r.must_not];
}
// The player and encoder pass the current take's phrase and local phase.
// In edited speech the actual spoken fact wins. Text length is only a
// fallback for silent previews or for the decorative trace in edited speech.
function spokenFrame(beats,t,L,fact,beat){
 const at=beats.findIndex(b=>b.id===(fact??beat?.id));
 if(!fact&&at>=0)return {step:at,id:beat.id,p:beat.holding?1:clamp(beat.phase,0,1)};
 let n=0;
 const ends=beats.map(b=>n+=b.text[L].length),cuts=[0,...ends.map(x=>x/n)];
 const step=at>=0?at:Math.min(beats.length-1,cuts.findLastIndex(x=>x<=t));
 return {step,id:beats[step].id,p:clamp((t-cuts[step])/(cuts[step+1]-cuts[step]),0,1)};
}
function heightFrame(view,t,L,fact){
 if(view.edited)return spokenFrame(heightSteps(find(view,'V'),find(view,'C')),t,L,fact);
 // The existing single takes in both languages pause around .38 and .67.
 // Show both inequalities before substituting the unique bottom coordinate.
 const cuts=[0,.39,.57,.69,.84,1],ids=['pad','metal','lower','upper','only'];
 const step=Math.min(4,cuts.findLastIndex(u=>u<=t));
 return {id:ids[step],step,p:(t-cuts[step])/(cuts[step+1]-cuts[step])};
}
function heightPad(focus){
 return focus.step?1:ease((focus.p-.12)/.46);
}
function crossFrame(view,res,t,L,fact,beat){
 const f=spokenFrame(crossBeats(view,res),t,L,fact,beat);
 const {step}=f;
 const rule=['W.VIA',res.enclosure[0].rule,res.enclosure[1].rule,res.boolean[0].rule][step];
 const active=r=>rule?r.id===rule:layerReads(r).length>1;
 return {...f,active};
}
function deckFocus(s,id,t,res){
 let key;
 if(id==='deck'){
  key=t<.19?'W.M1':t<.27?'W.M2':t<.35?'W.VIA':t<.43?'S.M1':t<.53?'S.M2':'S.M1';
 }else{
  // If just one enclosure fails, follow that layer even after a learner edit.
  const failures=res.enclosure.filter(r=>r.fail);
  const active=failures.length===1?failures[0]:res.enclosure[t<.16?0:1];
  key=t<.47?active.rule:res.boolean[0].rule;
 }
 return s.deck.find(r=>r.id===key);
}
// A ruler grows from one actual boundary to the other. No rounded measurement
// is inferred from its animated length.
function ruler(x,y,u,v,col,p=1){
 const tx=x+(u-x)*p,ty=y+(v-y)*p;
 return line(x,y,tx,ty,col,4)+pin(x,y,4,col)+pin(tx,ty,5,col);
}
function reportRows(res,focus){
 if(focus.id==='width')return [0];
 if(focus.id==='gap')return [1];
 if(focus.id!=='via')return [];
 const [a,c]=res.enclosure;
 return a.fail===c.fail?[2,3]:[a.fail?2:3];
}
// A solid plate belongs to the current board. Its dashed alternative is
// derived separately and never becomes a drag target or an experiment input.
function fitMeasure(view,focus){
 const v=find(view,'V'),c=view.edited?trialPlate(view):find(view,'C');
 const bottom=focus.id==='bottom',edge=bottom?'y0':'y1';
 const high=bottom?v[edge]:c[edge],low=bottom?c[edge]:v[edge];
 return {v,c,bottom,high,low,plate:view.edited?'C′':'C'};
}
// Leave both the actual and the trial plate visible at opposite ends of
// the board. Keep a single legend position through the entire trial.
function fitTagY(view,trial=trialPlate(view)){
 const c=find(view,'C');
 const [a,b]=[[Y(c.y1)-3,Y(c.y0)+3],[Y(trial.y1)-22,Y(trial.y0)+22]].sort((a,b)=>a[0]-b[0]);
 const gaps=[[23,a[0]],[a[1],b[0]],[Math.max(a[1],b[1]),337]];
 const [top,bottom]=gaps.find(([u,v])=>v-u>=50)??gaps.sort((u,v)=>v[1]-v[0]-u[1]+u[0])[0];
 return Math.round(top+Math.min(7,(bottom-top-35)/2));
}
function fitGuide(view,focus,limit){
 const {v,c,bottom,high,low,plate}=fitMeasure(snap(view),focus);
 let result='';
 if(view.edited){
  const outline=stroke=>rect(X(c.x0),Y(c.y1),20*(c.x1-c.x0),20*(c.y1-c.y0),'none',
   'stroke-dasharray="9 5" '+stroke,2);
  result+=group(outline('stroke="'+ink+'" stroke-width="5"')+outline('stroke="'+white+'" stroke-width="3"'),'data-trial="C"');
 }
 if(!bottom&&focus.id!=='top')return result;
 // Read the two y coordinates from the same side as the subtraction.
 // Leaders fan out at a flush edge, where both numbers must remain legible.
 const right=c.x0<=7,side=right?1:-1,edge=X(right?v.x1:v.x0);
 const end=X(right?c.x1:c.x0)+side*16,elbow=end-side*25;
 const center=clamp((Y(high)+Y(low))/2,58,302);
 const y=bottom?Y(v.y0):Y(v.y1),z=bottom?Y(c.y0):Y(c.y1);
 const col=high-low>=limit?aqua:bad;
 let mark='';
 for(const [j,n] of [high,low].entries()){
  const via=(j===0)===bottom,color=via?gold:view.edited?white:violet;
  const label=via?'V':plate,tag=center+(j?16:-16),cy=Y(n);
  const path='M'+edge+' '+cy+'H'+elbow+'L'+end+' '+tag;
  mark+='<path d="'+path+'" fill="none" stroke="'+ink+'" stroke-width="5"/>'+
   '<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2.5"/>'+
   rect(end+(right?0:-88),tag-15,88,30,'#0b2230','stroke="'+color+'"',5)+
   txt(end+side*44,tag,label+'  y='+n,color,19);
 }
 const x=X(v.x0+1);
 mark+=line(X(v.x0),y,X(v.x1),y,gold,3)+line(X(v.x0)-6,z,X(v.x1)+6,z,col,4);
 if(y===z)mark+=pin(x,z,6,col);
 else mark+=ruler(x,y,x,z,col,ease(focus.p*2));
 return result+group(mark,'data-edge="'+focus.id+'"');
}
function guide(view,res,id,t,focus){
 const v=find(view,'V'),c=find(view,'C'),a=res.enclosure[0];
 const box=(r,col)=>rect(X(r.x0)-3,Y(r.y1)-3,(r.x1-r.x0)*20+6,(r.y1-r.y0)*20+6,'none','stroke="'+col+'" stroke-width="3"',5);
 let svg='';
 if(id==='coords'){
  const x=X(v.x0),y=Y(v.y0);
  svg+=ruler(x,y,x+40,y,gold,phase(t,0,2))+ruler(x+40,y,x+40,y-40,gold,phase(t,1,2));
  svg+=line(32,y,x,y,gold,1.5,'stroke-dasharray="4 5"')+line(x,y,x,340,gold,1.5,'stroke-dasharray="4 5"');
 }else if(id==='candidates'){
  const item=a.candidates[cycle(t,3)];
  svg+=box(find(view,item.shape),item.margins?aqua:bad);
 }else if(id==='sidesX'||id==='sidesY'||id==='margin'){
  const outer=find(view,a.container||'A'),x=X(v.x0+1),y=Y(v.y0+1);
  const legs=[[X(outer.x0),y,X(v.x0),y],[X(v.x1),y,X(outer.x1),y],
   [x,Y(outer.y0),x,Y(v.y0)],[x,Y(v.y1),x,Y(outer.y1)]];
  const n=id==='margin'?4:2,j=cycle(t,n)+(id==='sidesY'?2:0);
  if(a.container)svg+=ruler(...legs[j],a.margins[j]<1?bad:gold,phase(t,cycle(t,n),n));
  else svg+=box(v,bad);
 }else if(id==='cross'){
  const layers=new Set(view.deck.filter(focus.active).flatMap(layerReads));
  for(const r of view.shapes)if(layers.has(r.layer))svg+=box(r,r.layer==='VIA'?gold:r.layer==='M1'?aqua:violet);
  if(focus.step===0){
   const y=Y(v.y0)+9;
   svg+=ruler(X(v.x0),y,X(v.x1),y,gold,ease(focus.p*2));
  }else if(focus.step<3){
   // The dashed square shows the clearance that the current metal must cover.
   const pad=res.enclosure[focus.step-1].limit*20*ease(focus.p*3);
   svg+=rect(X(v.x0)-pad,Y(v.y1)-pad,40+2*pad,40+2*pad,'none',
    'stroke="'+white+'" stroke-width="2.5" stroke-dasharray="6 4"',2);
  }
 }else if(['deck','separate'].includes(id)){
  const layers=layerReads(deckFocus(view,id,t,res));
  if(id==='deck'&&t>=.53){
   const p=find(view,'A'),q=find(view,'B');
   svg+=box(p,aqua)+box(q,aqua)+ruler(X(p.x1),Y(4),X(q.x0),Y(4),white,ease((t-.57)*5));
  }else{
   for(const r of view.shapes)if(layers.includes(r.layer))svg+=box(r,r.layer==='VIA'?gold:r.layer==='M1'?aqua:violet);
  }
 }else if(id==='fields'||id==='mask'||id==='fires'){
  if(t<.5)for(const q of a.candidates)svg+=box(find(view,q.shape),aqua);
  else svg+=box(c,violet);
 }else if(id==='spanX'||id==='spanY'){
  const h=id==='spanX',u=h?'x':'y';
  const lo=Math.max(c[u+'0'],v[u+'0']),hi=Math.min(c[u+'1'],v[u+'1']);
  for(const [i,r,col] of [[0,c,violet],[1,v,gold]]){
   const edge=13+i*7;
   const y=v.y1>13?105:60;
   const x=v.x0>17?59:477;
   const dash='stroke-dasharray="5 5" opacity=".75"';
   for(const a of [0,1])svg+=h?line(X(r['x'+a]),Y(r.y1),X(r['x'+a]),y+edge,col,1.6,dash):
    line(X(r.x1),Y(r['y'+a]),x-edge,Y(r['y'+a]),col,1.6,dash);
   svg+=h?ruler(X(r.x0),y+edge,X(r.x1),y+edge,col,ease(t*2.4)):
    ruler(x-edge,Y(r.y0),x-edge,Y(r.y1),col,ease(t*2.4));
   if(i===1&&hi>lo&&t>.45)svg+=h?ruler(X(lo),y+edge+10,X(hi),y+edge+10,white,ease(t*2-1)):
    ruler(x-edge-10,Y(lo),x-edge-10,Y(hi),white,ease(t*2-1));
  }
 }else if(['partial','symptom','product','bet','transfer'].includes(id)&&!(view.edited&&id==='bet')){
  const [dx,dy]=cross(c,v);
  if(dx>0&&dy>0)svg+=rect(X(Math.max(c.x0,v.x0)),Y(Math.min(c.y1,v.y1)),20*dx,20*dy,id==='transfer'?violet:aqua,'fill-opacity=".46" stroke="'+white+'" stroke-width="2"',0);
  if(dx>0&&dy===0)svg+=ruler(X(Math.max(c.x0,v.x0)),Y(Math.min(c.y1,v.y1)),X(Math.min(c.x1,v.x1)),Y(Math.min(c.y1,v.y1)),white,ease(2*t));
  if(id==='symptom'){
   const {id:k,p}=focus;
   if(k==='area'||k==='ask'){
    // The mask shows the same occupied grid squares as the two zooms.
    const x=X(v.x0),y=Y(v.y1);
    svg+=line(x+20,y,x+20,y+40,ink,2)+line(x,y+20,x+40,y+20,ink,2);
    if(k==='ask')for(let j=0;j<2;j++)svg+=rect(x+20*j+1,y+21,18,18,'none',
      'stroke="'+bad+'" stroke-width="'+(2+3*ease(3*p-j))+'"',2);
   }else if(k==='enclosure'){
    svg+=box(v,res.enclosure[1].fail?bad:aqua);
    const pad=20*ease(3*p);
    svg+=rect(X(v.x0)-pad,Y(v.y1)-pad,40+2*pad,40+2*pad,'none',
     'stroke="'+white+'" stroke-width="2.5" stroke-dasharray="6 4"',2);
   }else if(k==='total'){
    const d=find(view,'D'),a=find(view,'A'),b=find(view,'B');
    svg+=box(d,bad)+ruler(X(a.x1),Y(4),X(b.x0),Y(4),bad,ease(3*p));
   }else svg+=box(v,gold)+box(c,violet);
  }
 }else if(id==='report'){
  for(const step of reportRows(res,focus)){
   if(step===0)svg+=box(find(view,'D'),bad);
   else if(step===1)svg+=box(find(view,'A'),gold)+box(find(view,'B'),gold);
   else{
    const r=res.enclosure[step-2],color=r.fail?bad:aqua;
    svg+=box(v,color);
    for(const item of r.candidates)svg+=box(find(view,item.shape),step===2?aqua:violet);
   }
  }
  if(focus.id==='boolean')svg+=box(v,gold);
 }else if(id==='fitPredict'){
  svg+=fitGuide(view,{id:'move'},res.enclosure[1].limit);
 }else if(id==='zero'&&!view.edited){
  const x=X(v.x0+1),y=Y(v.y0+1),bottom=Y(v.y0);
  // Pair the two horizontal distances, then the two vertical ones.
  // A coincident pair of edges gets a marker, never a fake length.
  const arms=[[X(v.x0),y,X(c.x0),y],[X(v.x1),y,X(c.x1),y],[x,bottom,x,Y(c.y0)],[x,Y(v.y1),x,Y(c.y1)]];
  arms.forEach((arm,i)=>{
   const u=ease((t-(i<2?0:.16))*7);
   if(!u)return;
   const n=res.enclosure[1].margins[i];
   const col=n===0&&t>=.64?bad:i<2?aqua:gold;
   if(n)svg+=ruler(...arm,col,u);
   else svg+=pin(x,bottom,6*u,col);
  });
  if(t>=.42){
   const end=X(c.x1-2),cy=Y(v.y0),labelY=Y(c.y0-1.7);
   svg+=line(X(v.x0),cy,X(v.x1),cy,t>=.64?bad:gold,5);
   svg+=line(X(v.x1),cy,end,labelY,white,2,'stroke-dasharray="6 4"');
   svg+=rect(end,labelY-20,90,40,'#0b2230','stroke="'+(t>=.64?bad:gold)+'"')+
    txt(end+45,labelY,t>=.64?v.y0+' − '+c.y0+' = '+(v.y0-c.y0):'?',t>=.64?bad:gold,19);
  }
 }else if(id==='fit'){
  svg+=fitGuide(view,focus,res.enclosure[1].limit);
 }else if(id==='inside'&&!view.edited){
  const rule=res.enclosure[1];
  if(['bottom','top','after','all'].includes(focus.id)){
   const edge=focus.id==='top'||focus.id==='all'?'y1':'y0',x=X(v.x0+1);
   svg+=line(X(v.x0),Y(v[edge]),X(v.x1),Y(v[edge]),gold,4);
   svg+=line(X(v.x0)-12,Y(c[edge]),X(v.x1)+12,Y(c[edge]),rule.fail?bad:aqua,4);
   svg+=ruler(x,Y(v[edge]),x,Y(c[edge]),rule.fail?bad:aqua,focus.id==='all'?1:ease(focus.p*2));
  }
 }else if(id==='width'){
  const d=find(view,'D');
  svg+=box(d,bad)+ruler(X(d.x0),Y(d.y1)-10,X(d.x1),Y(d.y1)-10,bad,ease(t*1.8));
 }else if(id==='gap'){
  const p=find(view,'A'),q=find(view,'B');
  svg+=line(X(p.x1),Y(q.y1),X(p.x1),Y(p.y0),gold,3)+line(X(q.x0),Y(q.y1),X(q.x0),Y(q.y0),gold,3);
  svg+=ruler(X(p.x1),Y(3.5),X(q.x0),Y(3.5),bad,ease(t*2));
 }else if(id==='bounds'){
  // Trace the four sides of the one-unit guard box in the same order as
  // the margin table. Failures are decided separately on the two layers.
  const x=X(v.x0-1),u=X(v.x1+1),y=Y(v.y0-1),z=Y(v.y1+1);
  const edges=[[x,y,x,z],[u,y,u,z],[x,y,u,y],[x,z,u,z]];
  const k=clamp((t-.24)/.65,0,1),j=cycle(k,4);
  const enough=res.enclosure.every(r=>r.margins&&r.margins[j]>=r.limit);
  if(k>0)svg+=ruler(...edges[j],enough?aqua:bad,phase(k,j,4));
 }else if(id==='slide'||id==='return'){
  // The outline is a prediction aid. Only the solid gold V is live.
  if(id==='slide'||view.edited){
   const proposed=find(trialVia(snap(view)),'V');
   const direction=proposed.x0>v.x0?1:-1;
   const show=view.edited?ease(t*4+.18):focus.id==='ask'?ease(focus.p*5):0;
   const tip=X(proposed.x0+1),cy=Y(v.y0+1);
   const from=X(v.x0+1)+direction*24,to=tip-direction*24;
   const path=line(from,cy,to,cy,white,2.4)+line(to,cy,to-direction*6,cy-5,white,2.4)+line(to,cy,to-direction*6,cy+5,white,2.4);
   const marker=rect(X(proposed.x0),Y(proposed.y1),40,40,ink,'fill-opacity=".82" stroke="'+white+'" stroke-width="2.5" stroke-dasharray="5 3"',3);
   // The unfilled one-step guide may overlap the live via. Never hide
   // its drag target with a second opaque square.
   if(id==='return'&&focus.id==='path'){
    const x=X(Math.round(v.x0)+direction);
    svg+=rect(x,Y(proposed.y1),40,40,'none','stroke="'+gold+'" stroke-width="3" stroke-dasharray="3 3"',3);
   }
   svg+=group(marker+path+txt(tip,Y(proposed.y0+1),id==='slide'?'?':'V′',white,22),'opacity="'+show+'"');
  }
  if(!view.edited){
   const a=find(view,'A');
   const atLeft=id==='slide'||focus.id==='via6';
   const metal=atLeft?c:a;
   const side=atLeft?v.x0:v.x1,outer=atLeft?metal.x0:metal.x1;
   const color=res.enclosure[atLeft?1:0].fail?bad:aqua;
   svg+=line(X(outer),Y(metal.y1),X(outer),Y(metal.y0),color,4);
   svg+=line(X(side),Y(v.y1),X(side),Y(v.y0),color,4);
   if(outer!==side)svg+=ruler(X(side),Y(v.y1)-10,X(outer),Y(v.y1)-10,color);
  }
 }else if(['height','range'].includes(id)){
  const [rx,ry]=limits(v,c,view.chip);
  if(id==='height'){
   const pad=heightPad(focus),x=X(v.x1+1);
   const low=Y(v.y0-pad),high=Y(v.y1+pad);
   svg+=ruler(x,Y(v.y0),x,Y(v.y1),gold);
   if(pad)svg+=ruler(x,Y(v.y0),x,low,aqua)+ruler(x,Y(v.y1),x,high,aqua);
   if(focus.step>=1)svg+=ruler(X(c.x1),Y(c.y0),X(c.x1),Y(c.y1),violet,focus.step===1?ease(focus.p*1.7):1);
   // Highlight the required edges, never teleport the live metal to a solution.
   for(const [y,k] of [[low,2],[high,3]]){
    if(focus.step<k)continue;
    const p=focus.step===k?ease(focus.p*2):1;
    svg+=ruler(x,y,x-80*p,y,focus.step===k?white:aqua);
   }
  }
  else{
   svg+=ruler(X(rx[0]),Y(ry[0]),X(rx[1]),Y(ry[0]),aqua,ease(t*2));
   svg+=pin(X(c.x0),Y(c.y0),6,res.enclosure[1].fail?bad:gold);
  }
 }
 return group(svg,'pointer-events="none"');
}
function left(view,s,id,t,L,result,focus){
 const T=(a,b)=>L?b:a;
 let svg='';
 for(let i=0;i<=24;i++){
  svg+=line(X(i),Y(0),X(i),Y(16),i%4?'#1f4051':'#37596d');
  if(i%4===0)svg+=txt(X(i),357,i,soft,18);
 }
 for(let j=0;j<=16;j++){
  svg+=line(X(0),Y(j),X(24),Y(j),j%4?'#1f4051':'#37596d');
  if(j%4===0)svg+=txt(16,Y(j),j,soft,18);
 }
 const showC=s.edited||!['via','coords'].includes(id),full=showC;
 const a=find(view,'A'),c=find(view,'C'),v=find(view,'V'),m1=['via','coords','loop','candidates','sidesX','sidesY','margin','weakest','width','gap'].includes(id);
 const tags=id!=='fit'&&id!=='fitPredict'&&id!=='height'&&(id!=='zero'||view.edited);
 svg+=metal(a,m1,1,tags);
 if(full)svg+=metal(find(view,'B'),false,1,tags)+metal(find(view,'D'),false,1,tags);
 if(showC)svg+=metal(c,!m1,id==='second'&&!s.edited?.18+.82*ease(3*t):1,tags);
 if(['via','margin','inside','verdict','room','range','height','bounds'].includes(id)||id==='zero'&&view.edited){
  const pad=20*(id==='height'?heightPad(focus):ease(.16+t*2.3));
  svg+=rect(X(v.x0)-pad,Y(v.y1)-pad,40+2*pad,40+2*pad,'none','stroke="'+gold+'" stroke-width="2" stroke-dasharray="6 4" pointer-events="none"');
 }
 const isMetric=['touch','partial','inside','second','boolean'].includes(id);
 if(isMetric){
  svg+=line(X(0),Y(c.y0),X(24),Y(c.y0),violet,2,'stroke-dasharray="6 5" pointer-events="none"')+
   line(X(0),Y(v.y1),X(24),Y(v.y1),gold,2,'stroke-dasharray="6 5" pointer-events="none"');
 }
 if(['report','verdict'].includes(id)){
  for(const q of result.width.filter(r=>r.fail)){
   const d=find(view,q.shape);
   svg+=line(X(d.x0),Y(d.y1),X(d.x1),Y(d.y1),bad,5)+txt(X((d.x0+d.x1)/2),Y(d.y1)-18,'1 &lt; 3',bad,19);
  }
  for(const q of result.space.filter(r=>r.fail)){
   const a=find(view,q.pair[0]),b=find(view,q.pair[1]);
   const x=X(a.x1),u=X(b.x0),y=Y(a.y0)-20;
   svg+=line(x,y,u,y,bad,4)+line(x,y-10,x,y+10,bad,3)+line(u,y-10,u,y+10,bad,3)+txt((x+u)/2,y+40,'1 &lt; 2',bad,19);
  }
 }
 const showTag=id!=='symptom'||!['area','ask'].includes(focus.id);
 svg+=metal(v,true,1,showTag)+guide(view,result,id,t,focus);
 const calc=snap(view),v1=find(calc,'V');
 // Keep an edited via accessible even when it moves into the legend area.
 const tagY=id==='height'?fitTagY(calc,{y0:v1.y0-1,y1:v1.y1+1}):
  (id==='fit'||id==='fitPredict')&&view.edited?fitTagY(calc):v.y1>13?279:30;
 let cap=rect(44,tagY,175,35,'#0b2230')+txt(131,tagY+17,'V  ('+v1.x0+', '+v1.y0+')',gold,19);
 if(showC)cap+=rect(228,tagY,175,35,'#0b2230')+txt(316,tagY+17,'C  ('+find(calc,'C').x0+', '+find(calc,'C').y0+')',violet,19);
 svg+=group(cap,'pointer-events="none"');
 for(const [i,k,name] of [[0,'touch',T('仅相接','Touch')],[1,'partial',T('部分重叠','Overlap')],[2,'fit',T('刚好包围','Enclose')]]){
  const is=!s.edited&&id===k;
  svg+=group(rect(32+164*i,379,152,42,is?gold:'#25495d')+txt(108+164*i,400,name,is?ink:white,19),
   'data-edit="'+k+'" cursor="pointer"');
 }
 return svg;
}
function panel(view,res,id,t,L,source,fact,focus){
 const T=(a,b)=>L?b:a;
 const [a,c]=res.enclosure,b=res.boolean[0];
 const title=s=>txt(568,50,s,aqua,25,'start');
 const row=(y,name,value,col=white,hi=false)=>rect(560,y-21,367,42,hi?'#315567':'#102d40')+
   txt(574,y,name,soft,19,'start')+txt(913,y,value,col,20,'end');
 const chip=(y,str,col)=>rect(560,y-24,367,48,col)+txt(743,y,str,ink,21);
 let svg=rect(542,17,403,405,'#193b4f','',12);
  // Additional views use the very same solved geometry as the manipulable board.
 const v=find(view,'V'),m=find(view,'C');
 const yes=x=>x?T('是','Yes'):T('否','No');
 const pass=x=>x?T('通过','Pass'):T('失败','Fail');
 const mid=(y,s,color=white,size=22)=>txt(744,y,s,color,size);
 const reveal=(body,start)=>group(body,'opacity="'+ease((t-start)*7)+'"');
 const key=(y,message)=>chip(y,message,gold);
 const spoken=body=>group(body,'data-proof="'+focus.id+'" aria-current="true"');
 const framed=(y,s,col=gold)=>rect(565,y-27,357,54,'#102d40')+mid(y,s,col,23);
 const failed=res.enclosure.filter(q=>q.fail);
 if(id==='coords'){
  svg+=title(T('网格坐标 · 每格为 1','Grid · unit steps'));
  svg+=row(108,T('左下角','Lower left'),'('+v.x0+', '+v.y0+')',gold,t<.3);
  svg+=row(165,T('横向','Horizontal'),v.x0+' + 2 = '+v.x1,white,t>=.3&&t<.6);
  svg+=row(222,T('纵向','Vertical'),v.y0+' + 2 = '+v.y1,white,t>=.6&&t<.9);
  svg+=reveal(framed(297,'('+v.x1+', '+v.y1+')'),.61);
  svg+=mid(373,T('面积','Area')+'   2 × 2 = 4',aqua);
 }else if(id==='guess'){
  svg+=title(T('哪些还要读金属层？','Which need metal?'));
  [2,5,6,7].forEach((j,i)=>{svg+=row(113+i*58,view.deck[j].id,'?',gold,i===cycle(t,4))});
  svg+=key(366,T('先按图层分类','Sort by layers first'));
 }else if(id==='fields'){
  svg+=title(T('两条包围规则','Two enclosure rules'));
  for(const [i,r] of view.deck.filter(q=>q.type==='enclosure').entries()){
   const y=86+i*133,active=i===cycle(t,2),col=i?violet:aqua;
   svg+=rect(559,y,368,115,active?'#2a5064':'#102d40');
   svg+=mid(y+27,r.id,col);
   svg+=rect(576,y+51,110,48,gold)+txt(631,y+75,r.inner,ink);
   svg+=ruler(701,y+75,778,y+75,col,phase(t,i,2)*.96);
   svg+=rect(796,y+51,110,48,col)+txt(851,y+75,r.outer,ink);
  }
  svg+=mid(379,T('同一内层 · 两次独立检查','One via, two checks'),white);
 }else if(id==='loop'){
  svg+=title(T('遍历外层候选','Scan outer shapes'));
  const active=cycle(t,4);
  const steps=[T('取一块外层金属','Choose one shape'),T('包含整个通孔吗？','Contains the via?'),
   T('四边各留一格吗？','Four margins ≥ 1?'),T('满足即通过，否则继续','Pass or try next')];
  steps.forEach((s,i)=>{
   const y=101+i*62,hi=i===active;
   svg+=rect(568,y-21,351,44,hi?gold:'#102d40')+txt(590,y,i+1,hi?ink:soft,19)+txt(618,y,s,hi?ink:white,20,'start');
   if(i<3)svg+=line(590,y+23,590,y+41,hi?gold:soft,2);
  });
  svg+=mid(367,T('遍历结束仍未通过 → 违规','No passing shape → fail'),bad,21);
 }else if(id==='candidates'){
  svg+=title(T('逐块查包含关系','Test each candidate'));
  svg+=mid(95,T('V 必须落在同一块金属内','One shape must contain V'),soft,19);
  a.candidates.forEach((item,i)=>{
   const active=cycle(t,3)===i;
   const state=item.margins?T('完整包含','Contains V'):item.overlap?T('仅局部重叠','Partial overlap'):T('没有面积重叠','No overlap');
   svg+=row(153+62*i,'M1  /  '+item.shape,t>=i/3?state:'…',item.margins?aqua:bad,active);
  });
  svg+=chip(368,a.container?T('量取留量','Measure')+'   ·   '+a.container:T('无可用外框','No container'),a.container?aqua:bad);
 }else if(id==='sidesX'||id==='sidesY'){
  const h=id==='sidesX',k=h?'x':'y',names=h?[T('左','Left'),T('右','Right')]:[T('下','Bottom'),T('上','Top')];
  svg+=title(h?T('左右边界','Horizontal margins'):T('上下边界','Vertical margins'));
  const p=find(view,a.container||'A');
  const lower=v[k+'0'],upper=v[k+'1'],x=p[k+'0'],y=p[k+'1'];
  svg+=row(105,T('通孔','Via')+'   V','[ '+lower+', '+upper+' ]',gold);
  if(a.container){
   svg+=row(157,T('外框','Outer')+'   '+p.id,'[ '+x+', '+y+' ]',aqua);
   const terms=[[lower,x],[y,upper]];
   terms.forEach(([a,b],i)=>{
    const yy=228+i*60,col=a-b>=1?aqua:bad;
    svg+=row(yy,names[i],a+' − '+b+' = '+(a-b),col,cycle(t,2)===i);
   });
   const ok=lower-x>=1&&y-upper>=1;
   svg+=chip(371,'min ('+(lower-x)+', '+(y-upper)+') '+(ok?'≥':'&lt;')+' 1',ok?aqua:bad);
  }else{
   a.candidates.forEach((r,i)=>{
    const item=find(view,r.shape),d=item[k+'0'],u=item[k+'1'];
    const ok=d<=lower&&u>=upper;
    svg+=row(163+i*58,r.shape+' [ '+d+', '+u+' ]',yes(ok),ok?aqua:bad,cycle(t,3)===i);
   });
   svg+=chip(369,T('无完整外框 · 留量未测','No container · no margins'),bad);
  }
 }else if(id==='weakest'){
  svg+=title(T('同一外框 · 四个条件','One shape, four tests'));
  const labels=[T('左','Left'),T('右','Right'),T('下','Bottom'),T('上','Top')];
  labels.forEach((name,i)=>{
   const y=104+53*i,active=cycle(t,4)===i,d=a.margins?.[i];
   svg+=row(y,name+' ≥ 1',d==null?'—':d+'   '+pass(d>=1),d==null?soft:d>=1?aqua:bad,active);
  });
  svg+=mid(320,'min (L, R, B, T) ≥ 1',gold);
  svg+=chip(377,verdict(a,L),a.fail?bad:aqua);
 }else if(id==='fires'){
  svg+=title(T('包围检查 · 触发列表','Enclosure · fires'));
  svg+=row(103,'enclosure_count','2',white);
  [a,c].forEach((r,i)=>{svg+=row(169+i*56,r.rule,r.fail?T('触发','Fires'):T('通过','Pass'),r.fail?bad:aqua,i===cycle(t,2))});
  svg+=reveal(framed(299,'fires.count = '+failed.length,failed.length?bad:aqua),.5);
  svg+=mid(373,T('按每条规则的失败记录计数','Count failed checks'),soft,20);
 }else if(id==='mask'){
  svg+=title(T('先保留，再排除','Include, then exclude'));
  for(const [i,item] of [a,c].entries()){
   const y=110+i*120;
   const col=i?violet:aqua,active=i===cycle(t,2);
   svg+=txt(567,y,(i?T('排除','Exclude'):T('保留','Include'))+'   '+item.layer,col,20,'start');
   item.candidates.forEach((q,j)=>{
    const x=568+j*105;
    svg+=rect(x,y+24,95,53,active&&q.overlap?col:'#102d40')+txt(x+48,y+51,q.shape+'   '+(+q.overlap),active&&q.overlap?ink:white,20);
   });
   svg+=txt(909,y,+(item.overlap),active?gold:soft,23);
  }
  svg+=mid(366,'M1   AND   NOT   M2',gold,23);
 }else if(id==='spanX'||id==='spanY'){
  const k=id==='spanX'?'x':'y',lo=Math.max(m[k+'0'],v[k+'0']),hi=Math.min(m[k+'1'],v[k+'1']);
  svg+=title(k==='x'?T('横向投影','Horizontal projection'):T('纵向投影','Vertical projection'));
  [v,m].forEach((r,i)=>{
   const y=92+i*55,scale=310/(k==='x'?24:16),col=i?violet:gold;
   svg+=txt(573,y,r.id,col)+txt(915,y,'[ '+r[k+'0']+', '+r[k+'1']+' ]',white,18,'end');
   svg+=line(595,y+19,905,y+19,'#35576d',7)+ruler(595+scale*r[k+'0'],y+19,595+scale*r[k+'1'],y+19,col,ease(t*3));
  });
  svg+=row(218,T('较小终点','Lower end'),'min ('+v[k+'1']+', '+m[k+'1']+') = '+hi,white,t<.4);
  svg+=row(273,T('较大起点','Higher start'),'max ('+v[k+'0']+', '+m[k+'0']+') = '+lo,white,t>=.4&&t<.7);
  svg+=reveal(key(364,'max (0, '+hi+' − '+lo+') = '+Math.max(0,hi-lo)),.58);
 }else if(id==='product'){
  const [dx,dy]=cross(v,m).map(x=>Math.max(0,x));
  svg+=title(T('共享部分占几格？','How much is shared?'));
  svg+=mid(99,T('放大通孔 · 每格面积为 1','Via close-up · unit squares'),soft,19);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const x=v.x0+i,y=v.y0+j;
   const hit=x>=m.x0&&x<m.x1&&y>=m.y0&&y<m.y1;
   svg+=rect(677+69*i,133+(1-j)*69,64,64,cycle(t,4)===2*i+j?'#2b5066':'#102d40','stroke="'+gold+'" stroke-width="2"');
   if(hit)svg+=rect(677+69*i,133+(1-j)*69,64*ease(t*2.6),64,violet);
  }
  svg+=reveal(mid(303,dx+' × '+dy+' = '+dx*dy,white,26),.13);
  svg+=reveal(chip(370,b.except?T('面积为正 · 排除','Area positive · remove'):T('零面积 · 不排除','Zero area · do not remove'),b.except?violet:gold),.38);
 }else if(id==='truth'){
  svg+=title(T('两层重叠真值表','Overlap truth table'));
  svg+=txt(611,103,'M1',aqua)+txt(732,103,'M2',violet)+txt(868,103,T('命中','Match'),gold);
  const selected=+b.must*2+(+b.except);
  for(let i=0;i<4;i++){
   const y=151+50*i,active=cycle(t,4)===i;
   svg+=rect(560,y-20,367,40,active?'#335771':'#102d40',i===selected?'stroke="'+gold+'" stroke-width="2"':'');
   svg+=txt(611,y,i>>1)+txt(732,y,i%2)+txt(868,y,+(i===2),i===2?gold:soft);
  }
  svg+=mid(367,T('金框标出当前输入','Gold marks your input'),gold,20);
 }else if(id==='separate'){
  const focus=deckFocus(view,id,t,res),encColor=failed.length?bad:aqua;
  svg+=title(T('同一通孔 · 两份结果','One via, two outputs'));
  res.enclosure.forEach((r,i)=>{
   svg+=row(95+48*i,r.rule,pass(!r.fail)+'   →   '+(+r.fail),r.fail?bad:aqua,focus.id===r.rule);
  });
  svg+=ruler(744,166,744,186,encColor,ease((t-.2)*9));
  svg+=reveal(row(211,'fires.count',(+a.fail)+' + '+(+c.fail)+' = '+failed.length,encColor,t<.47),.23);
  svg+=line(565,251,921,251,soft,1,'stroke-dasharray="5 6"');
  svg+=row(291,b.rule,b.hit?T('命中 ','Match ')+b.inner:T('未命中','No match'),gold,focus.id===b.rule);
  svg+=reveal(ruler(744,314,744,334,gold,ease((t-.53)*9)),.47);
  svg+=reveal(row(359,'boolean.count',res.hits.length,gold,true),.57);
 }else if(id==='width'){
  svg+=title(T('单层宽度 · 比短边','Width · shortest side'));
  const d=find(view,'D');
  svg+=row(112,'D  /  X',d.x1+' − '+d.x0+' = 1',bad,t<.33);
  svg+=row(169,'D  /  Y',d.y1+' − '+d.y0+' = 6',aqua,t>=.33&&t<.66);
  svg+=mid(238,'min (1, 6) = 1',white,25);
  svg+=mid(294,'W.M1    ≥ 3',soft,22);
  svg+=reveal(chip(373,T('违规','Failure')+'   D    1 &lt; 3',bad),.54);
 }else if(id==='gap'){
  svg+=title(T('同层间距 · A 与 B','Spacing · A and B'));
  svg+=row(107,T('纵向投影 A','A along Y'),'[ 2, 6 ]',aqua,t<.22);
  svg+=row(159,T('纵向投影 B','B along Y'),'[ 2, 5 ]',aqua,t>=.22&&t<.44);
  svg+=mid(224,T('共同范围','Shared')+'   [ 2, 5 ]',gold);
  svg+=reveal(framed(286,'11 − 10 = 1',white),.3);
  svg+=reveal(chip(374,'S.M1    1 &lt; 2',bad),.57);
 }else if(view.edited&&id==='touch'){
  svg+=title(T('读出当前坐标','Read the current spans'));
  for(const [i,r,k] of [[0,v,'x'],[1,m,'x'],[2,v,'y'],[3,m,'y']]){
   svg+=row(110+i*56,r.id+'  /  '+k.toUpperCase(),'[ '+r[k+'0']+', '+r[k+'1']+' ]',r===v?gold:violet,cycle(t,4)===i);
  }
  svg+=mid(365,T('交集面积 = 公共宽 × 公共高','Area = overlap X × overlap Y'),aqua,20);
 }else if(view.edited&&id==='bet'){
  svg+=title(T('你的版图 · 原位判断','Your layout · C and V'));
  svg+=row(109,T('交集面积','Shared area'),'?',gold,cycle(t,3)===0);
  svg+=row(168,T('完整包含','Full containment'),'?',gold,cycle(t,3)===1);
  svg+=row(227,T('最小留量','Minimum margin'),'?',gold,cycle(t,3)===2);
  svg+=mid(304,T('通孔面积','Via area')+'   2 × 2 = 4',white,21);
  svg+=mid(367,T('每边至少留 1 格','Each margin must reach 1'),aqua,21);
 }else if(view.edited&&id==='partial'){
  const [dx,dy]=cross(v,m).map(x=>Math.max(0,x));
  svg+=title(T('核对你的判断','Check your answer'));
  svg+=row(107,T('交集面积','Shared area'),dx+' × '+dy+' = '+dx*dy,gold,t<.33);
  svg+=row(164,T('完整包含','Contains V'),yes(!!c.container),c.container?aqua:bad,t>=.33&&t<.6);
  svg+=row(221,T('左 右 下 上','L / R / B / T'),c.margins?c.margins.join('  /  '):'—',white,t>=.6);
  svg+=mid(289,c.margins?'min = '+Math.min(...c.margins)+(c.fail?' &lt; ':' ≥ ')+c.limit:T('没有外框，不计算留量','No container · no margins'),c.fail?bad:aqua,20);
  svg+=reveal(chip(365,verdict(c,L),c.fail?bad:aqua),.52);
 }else if(id==='bet'){
  svg+=title(T('底边下移一格','Lower by one unit'));
  svg+=row(112,T('当前交集面积','Area now'),area(view),gold);
  svg+=row(180,T('布尔命中','Boolean match'),'?',gold,t<.5);
  svg+=row(241,T('第二层包围','M2 enclosure'),'?',gold,t>=.5);
  svg+=mid(326,T('重叠、包含和留量','Overlap, containment,'),white);
  svg+=mid(366,T('各自需要什么证据？','or margins?'),aqua);
 }else if(id==='symptom'){
  const {before,covered,hits,layers,counts}=reportPair(view,res);
  const {id:current,p}=focus;
  const order=['ask','area','enclosure','total','boolean'];
  const shown=k=>view.edited||order.indexOf(k)<=order.indexOf(current);
  const evidence=(k,body)=>group(body,[
   current===k?'data-symptom-fact="'+k+'"':'',
   view.edited&&current===k?'data-proof="'+k+'" aria-current="true"':''
  ].filter(Boolean).join(' '));
  svg+=evidence('ask',title(view.edited?T('按规则数记录','Count by rule'):T('露出两格，记几条？','Two cells, how many errors?')));
  svg+=rect(560,74,367,102,current==='area'?'#315567':'#102d40');
  for(const [i,s] of [before,view].entries()){
   const via=find(s,'V'),plate=find(s,'C'),x=i?870:616;
   const label=i?T('当前','Now'):!view.edited?T('相接','Touch'):view.priorShapes?T('之前','Before'):T('原例','Original');
   svg+=txt(x,94,label,i?white:soft,18);
   let cells='';
   for(let j=0;j<4;j++){
    const u=j%2,w=Math.floor(j/2),cx=via.x0+u,cy=via.y1-w-1;
    const on=plate.x0<=cx&&cx<plate.x1&&plate.y0<=cy&&cy<plate.y1;
    const selected=i&&(current==='ask'?!on:current==='area'&&on);
    const pulse=selected?Math.sin(Math.PI*clamp(3*p-u,0,1)):0;
    cells+=rect(x-24+25*u,114+25*w,23,23,on?violet:gold,selected?
     'stroke="'+(on?white:bad)+'" stroke-width="'+(2+pulse*3)+'"':'',3);
   }
   svg+=group(cells,'data-coverage="'+i+'"');
  }
  svg+=evidence('area',mid(103,T('紫色为交集','Purple = shared'),violet,19)+mid(140,shown('area')?covered.join(' → '):'?',white,25));
  const item=(k,y,name,value,color)=>evidence(k,row(y,name,shown(k)?value:'?',shown(k)?color:soft,current===k)+
   (current===k?rect(560,y-21,5,42,gold):''));
  svg+=item('enclosure',209,T('包围  M1 + M2','Errors  M1 + M2'),layers.join(' + ')+' = '+counts[2],counts[2]?bad:aqua);
  svg+=item('total',262,T('宽 + 距 + 包围','Width + gap + enc.'),counts.join(' + ')+' = '+res.violations.length,white);
  svg+=line(561,298,924,298,soft,1,'stroke-dasharray="5 6"');
  svg+=item('boolean',334,T('另计布尔命中','Boolean hits'),hits.join(' → '),gold);
  const tips={
   ask:T('按格数，还是按规则数？','Count squares or rules?'),
   area:T('金色为未覆盖部分','Gold = exposed area'),
   enclosure:T('每条规则对 V 只查一次','One check per rule for V'),
   total:T('相加得到违规总数','Sum the errors'),
   boolean:('M1 ('+(+b.must)+') AND NOT M2 ('+(+b.except)+') = '+(+b.hit))
  };
  svg+=mid(386,tips[current],aqua,20);
 }else if(id==='inside'||id==='fit'){
  // Each inset magnifies the via at its own position. A missing guard
  // and a measured margin of zero must never share a numeric label.
  const pair=coverPair(view,id,source),trial=view.edited&&id==='fit',sides=id==='fit';
  const k=focus.id,bottom=k==='bottom',top=k==='top',show=k==='all'||k==='after';
  const labels=[trial?T('当前','Now'):view.edited&&!view.priorShapes?T('原例','Original'):T('之前','Before'),
   trial?T('试算','Trial'):T('当前','Now')];
  svg+=title(trial?T('试算 C · 不改原图','Trial C · board unchanged'):T('通孔放大 · 紫色为覆盖','Via · purple marks overlap'));
  const names=sides?[T('下边','Bottom'),T('上边','Top')]:[T('完整包含','Contains V'),T('最小留量','Min. margin')];
  let spokenRow='';
  for(let j=0;j<2;j++){
   const hot=j===0?bottom:top;
   svg+=rect(560,241+48*j,367,42,hot?'#416577':'#102d40');
   const label=mid(262+48*j,names[j],hot?gold:soft,19);
   if(hot)spokenRow+=label+rect(560,241+48*j,5,42,gold);
   else svg+=label;
  }
  for(const [i,p] of pair.entries()){
   const r=p.rule,x=i?856:631,low=r.margins?Math.min(...r.margins):null;
   const label=trial?labels[i]+' ('+p.m.x0+', '+p.m.y0+')':labels[i];
   const here=k==='move'||k==='before'&&!i||k==='after'&&i;
   if(here)svg+=rect(x-77,78,154,150,'#315567','stroke="'+gold+'" stroke-width="2"',8);
   const header=txt(x,97,label,here?gold:i?white:soft,19);
   if(k==='move'||k==='before'&&!i)spokenRow+=header;else svg+=header;
   let inset='';
   for(let u=0;u<2;u++)for(let w=0;w<2;w++){
    const a=p.v.x0+u,b=p.v.y0+w;
    const hit=a>=p.m.x0&&a<p.m.x1&&b>=p.m.y0&&b<p.m.y1;
    const px=x-34+35*u,py=118+35*(1-w);
    inset+=rect(px,py,33,33,hit?violet:ink,'',2);
    if(!hit)inset+=line(px+8,py+25,px+25,py+8,bad,3);
   }
   inset+=rect(x-36,116,72,72,'none','stroke="'+gold+'" stroke-width="2"',3);
   if(r.margins&&(view.edited||sides||!i||show)){
    const edges=[[x-36,116,x-36,188],[x+36,116,x+36,188],[x-36,188,x+36,188],[x-36,116,x+36,116]];
    r.margins.forEach((n,j)=>{
     if(trial&&i&&j>=2&&focus.step<=j-2)return;
     if(n<r.limit)inset+=line(...edges[j],bad,6);
     else if(bottom&&j===2||top&&j===3)inset+=line(...edges[j],aqua,5);
    });
   }
   svg+=inset;
   const count=txt(x,213,p.area+' / 4',white,22);
   if(k==='move'||k==='before'&&!i)spokenRow+=count;else svg+=count;
   for(let j=0;j<2;j++){
    const n=sides?r.margins?.[2+j]:j?low:!!r.container;
    const hidden=i&&(sides?focus.step<=j:!view.edited&&!show);
    const val=hidden?'?':n==null?'—':typeof n==='boolean'?yes(n):n;
    const hot=(j===0?bottom:top)||k==='before'&&!i;
    const value=txt(x,262+48*j,val,hidden||n==null?soft:+n>=r.limit?aqua:bad,22);
    if(hot)spokenRow+=value;
    else svg+=value;
   }
  }
  if(spokenRow)svg+=spoken(spokenRow);
  svg+=ruler(706,152,780,152,soft,k==='move'?ease(focus.p*1.6):1);
  const stage=r=>!r.fail?T('达标','Pass'):r.container?T('贴边','Flush'):r.overlap?T('没盖全','Partial'):T('未覆盖','No area');
  if(bottom||top){
   const {high,low,plate}=fitMeasure(view,focus);
   const limit=pair[1].rule.limit,n=high-low;
   const terms=bottom?'V − '+plate:plate+' − V';
   const inequality=n<limit?' &lt; ':' ≥ ';
   svg+=group(rect(560,346,367,54,ink)+txt(577,373,terms,white,22,'start')+
    txt(908,373,high+' − '+low+' = '+n+inequality+limit,n<limit?bad:aqua,23,'end'),'data-margin="'+k+'"');
  }else if(sides&&!trial&&!show){
   svg+=mid(373,T('哪一边的留量变小了？','Which margin shrinks?'),gold,22);
  }else if(trial&&!show){
   svg+=line(568,373,606,373,violet,4)+txt(619,373,T('C 实际','C now'),violet,20,'start')+
    line(741,373,779,373,white,3,'stroke-dasharray="7 4"')+txt(792,373,T('C′ 试算','C′ trial'),white,20,'start');
  }
  if(show)svg+=spoken(chip(373,'M2   '+pair.map(p=>stage(p.rule)).join('   →   '),pair[1].rule.fail?bad:aqua));
  else if(k==='before'&&!pair[0].rule.margins)svg+=mid(373,T('—  表示无法测量','—  No valid measurement'),gold,20);
 }else if(id==='fitPredict'){
  const ghost=trialPlate(view);
  svg+=title(T('实线不动 · 试放 C′','Keep C still · try C′'));
  svg+=mid(91,T('每边至少 1 格','Each margin must reach 1'),soft,20);
  const headers=T(['左','右','下','上'],['Left','Right','Bottom','Top']);
  headers.forEach((name,k)=>svg+=txt(639+80*k,136,name,soft,18));
  for(const [j,r] of [v,ghost].entries()){
   const y=176+51*j,col=j?white:gold;
   svg+=rect(560,y-22,367,44,'#102d40')+txt(584,y,j?'C′':'V',col,22);
   [r.x0,r.x1,r.y0,r.y1].forEach((n,k)=>svg+=txt(639+80*k,y,n,col,23));
  }
  svg+=mid(280,T('留量看同一边的坐标差','Subtract on the same side'),soft,19);
  svg+=row(326,T('下边','Bottom'),v.y0+' − '+ghost.y0+' = ?',gold);
  svg+=row(377,T('上边','Top'),ghost.y1+' − '+v.y1+' = ?',gold);
 }else if(id==='zero'&&!view.edited){
  // For this fixed-size pair, moving C while keeping V contained changes
  // the split of the free space but cannot change its sum or mean.
  const [l,r,bottom,top]=c.margins,total=l+r+bottom+top;
  svg+=title(T('平均值能保证每边达标吗？','Is the mean enough?'));
  svg+=row(108,T('左边 + 右边','Left + right'),l+' + '+r+' = '+(l+r),aqua,t<.16);
  svg+=row(160,T('下边 + 上边','Bottom + top'),bottom+' + '+top+' = '+(bottom+top),gold,t>=.16&&t<.32);
  svg+=row(212,T('平均','Mean'),'('+(l+r)+' + '+(bottom+top)+') ÷ 4 = '+total/4,white,t>=.32&&t<.5);
  svg+=line(562,250,926,250,'#477181',1.5);
  svg+=mid(286,T('规则看最小值 · 每边 ≥ 1','Use the minimum · each ≥ 1'),soft,20);
  const proof=t>=.64;
  svg+=mid(329,'min('+c.margins.join(', ')+') = '+(proof?Math.min(...c.margins):'?'),proof?bad:gold,24);
  svg+=proof?chip(380,T('下边贴齐 · 包围失败','Flush bottom · fails'),bad):
   mid(380,T('哪一边没有留量？','Which edge is flush?'),gold,21);
 }else if(id==='zero'&&c.margins){
  svg+=title(T('平均值掩盖短边','The average can mislead'));
  const list=c.margins;
  svg+=mid(98,T('左  右  下  上','Left · right · bottom · top'),soft,19);
  list.forEach((n,i)=>{const x=571+i*90,col=n<1?bad:aqua;
   svg+=rect(x,148,75,62,cycle(t,4)===i?col:'#102d40')+txt(x+37,179,n,cycle(t,4)===i?ink:col,24);
  });
  svg+=row(263,T('平均','Mean'),list.reduce((s,n)=>s+n,0)/4,white);
  svg+=row(316,T('最小','Minimum'),Math.min(...list),c.fail?bad:aqua);
  svg+=mid(373,T('只用最小值判定','Check the minimum'),gold);
 }else if(id==='room'){
  svg+=title(T('把通孔向外扩一圈','Expand the via'));
  svg+=rect(691,160,106,106,gold)+mid(214,'2 × 2',ink,24);
  const pad=53*ease(t*2);
  svg+=rect(691-pad,160-pad,106+pad*2,106+pad*2,'none','stroke="'+violet+'" stroke-width="3" stroke-dasharray="7 4"');
  svg+=mid(367,T('四边各加 1 格 · ? × ?','Add 1 on each side · ? × ?'),violet,21);
 }else if(id==='height'){
  const {step,p}=focus,pad=heightPad(focus),h=m.y1-m.y0,top=v.y1+1,bottom=v.y0-1;
  svg+=title(T('反推 C 的底边 Y','Solve for C’s bottom Y'));
  let target=rect(613,112,103,58,gold)+txt(664,141,T('V 高 2','V · 2'),ink,21);
  for(const [y,edge,val] of [[112-30*pad,82,top],[172,202,bottom]]){
   target+=rect(613,y,103,30*pad,aqua,'',3);
   if(pad===1){
    target+=txt(664,y+15,'+ 1',ink,18);
    svg+=txt(603,edge,'y='+val,aqua,18,'end');
   }
  }
  if(pad===1)target+=txt(760,141,T('高 4','H = 4'),gold,20);
  svg+=step===0?spoken(target):target;
  const fill=step===0?0:step===1?ease(p*1.7):1;
  let metal=rect(805,82,98,120,'#102d40')+rect(805,202-120*fill,98,120*fill,violet);
  if(step)metal+=rect(809,124,90,34,'#102d40')+txt(854,141,T('C 高 ','C · ')+h,violet,21);
  else if(!step)metal+=txt(854,141,'C   ?',violet,21);
  svg+=step===1?spoken(metal):metal;
  for(const [n,y] of [[2,202],[3,82]]){
   if(step>=n)svg+=line(716,y,805,y,step===n?white:aqua,3,'stroke-dasharray="6 4"');
   const eq=n===2?'Y ≤ '+v.y0+' − 1 = '+bottom:'Y + '+h+' ≥ '+top+'    ⇒    Y ≥ '+(top-h);
   const item=row(n===2?248:300,n===2?T('下沿','Bottom'):T('上沿','Top'),
    step<n?'?':eq,step<n?soft:step===n?white:aqua,step===n);
   svg+=step===n?spoken(item):item;
  }
  svg+=step===4?spoken(chip(372,'Y = '+v.y0+' − 1 = '+bottom,aqua)):
   key(372,T('上下都能盖住，Y 是多少？','Which Y covers both edges?'));
 }else if(id==='range'){
  const [rx]=limits(v,m,view.chip);
  svg+=title(T('反推横向范围','Legal horizontal range'));
  svg+=row(107,T('虚框范围','Box span'),'[ '+(v.x0-1)+', '+(v.x1+1)+' ]',gold,t<.24);
  svg+=row(162,T('盖住左边','Cover left'),'X ≤ '+(v.x0-1),aqua,t>=.24&&t<.5);
  svg+=row(217,T('盖住右边','Cover right'),'X + 10 ≥ '+(v.x1+1),violet,t>=.5&&t<.77);
  svg+=row(272,T('芯片边界','Chip'),'0 ≤ X ≤ 14',white,t>=.77);
  svg+=reveal(key(365,rx[0]+' ≤ X ≤ '+rx[1]),.57);
 }else if(id==='slide'){
  const trial=find(trialVia(view),'V');

  const span=r=>'[ '+r.x0+', '+r.x1+' ]';
  const edge=find(view,'A');
  if(!view.edited&&focus.id==='move'){
   svg+=group(title(T('先把 C 右移一格','First move C right')),'data-trial-fact="move"');
   const [rx]=limits(v,m,view.chip);
   svg+=row(106,T('C 左端的可行范围','Legal range for C'),rx.join(' – '),aqua);
   svg+=row(162,T('C 左端','Left edge of C'),m.x0,violet,true);
   svg+=row(218,T('V 左端','Left edge of V'),v.x0,gold);
   svg+=row(274,T('当前左侧留量','Left margin'),v.x0+' − '+m.x0+' = '+(v.x0-m.x0),c.fail?bad:aqua);
   svg+=chip(364,'M2   ·   '+verdict(c,L),c.fail?bad:aqua);
  }else{
   svg+=group(title(T('只移动通孔 V','Move only the via')),'data-trial-fact="ask"');
   svg+=row(104,T('试算 V 的横向范围','Trial span of V'),span(trial),gold,t<.58);
   svg+=row(160,'A   ·   M1',span(edge),aqua,t>=.58&&t<.72);
   svg+=row(216,'C   ·   M2',span(m),violet,t>=.72&&t<.85);
   svg+=mid(286,T('上下留量也要检查','Check top and bottom too'),white,20);
   svg+=mid(329,T('每边至少 1 格','Each margin ≥ 1'),soft,19);
   svg+=mid(378,'M1   ?           M2   ?',gold,24);
  }
 }else if(id==='return'){
  const route=checkpoints(view.edited?view:source);
  const [start,middle,end]=route;
  const active=focus.id,restore=active==='restore';
  const reached=view.edited?2:v.x0>=end.x?2:v.x0>=middle.x?1:0;
  const visible=restore?2:reached;
  const highlight=view.edited?['path','first','second','change'].indexOf(active):
   active==='change'?3:active==='restore'?-1:active==='via8'?1:2;
  const labels=[T('起点','Start'),T('途中','Step 1'),view.edited?T('试算','Trial'):T('终点','End')];
  svg+=group(title(T('逐层看最小留量','Minimum on each layer')),'data-trial-fact="'+active+'"');
  const x=i=>704+86*i;
  for(let i=0;i<3;i++){
   const on=view.edited?i===(active==='path'?1:2):!restore&&i===reached&&v.x0===route[i].x;
   if(on)svg+=rect(x(i)-37,73,74,38,gold);
   svg+=txt(x(i),92,labels[i],on?ink:soft,18);
  }
  const color=r=>r.fail?bad:aqua;
  const summary=(row,name,fn,col)=>{
   const y=138+row*49,on=highlight===row;
   let body=rect(560,y-20,367,40,on?'#315567':'#102d40');
   if(on)body+=rect(560,y-20,5,40,gold);
   body+=txt(574,y,name,white,18,'start');
   route.forEach((point,i)=>{
    const shown=i<=visible||!row;
    body+=txt(x(i),y,shown?fn(point):'?',shown?col(point):soft,19);
   });
   return group(body,on&&view.edited?'data-proof="'+active+'" aria-current="true"':'');
  };
  svg+=summary(0,'x · V / C',q=>q.x+' / '+q.c,()=>gold);
  for(let j=0;j<2;j++)svg+=summary(j+1,start.checks[j].layer,
   q=>q.checks[j].margins?Math.min(...q.checks[j].margins):'—',q=>color(q.checks[j]));
  svg+=summary(3,T('违规数','Errors'),q=>q.flags.length,q=>q.flags.length?bad:aqua);
  const missing=route.slice(0,visible+1).some(point=>point.checks.some(r=>!r.container));
  // In the film measure the moving edge. For an edited trial, measure
  // the limiting edge on the proposed via, leaving the solid one intact.
  const layer=view.edited?['first','second'].indexOf(active):active==='via6'?1:active==='via8'?0:-1;
  const rule=layer<0?null:(view.edited?end.checks:res.enclosure)[layer];
  if(rule?.margins){
   const side=view.edited?rule.margins.indexOf(Math.min(...rule.margins)):layer===1?0:1;
   const frame=find(view,rule.container),x0=view.edited?end.x:v.x0,x1=x0+v.x1-v.x0;
   const [hi,lo]=[[x0,frame.x0],[frame.x1,x1],[v.y0,frame.y0],[frame.y1,v.y1]][side];
   const label=T(['左','右','下','上'][side],['left','right','bottom','top'][side]);
   const n=rule.margins[side];
   svg+=mid(331,rule.layer+' · '+rule.container+' '+label+'     '+hi+' − '+lo+' = '+n+(n<rule.limit?' &lt; ':' ≥ ')+rule.limit,n<rule.limit?bad:aqua,19);
  }else svg+=mid(331,missing?T('—  没有完整外框','—  No container'):T('最小留量 ≥ 1 才通过','Minimum ≥ 1 to pass'),soft,18);
  const flags=view.edited?end.flags:failed.map(r=>r.layer);
  const label=view.edited?T('试算','Trial'):restore?T('复原','Reset'):T('当前','Now');
  svg+=mid(380,label+'   ·   '+(flags.length?T('包围失败','Failed')+'   '+flags.join(' + '):T('两层均通过','Both layers pass')),flags.length?bad:aqua,21);
 }else if(id==='transfer'){
  const [w,h]=cross(v,m).map(d=>Math.max(0,d));
  svg+=title(T('实验一 · 交集两格','Lab 1 · Two shared cells'));
  svg+=row(101,T('第一层包围','M1 enclosure'),pass(!a.fail),a.fail?bad:aqua,t<.24);
  // Zoom into V rather than drawing a prescribed answer. Any row, column
  // or partial corner placed by the learner must appear in the right cell.
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const x=v.x0+i,y=v.y0+j,covered=x>=m.x0&&x<m.x1&&y>=m.y0&&y<m.y1;
   const px=574+59*i,py=145+59*(1-j);
   svg+=rect(px,py,54,54,covered?violet:ink,'stroke="'+gold+'" stroke-width="2"',3);
   if(covered)svg+=txt(px+27,py+27,'1',ink,24);
  }
  svg+=txt(814,158,T('紫色 · 共享部分','Purple · shared'),violet,19);
  svg+=txt(814,202,w+' × '+h+' = '+w*h,white,26);
  svg+=txt(814,246,T('目标面积','Target area')+'   2',w*h===2?aqua:gold,19);
  svg+=row(306,T('布尔命中','Boolean'),(+b.must)+' AND NOT '+(+b.except)+' = '+(+b.hit),gold,t>=.47&&t<.72);
  svg+=chip(373,T('第二层包围','M2 enclosure')+' · '+verdict(c,L),c.fail?bad:aqua);
 }else if(id==='bounds'){
  const k=clamp((t-.24)/.65,0,1),active=cycle(k,4);
  svg+=title(T('实验二 · 双层包围','Lab 2 · Both layers'));
  const names=[T('左','Left'),T('右','Right'),T('下','Bottom'),T('上','Top')];
  names.forEach((label,j)=>{
   const x=675+69*j;
   svg+=txt(x,102,label,k>0&&active===j?gold:soft,18);
  });
  [a,c].forEach((item,i)=>{
   const y=157+i*76,col=i?violet:aqua;
   svg+=txt(596,y,item.layer,col,22);
   if(item.margins)item.margins.forEach((value,j)=>{
    const x=675+69*j,hi=k>0&&active===j,color=value<item.limit?bad:col;
    svg+=rect(x-29,y-27,58,54,hi?color:ink,'',6)+txt(x,y,value,hi?ink:color,23);
   });
   else svg+=rect(645,y-27,265,54,ink)+txt(777,y,T('没有完整外框','No container'),bad,19);
  });
  svg+=mid(302,T('同一矩形的四边都 ≥ 1','All four margins ≥ 1'),gold,21);
  svg+=chip(373,failed.length?T('未通过','Failed')+'   '+failed.map(r=>r.layer).join(' + '):T('两层均通过','Both layers pass'),failed.length?bad:aqua);
 }else if(id==='via'&&!view.edited){
  svg+=title(T('两层金属 · 一个通孔','Two metals, one via'));
  svg+=txt(744,93,T('示意剖面','Cross section'),soft,19);
  svg+=rect(606,256,272,40,aqua)+txt(744,276,'M1',ink,20);
  const k=ease(t*2.5),h=84*k;
  svg+=rect(710,256-h,68,h,gold);
  if(h>50)svg+=txt(744,256-h/2,'V',ink,22);
  const slide=92*ease((t-.42)*2);
  svg+=group(rect(606,132,272,40,'none','stroke="'+violet+'" stroke-width="3" stroke-dasharray="7 6"')+
   txt(744,152,'M2  ?',violet,20),'opacity="'+slide/92+'"');
  svg+=txt(744,340,T('怎样检查两层金属','How should both metals'),white,21);
  svg+=txt(744,371,T('有没有留够边界？','enclose this via?'),gold,21);
 }else if(id==='cross'){
  const {step,active,p}=focus,cols=[['VIA',gold],['M1',aqua],['M2',violet]];
  const count=view.deck.filter(r=>layerReads(r).length>1).length;
  svg+=title(step===4?T('跨层规则共 '+count+' 条',count+' cross-layer rules'):T('每个亮点代表一层','One dot per layer'));
  svg+=txt(569,87,T('规则','Rule'),soft,18,'start');
  cols.forEach(([key,col],i)=>{svg+=txt(752+50*i,87,key,col,18)});
  svg+=txt(906,87,T('层数','Count'),soft,17);
  view.deck.forEach((r,i)=>{
   const layers=layerReads(r),y=119+34*i,lit=active(r);
   let lineItem=rect(557,y-15,373,30,lit?'#345c73':'#102d40',lit?'stroke="'+white+'" stroke-width="1.5"':'');
   lineItem+=txt(569,y,r.id,lit?white:soft,18,'start');
   if(lit){
    const w=step===4?35:23+12*ease(p*3);
    lineItem+=rect(906-w/2,y-12,w,24,layers.length>1?aqua:gold,'',4);
   }
   cols.forEach(([key,col],j)=>{
    const x=752+50*j;
    if(layers.includes(key)){
     const pulse=lit&&step<4?Math.sin(Math.PI*clamp(4*p-layers.indexOf(key),0,1)):0;
     lineItem+=pin(x,y,lit?8+4*pulse:6,col);
    }else lineItem+=line(x-6,y,x+6,y,'#5e7c90',2);
   });
   lineItem+=txt(906,y,layers.length,lit?ink:soft,18);
   svg+=group(lineItem,'data-deck-row="'+r.id+'"');
  });
  let note;
  if(step===0){
   const width=res.width.find(q=>q.rule==='W.VIA');
   note=mid(394,T('通孔宽度','Via width')+'  '+width.value+(width.fail?' &lt; ':' ≥ ')+width.limit+
    T('   ·   单层','   ·   single layer'),gold,20);
  }else if(step<=2){
   const check=res.enclosure[step-1];
   const evidence=check.margins?
    T('最小留量 ','Min. margin ')+Math.min(...check.margins)+(check.fail?' &lt; ':' ≥ ')+check.limit:
    check.overlap?T('仅部分覆盖','Partial cover'):T('无面积重叠','No overlap');
   note=txt(565,394,check.layer+'   ·   '+evidence,white,19,'start')+
    txt(920,394,pass(!check.fail),check.fail?bad:aqua,20,'end');
  }else if(step===3){
   const area=T('重叠','Overlap')+'   M1 '+yes(b.must)+'   M2 '+yes(b.except);
   note=txt(565,394,area,white,19,'start')+
    txt(920,394,b.hit?T('命中','Match'):T('未命中','No match'),b.hit?gold:soft,19,'end');
  }else{
   note=txt(565,394,T('包围违规 ','Enclosure errors ')+failed.length,failed.length?bad:aqua,19,'start')+
    txt(920,394,T('布尔命中 ','Boolean hits ')+res.hits.length,gold,19,'end');
  }
  svg+=group(note,'data-cross-fact="'+focus.id+'"'+(view.edited?' data-proof="'+focus.id+'" aria-current="true"':''));
 }else if(id==='deck'){
  const focus=deckFocus(view,id,t,res);
  svg+=title(T('8 条规则 · 按类型分组','8 rules by type'));
  const tag={width:T('宽度','Width'),space:T('间距','Spacing'),enclosure:T('包围','Enclosure'),boolean:T('布尔','Boolean')};
  view.deck.forEach((r,i)=>{
   const y=95+42*i,active=r===focus;
   svg+=rect(557,y-18,373,36,active?aqua:'#102d40')+txt(570,y,r.id,active?ink:white,19,'start')+txt(918,y,tag[r.type],active?ink:aqua,18,'end');
  });
 }else if(id==='boolean'||id==='touch'||id==='partial'){
  const [dx,dy]=cross(find(view,'C'),find(view,'V')),A=Math.max(0,dx)*Math.max(0,dy);
  svg+=title(T('布尔筛选 · 正面积','Boolean · positive area'));
  svg+=txt(744,93,'B.VIA_M1_not_M2',gold,21);
  svg+=row(144,T('与 M1 重叠','Overlap M1'),b.must?T('是','Yes'):T('否','No'),aqua,t<.34);
  svg+=row(194,T('与 M2 重叠','Overlap M2'),b.except?T('是','Yes'):T('否','No'),violet,t>=.34&&t<.67);
  svg+=txt(744,249,T('与 C 的交集面积','Area shared with C'),soft,19)+
   txt(744,285,Math.max(0,dx)+' × '+Math.max(0,dy)+' = '+A,white,25);
  svg+=txt(744,327,(+b.must)+' AND NOT '+(+b.except)+' = '+(+b.hit),gold,22);
  svg+=chip(379,b.hit?T('命中 V · 单独报告','V matches · separate'):T('没有布尔命中','No Boolean match'),b.hit?gold:aqua);
 }else if(id==='report'){
  const active=reportRows(res,focus),sum=focus.id==='sum',bool=focus.id==='boolean';
  const w=res.width.filter(r=>r.fail),g=res.space.filter(r=>r.fail);
  svg+=title(T('哪些记录计入违规？','Which records count?'));
  const lines=[['W.M1',w.map(f=>f.shape).join(' ')||'—',w.length],['S.M1',g.map(f=>f.pair.join('–')).join(' ')||'—',g.length],
   ...res.enclosure.map(r=>[r.rule,r.inner,+r.fail])];
  let body='';
  lines.forEach(([rule,who,n],j)=>{
   const y=98+j*48,hot=active.includes(j);
   const item=rect(560,y-21,367,42,hot?'#416577':'#102d40')+
    txt(574,y,rule,hot?white:soft,19,'start')+txt(777,y,who,white,20)+
    txt(902,y,'+ '+n,n?bad:aqua,21,'end');
   if(hot)body+=item+rect(560,y-21,5,42,gold);else svg+=item;
  });
  if(body)svg+=spoken(body);
  const total=chip(302,T('违规','Errors')+'   '+lines.map(r=>r[2]).join(' + ')+' = '+(sum||bool?res.violations.length:'?'),sum?gold:white);
  svg+=sum?spoken(total):total;
  svg+=line(561,348,924,348,soft,1,'stroke-dasharray="5 6"');
  const hits=row(382,T('单独报告 · 布尔命中','Separate · Boolean hits'),bool?res.hits.length:'?',gold,bool);
  svg+=bool?spoken(hits):hits;
 }else if(id==='feedback'){
  const previous=view.priorShapes?area({shapes:view.priorShapes}):null,A=area(view);
  const touch=cross(v,m).every(d=>d>=0);
  const measure=c.margins?T('最小留量','Min margin'):A?T('未覆盖面积','Exposed area'):T('位置关系','Contact');
  const value=c.margins?Math.min(...c.margins)+' / '+c.limit:A?String(4-A):touch?T('仅相接','Touching'):T('分离','Apart');
  const detail=c.margins?'margin':A?'exposed':touch?'touch':'gap';
  const evidence=(k,y,label,data,col)=>{
   const active=fact===k;
   return group(row(y,label,data,col,active)+(active?rect(560,y-21,5,42,gold):''),
    'data-proof="'+k+'"'+(active?' aria-current="true"':''));
  };
  svg+=title(T('通孔 V · 逐项检查','Via V · check each rule'));
  svg+=evidence('area',97,T('与 C 的重叠面积','Area shared with C'),(previous===null?'':previous+' → ')+A,white);
  svg+=evidence(detail,146,measure,value,c.fail?bad:aqua);
  svg+=evidence('first',201,a.rule,verdict(a,L),a.fail?bad:aqua);
  svg+=evidence('second',250,c.rule,verdict(c,L),c.fail?bad:aqua);
  const counts=[res.width,res.space,res.enclosure].map(checks=>checks.filter(r=>r.fail).length);
  svg+=mid(293,T('宽度 + 间距 + 包围','Width + gap + enclosure'),soft,18);
  svg+=mid(318,counts.join(' + ')+' = '+res.violations.length,white,21);
  svg+=line(561,332,924,332,soft,1,'stroke-dasharray="5 6"');
  svg+=evidence('boolean',374,T('另计布尔命中','Separate · Boolean hits'),res.hits.length,gold);
 }else if(id==='verdict'){
  const w=res.width.filter(r=>r.fail),g=res.space.filter(r=>r.fail);
  svg+=title(T('当前检查结果','Current findings'));
  svg+=row(99,T('宽度','Width'),w.map(q=>q.shape).join(' ')||'—',bad,t<.2);
  svg+=row(149,T('间距','Gap'),g.map(q=>q.pair.join('–')).join(' ')||'—',bad,t>=.2&&t<.4);
  for(const [i,m] of [a,c].entries())svg+=row(199+i*50,m.rule,verdict(m,L),m.fail?bad:aqua,t>=.4+i*.18&&t<.58+i*.18);
  svg+=txt(744,306,T('违规总数','Violations')+'   '+w.length+' + '+g.length+' + '+res.enclosure.filter(m=>m.fail).length+' = '+res.violations.length,white,22);
  svg+=chip(372,T('另计布尔命中','Boolean matches')+'   '+res.hits.length,gold);
 }else{
  const item=id==='via'||id==='margin'?a:c,col=item.fail?bad:aqua;
  svg+=title(item.rule);
  svg+=txt(744,92,T('要求四边各留 1 格','Each margin ≥ 1'),gold,20);
  if(item.margins){
   const labels=[['左','Left'],['右','Right'],['下','Bottom'],['上','Top']];
   item.margins.forEach((n,i)=>{
    const y=137+i*44,active=i===Math.min(3,Math.floor(t*4));
    svg+=txt(570,y,T(...labels[i]),active?gold:soft,19,'start')+
     rect(664,y-9,191,18,'#102d40')+
     rect(664,y-9,191*n/Math.max(4,...item.margins),18,n<1?bad:active?gold:aqua)+txt(898,y,n,white,21);
   });
   const x=664+191/Math.max(4,...item.margins);
   svg+=line(x,120,x,288,gold,2,'stroke-dasharray="4 4"')+txt(744,318,'min = '+Math.min(...item.margins)+(item.fail?' &lt; ':' ≥ ')+item.limit,col,24);
  }else{
   const candidates=item.candidates.map(m=>m.shape);
   svg+=row(145,T('外层候选','Candidates'),candidates.join('   '),violet,t<.3);
   svg+=row(201,T('面积重叠','Overlap'),item.overlap?T('有','Yes'):T('无','No'),white,t>=.3&&t<.6);
   svg+=row(257,T('完整包含 V','Contains V'),T('否','No'),bad,t>=.6);
   svg+=txt(744,315,T('不计算四边留量','Margins unavailable'),soft,20);
  }
  svg+=chip(374,verdict(item,L),col);
 }
 return svg;
}
export function scene(s,id,t,L=0,fact=null,beat=null){
 const take=s.edited?null:beat??trialTake(id,t);
 const view=pose(s,id,t,take),calc=snap(view),res=solve(calc);
 if(id==='feedback'&&!fact&&s.edited){
  const item=cues(s)[0],lang=L?'en':'zh';
  let offset=Math.min(item.text[L].length-1,Math.floor(t*item.text[L].length));
  fact=item.facts.find(f=>(offset-=f[lang].length)<0)?.id;
 }
 const focus=id==='report'?spokenFrame(tallyBeats(calc,res),t,L,fact,take):
  id==='height'?heightFrame(calc,t,L,fact):
  id==='inside'||id==='fit'?spokenFrame(coverBeats(calc,id),t,L,fact,take):
  id==='slide'?spokenFrame(trialLines,t,L,fact,take):
  id==='return'?spokenFrame(s.edited?layerTrial(calc).lines:checkLines,t,L,fact,take):
  id==='cross'?crossFrame(calc,res,t,L,fact,take):
  id==='symptom'?spokenFrame(reportBeats(calc,res),t,L,fact,take):null;
 return left(view,s,id,t,L,res,focus)+group(panel(calc,res,id,t,L,s,fact,focus),'class="readout"');
}

