import {createNode as node,itemTooltipPosition} from "./ui.bcb04cb49a6c.mjs";

export const editorButton=(text,onClick,props={})=>node("button",{type:"button",text,onClick,...props});
export const editorField=(id,label,input)=>node("div",{class:"sim-adv-field"},[node("label",{for:id,text:label}),input]);

export function simIcon(icon){
 if(!/^[a-z0-9_]+$/i.test(icon??""))return node("span",{class:"sim-icon","aria-hidden":true,text:"·"});
 const image=node("img",{class:"sim-icon",src:"https://wow.zamimg.com/images/wow/icons/medium/"+icon.toLowerCase()+".jpg",
  alt:"",loading:"lazy",decoding:"async",referrerpolicy:"no-referrer"});
 image.addEventListener("error",()=>image.replaceWith(simIcon()),{once:true});
 return image;
}

export function editorSelect(id,value,choices,change){
 const build=([value,text])=>node("option",{value,text});
 const select=node("select",{id,onChange:event=>change(event.target.value)},choices.map(choice=>typeof choice[1]==="string"?build(choice):
  node("optgroup",{label:choice[0]},choice[1].map(build))));
 select.value=String(value??"");
 return select;
}

export function simHoverTooltip(root,id,content){
 const tooltip=node("div",{class:"sim-hover-tooltip",role:"tooltip",id,hidden:""});
 root.append(tooltip);
 let hovered,focused,active;
 const sync=()=>{
  if(active)active.removeAttribute("aria-describedby");
  active=hovered?.isConnected?hovered:focused?.isConnected?focused:null;
  const details=active?.hasAttribute("data-sim-tooltip")&&content(active);
  tooltip.hidden=!details;
  if(!details)return;
  tooltip.replaceChildren(...details);
  active.setAttribute("aria-describedby",id);
  const {left,top}=itemTooltipPosition(active.getBoundingClientRect(),tooltip.offsetWidth,tooltip.offsetHeight,innerWidth,innerHeight);
  tooltip.style.left=left+"px";tooltip.style.top=top+"px";
 };
 const anchor=target=>target instanceof Element?target.closest("[data-sim-tooltip]"):null;
 root.addEventListener("pointerover",event=>{
  const target=anchor(event.target);
  if(event.pointerType!=="touch"&&target&&target!==hovered){hovered=target;sync();}
 });
 root.addEventListener("pointerout",event=>{
  if(hovered&&anchor(event.target)===hovered&&anchor(event.relatedTarget)!==hovered){hovered=null;sync();}
 });
 root.addEventListener("focusin",event=>{focused=anchor(event.target);sync();});
 root.addEventListener("focusout",event=>{focused=anchor(event.relatedTarget);sync();});
 root.addEventListener("scroll",sync,true);
 root.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&!tooltip.hidden){
   event.preventDefault();event.stopPropagation();hovered=null;focused=null;sync();
  }
 },true);
 return sync;
}
