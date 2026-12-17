// Resolve the upstream tooltip expressions with the supplied weapon speed and no bonus stats.
const operations={
 "+":(a,b)=>a+b,"-":(a,b)=>a-b,"*":(a,b)=>a*b,"/":(a,b)=>a/b,"^":(a,b)=>a**b,
 neg:a=>-a,max:Math.max,min:Math.min,abs:Math.abs,floor:Math.floor,
 clamp:(value,low,high)=>Math.min(Math.max(value,low),high),round:(value,places)=>Math.round(value*10**places)/10**places,
 cond:(test,yes,no)=>test>0?yes:no,">":(a,b)=>a>b,">=":(a,b)=>a>=b,"<":(a,b)=>a<b,"<=":(a,b)=>a<=b,
 "=":(a,b)=>a===b,"!=":(a,b)=>a!==b,and:(a,b)=>a!==0&&b!==0,or:(a,b)=>a!==0||b!==0,not:a=>a===0
};

export function tooltipText(segments=[],spellId=0,rank=0,weaponSpeed=0){
 const points=id=>id===spellId?rank:0;
 function evaluate(expression){
  if(typeof expression==="number")return expression;
  if("v" in expression)return expression.v==="PL"?60:expression.v==="mws"?weaponSpeed:0;
  if("t" in expression)return Number(points(expression.t)>=(expression.r??1));
  if("fx" in expression){
   const {b,s=[],m=[]}=expression.fx;
   let flat=0,percent=1,wholeFlat=0,wholePercent=1;
   for(const {t,v,w,f} of m){
    const amount=v[Math.min(points(t),v.length)-1]??0;
    if(w){if(f)wholeFlat+=amount;else wholePercent*=1+amount/100;}
    else if(f)flat+=amount;
    else percent*=1+amount/100;
   }
   return ((evaluate(b)+flat)*percent+s.reduce((sum,share)=>sum+evaluate(share),0)+wholeFlat)*wholePercent;
  }
  return Number(operations[expression.o](...expression.a.map(evaluate)));
 }
 function render(parts){
  return parts.map(segment=>{
   if(typeof segment==="string")return segment;
   if("if" in segment)return render((evaluate(segment.if)?segment.y:segment.n)??[]);
   const value=evaluate(segment.n),formatted=(segment.abs?Math.abs(value):value).toFixed(segment.p);
   return segment.t?String(Number(formatted)):formatted;
  }).join("");
 }
 return render(segments).replace(/ {2,}/g," ").trim();
}
