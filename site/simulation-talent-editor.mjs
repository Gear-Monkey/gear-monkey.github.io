import {createNode as node} from "./ui.a1756bc911b0.mjs";
import {editorButton as button,editorField as field,simIcon} from "./simulation-editor-controls.a1756bc911b0.mjs";
import {simTalentIssue,simTalentLimit,simTalentString,talentPoints} from "./simulation-config.a1756bc911b0.mjs";

const total=ranks=>ranks.reduce((sum,value)=>sum+value,0);

export function simulationTalentEditor({trees,spells,value,change,status}){
 let ranks=talentPoints(trees,value),treeIndex=ranks.map(total).indexOf(Math.max(...ranks.map(total)));
 let selection=[treeIndex,trees[treeIndex].talents.findIndex((_,i)=>ranks[treeIndex][i]>0)];
 if(selection[1]<0)selection[1]=0;
 const count=node("strong",{"data-talent-total":""});
 const inspector=node("div",{class:"sim-talent-inspector"});
 const code=node("input",{id:"sim-talent-string",type:"text",maxlength:122,spellcheck:false,value,onChange:event=>{
  const next=event.target.value.trim(),issue=simTalentIssue(trees,next);
  if(issue){status(issue,true);code.value=simTalentString(ranks);return;}
  ranks=talentPoints(trees,next);commit();
 }});
 const treeTotals=[],paths=[],tiles=[],panels=[];
 const nav=node("div",{class:"sim-talent-nav","aria-label":"Talent trees"},trees.map((tree,i)=>button(tree.name,()=>{
  treeIndex=i;selection=[i,0];paint();
 },{"aria-pressed":i===treeIndex})));
 const pointsBar=node("div",{class:"sim-adv-talent-bar"},[count,button("Clear talents",()=>{
  ranks=ranks.map(tree=>tree.map(()=>0));commit();
 })]);
 for(const [index,tree] of trees.entries()){
  const treeCount=node("span");treeTotals.push(treeCount);
  const grid=node("div",{class:"sim-talent-grid"});
  const connectors=new Map();paths.push(connectors);
  tiles.push(tree.talents.map((talent,j)=>{
   const tile=button("",()=>{pick(index,j);adjust(1);},{class:"sim-talent-node",id:"sim-talent-"+index+"-"+j});
   const rank=node("span",{class:"sim-tal-rank","aria-hidden":true});
   tile.append(simIcon(spells[talent.spellId]),rank);
   tile.style.gridArea=(talent.row+1)+" / "+(talent.col+1);
   tile.addEventListener("contextmenu",event=>{event.preventDefault();pick(index,j);adjust(-1);});
   tile.addEventListener("focus",()=>pick(index,j));
   tile.addEventListener("mouseenter",()=>pick(index,j));
   tile.addEventListener("keydown",event=>{
    if(event.key==="-"||event.key==="Delete"){event.preventDefault();pick(index,j);adjust(-1);}
   });
   if(talent.requires!=null){
    const source=tree.talents[talent.requires],connector=node("span",{class:"sim-talent-path","aria-hidden":true,
     "data-side":source.col<=talent.col?"right":"left"});
    connector.style.left=((Math.min(source.col,talent.col)+.5)*25)+"%";
    connector.style.width="max(1px, "+(Math.abs(source.col-talent.col)*25)+"%)";
    connector.style.top="calc(var(--talent-step) * "+(source.row+.5)+")";
    connector.style.height="calc(var(--talent-step) * "+(talent.row-source.row)+")";
    grid.append(connector);connectors.set(j,connector);
   }
   grid.append(tile);
   return {tile,rank};
  }));
  panels.push(node("section",{class:"sim-talent-tree","aria-label":tree.name},[
   node("div",{class:"sim-tree-title"},[node("strong",{text:tree.name}),treeCount]),grid
  ]));
 }
 function issueAt(i,j,delta){
  const talent=trees[i].talents[j],rank=ranks[i][j]+delta;
  if(rank<0)return "No points to refund.";
  if(rank>talent.max)return "This talent is at max rank.";
  const next=ranks.map(row=>row.slice());next[i][j]=rank;
  return simTalentIssue(trees,simTalentString(next));
 }
 function pick(i,j){
  treeIndex=i;selection=[i,j];
  updateSelection();
 }
 function adjust(delta,focus){
  const [i,j]=selection,issue=issueAt(i,j,delta);
  if(issue){status(issue,true);return;}
  ranks[i][j]+=delta;commit(focus);
 }
 function commit(focus){
  code.value=simTalentString(ranks);change(code.value);status();paint(focus);
 }
 function updateSelection(focus){
  const [i,j]=selection,talent=trees[i].talents[j],rank=ranks[i][j];
  for(const [t,entries] of tiles.entries())for(const [n,{tile}] of entries.entries())tile.dataset.selected=String(t===i&&n===j);
  for(const [index,entry] of [...nav.children].entries())entry.setAttribute("aria-pressed",String(index===treeIndex));
  panels.forEach((panel,index)=>{panel.dataset.active=String(index===treeIndex);});
  const addIssue=issueAt(i,j,1),removeIssue=issueAt(i,j,-1);
  const requirements=talent.requires==null?"":" · requires "+trees[i].talents[talent.requires].name;
  const state=node("small",{text:"Rank "+rank+" / "+talent.max+" · Tier "+(talent.row+1)+requirements});
  const actions=node("span",{class:"sim-talent-controls"},[
   button("−",()=>adjust(-1,"refund"),{id:"sim-talent-refund","aria-label":"Refund point from "+talent.name,disabled:removeIssue?"":null,title:removeIssue||null}),
   button("+",()=>adjust(1,"spend"),{id:"sim-talent-spend","aria-label":"Spend point on "+talent.name,disabled:addIssue?"":null,title:addIssue||null})
  ]);
  inspector.replaceChildren(simIcon(spells[talent.spellId]),node("div",{},[
   node("strong",{text:talent.name}),state,
   ...(talent.spellId?[node("a",{href:"https://www.wowhead.com/forever/spell="+talent.spellId,target:"_blank",rel:"noopener noreferrer",text:"Spell details"})]:[])
  ]),actions);
  if(focus){
   const control=inspector.querySelector("#sim-talent-"+focus);
   (control.disabled?tiles[i][j].tile:control).focus({preventScroll:true});
  }
 }
 function paint(focus){
  count.textContent=total(ranks.map(total))+" / "+simTalentLimit+" points";
  for(const [i,tree] of trees.entries()){
   treeTotals[i].textContent=String(total(ranks[i]));
   for(const [j,{tile,rank}] of tiles[i].entries()){
    const talent=tree.talents[j],points=ranks[i][j],issue=issueAt(i,j,1);
    tile.dataset.locked=String(!points&&Boolean(issue));tile.dataset.ranked=String(points>0);tile.dataset.maxed=String(points===talent.max);
    tile.setAttribute("aria-label",talent.name+", "+points+" of "+talent.max+" points");
    tile.title=talent.name+(issue?" · "+issue:"");rank.textContent=points+"/"+talent.max;
    if(talent.requires!=null)paths[i].get(j).dataset.met=String(ranks[i][talent.requires]===tree.talents[talent.requires].max);
   }
  }
  updateSelection(focus);
 }
 paint();
 return [pointsBar,nav,node("div",{class:"sim-talent-layout"},[node("div",{class:"sim-talent-trees"},panels),inspector]),
  node("p",{class:"sim-adv-help",text:"Click a talent to spend a point. Right-click or use − to refund one."}),
  node("details",{class:"sim-apl-raw"},[node("summary",{text:"Talent string"}),field("sim-talent-string","WoWSims talent string",code)])];
}
