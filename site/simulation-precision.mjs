import {collectSimDetails,mergeSimDetails,simDetailRows,simDetailTotals} from "./simulation-details.a2562b004c52.mjs";

const blockSize=100;
const minimumIterations=1000;
const confidenceZ=1.96;
const metricField={PrecisionMetricDps:"dps",PrecisionMetricTps:"threat",PrecisionMetricHps:"hps"};

export function simulationBlock(request,offset,iterations,simulate){
 const randomSeed=String(BigInt(request.simOptions.randomSeed)+BigInt(offset));
 const result=simulate({...request,simOptions:{iterations,randomSeed}});
 if(result?.error?.message)throw new Error(result.error.message.split("\n")[0]);
 const player=result?.raidMetrics?.parties?.[0]?.players?.[0];
 if(!player||result.iterationsDone!==iterations)throw new Error("WoWSims returned an incomplete set of fights.");
 const metrics={};
 for(const field of ["dps","threat","dtps","hps"]){
  const metric=player[field];
  if(metric)metrics[field]={avg:metric.avg,...metric.aggregatorData};
 }
 return {iterations,duration:result.avgIterationDuration,metrics,details:collectSimDetails(result)};
}

export async function runPrecisionBlocks(request,simulateBlocks,onProgress){
 const {iterations:limit,precision}=request.simOptions;
 const totals={};
 const detailTotals=simDetailTotals();
 const waiting=[...simulateBlocks],pending=new Map();
 let next=0,completed=0,totalDuration=0,stopped=false;
 const metric=metricField[precision.metric];
 const reportEvery=simulateBlocks.length*blockSize;
 function fill(){
  while(!stopped&&waiting.length&&next<limit&&pending.size<simulateBlocks.length*2){
   const simulate=waiting.pop(),offset=next;
   next+=blockSize;
   pending.set(offset,Promise.resolve().then(()=>simulate(offset,Math.min(blockSize,limit-offset))).then(
    value=>({value}),error=>({error})
   ).finally(()=>{waiting.push(simulate);fill();}));
  }
 }

 fill();
 try{
  // Workers take new blocks as they free up. Decisions still use the original seed order.
  while(completed<limit){
   const block=await pending.get(completed);
   pending.delete(completed);
   if("error" in block)throw block.error;
   const {iterations,duration,metrics}=block.value;
   mergeSimDetails(detailTotals,block.value.details);
   for(const [field,{avg,n,sumSq}] of Object.entries(metrics)){
    if(!Number.isFinite(avg)||n!==iterations||!Number.isFinite(sumSq))throw new Error("WoWSims returned incomplete statistics.");
    const total=totals[field]??={sum:0,sumSq:0};
    total.sum+=avg*n;
    total.sumSq+=sumSq;
   }
   completed+=iterations;
   totalDuration+=duration*iterations;
   const player={};
   for(const [field,{sum,sumSq}] of Object.entries(totals)){
    const avg=sum/completed;
    player[field]={avg,stdev:Math.sqrt(Math.max(0,sumSq/completed-avg*avg))};
   }
   const {avg,stdev}=player[metric];
   // Same stopping rule as WoWSims' PrecisionTarget, based on the 95% interval of the mean.
   const errorPct=avg>0?confidenceZ*stdev/Math.sqrt(completed)/avg*100:0;
   if(completed===limit||(completed>=minimumIterations&&errorPct<=precision.targetErrorPct)){
    return {raidMetrics:{parties:[{players:[player]}]},iterationsDone:completed,avgIterationDuration:totalDuration/completed,
     errorPct,details:simDetailRows(detailTotals)};
   }
   if(completed===blockSize||completed%reportEvery===0){
    onProgress?.({iterations:completed,errorPct,averageDps:player.dps?.avg});
   }
   fill();
  }
 }finally{
  stopped=true;
 }
}
