import {createNode as node} from "./ui.a1756bc911b0.mjs";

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
