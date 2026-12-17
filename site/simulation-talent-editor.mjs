import {createNode as node} from "./ui.bcb04cb49a6c.mjs";
import {editorButton as button,editorField as field,simHoverTooltip,simIcon} from "./simulation-editor-controls.bcb04cb49a6c.mjs";
import {simTalentIssue,simTalentLimit,simTalentString,talentPoints} from "./simulation-config.bcb04cb49a6c.mjs";
import {tooltipText} from "./simulation-tooltip-text.bcb04cb49a6c.mjs";

const total=ranks=>ranks.reduce((sum,value)=>sum+value,0);

export function simulationTalentEditor({trees,spells,value,change,status,weaponSpeed}){
 let ranks=talentPoints(trees,value),treeIndex=ranks.map(total).indexOf(Math.max(...ranks.map(total)));
 let refund=false;
 const count=node("strong",{"data-talent-total":""});
 const code=node("input",{id:"sim-talent-string",type:"text",maxlength:122,spellcheck:false,value,onChange:event=>{
  const next=event.target.value.trim(),issue=simTalentIssue(trees,next);
  if(issue){status(issue,true);code.value=simTalentString(ranks);return;}
  ranks=talentPoints(trees,next);commit();
 }});
 const treeTotals=[],paths=[],tiles=[],panels=[];
 const nav=node("div",{class:"sim-talent-nav","aria-label":"Talent trees"},trees.map((tree,i)=>button(tree.name,()=>{
  treeIndex=i;paint();
 },{"aria-pressed":i===treeIndex})));
 const refundButton=button("Refund mode",()=>{
  refund=!refund;refundButton.setAttribute("aria-pressed",String(refund));
 },{class:"sim-talent-refund-mode","aria-pressed":false});
 const pointsBar=node("div",{class:"sim-adv-talent-bar"},[count,refundButton,button("Clear talents",()=>{
  ranks=ranks.map(tree=>tree.map(()=>0));commit();
 })]);
 for(const [index,tree] of trees.entries()){
  const treeCount=node("span");treeTotals.push(treeCount);
  const grid=node("div",{class:"sim-talent-grid"});
  const connectors=new Map();paths.push(connectors);
  tiles.push(tree.talents.map((talent,j)=>{
   const tile=button("",()=>adjust(index,j,refund?-1:1),{class:"sim-talent-node",id:"sim-talent-"+index+"-"+j,
    "data-sim-tooltip":index+"/"+j});
   const rank=node("span",{class:"sim-tal-rank","aria-hidden":true});
   tile.append(simIcon(spells[talent.spellId]),rank);
   tile.style.gridArea=(talent.row+1)+" / "+(talent.col+1);
   tile.addEventListener("contextmenu",event=>{event.preventDefault();adjust(index,j,-1);});
   tile.addEventListener("keydown",event=>{
    if(event.key==="-"||event.key==="Delete"){event.preventDefault();adjust(index,j,-1);}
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
 function adjust(i,j,delta){
  const issue=issueAt(i,j,delta);
  if(issue){status(issue,true);return;}
  ranks[i][j]+=delta;commit();
 }
 function commit(){
  code.value=simTalentString(ranks);change(code.value);status();paint();
 }
 function paint(){
  count.textContent=total(ranks.map(total))+" / "+simTalentLimit+" points";
  for(const [i,tree] of trees.entries()){
   treeTotals[i].textContent=String(total(ranks[i]));
   for(const [j,{tile,rank}] of tiles[i].entries()){
    const talent=tree.talents[j],points=ranks[i][j],issue=issueAt(i,j,1);
    tile.dataset.locked=String(!points&&Boolean(issue));tile.dataset.ranked=String(points>0);tile.dataset.maxed=String(points===talent.max);
    tile.setAttribute("aria-label",talent.name+", "+points+" of "+talent.max+" points");
    rank.textContent=points+"/"+talent.max;
    if(talent.requires!=null)paths[i].get(j).dataset.met=String(ranks[i][talent.requires]===tree.talents[talent.requires].max);
   }
  }
  for(const [index,entry] of [...nav.children].entries())entry.setAttribute("aria-pressed",String(index===treeIndex));
  panels.forEach((panel,index)=>{panel.dataset.active=String(index===treeIndex);});
  refreshTooltip();
 }
 const layout=node("div",{class:"sim-talent-layout"},[node("div",{class:"sim-talent-trees"},panels)]);
 const refreshTooltip=simHoverTooltip(layout,"sim-talent-tooltip",tile=>{
  const [i,j]=tile.dataset.simTooltip.split("/").map(Number);
  const talent=trees[i].talents[j],points=ranks[i][j];
  const effect=(rank,label)=>node("div",{class:"sim-hover-rank"},[
   node("strong",{text:label}),node("div",{text:talent.weaponEffects?
    tooltipText(talent.weaponEffects[rank-1],talent.spellId,rank,weaponSpeed):talent.effects?.[rank-1]??"Effect details unavailable."})
  ]);
  const details=[node("strong",{class:"sim-hover-name",text:talent.name})];
  if(!points)details.push(effect(1,"Rank 1"));
  else{
   details.push(effect(points,"Current rank · "+points+" / "+talent.max));
   if(points<talent.max)details.push(effect(points+1,"Next rank · "+(points+1)+" / "+talent.max));
  }
  const issue=points<talent.max&&issueAt(i,j,1);
  if(issue)details.push(node("small",{class:"sim-hover-issue",text:issue}));
  return details;
 });
 paint();
 return [pointsBar,nav,layout,
  node("p",{class:"sim-adv-help",text:"Select a talent to spend a point. Right-click, press −, or use Refund mode to refund one."}),
  node("details",{class:"sim-apl-raw"},[node("summary",{text:"Talent string"}),field("sim-talent-string","WoWSims talent string",code)])];
}
