// Grouped iPOS/Nestlé 2025 lunch spending implies roughly 49–52k under
// documented endpoint assumptions. This is a proxy, not an office-only mean.
export const TARGET_LUNCH_PRICE = 50;
// Product choice: spread in log-price space, not measured diner behavior.
export const LOG_PRICE_SPREAD = .35;
type PricedMeal={price:number;rarity:number};
export function createFoodSelector<T extends PricedMeal>(population:T[],target=TARGET_LUNCH_PRICE,tasteBoosts?:number[]){
 if(!population.length)throw new Error('No meals in population');
 if(!Number.isFinite(target)||target<=0)throw new Error('Invalid target');
 if(population.some(f=>!Number.isFinite(f.price)||f.price<=0))throw new Error('Invalid meal price');
 const boosts=tasteBoosts&&tasteBoosts.length===population.length?tasteBoosts:null;
 const min=Math.min(...population.map(f=>f.price)),max=Math.max(...population.map(f=>f.price));
 if(target<min||target>max)throw new Error('Target mean is outside feasible meal prices');
 // Equal total prior weight per distinct price, split among meals at that price.
 // Adding variants at an existing price cannot inflate its aggregate probability.
 const counts=new Map<number,number>();
 population.forEach(f=>counts.set(f.price,(counts.get(f.price)||0)+1));
 const logs=population.map(f=>Math.log(f.price/50));
 const prior=logs.map((x,i)=>-.5*(x/LOG_PRICE_SPREAD)**2-Math.log(counts.get(population[i].price)!)+(boosts&&Number.isFinite(boosts[i])?boosts[i]:0));
 function weights(tilt:number){
  const logits=logs.map((x,i)=>prior[i]+tilt*x),anchor=Math.max(...logits);
  const raw=logits.map(x=>Math.exp(x-anchor)),sum=raw.reduce((s,x)=>s+x,0);
  return raw.map(x=>x/sum);
 }
 const mean=(w:number[])=>population.reduce((s,f,i)=>s+f.price*w[i],0);
 let raw:number[];
 if(target===min||target===max){
  const maxB=Math.max(...population.map((f,i)=>f.price===target&&boosts&&Number.isFinite(boosts[i])?boosts[i]:-Infinity));
  const atTarget=population.map((f,i)=>f.price===target?Math.exp((boosts&&Number.isFinite(boosts[i])?boosts[i]:0)-(Number.isFinite(maxB)?maxB:0)):0);
  const total=atTarget.reduce((s,v)=>s+v,0);
  raw=atTarget.map(v=>v/total);
 }
 else{
  let lo=-1,hi=1;
  for(let iter=0;iter<64&&mean(weights(lo))>target;iter++)lo*=2;
  for(let iter=0;iter<64&&mean(weights(hi))<target;iter++)hi*=2;
  for(let i=0;i<80;i++){const mid=(lo+hi)/2;if(mean(weights(mid))<target)lo=mid;else hi=mid}
  raw=weights((lo+hi)/2);
 }
 const probabilities=new Map(population.map((f,i)=>[f,raw[i]]));
 function weighted(items:T[]){
  if(!items.length)throw new Error('No eligible meals');
  const w=items.map(f=>{const p=probabilities.get(f);if(p===undefined)throw new Error('Unknown meal');return p});
  const sum=w.reduce((s,p)=>s+p,0);if(sum<=0)throw new Error('Eligible meals have no probability');
  return {w,sum};
 }
 return {probabilities,expectedPrice:mean(raw),meanFor(items:T[]){const {w,sum}=weighted(items);return items.reduce((s,f,i)=>s+f.price*w[i],0)/sum},choose(items:T[],random=Math.random):T{
  const {w,sum}=weighted(items);const draw=random();
  if(!Number.isFinite(draw)||draw<0||draw>=1)throw new Error('Random draw must be in [0,1)');
  let remaining=draw*sum;
  for(let i=0;i<items.length;i++)if((remaining-=w[i])<0)return items[i];
  for(let i=items.length-1;i>=0;i--)if(w[i]>0)return items[i];
  throw new Error('Invalid probability total');
 }};
}
export function stopFraction(random=Math.random){return (Math.floor(random()*81)+10)/100}

export function priceRarity(priceInThousands:number){return priceInThousands<=40?0:priceInThousands<=65?1:priceInThousands<=100?2:priceInThousands<=130?3:4}

// Cosmetic motion is independent of reward selection. Every profile is monotonic
// and finishes at zero velocity; vary travel, duration and drag between rolls.
export function createSpinProfile(random = Math.random, reducedMotion = false) {
 if(reducedMotion)return {durationMs:4000+Math.floor(random()*1001),tiles:10+Math.floor(random()*4),friction:2.7+random()*.6};
 return {durationMs:7500+Math.floor(random()*2001),tiles:30+Math.floor(random()*11),friction:2.7+random()*.6};
}
export function spinProgress(progress:number,friction:number) {
 const p=Math.max(0,Math.min(1,progress));
 return 1-Math.pow(1-p,friction);
}
