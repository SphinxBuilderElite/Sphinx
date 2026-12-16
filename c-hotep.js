var MEALS=["breakfast","lunch","dinner","snacks"];var MEAL_LABEL={breakfast:"Breakfast",lunch:"Lunch",dinner:"Dinner",snacks:"Snacks"};var NUTRIENTS=["kcal","protein","carbs","sugar","fat","satFat","fibre","salt"];var STORES=[{id:"aldi",label:"Aldi",tags:["aldi"]},{id:"tesco",label:"Tesco",tags:["tesco"]},{id:"asda",label:"Asda",tags:["asda"]},{id:"ms",label:"M&S",tags:["marks-spencer","marks-and-spencer","m-s"]},{id:"greggs",label:"Greggs",tags:["greggs"]},{id:"costa",label:"Costa",tags:["costa","costa-coffee"]}];var num=v=>{if(v===null||v===void 0||v==="")return null;const n=typeof v==="number"?v:Number(String(v).replace(",",".").replace(/[^\d.\-]/g,""));return Number.isFinite(n)?n:null};var r1=n=>Math.round(n*10)/10;var clean=s=>String(s??"").replace(/\s+/g," ").trim();var stripLang=s=>clean(s).replace(/^[a-z]{2}:/,"");function parseQty(text){const s=String(text??"").toLowerCase().replace(",",".");const multi=s.match(/(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/);const m=multi?null:s.match(/(\d+(?:\.\d+)?)\s*(kg|g|gr|grams?|ml|cl|l|litres?)\b/);if(!multi&&!m)return null;let q=multi?Number(multi[1])*Number(multi[2]):Number(m[1]);const u=multi?multi[3]:m[2];if(/^kg$/.test(u))q*=1e3;if(/^cl$/.test(u))q*=10;if(/^(l|litres?)$/.test(u))q*=1e3;return q>0?{qty:r1(q),unit:/ml|cl|^l|litre/.test(u)?"ml":"g"}:null}var SNACK_CATS=/(^|:)(snacks|sweet-snacks|salty-snacks|crisps|chips-and-fries-snacks|confectioneries|chocolate-candies|chocolates|candies|biscuits|biscuits-and-cakes|cakes|cereal-bars|bars|popcorn|nuts|crackers|appetizers|protein-bars|sweets|ice-creams)$/;var SNACK_WORDS=/\b(crisps|pringles|kit ?kat|chocolate|choc|biscuits?|cookie|flapjack|protein bar|cereal bar|popcorn|doritos|walkers|twix|snickers|mars|bounty|haribo|sweets|wafer|brownie|muffin|doughnut|donut|cake|tiffin|rice cakes?)\b/i;function fromOff(p,{store}={}){if(!p)return null;const code=clean(p.code??p._id);const name=clean(p.product_name_en||p.product_name||p.generic_name_en||p.generic_name);if(!name)return null;const n=p.nutriments??{};let kcal=num(n["energy-kcal_100g"]);if(kcal===null){const kj=num(n["energy-kj_100g"])??(n.energy_unit==="kcal"?null:num(n.energy_100g));if(kj!==null)kcal=kj/4.184;else if(n.energy_unit==="kcal")kcal=num(n.energy_100g)}if(kcal===null)return null;const sodium=num(n.sodium_100g);const per100={kcal:Math.round(kcal),protein:r1(num(n.proteins_100g)??0),carbs:r1(num(n.carbohydrates_100g)??0),sugar:r1(num(n.sugars_100g)??0),fat:r1(num(n.fat_100g)??0),satFat:r1(num(n["saturated-fat_100g"])??0),fibre:r1(num(n.fiber_100g)??0),salt:Math.round((num(n.salt_100g)??(sodium!==null?sodium*2.5:0))*100)/100};const servingQ=num(p.serving_quantity);const servingParsed=parseQty(p.serving_size);const servingG=servingQ&&servingQ>0&&servingQ<5e3?servingQ:servingParsed?.qty??null;const pack=num(p.product_quantity)??parseQty(p.quantity)?.qty??null;const unit=/ml|cl|litre|\bl\b/i.test(`${p.product_quantity_unit??""} ${p.quantity??""} ${p.serving_size??""}`)?"ml":"g";const brandsRaw=Array.isArray(p.brands)?p.brands:String(p.brands??"").split(",");const brand=brandsRaw.map(stripLang).filter(Boolean)[0]??"";const cats=(p.categories_tags??[]).slice(-8);const storeTags=Array.isArray(p.stores_tags)?p.stores_tags:[];const stores=[...new Set([store,...STORES.filter(s=>s.tags.some(t=>storeTags.includes(t))).map(s=>s.id)].filter(Boolean))];return{id:code?`off_${code}`:`off_${name.toLowerCase().replace(/\W+/g,"_").slice(0,40)}`,barcode:/^\d{6,14}$/.test(code)?code:void 0,name,brand,stores,per100,unit,servingG:servingG?r1(servingG):void 0,servingLabel:clean(p.serving_size)||void 0,packG:pack&&pack>0&&pack<2e4?r1(pack):void 0,snack:isSnack({name,brand,cats}),cats,source:"off",image:p.image_front_small_url||p.image_small_url||void 0}}var isSnack=({name="",brand="",cats=[]})=>cats.some(c=>SNACK_CATS.test(c))||SNACK_WORDS.test(`${brand} ${name}`);function guessMeal(food,when=new Date){if(food?.snack)return"snacks";const h=when.getHours()+when.getMinutes()/60;if(h>=4&&h<11)return"breakfast";if(h>=11&&h<15)return"lunch";if(h>=17&&h<22)return"dinner";return"snacks"}function defaultGrams(food){if(food?.servingG)return food.servingG;if(food?.packG&&food.packG<=100)return food.packG;return 100}function forGrams(per100,grams){const f=(Number(grams)||0)/100;const out={};for(const k of NUTRIENTS)out[k]=(per100?.[k]??0)*f;return out}function makeLog({food,grams,date,meal,when=new Date,servings,kcal,label}){if(!food){const k=Math.round(Number(kcal)||0);return{date,meal:meal??guessMeal(null,when),quick:true,name:clean(label)||"Quick add",grams:0,per100:null,kcal:k,protein:0,carbs:0,fat:0}}const g=grams??(servings&&food.servingG?servings*food.servingG:defaultGrams(food));const n=forGrams(food.per100,g);return{date,meal:meal??guessMeal(food,when),foodId:food.id,name:food.name,brand:food.brand||void 0,grams:r1(g),unit:food.unit??"g",per100:{...food.per100},kcal:Math.round(n.kcal),protein:r1(n.protein),carbs:r1(n.carbs),fat:r1(n.fat)}}function logNutrients(l){if(!l||l.deletedAt)return forGrams(null,0);if(l.quick||!l.per100)return{...forGrams(null,0),kcal:l.kcal??0,protein:l.protein??0,carbs:l.carbs??0,fat:l.fat??0};return forGrams(l.per100,l.grams)}var add=(a,b)=>{for(const k of NUTRIENTS)a[k]=(a[k]??0)+(b[k]??0);return a};var round=o=>Object.fromEntries(NUTRIENTS.map(k=>[k,k==="kcal"?Math.round(o[k]??0):r1(o[k]??0)]));function dayTotals(logs=[],date){const live=logs.filter(l=>!l.deletedAt&&(!date||l.date===date));const meals=Object.fromEntries(MEALS.map(m=>[m,{items:[],total:forGrams(null,0)}]));const total=forGrams(null,0);for(const l of live){const m=meals[l.meal]??meals.snacks;const n=logNutrients(l);m.items.push(l);add(m.total,n);add(total,n)}for(const m of MEALS)meals[m].total=round(meals[m].total);return{date,total:round(total),meals,count:live.length}}function targets({kcal=2500,kg,protein,fat,carbs,fibre=30,salt=6}={}){const p=protein??Math.round(kg?kg*1.8:kcal*.25/4);const f=fat??Math.round(kcal*.3/9);const c=carbs??Math.max(0,Math.round((kcal-p*4-f*9)/4));return{kcal:Math.round(kcal),protein:p,fat:f,carbs:c,fibre,salt}}function remaining(total,t,burned=0){return{kcal:Math.round(t.kcal+burned-total.kcal),protein:r1(t.protein-total.protein),carbs:r1(t.carbs-total.carbs),fat:r1(t.fat-total.fat)}}function frequent(logs=[],{since,limit=30,meal}={}){const by=new Map;for(const l of logs){if(l.deletedAt||!l.foodId||since&&l.date<since)continue;const e=by.get(l.foodId)??{foodId:l.foodId,name:l.name,count:0,last:"",meals:{},grams:l.grams};e.count++;if(l.date>=e.last){e.last=l.date;e.grams=l.grams}e.meals[l.meal]=(e.meals[l.meal]??0)+1;by.set(l.foodId,e)}return[...by.values()].map(e=>({...e,meal:Object.entries(e.meals).sort((a,b)=>b[1]-a[1])[0]?.[0]})).filter(e=>!meal||e.meal===meal).sort((a,b)=>b.count-a.count||b.last.localeCompare(a.last)).slice(0,limit)}function copyLogs(logs=[],from,to,meal){return logs.filter(l=>!l.deletedAt&&l.date===from&&(!meal||l.meal===meal)).map(({id,createdAt,updatedAt,deletedAt,...rest})=>({...rest,date:to}))}var SYN=[["diet","zero","sugarfree","sugar free","sugar-free","no sugar","zero sugar","light","lite","max"],["coke","coca cola","coca-cola","cola"],["regular","original","classic"],["choc","chocolate"],["mcdonalds","mcdonald's","mcdonald"],["greggs","gregg"],["crisps","chips"],["yoghurt","yogurt"],["protein bar","protein"],["semi skimmed","semi-skimmed"]];var STOP=new Set(["a","an","the","of","and","with","can","tin","bottle"]);function wordGroups(query=""){let q=` ${clean(query).toLowerCase()} `;const groups=[];for(const g of SYN)for(const w of[...g].sort((a,b)=>b.length-a.length))if(w.includes(" ")&&q.includes(` ${w} `))groups.push(g),q=q.replace(` ${w} `," ");for(const w of q.split(" ").filter(x=>x&&!STOP.has(x)))groups.push(SYN.find(g=>g.includes(w))??[w]);return groups}function queryVariants(query="",max=4){const groups=wordGroups(query);const out=new Set([clean(query).toLowerCase()]);const i=groups.findIndex(g=>g.length>1);if(i>=0)for(const alt of groups[i].slice(0,5))out.add(groups.map((g,k)=>k===i?alt:wordsOf(g,query)).join(" "));return[...out].filter(Boolean).slice(0,max)}var wordsOf=(g,query)=>g.find(w=>` ${clean(query).toLowerCase()} `.includes(` ${w} `))??g[0];function matchScore(f,groups){const hay=` ${`${f.name} ${f.brand??""} ${f.alias??""}`.toLowerCase().replace(/[^a-z0-9' ]+/g," ")} `;let hit=0;for(const g of groups)if(g.some(w=>hay.includes(` ${w}`)||hay.includes(w.replace(/ /g,""))))hit++;return hit}function searchFoods(foods=[],query="",{favStores=["aldi","tesco","ms","asda","greggs","costa"],freq=new Map,limit=40}={}){const words=clean(query).toLowerCase().split(" ").filter(w=>w.length>0);if(!words.length)return[];const groups=wordGroups(query);const out=[];for(const f of foods){if(!f||f.deletedAt)continue;const hay=`${f.name} ${f.brand??""} ${(f.stores??[]).join(" ")} ${f.alias??""}`.toLowerCase();if(!groups.every(g=>g.some(w=>hay.includes(w))))continue;let s=0;const nm=f.name.toLowerCase();if(nm.startsWith(words[0]))s+=3;if(words.every(w=>nm.includes(w)))s+=2;s+=Math.min(5,(freq.get(f.id)??0)*.5);if(f.quick)s+=4;if(f.source==="mine"||f.source==="recipe")s+=2;if((f.stores??[]).some(x=>favStores.includes(x)))s+=1;s-=nm.length/200;out.push([s,f])}return out.sort((a,b)=>b[0]-a[0]).slice(0,limit).map(x=>x[1])}function recipeFood({id,name,ingredients=[],servings=1,cookedG}){const tot=forGrams(null,0);let raw=0;for(const i of ingredients){add(tot,forGrams(i.food?.per100??i.per100,i.grams));raw+=Number(i.grams)||0}const weight=Number(cookedG)||raw||100;const per100=round(Object.fromEntries(NUTRIENTS.map(k=>[k,tot[k]/weight*100])));return{id,name,brand:"",stores:[],per100,unit:"g",servingG:r1(weight/Math.max(1,servings)),servingLabel:`1 of ${servings}`,source:"recipe",snack:false}}function manualFood({id,name,brand="",per=100,kcal,protein=0,carbs=0,sugar=0,fat=0,satFat=0,fibre=0,salt=0,servingG,barcode,store,unit="g"}){const f=100/(Number(per)||100);const v=x=>r1((Number(x)||0)*f);return{id,barcode:barcode||void 0,name:clean(name),brand:clean(brand),stores:store?[store]:[],per100:{kcal:Math.round((Number(kcal)||0)*f),protein:v(protein),carbs:v(carbs),sugar:v(sugar),fat:v(fat),satFat:v(satFat),fibre:v(fibre),salt:Math.round((Number(salt)||0)*f*100)/100},unit,servingG:servingG?Number(servingG):per!==100?Number(per):void 0,source:"mine",snack:isSnack({name,brand})}}function validBarcode(code){const s=String(code??"").replace(/\D/g,"");if(![8,12,13,14].includes(s.length))return false;const d=s.split("").map(Number);const check=d.pop();const sum=d.reverse().reduce((a,x,i)=>a+x*(i%2===0?3:1),0);return(10-sum%10)%10===check}function parseMfpCsv(text){const rows=String(text??"").split(/\r?\n/).filter(l=>l.trim());if(rows.length<2)return[];const split=l=>{const out=[];let cur="";let q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===","&&!q){out.push(cur);cur=""}else cur+=ch}out.push(cur);return out.map(x=>x.trim())};const head=split(rows[0]).map(h=>h.toLowerCase());const col=re=>head.findIndex(h=>re.test(h));const ci={date:col(/^date/),meal:col(/^meal/),kcal:col(/^calories/),fat:col(/^fat/),carbs:col(/^carbohydrates/),protein:col(/^protein/)};if(ci.date<0||ci.kcal<0)return[];return rows.slice(1).map(split).map(c=>{const meal=String(c[ci.meal]??"").toLowerCase();return{date:c[ci.date],meal:MEALS.find(m=>meal.startsWith(m.slice(0,5)))??"snacks",kcal:Math.round(num(c[ci.kcal])??0),fat:r1(num(c[ci.fat])??0),carbs:r1(num(c[ci.carbs])??0),protein:r1(num(c[ci.protein])??0)}}).filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.kcal>0)}var isoAdd=(d,n)=>{const x=new Date(`${d}T12:00:00`);x.setDate(x.getDate()+n);return`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`};function series(logs=[],today,n=14){const by=new Map;for(const l of logs){if(l.deletedAt)continue;const d=by.get(l.date)??[];d.push(l);by.set(l.date,d)}return Array.from({length:n},(_,i)=>{const date=isoAdd(today,i-(n-1));const ls=by.get(date);return{date,total:ls?dayTotals(ls,date).total:null}})}function suggestNow({logs=[],favs=[],today,when=new Date}){const meal=guessMeal(null,when);const done=new Set(logs.filter(l=>!l.deletedAt&&l.date===today).map(l=>l.foodId));const doneMeals=new Set(logs.filter(l=>!l.deletedAt&&l.date===today).map(l=>l.meal));const out=[];for(const f of favs)if(f.usualMeal===meal&&!done.has(f.id)&&!doneMeals.has(meal))out.push({food:f,foodId:f.id,name:f.name,why:`your usual ${MEAL_LABEL[meal].toLowerCase()}`});const since=isoAdd(today,-28);for(const e of frequent(logs,{since,meal,limit:8}))if(e.count>=2&&!done.has(e.foodId)&&!out.some(o=>o.foodId===e.foodId))out.push({foodId:e.foodId,name:e.name,grams:e.grams,why:`${e.count}\xD7 at ${MEAL_LABEL[meal].toLowerCase()} lately`});return{meal,items:out.slice(0,4)}}function insights({logs=[],today,t,burnByDate=new Map,favs=[],now=new Date}){const s=series(logs,today,14);const logged=s.filter(d=>d.total&&d.date<today);const last7=logged.filter(d=>d.date>=isoAdd(today,-7));const out=[];const todayT=s[s.length-1].total??round(forGrams(null,0));const avg=(arr,k)=>arr.length?arr.reduce((a,d)=>a+d.total[k],0)/arr.length:0;const pLeft=t.protein-todayT.protein;if(now.getHours()>=15&&pLeft>25){const fill=favs.filter(f=>!logs.some(l=>l.date===today&&l.foodId===f.id&&!l.deletedAt)).map(f=>({f,p:f.per100.protein*(f.servingG??100)/100})).sort((a,b)=>b.p-a.p)[0];out.push({id:"p-gap",tone:"tip",text:`${Math.round(pLeft)} g protein still to go today${fill?` \u2014 ${fill.f.name.replace(/^My /,"your ")} adds ${Math.round(fill.p)} g`:""}.`})}if(last7.length>=3){const kAvg=avg(last7,"kcal");const allow=last7.reduce((a,d)=>a+t.kcal+(burnByDate.get(d.date)??0),0)/last7.length;const diff=Math.round(kAvg-allow);if(Math.abs(diff)>=150)out.push({id:"kcal-week",tone:diff>0?"warn":"good",text:diff>0?`Last 7 days you averaged ${Math.round(kAvg).toLocaleString("en-GB")} kcal \u2014 ${diff} a day over target + training. That's about ${(Math.round(diff*7/770)/10).toLocaleString("en-GB")} kg a week on.`:`Last 7 days: ${Math.round(kAvg).toLocaleString("en-GB")} kcal a day, ${-diff} under target + training. Steady deficit \u2014 nice.`});const pHit=last7.filter(d=>d.total.protein>=t.protein*.9).length;out.push({id:"protein",tone:pHit>=last7.length*.7?"good":"tip",text:`Protein: ${Math.round(avg(last7,"protein"))} g a day on average; target hit on ${pHit} of ${last7.length} days.`});const snack=logs.filter(l=>!l.deletedAt&&l.meal==="snacks"&&l.date>=isoAdd(today,-7)&&l.date<today);const snackK=snack.reduce((a,l)=>a+logNutrients(l).kcal,0)/last7.length;if(snackK>=300){const top=frequent(snack,{limit:1})[0];out.push({id:"snacks",tone:"tip",text:`Snacks average ${Math.round(snackK)} kcal a day${top?`, mostly ${top.name}`:""}. That's the easiest place to trim.`})}const we=logged.filter(d=>[0,6].includes(new Date(`${d.date}T12:00:00`).getDay()));const wd=logged.filter(d=>![0,6].includes(new Date(`${d.date}T12:00:00`).getDay()));if(we.length>=2&&wd.length>=3&&avg(we,"kcal")-avg(wd,"kcal")>400)out.push({id:"weekend",tone:"tip",text:`Weekends run ${Math.round(avg(we,"kcal")-avg(wd,"kcal"))} kcal higher than weekdays.`});const fib=avg(last7,"fibre");if(fib&&fib<25)out.push({id:"fibre",tone:"tip",text:`Fibre ${Math.round(fib)} g a day \u2014 the UK target is 30 g.`})}else out.push({id:"start",tone:"tip",text:"Log a few days and I\u2019ll start spotting patterns \u2014 your usual meals are one tap away."});let streak=0;for(let i=s.length-1;i>=0;i--){if(s[i].total)streak++;else if(i===s.length-1)continue;else break}if(streak>=3)out.push({id:"streak",tone:"good",text:`${streak}-day logging streak.`});const rank={warn:0,tip:1,good:2};return out.sort((a,b)=>rank[a.tone]-rank[b.tone]).slice(0,4)}function parsePhotoGuess(text){const m=String(text??"").match(/\{[\s\S]*\}|\[[\s\S]*\]/);if(!m)return{items:[]};let j;try{j=JSON.parse(m[0])}catch{return{items:[]}}const arr=Array.isArray(j)?j:j.items??[];const items=arr.map(x=>({name:clean(x.name),grams:Math.max(1,Math.round(num(x.grams)??100)),kcal:Math.round(num(x.kcal)??0),protein:r1(num(x.protein)??0),carbs:r1(num(x.carbs)??0),fat:r1(num(x.fat)??0),confidence:clean(x.confidence)||"medium"})).filter(x=>x.name&&x.kcal>=0);const barcode=String(j.barcode??"").replace(/\D/g,"");return{items,barcode:validBarcode(barcode)?barcode:void 0,note:clean(j.note)||void 0}}function photoFood(item,id){const f=100/(item.grams||100);return{id,name:item.name,brand:"",stores:[],per100:{kcal:Math.round(item.kcal*f),protein:r1(item.protein*f),carbs:r1(item.carbs*f),sugar:0,fat:r1(item.fat*f),satFat:0,fibre:0,salt:0},unit:"g",servingG:item.grams,source:"photo",snack:isSnack({name:item.name})}}var HABIT_LINKS=[{id:"cultured",habit:/cultured morning|\byog(h)?urt\b/i,food:/\byog(h)?urt\b|\bkefir\b|\bskyr\b/i,usual:{foodId:"rec_ahmed_breakfast",meal:"breakfast"}},{id:"tea",habit:/\btea\b/i,food:/\b(tea|matcha|chai|rooibos|chamomile|camomile)\b(?!\s*cakes?)/i,usual:{lastMatching:true,foodId:"mine_green_tea",meal:"snacks"}}];var foodMatches=(link,l)=>!!l&&!l.deletedAt&&link.food.test(`${l.name??""}`);var NOUNS="slice|slices|piece|pieces|pie|pies|bar|bars|biscuit|biscuits|cookie|cookies|roll|rolls|wrap|wraps|tortilla|tortillas|muffin|muffins|croissant|croissants|egg|eggs|sausage|sausages|burger|burgers|pot|pots|pouch|pouches|sachet|sachets|can|cans|bottle|bottles|cup|cups|portion|portions|serving|servings|pizza|pizzas|cake|cakes|bun|buns|bagel|bagels|naan|naans|fillet|fillets|tbsp|tsp|scoop|scoops|square|squares|finger|fingers|tub|tubs|packet|packets|bag|bags|bowl|bowls|nugget|nuggets|wing|wings|chunk|chunks|mug|mugs|glass|glasses";var singular=w=>w.replace(/(ches|shes|sses|xes)$/i,m=>m.slice(0,-2)).replace(/ies$/i,"y").replace(/([^s])s$/i,"$1");function parseServing(label,grams){const t=String(label??"").toLowerCase();const m=t.match(new RegExp(`(\\d+(?:[.,]\\d+)?|\xBD|\xBC|one|two|three|four|half)?\\s*(${NOUNS})\\b`,"i"));if(!m)return null;const words={one:1,two:2,three:3,four:4,half:.5,"\xBD":.5,"\xBC":.25};const n=m[1]?words[m[1]]??Number(m[1].replace(",",".")):1;const g=grams??parseQty(t)?.qty;if(!g||!(n>0))return null;return{n,noun:singular(m[2]),g:Math.round(g/n*10)/10}}var ITEM=/\b(pie|pasty|bake|roll|bar|muffin|croissant|doughnut|donut|cookie|bagel|wrap|sandwich|baguette|burger|pizza|sausage roll|scone|cake|slice|bun|pot|yog(h)?urt|tub|can|bottle|cup|egg|banana|apple|orange|pear|kiwi|satsuma|clementine|nectarine|peach|plum|crumpet|pancake|waffle|naan|pitta|tortilla|fillet|breast|steak|chop|burrito|bowl|tea|coffee|latte|cappuccino|americano|mocha)\b/i;function portionUnits(food){const out=[];const add2=(id,label,g,note)=>g>0&&!out.some(u=>u.label===label)&&out.push({id,label,g:Math.round(g*10)/10,...note?{note}:{}});for(const u of food?.units??[])add2(`my_${u.label}`,u.label,u.g,"yours");const sv=parseServing(food?.servingLabel,food?.servingG);if(sv)add2("serving_noun",sv.noun,sv.g);if(food?.servingG)add2("serving",`serving (${food.servingG}${food.unit==="ml"?"ml":"g"})`,food.servingG);const item=String(food?.name??"").match(ITEM)?.[0]?.toLowerCase();if(item&&food?.servingG&&!sv&&!/^(tea|coffee|latte|cappuccino|americano|mocha)$/.test(item))add2("item",item.replace(/s$/,""),food.servingG);if(food?.packG&&food.packG!==food.servingG)add2("pack",`whole pack (${food.packG}${food.unit==="ml"?"ml":"g"})`,food.packG);if(food?.unit==="ml"){add2("mug","mug (300 ml)",300);add2("cup","cup (240 ml)",240);add2("glass","glass (250 ml)",250);add2("tbsp","tbsp (15 ml)",15);add2("tsp","tsp (5 ml)",5)}else if(/sauce|mayo|ketchup|honey|oil|butter|spread|jam|dressing|syrup|peanut|seed|chia|flax|sugar|powder|whey|protein|flour|oats|yog(h)?urt|cream|hummus|pesto/i.test(`${food?.name??""} ${(food?.cats??[]).join(" ")}`)){add2("tbsp","tbsp (\u224815 g)",15,"level spoon");add2("tsp","tsp (\u22485 g)",5,"level spoon")}add2("100g",food?.unit==="ml"?"100 ml":"100 g",100);add2("oz","oz (28 g)",28.35);add2("g",food?.unit==="ml"?"ml":"g",1);return out}var RI={kcal:2e3,fat:70,satFat:20,carbs:260,sugar:90,protein:50,salt:6,fibre:30};function macroSplit(t){const p=(t?.protein??0)*4,c=(t?.carbs??0)*4,f=(t?.fat??0)*9;const s=p+c+f;if(!s)return{p:0,c:0,f:0};return{p:Math.round(p/s*100),c:Math.round(c/s*100),f:Math.round(f/s*100)}}function quickFood({id,label,kcal,protein=0,carbs=0,fat=0,at}){const n=x=>r1(Number(x)||0);return{id,name:clean(label),brand:"",stores:[],quick:true,quickUsed:at??new Date().toISOString(),per100:{kcal:Math.round(Number(kcal)||0),protein:n(protein),carbs:n(carbs),sugar:0,fat:n(fat),satFat:0,fibre:0,salt:0},unit:"g",servingG:100,units:[{label:"portion",g:100}],source:"mine"}}function parseWebFoods(text){const s=String(text??"");const a=s.indexOf("{"),b=s.lastIndexOf("}");if(a<0||b<=a)return[];let j;try{j=JSON.parse(s.slice(a,b+1))}catch{return[]}const out=[];for(const it of j.items??[]){const kcal=Number(it.kcal);if(!it.name||!(kcal>0)||kcal>950)continue;const g=x=>x==null||x===""||!(Number(x)>=0)?0:r1(Number(x));const m=g(it.protein)+g(it.carbs)+g(it.fat);if(m>105)continue;let host="";try{host=it.url?new URL(it.url).hostname.replace(/^www\./,""):""}catch{}const name=clean(it.name);out.push({id:`web_${clean(`${it.brand??""} ${name}`).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,60)}`,name,brand:clean(it.brand??""),stores:[],per100:{kcal:Math.round(kcal),protein:g(it.protein),carbs:g(it.carbs),sugar:g(it.sugar),fat:g(it.fat),satFat:g(it.satFat),fibre:g(it.fibre),salt:g(it.salt)},unit:/ml/i.test(it.basis??"")?"ml":"g",...Number(it.servingG)>0?{servingG:Number(it.servingG)}:{},...it.servingLabel?{servingLabel:clean(it.servingLabel)}:{},source:"web",sourceUrl:it.url||void 0,sourceHost:host||void 0})}return out}function parseCofid(csv){const out=[];const lines=String(csv??"").split("\n");for(let i=1;i<lines.length;i++){const c=lines[i].split("|");if(c.length<10||!c[0])continue;const v=k=>c[k]===""||c[k]==null?0:Number(c[k])||0;const name=clean(c[0]);const drink=/^(P|Q)/.test(c[1])||/^milk,/i.test(name);out.push({id:`cofid_${name.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,70)}`,name,brand:"",stores:[],per100:{kcal:Math.round(v(2)),protein:v(3),carbs:v(4),sugar:v(5),fat:v(6),satFat:v(7),fibre:v(8),salt:v(9)},unit:drink?"ml":"g",source:"cofid",group:c[1]})}return out}import{d as db,q as create,v as update,w as softDelete}from"./index-4dAy0vD7.js";import{s as setLog,C as CAL_ID}from"./c-trackers-B4ZpdvVN.js";var greggs_default=`name,portion,kcal,fat,sat,carbs,sugar,fibre,protein,salt
6 Hot Mini Sausage Rolls,146.1,469,28,11,41,1.0,2.0,13,2.0
All Butter Croissant,79,292,13,8.7,35,4.4,2.1,7.1,0.79
Americano Large,382,15,0,0,2.3,0,0,0.6,0
Americano Regular,285,11,0,0,1.7,0,0,0,0
Apple & Cinnamon Flavour Porridge,234,232,4.4,1.4,37,11,4.4,8.0,0.47
Apple and Strawberry Fruit Pot,90,43,0,0,8.7,8.7,1.1,0.5,0
Apple Danish,116.7,323,9.1,3.9,55,28,1.9,4.7,0.18
Bacon & Lorne Breakfast Baguette,221.5,607,22,8.9,66,3.1,4.0,33,3.5
Bacon & Omelette Breakfast Roll,155,363,15,4.7,34,6.0,1.7,22,1.9
Bacon & Sausage Breakfast Baguette,208.5,550,20,7.3,63,3.3,3.3,29,3.1
Bacon and Cheese Wrap,98,358,23,12,25,0,1.0,14,1.5
Bacon and Omelette Breakfast Baguette,206.5,504,17,6.0,58,3.7,2.9,29,2.5
Bacon and Sausage Breakfast Roll,157,405,17,6.0,39,5.7,2.2,22,2.4
Bacon Breakfast Baguette,171,462,14,5.6,56,2.9,2.7,26,2.6
Bacon Breakfast Roll,119.5,321,12,4.3,33,5.3,1.7,19,1.9
Bavarian Slice,127,376,17,9.7,52,29,1.0,4.3,0.42
BBQ Chicken and Bacon Pasta,285,487,19,2.9,51,8.8,3.4,26,1.2
Belgian Bun,122.5,371,3.2,1.1,78,45,2.1,6.1,0.49
BLT,187,406,16,4.1,45,8.2,4.3,19,1.8
Breakfast Box,131,287,20,7.1,6.3,1.2,0.6,21,2.1
Cappuccino Large,327,114,3.3,2.0,13,10,0,8.2,0.33
Cappuccino Regular,275,94,2.2,1.4,12,8.5,0,6.6,0
Caramel Crispy,50,242,11,6.5,35,29,0,2.2,0.14
Caramel Custard Doughnut,99,283,11,5.2,42,18,1.1,4.1,0.67
Cheese & Onion Bake,141.4,436,30,16,33,1.4,2.0,8.6,1.6
Cheese & Pickle Sandwich,144,397,16,7.5,46,8.9,3.7,16,1.6
Cheese & Tomato Sandwich,177,384,16,7.4,42,6.4,4.1,16,1.3
Cheese and Caramelised Onion Toastie,208.32,548,18,11,69,15,3.7,25,1.9
Cheese Sandwich,114,308,11,5.2,36,4.6,3.6,14,1.1
Cheese Scone,97,340,19,8.9,28,0.7,1.6,13,2.1
Chicken and Egg Salad,209,278,15,3.8,5.2,4.4,1.9,29,1.1
Chicken Bake,150.4,420,27,14,30,1.2,1.5,13,1.8
Chicken Caesar Salad with Egg,235,454,31,5.4,15,2.8,1.9,28,1.2
Chocolate Brownie Bar,50,215,11,2.7,26,19,0.7,2.6,0.14
Chocolate Cake Bar,74,298,16,7.0,32,23,5.0,5.2,0.28
Corned Beef Bake,143.37,417,27,13,32,1.1,1.7,11,1.4
Cream \xC9clair,81,323,23,12,25,16,0.9,4.2,0.19
Double Chocolate Doughnut,90,305,13,6.1,42,20,1.4,4.9,0.59
Egg Mayonnaise & Tomato Sandwich,185.3,347,11,1.9,44,7.0,4.4,14,1.3
Egg Mayonnaise Sandwich,149.3,317,10,1.8,39,5.4,4.2,15,1.2
Espresso Shot,60,12,0,0,1.9,0,0,0.8,0
Extra Bacon,14.5,45,3.0,1.2,0,0,0,4.2,0.44
Extra Breakfast Sausage,26,62,4.2,1.5,2.6,0,0,3.4,0.42
Extra Vanilla Syrup,24,46,0,0,12,12,0,0,0
Extra Caramel Syrup,24,45,0,0,11,11,0,0,0
Festive Bake,152,450,27,14,35,3.8,2.3,15,1.8
Festive Feast Baguette,238,633,23,6.9,74,12,4.3,31,2.6
Flat White,222.6,71,1.8,1.1,8.7,6.0,0,5.3,0
Free Range Egg Pot,90,116,6.2,2.4,2.3,0,0,13,0.14
Fruit Scone,96,299,8.6,3.0,48,19,1.8,6.3,0.96
Fruity Flapjack,60,253,11,3.5,34,25,1.7,3.9,0
Glazed Ring Doughnut,58,201,5.8,2.3,35,21,0.8,1.9,0.16
Golden Syrup Flavour Porridge,237,249,4.3,1.4,43,14,4.3,7.6,0.47
Greggs Mature Cheddar & Onion Crisps 40g,40,200,10,1.0,23,0.9,1.6,3.0,0.52
Greggs Sea Salt & Cider Vinegar Crisps 40g,40,200,10,0.9,23,0.7,1.4,2.7,0.68
Greggs Thai Sweet Chilli Crisps 40g,40,201,10,0.9,23,1.7,1.5,2.8,0.40
Ham & Cheese Baguette,196,482,15,8.0,57,2.9,2.7,27,2.4
Ham and Cheese Toastie,207.36,543,20,11,58,6.2,3.3,31,2.5
Ham Sandwich,126,258,4.9,1.1,37,4.5,3.7,15,1.4
Hash Browns,76.4,154,6.6,0.5,21,0,1.7,1.6,0.53
Hazelnut Crunch Latte Regular,358.72,179,7.2,4.7,20,15,0,8.3,0.04
Hazelnut Crunch Latte Large,412.12,198,8.2,5.4,21,15,0,10,0.41
Honey Roast Ham & Egg Salad,191,329,8.6,1.1,44,6.9,4.0,17,1.5
Hot Chocolate Regular,372,219,5.2,4.1,36,30,0,6.7,0.48
Hot Chocolate Large,439.1,290,6.6,5.3,48,42,0,8.8,0.57
Hot Ham & Cheese Baguette,188.16,484,15,7.9,56,3.0,2.8,28,2.4
Hot Mexican Chicken Baguette,226.08,484,8.6,3.8,72,17,3.8,27,1.9
Iced Americano,440.9,13,0,0,1.9,0,0,0.8,0.05
Iced Latte Regular,460.9,124,4.1,2.3,13,11,0,8.8,0.23
Iced Matcha Latte,478,100,3.3,1.9,10,9.1,0,7.6,0.24
Iced Mocha,436.9,162,3.5,3.1,27,23,1.4,4.8,0.35
Iced Salted Caramel Latte,498.9,180,3.5,2.0,30,29,0,7.0,1.00
Iced Vanilla Latte,492.9,168,3.5,2.0,28,26,0,6.9,0.25
Jam Doughnut,76,236,7.6,3.5,37,15,1.6,4.0,0.57
Latte Regular,326,114,3.3,2.0,13,11,0,7.8,0
Latte Large,380,133,3.8,2.3,14,11,0,9.9,0.38
Mac & Cheese,324.46,616,36,18,45,5.2,2.3,27,1.9
Margherita Pizza Slice,160,586,27,10,64,4.5,3.5,19,0.88
Mature Cheddar Cheese Salad Baguette,210,441,14,7.6,59,4.2,3.4,18,1.5
Mexican Chicken Baguette,235.5,492,8.7,4.0,73,17,4.0,28,1.9
Mexican Chicken Flatbread,197,374,8.1,1.0,49,16,5.1,24,1.1
Mexican Chicken Oval Bite,217,462,10,1.3,63,21,5.9,26,1.8
Mexican Chicken Sandwich,176,350,6.0,0.9,49,12,4.2,23,1.2
Milk Chocolate Caramel Shortbread,62,288,14,7.4,36,27,0.7,3.5,0.34
Milk Chocolate Cookie,70,343,18,7.0,38,20,5.6,4.1,0.37
Millionaire's Doughnut,93,332,14,7.2,47,20,1.3,4.6,0.79
Mocha Regular,353,233,5.3,4.2,39,30,0,7.1,0.64
Mocha Large,390,304,7.0,5.5,51,34,0,9.8,0.78
Mozzarella and Cheddar Bites,96.7,328,19,8.3,23,2.5,1.6,15,1.2
Omelette Breakfast Baguette,213,441,13,4.0,58,4.5,3.0,21,1.6
Omelette Breakfast Roll,176,352,14,3.9,35,6.9,1.8,19,1.3
Pain au Chocolat,79,299,14,9.5,35,7.9,2.4,6.6,0.55
Pepperoni Pizza Slice,172,640,33,13,64,4.5,3.6,21,1.4
Pepperoni Pizza with Hot Honey Slice,201.39,669,32,13,73,13,4.0,20,1.9
Pigs in Blankets,96,233,14,5.5,8.4,0.7,0.7,17,2.9
Pink Jammie Doughnut,90,309,12,5.6,46,23,1.5,4.1,0.59
Roast Chicken and Bacon Club Baguette,239.1,457,12,2.4,62,5.5,3.6,24,1.7
Roast Chicken Mayonnaise Baguette,222.4,458,12,1.3,62,4.4,3.3,24,1.5
Roast Chicken Salad Sandwich,197.1,349,9.5,1.0,45,6.9,4.1,19,1.1
Roast Chicken Salad Roll,198.1,357,9.5,1.0,44,7.7,5.0,22,1.2
Roast Chicken Honey Mustard Oval Bite,227,411,10.0,1.4,50,11,6.4,27,1.5
Salt & Chilli Chicken Roll,99,309,19,9.0,26,0.8,1.5,8.4,1.5
Salted Caramel Latte Regular,368.5,214,7.4,4.8,29,27,0,8.1,0.55
Salted Caramel Latte Large,422.5,232,8.0,5.1,30,27,0,10,0.97
Sausage and Omelette Breakfast Roll,178,395,17,5.2,39,6.4,2.3,20,1.8
Sausage Breakfast Baguette,217,543,19,6.5,67,3.7,3.9,24,2.6
Sausage Breakfast Roll,154,377,15,5.1,42,5.9,2.5,17,1.8
Sausage Roll,103,347,24,11,24,0,1.5,9.1,1.5
"Sausage, Bean & Cheese Melt",149.4,456,28,14,37,3.0,3.9,11,1.6
Scotch Pie,139,335,14,5.6,35,1.0,2.2,17,1.7
Simply Creamy Porridge,228,249,4.1,1.8,43,6.6,4.1,7.5,0.11
Southern Fried Chicken Baguette,223.68,557,13,6.5,83,16,4.2,25,2.0
Southern Fried Chicken Goujons,160,400,18,7.0,32,0,2.1,27,1.6
Southern Fried Potato Wedges,150,240,7.7,0.8,38,1.2,3.6,3.6,0.90
Spicy BBQ Chicken Bites,104,286,14,5.7,22,2.4,1.0,19,1.0
Spicy Chicken Pizza Slice,195,606,27,10,64,5.7,4.1,23,1.2
Steak Bake,136.4,411,26,13,29,0,1.5,15,1.4
Sugar Strand Doughnut,59,224,10,4.5,30,13,0.9,3.4,0.46
Sweet Mince Pie,70,281,11,3.8,42,22,1.3,2.6,0.13
Tandoori Chicken Baguette,223,459,11,1.3,65,7.1,3.6,25,1.6
Tandoori Chicken Roll,196,349,9.8,1.0,43,9.2,5.1,20,1.2
Tomato and Mozzarella Pasta,285,522,28,6.0,51,7.1,4.3,15,1.7
Tomato Soup,300,195,8.1,1.5,25,22,1.8,4.8,1.4
Triple Chocolate Cookie,70,333,18,7.0,36,21,6.9,4.1,0.39
Triple Chocolate Muffin,129.4,450,21,5.2,58,39,4.4,7.2,0.49
Tuna Crunch Baguette,236,413,5.2,0.7,64,7.6,3.8,26,1.5
Tuna Crunch Roll,187,318,6.0,0.7,43,9.4,5.2,21,1.2
Tuna Crunch Salad,234,208,7.3,0.7,9.1,2.1,1.9,26,1.1
Tuna Mayonnaise & Cucumber Sandwich,189.2,333,7.6,0.9,44,4.2,3.4,21,1.2
Vanilla Custard Slice,129,317,12,7.0,49,31,0.6,3.9,0.52
Vanilla Latte Regular,363.5,204,7.3,4.7,26,24,0,8.0,0.03
Vanilla Latte Large,417.5,225,7.9,5.4,28,24,0,10,0.42
Vegan Roll Pork-Free,101,308,19,9.3,21,0.7,2.9,11,1.8
Vegetable Bake,150.4,430,29,15,33,2.6,2.4,8.9,1.5
White Chocolate Cookie,70,343,18,7.0,39,21,4.2,4.2,0.37
White Coffee Regular,285,34,0,0,5.1,2.9,0,2.6,0
Yum Yum,78.2,310,17,8.6,34,16,1.1,3.7,0.77
Green Tea,330,0,0,0,0,0,0,0,0
Peppermint Tea,330,0,0,0,0,0,0,0,0
White Tea Regular,316.8,10,0,0.3,0.9,0.9,0,0.9,0
`;var cofid_default=`name|group|kcal|protein|carbs|sugar|fat|satFat|fibre|salt
Ackee, canned, drained|DG|151|2.9|0.8|0.8|15.2|||0.6
Agar, dried|DG|16|1.3|0|0|1.2|0.3|81.1|0.3
Agar, dried, soaked and drained|DG|2|0.2|0|0|0.1|0|15|0
Alfalfa sprouts, raw|DG|24|4|0.4|0.3|0.7||1.7|0
Almonds, flaked and ground|GA|612|21.1|6.9|4.2|55.8|4.4|7.4|0
Almonds, toasted|GA|579|21|5.9|5.1|52.5|4.1|10.9|0
Almonds, weighed with shells|GA|205|7.8|1.9|1.6|18.5|1.4|4.6|0
Almonds, whole kernels|GA|554|21.2|5.3|4.5|49.9|3.8|12.5|0
Amaranth leaves, boiled in unsalted water|DG|16|3|0.3|0.2|0.3|0.1||0
Amaranth leaves, raw|DG|18|3.5|0.3|0.2|0.3|0.1||0
Amla|FA|58|0.5|13.7||0.1|0||0
Anchovies, canned in oil, drained|JC|191|25.2|0|0|10|1.6|0|14.7
Apple juice concentrate, unsweetened, commerical|PE|223|0.5|57.6|57.6|0.6|0.1|0|0
Apple juice, clear, ambient and chilled|FC|37|0.1|9.7|9.7|0|0|0|0
Apple sauce, homemade|WC|79|0.3|20.2|20.2|0.2|0.1|1.4|0
Apples, cooking, baked with sugar, flesh only|FA|69|0.2|17.1|17.1|0.4|0.1|1.9|0
Apples, cooking, baked with sugar, flesh only, weighed with skin|FA|57|0.2|14.3|14.3|0.3|0.1|1.6|0
Apples, cooking, baked without sugar, flesh only|FA|47|0.2|11.4|11.4|0.4|0.1|2|0
Apples, cooking, baked without sugar, flesh only, weighed with skin|FA|40|0.2|9.6|9.6|0.3|0.1|1.7|0
Apples, cooking, raw, flesh only, peeled|F|37|0.3|8.9|8.9|0.3|0.1|1.7|0
Apples, cooking, raw, flesh only, weighed with skin and core|F|27|0.2|6.5|6.4|0.2|0|1.2|0
Apples, cooking, stewed with sugar, flesh only|FA|81|0.2|20.8|20.8|0.3|0.1|1.4|0
Apples, cooking, stewed without sugar, flesh only|FA|40|0.2|9.7|9.7|0.3|0.1|1.7|0
Apples, eating, dried|FA|238|2|60.1|60.1|0.5|0.1|9.7|0
Apples, eating, raw, flesh and skin|FA|51|0.6|11.6|11.6|0.5|0.1|1.2|0
Apples, eating, raw, flesh and skin, weighed with core|FA|43|0.5|10|10|0.4|0.1|1|0
Apricots, dried|FA|188|4.8|43.4|43.4|0.7||7.7|0.1
Apricots, dried, stewed with sugar|FA|92|1.9|22|22|0.3|0|3|0.1
Apricots, dried, stewed without sugar|FA|77|2|17.8|17.8|0.3|0|3.2|0.1
Apricots, raw, flesh and skin|FA|31|0.9|7.2|7.2|0.1|0|1.7|0
Apricots, raw, flesh and skin, weighed with stones|FA|29|0.8|6.6|6.6|0.1|0|1.6|0
Apricots, ready-to-eat, semi-dried|FA|161|2.2|39.4|39.4|0.5|0.1|5.3|0
Apricots, stewed with sugar|FA|72|0.7|18.3|18.3|0.1|0|1.6|0
Apricots, stewed with sugar, weighed with stones|FA|67|0.6|17.1|17.1|0.1|0|1.5|0
Apricots, stewed without sugar|FA|27|0.7|6.2|6.2|0.1|0|1.5|0
Apricots, stewed without sugar, weighed with stones|FA|25|0.7|5.8|5.8|0.1|0|1.4|0
Arrowhead, boiled in unsalted water|DG|91|4.2|17.8||0.3|||0
Arrowhead, raw|DG|107|5|21.5||0.3|||0.1
Arrowroot|AA|355|0.4|94|0|0.1||0.1|0
Artichoke, globe, base of leaves and heart, boiled in unsalted water|DG|18|2.9|2.7|1.3|0.2|0.1||0
Artichoke, globe, boiled, weighed as served|DG|8|1.2|1.2|0.6|0.1|0||0
Artichoke, globe, raw|DG|18|2.8|2.7|1.3|0.2|0.1||0.1
Artichoke, Jerusalem, boiled in unsalted water, flesh only|DG|41|1.6|10.6|1.6|0.1|0|3.5|0
Asparagus, grilled|DG|25.1|3.5|2|2|0.4|0.1|1.6|0
Asparagus, raw|DG|25|2.9|2|1.9|0.6|0.1|1.7|0
Asparagus, roasted in rapeseed oil|DG|35|3.5|2|2|1.5|0.1|1.6|0
Asparagus, steamed|DG|21|2.9|1.6|1.6|0.4|0.1|1.3|0
Aubergine, flesh and skin, boiled in unsalted water|DG|14|0.7|1.8|1.6|0.5|0.1|1.8|0
Aubergine, flesh and skin, roasted in rapeseed oil|DG|62|2.1|5.2|4.6|3.8|0.4|5.1|0.1
Aubergine, fried in butter|DG|302|1.2|2.8|2.6|31.9|21.1|2.3|0
Aubergine, fried in corn oil|DG|302|1.2|2.8|2.6|31.9|4.1|2.3|0
Aubergine, fried in rapeseed oil|DG|302|1.2|2.8|2.6|31.9|2.2|2.3|0
Aubergine, raw|DG|15|0.9|2.2|2|0.4|0.1|2|0
Aubergine, stuffed with lentils and vegetables|DR|64|2|3.9|1.7|4.6|0.5|1.9|0.2
Aubergine, stuffed with rice|DR|86|1.9|15.9|6|2.1|0.2|2.1|0
Aubergine, stuffed with vegetables, cheese topping|DR|119|5|3.6|3.2|9.7|3.5|2.2|0.3
Avocado, Fuerte, flesh only|FA|189|2.1|1.9|0.5|19.3|3.5|3.4|0
Avocado, Fuerte, flesh only, weighed with skin and stone|FA|134|1.5|1.3|0.4|13.7|2.5|2.4|0
Avocado, Hass, flesh only|FA|171|1.8|1.8|0.4|17.4|4.2|3.1|0
Avocado, Hass, flesh only, weighed with skin and stone|FA|118|1.3|1.3|0.3|12|2.9|2.1|0
Ayr, raw|JA|75|15.9|0|0|1.3||0|
Babaco, flesh only|FA|17|1.1|3.1|3.1|0.1|0||0
Bacha, raw|JC|123|18.1|0|0|5.6||0|
Bacon loin steaks, lean, grilled|MAA|158|28.9|1.1|1.1|4.3|1.6|0|2.5
Bacon rashers, back, dry-cured, grilled|MAA|257|28.4|0|0|15.9|6|0|4.3
Bacon rashers, back, dry-fried|MAA|295|24.2|0|0|22|8.3|0|3.5
Bacon rashers, back, fat trimmed, grilled|MAA|214|25.7|0|0|12.3|4.6|0|3.6
Bacon rashers, back, fat trimmed, raw|MAA|136|18.8|0|0|6.7|2.5|0|2.5
Bacon rashers, back, grilled|MAA|287|23.2|0|0|21.6|8.1|0|3.5
Bacon rashers, back, grilled crispy|MAA|313|36|0|0|18.8|7.1|0|5
Bacon rashers, back, microwaved|MAA|307|24.2|0|0|23.3|8.8|0|4.3
Bacon rashers, back, raw|MAA|215|16.5|0|0|16.5|6.2|0|2.9
Bacon rashers, back, reduced salt, grilled|MAA|282|24.1|0|0|20.6|7.8|0|2.8
Bacon rashers, back, smoked, grilled|MAA|293|23.4|0|0|22.1|8.3|0|3.5
Bacon rashers, back, sweetcure, grilled|MAA|258|23.8|1.6|1.6|17.4|6.6|0|3.5
Bacon rashers, back, 'tendersweet', grilled|MAA|213|26.4|0|0|11.9|4.5|0|3.5
Bacon rashers, middle, fried in corn oil|MAA|350|23.4|0|0|28.5|9.8|0|3.5
Bacon rashers, middle, grilled|MAA|307|24.8|0|0|23.1|8.4|0|3.5
Bacon rashers, middle, raw|MAA|241|15.2|0|0|20|7.3|0|2.6
Bacon rashers, streaky, fried in corn oil|MAA|335|23.8|0|0|26.6|9.1|0|4.2
Bacon rashers, streaky, grilled|MAA|337|23.8|0|0|26.9|9.8|0|4.2
Bacon rashers, streaky, raw|MAA|276|15.8|0|0|23.6|8.2|0|3.2
Bacon, fat only, average, cooked|MAA|692|9.3|0|0|72.8|28.5|0|1.9
Bacon, fat only, average, raw|MAA|747|4.8|0|0|80.9|31.5|0|1.1
Bagels, plain|AP|273|10|57.8|4.8|1.8||3|1
Baked beans, canned in barbecue sauce|DB|77|5.3|14|4.8|0.4||4.9|0.7
Baked beans, canned in tomato sauce|DB|81|5|15|4.8|0.5|0.1|4.9|0.7
Baked beans, canned in tomato sauce, reduced sugar, reduced salt|DB|75|5|13.5|3.3|0.5|0.1|4.9|0.5
Baked beans, canned in tomato sauce, with pork sausages|DB|98|6|11|4|4.5||3.3|0.7
Baking fat and margarine (75-90% fat), hard block|BTM|688|0|0|0|76.4|26.4|0|1.5
Baking powder|WY|163|5.2|37.8|0|0|0|0|29.5
Banana split, homemade|BP|205|2.3|23.9|18.4|11.8|6.9|0.6|0.1
Bananas, flesh only|FA|81|1.2|20.3|18.1|0.1|0|1.4|0
Bananas, raw, flesh only, weighed with skin|FA|51|0.8|12.8|11.4|0|0|0.9|0
Bannocks, made with wheat flour, homemade|AF|292|8.5|65.5|2.4|1.3|0.5|3.1|0.4
Barbecue sauce|WCN|140|1|36.1|29.9|0.1|0|1.2|1.6
Barbecue sauce, homemade|WC|300|2.7|26.1|21.5|21|12.5|1.7|1
Barcelona nuts, Kernel only|GA|639|10.9|5.2|3.4|64|||0
Barcelona nuts, kernel only, weighed with shells|GA|397|6.8|3.2|2.1|39.7|||0
Barley water, diluted|PCC|18|0.1|4.7|4.3|0|0|0|0
Barley water, undiluted|PCC|90|0.3|23.7|21.5|0|0|0|0
Barley, pearl, boiled|AA|120|2.7|27.6|0|0.6|||0
Barley, pearl, raw|AA|360|7.9|83.6|0|1.7|||0
Basil, dried, ground|H|251|14.4|43.2||4|||0.1
Basil, fresh|H|40|3.1|5.1||0.8|||0
Bass, sea, flesh only, baked|JA|154|23.2|0|0|6.8|1.5|0|0.2
Bass, sea, flesh only, baked, weighed with bones and skin|JA|137|20.6|0|0|6.1|1.3|0|0.2
Bass, sea, flesh only, raw|JA|168|20|0|0|9.8|2.2|0|0.2
Bass, sea, flesh only, raw, weighed with bones and skin|JA|144|17.2|0|0|8.4|1.9|0|0.2
Bay leaf, dried|H|313|7.6|48.6||8.4|2.3||0.1
Bean loaf, mixed beans, homemade|DR|148|6.6|15.1|3.6|7.2|0.6|4.3|0
Beanburger, aduki, fried in rapeseed oil, homemade|DR|190|8.1|24.1|2.3|7.3||4.4|0.5
Beanburger, butter bean, fried in rapeseed oil, homemade|DR|194|5.7|20.2|3|10.6|0.9|4|0.2
Beanburger, red kidney bean, fried in rapeseed oil|DR|202|6.2|21.7|2.6|10.7|0.9|4.8|0.2
Beanburger, soya, fried in rapeseed oil|DR|193|10.5|14.5|3.7|10.7|1.2|4.6|0.5
Beans, aduki, whole, dried, boiled in unsalted water|DB|123|9.3|22.5|0.5|0.2||5.5|0
Beans, aduki, whole, dried, raw|DB|272|19.9|50.1|1|0.5||11.1|0
Beans, balor, ends trimmed, raw|DB|23|2.7|3|2.4|0.1|0|3.5|0
Beans, blackeye, whole, dried, boiled in unsalted water|DB|116|8.8|19.9|1.1|0.7|0.2|3.5|0
Beans, blackeye, whole, dried, raw|DB|311|23.5|54.1|2.9|1.6|0.5|8.2|0
Beans, broad, dried, raw|DB|245|26.1|32.5|5.9|2.1|0.3|27.6|0
Beans, broad, whole, boiled in unsalted water|DB|91|9|12.3|1.1|1|0.1|9|0
Beans, broad, whole, raw|DB|59|5.7|7.2|1.3|1|0.1|6.1|0
Beans, butter, canned, re-heated, drained|DB|77|5.9|13|1.1|0.5|0.1|4.6|0
Beans, butter, dried, boiled in unsalted water|DB|105|8.1|16.8|1.4|1.1|0.2|11.2|0
Beans, butter, dried, raw|DB|290|19.1|52.9|3.6|1.7|0.4|16|0.1
Beans, cannellini, canned, re-heated, drained|DB|104|7.6|15.9|0.7|1.6|0.3|6.8|0
Beans, chick peas, canned, re-heated, drained|DB|129|8.4|18.3|0.7|3|0.3|7.1|0
Beans, chick peas, Kabuli, split, dried, boiled in unsalted water|DB|114|7.7|17.4|1|2|0.2||0
Beans, chick peas, Kabuli, split, dried, raw|DB|325|22.7|49.6|2.6|5.4|0.5||0.1
Beans, chick peas, Kabuli, whole, dried, boiled in unsalted water|DB|129|8.4|18.3|0.7|3|0.3|10.6|0
Beans, chick peas, Kabuli, whole, dried, raw|DB|320|21.3|49.6|2.6|5.4|0.5|10.7|0.1
Beans, cluster, raw|DB|23|2.6|3|2.9|0.1|0||0
Beans, edamame, frozen, boiled in unsalted water|DB|142|12.2|6.5|2.6|7.6|0.9|5.9|0
Beans, green, boiled in unsalted water|DB|26|2.1|4|3|0.3|0.1|4.1|0
Beans, green, raw|DB|24|2.1|3.1|2.2|0.4|0.1|3.4|0
Beans, haricot, canned, re-heated, drained|DB|96|7.1|15.6|0.6|1|0.2|6.8|0
Beans, haricot, whole, dried, boiled in unsalted water|DB|95|6.6|17.2|0.8|0.5|0.1|6.1|0
Beans, haricot, whole, dried, raw|DB|286|21.4|49.7|2.8|1.6|0.3|17|0.1
Beans, mung, dahl, dried, boiled in unsalted water|DB|92|7.8|15.3|0.5|0.4|0.1||0
Beans, mung, dahl, dried, raw|DB|291|26.8|46.3|1.5|1.1|0.3||0
Beans, mung, whole, dried, boiled in unsalted water|DB|100|8.6|15.8|0.4|0.7|0.2|6.1|0
Beans, mung, whole, dried, raw|DB|279|23.9|46.3|1.5|1.1|0.3|10|0
Beans, papri, raw|DB|40|5.4|4.2|1.8|0.3|||0
Beans, pigeon peas, dahl, dried, boiled in unsalted water|DB|118|8.7|21.2|0.6|0.5|0.1||0
Beans, pigeon peas, dahl, dried, raw|DB|324|21.8|58.6|1.7|1.9|0.4||0.1
Beans, pigeon peas, whole, dried, boiled in unsalted water|DB|117|8.5|21.2|0.6|0.5|0.1||0
Beans, pigeon peas, whole, dried, raw|DB|317|20|58.6|1.7|1.9|0.4||0.1
Beans, pinto, dried, boiled in unsalted water|DB|137|8.9|23.9||0.7|0.1||0
Beans, pinto, dried, raw|DB|327|21.1|57.1||1.6|0.2||0
Beans, pinto, re-fried beans|DB|107|6.2|15.3||1.1|||1.1
Beans, red kidney, canned in water, re-heated, drained|DB|100|8.6|15.1|0.8|1|0.2|6.8|0
Beans, red kidney, dried, boiled in unsalted water|DB|100|8.6|15.1|0.8|1|0.2|11.1|0
Beans, red kidney, dried, raw|DB|266|22.1|44.1|2.5|1.4|0.2|15.7|0
Beans, runner, boiled in unsalted water|DB|16|1.1|1.9|1.6|0.5|0.1|2.2|0
Beans, runner, raw|DB|22|1.6|3.2|2.8|0.4|0.1|2|0
Beans, soya, dried, boiled in unsalted water|DB|141|14|5.1|2.1|7.3|0.9|6.1|0
Beans, soya, dried, raw|DB|370|35.9|15.8|5.5|18.6|2.3|15.7|0
Beans, sword, raw|DB|41|2.5|7.2||0.3|||0.1
Beansprouts, mung, boiled in unsalted water|DB|25|2.5|2.8|1.4|0.5|0.1|1.3|0
Beansprouts, mung, raw|DB|31|2.9|4|2.2|0.5|0.1|1.5|0
Beansprouts, mung, stir-fried in rapeseed oil|DB|72|1.9|2.5|1.4|6.1|0.5|0.9|0
Beef bourguignon, homemade|MR|140|13.8|2.5|0.9|6.2|2.1|0.4|0.6
Beef bourguignonne, made with lean beef, homemade|MR|105|14.1|2.5|0.8|4.2|1.3|0.5|0.6
Beef extract|WY|179|40.4|3.2|0.4|0.6||0|10.9
Beef olives, homemade|MR|159|13.9|1.6|0.3|11|4.1|0.2|1.1
Beef steak pudding, homemade|MR|207|11.5|18.7|0.8|10.2|5.4|1.1|0.2
Beef Stroganoff, homemade|MR|171|15.3|2.5|2.1|11.2|6.2|0.6|0.1
Beef Wellington, homemade|MR|356|16.3|16.2|0.7|25.5|10.2|1.4|0.7
Beef, braising steak, braised, lean and fat|MAC|246|32.9|0|0|12.7|5.3|0|0.2
Beef, braising steak, braised, lean only|MAC|225|34.4|0|0|9.7|4.1|0|0.2
Beef, braising steak, raw, lean|MAC|139|21.8|0|0|5.7|2.4|0|0.2
Beef, braising steak, raw, lean and fat|MAC|160|20.7|0|0|8.6|3.8|0|0.2
Beef, braising steak, slow cooked, lean|MAC|197|31.4|0|0|7.9|3.4|0|0.1
Beef, braising steak, slow cooked, lean and fat|MAC|217|29|0|0|11.2|4.8|0|0.1
Beef, brisket, boiled, lean|MAC|225|31.4|0|0|11|4.6|0|0.1
Beef, brisket, boiled, lean and fat|MAC|268|27.8|0|0|17.4|7.2|0|0.1
Beef, brisket, raw, lean|MAC|139|21.1|0|0|6.1|2.5|0|0.1
Beef, brisket, raw, lean and fat|MAC|218|18.4|0|0|16|6.7|0|0.1
Beef, fat, average, cooked|MAC|533|15.5|0|0|52.3|24.3|0|0.1
Beef, fat, average, raw|MAC|558|18.9|0|0|53.6|24.9|0|0.1
Beef, fat, average, raw, extra trimmed|MAC|677|6.8|0|0|72.2|33.4|0|
Beef, fillet steak, fried in corn oil, lean|MAC|184|28.2|0|0|7.9|3.4|0|0.2
Beef, fillet steak, fried in corn oil, lean and fat|MAC|192|28|0|0|8.9|3.9|0|0.2
Beef, fillet steak, from steakhouse, lean|MAC|178|28.7|0|0|7|3.2|0|0.2
Beef, fillet steak, from steakhouse, lean and fat|MAC|184|28.5|0|0|7.8|3.6|0|0.2
Beef, fillet steak, grilled, lean|MAC|188|29.1|0|0|8|3.6|0|0.2
Beef, fillet steak, grilled, lean and fat|MAC|200|28.7|0|0|9.5|4.4|0|0.2
Beef, fillet steak, raw, lean|MAC|140|21.2|0|0|6.1|2.8|0|0.1
Beef, fillet steak, raw, lean and fat|MAC|155|20.9|0|0|7.9|3.8|0|0.1
Beef, flank, pot-roasted, lean|MAC|253|31.8|0|0|14|5.7|0|0.1
Beef, flank, pot-roasted, lean and fat|MAC|309|27.1|0|0|22.3|9.1|0|0.1
Beef, flank, raw, lean|MAC|175|22.7|0|0|9.3|3.8|0|0.2
Beef, flank, raw, lean and fat|MAC|266|19.7|0|0|20.8|8.7|0|0.1
Beef, fore-rib/rib-roast, microwaved, lean|MAC|243|35|0|0|11.4|5|0|0.2
Beef, fore-rib/rib-roast, microwaved, lean and fat|MAC|306|30.4|0|0|20.5|9.2|0|0.1
Beef, fore-rib/rib-roast, microwaved, lean and fat, weighed with bone|MAC|254|25.2|0|0|17|7.7|0|0.1
Beef, fore-rib/rib-roast, raw, lean|MAC|145|21.5|0|0|6.5|2.9|0|0.2
Beef, fore-rib/rib-roast, raw, lean and fat|MAC|253|18.8|0|0|19.8|8.9|0|0.1
Beef, fore-rib/rib-roast, roasted, lean|MAC|236|33.3|0|0|11.4|5.1|0|0.1
Beef, fore-rib/rib-roast, roasted, lean and fat|MAC|300|29.1|0|0|20.4|9.2|0|0.1
Beef, fore-rib/rib-roast, roasted, lean and fat, weighed with bone|MAC|252|24.4|0|0|17.1|7.7|0|0.1
Beef, lean, average, raw|MAC|129|22.5|0|0|4.3|1.7|0|0.2
Beef, lean, average, raw, extra trimmed|MAC|132|21.6|0|0|5.1|2|0|
Beef, mince patties, barbecued|MAC|264|29.6|0|0|16.2|7.1|0|0.2
Beef, mince, extra lean, stewed|MAC|137|24.7|0|0|4.2|1.8|0|0.2
Beef, mince, frozen, stewed|MAC|204|19.3|0|0|14.1|6.2|0|0.2
Beef, mince, microwaved|MAC|263|26.4|0|0|17.5|7.6|0|0.2
Beef, mince, raw|MAC|225|19.7|0|0|16.2|6.9|0|0.2
Beef, mince, raw, extra lean|MAC|130|21.9|0|0|4.2|2.1|0|0.2
Beef, mince, stewed|MR|139|10.9|2.5|0.6|9.9|3.8|0.3|0.7
Beef, mince, stewed|MAC|209|21.8|0|0|13.5|5.7|0|0.2
Beef, mince, with vegetables, stewed|MR|122|9.2|5.7|2.3|7.2|3|1.2|0.6
Beef, minced, stewed with onions, extra lean|MR|113|12.1|2.5|0.6|3.6|1.2|0.3|0.7
Beef, rump steak, barbecued, lean|MAC|176|31.2|0|0|5.7|2.4|0|0.2
Beef, rump steak, barbecued, lean and fat|MAC|203|29.5|0|0|9.4|4|0|0.2
Beef, rump steak, fried in corn oil, lean and fat|MAC|228|28.4|0|0|12.7|4.9|0|0.2
Beef, rump steak, fried in corn oil, lean only|MAC|183|30.9|0|0|6.6|2.4|0|0.2
Beef, rump steak, from steakhouse, lean and fat|MAC|213|27.5|0|0|11.4|4.9|0|0.2
Beef, rump steak, from steakhouse, lean only|MAC|162|29.8|0|0|4.7|2|0|0.2
Beef, rump steak, grilled, lean only|MAC|177|31|0|0|5.9|2.5|0|0.2
Beef, rump steak, raw, lean|MAC|125|22|0|0|4.1|1.7|0|0.2
Beef, rump steak, raw, lean and fat|MAC|174|20.7|0|0|10.1|4.3|0|0.1
Beef, rump steak, strips, stir-fried in corn oil, lean|MAC|208|32.3|0|0|8.8|3.3|0|0.2
Beef, rump steak, strips, stir-fried in corn oil, lean and fat|MAC|248|29.7|0|0|14.4|5.6|0|0.2
Beef, silverside, pot-roasted, lean|MAC|193|34|0|0|6.3|2.5|0|0.1
Beef, silverside, pot-roasted, lean and fat|MAC|247|31|0|0|13.7|5.6|0|0.1
Beef, silverside, raw, lean|MAC|134|23.8|0|0|4.3|1.6|0|0.2
Beef, silverside, raw, lean and fat|MAC|215|20.4|0|0|14.8|5.9|0|0.1
Beef, silverside, salted, boiled, lean|MAC|184|30.4|0|0|6.9|2.5|0|2.6
Beef, silverside, salted, boiled, lean and fat|MAC|224|27.9|0|0|12.5|4.7|0|2.4
Beef, silverside, salted, raw, lean|MAC|140|19.2|0|0|7|2.5|0|1.6
Beef, silverside, salted, raw, lean and fat|MAC|227|16.3|0|0|18|6.8|0|1.4
Beef, sirloin joint, roasted, lean|MAC|188|32.4|0|0|6.5|2.9|0|0.1
Beef, sirloin joint, roasted, lean and fat|MAC|233|29.8|0|0|12.6|5.6|0|0.1
Beef, sirloin steak, fried in corn oil, lean|MAC|189|28.8|0|0|8.2|3.4|0|0.2
Beef, sirloin steak, fried in corn oil, lean and fat|MAC|233|26.8|0|0|14|6|0|0.2
Beef, sirloin steak, from steakhouse, lean|MAC|172|31.5|0|0|5.1|2.2|0|0.2
Beef, sirloin steak, from steakhouse, lean and fat|MAC|215|29.6|0|0|10.7|4.6|0|0.2
Beef, sirloin steak, grilled medium-rare, lean|MAC|176|26.6|0|0|7.7|3.4|0|0.2
Beef, sirloin steak, grilled medium-rare, lean and fat|MAC|213|24.8|0|0|12.6|5.6|0|0.2
Beef, sirloin steak, grilled rare, lean|MAC|166|26.4|0|0|6.7|3|0|0.2
Beef, sirloin steak, grilled rare, lean and fat|MAC|216|25.1|0|0|12.8|5.8|0|0.2
Beef, sirloin steak, grilled well-done, lean|MAC|225|33.9|0|0|9.9|4.4|0|0.2
Beef, sirloin steak, grilled well-done, lean and fat|MAC|257|31.8|0|0|14.4|6.5|0|0.2
Beef, sirloin steak, raw, lean|MAC|135|23.5|0|0|4.5|2|0|0.2
Beef, sirloin steak, raw, lean and fat|MAC|201|21.6|0|0|12.7|5.6|0|0.2
Beef, stewing steak, frozen, stewed, lean|MAC|195|29.7|0|0|8.5|3.1|0|0.1
Beef, stewing steak, frozen, stewed, lean and fat|MAC|212|26.9|0|0|11.6|4.3|0|0.1
Beef, stewing steak, pressure cooked, lean|MAC|199|35.1|0|0|6.5|2.4|0|0.2
Beef, stewing steak, pressure cooked, lean and fat|MAC|217|34|0|0|9|3.4|0|0.2
Beef, stewing steak, raw, lean|MAC|122|22.6|0|0|3.5|1.4|0|0.2
Beef, stewing steak, raw, lean and fat|MAC|146|22.1|0|0|6.4|2.6|0|0.2
Beef, stewing steak, stewed, lean|MAC|185|32|0|0|6.3|2.3|0|0.1
Beef, stewing steak, stewed, lean and fat|MAC|203|29.2|0|0|9.6|3.7|0|0.1
Beef, stir-fried with green peppers, homemade|MR|145|11.8|6.1|3.8|8|2.7|0.8|0.5
Beef, topside, microwaved, lean|MAC|181|35|0|0|4.6|1.9|0|0.2
Beef, topside, microwaved, lean and fat|MAC|228|32.1|0|0|11.1|4.7|0|0.1
Beef, topside, raw, lean|MAC|116|23|0|0|2.7|1.1|0|0.2
Beef, topside, raw, lean and fat|MAC|198|20.4|0|0|12.9|5.4|0|0.2
Beef, topside, roasted medium-rare, lean|MAC|175|32.2|0|0|5.1|2.1|0|0.2
Beef, topside, roasted medium-rare, lean and fat|MAC|222|29.9|0|0|11.4|4.8|0|0.2
Beef, topside, roasted well-done, lean|MAC|202|36.2|0|0|6.3|2.6|0|0.2
Beef, topside, roasted well-done, lean and fat|MAC|244|32.8|0|0|12.5|5.2|0|0.1
Beer, bitter, average (<4% ABV)|QA|30|0.3|2.2|2.2|0|0|0|0
Beer, bitter, best, premium|QA|33|0.3|2.2|2.2|0|0|0|0
Beer, bitter, strong (>5% ABV)|QA|42|0.3|2.2|2.2|0|0|0|0
Beetroot, cooked in unsalted water|DG|53|1.6|11.6|10.9|0.3|0.1|2.6|0.1
Beetroot, pickled, drained|DG|28|1.2|5.6|5.6|0.2|0|1.7|0.3
Beetroot, raw|DG|36|1.7|7.6|7|0.1|0|1.9|0.2
Bele, raw|JA|67|15.3|0|0|0.7||0|
Betel leaves, fresh|H|61|6.4|8.6||0.1|||0
Betel nuts|GA|339|5.2|56.7||10.2|||0.2
Bhaji, aubergine and potato, homemade|DR|135|1.8|13.4|3.2|8.8|0.6|1.4|0
Bhaji, aubergine, pea, potato and cauliflower, homemade|DR|72|2.9|10.7|4.3|2.5|0.2|2.5|0
Bhaji, cabbage and pea, with butter ghee, homemade|DR|177|3.4|9.7|7.1|14.2|8.3|4.8|0.6
Bhaji, cabbage and pea, with rapeseed oil, homemade|DR|180|3.4|9.7|7.1|14.5|1|4.8|0
Bhaji, cabbage and potato, with butter, homemade|DR|98|2.7|9.7|4.9|5.6|3.5|4.1|0.1
Bhaji, cabbage and potato, with rapeseed oil, homemade|DR|106|2.2|9.1|4.7|7|0.9|2.6|0
Bhaji, cabbage and potato, with vegetable oil|DR|108|2.7|9.6|4.9|6.8|0.5|4.1|0
Bhaji, cabbage and spinach|DR|198|3.6|7.8|3.8|17.1|1.8|3|1.2
Bhaji, cabbage, homemade|DR|77|2.8|6.8|5.9|4.5|0.3|4.4|0
Bhaji, carrot, potato and pea, with butter, homemade|DR|116|2.2|12.9|6.8|6.6|4|4.1|0.2
Bhaji, carrot, potato and pea, with vegetable oil, homemade|DR|128|2.1|12.9|6.7|7.9|0.6|4.1|0
Bhaji, cauliflower and potato, homemade|DR|106|3.3|10.1|2.8|6.8|0.5|2.3|0
Bhaji, cauliflower and vegetable, homemade|DR|117|3.1|6.6|4|9.1|5.3|2|0.2
Bhaji, cauliflower, homemade|DR|211|2.9|5.5|3.8|20.1|9.2|2.2|0
Bhaji, cauliflower, potato and pea, with butter|DR|145|3.5|8.2|2.5|11.3|7.1|1.9|1
Bhaji, cauliflower, potato and pea, with vegetable oil|DR|166|3.4|8.2|2.5|13.7|1.5|1.9|0.8
Bhaji, green bean|DR|91|2.2|5|4.1|7.6|0.7|2.1|1.2
Bhaji, karela, with butter ghee, homemade|DR|103|1.8|1.2|0|10.6|6.6|2.4|
Bhaji, karela, with vegetable oil, homemade|DR|103|1.8|1.2|0|10.6|1.1|2.4|
Bhaji, mushroom, homemade|DR|168|1.2|4.1|3.2|16.6|1.1|1.5|0
Bhaji, mustard leaves and spinach, homemade|DR|84|3.1|3.8|1.6|6.5|3.8||0.3
Bhaji, mustard leaves, homemade|DR|85|3|4.6|1.3|6.3|3||0.2
Bhaji, okra, Bangladeshi, with butter ghee, homemade|DR|97|2.4|7.7|5.6|6.2|3.5|3.3|0
Bhaji, okra, Bangladeshi, with vegetable oil, homemade|DR|97|2.4|7.7|5.6|6.4|0.6|3.3|0
Bhaji, okra, Islami, homemade|DR|201|4.6|8.9|7|17.1|1.4|5.9|0.2
Bhaji, pea, homemade|DR|363|5|9.3|3.2|34.6|21.6|3.8|0.8
Bhaji, potato and fenugreek leaves, homemade|DR|222|3.7|18.8||15.9|||0.1
Bhaji, potato and green pepper, homemade|DR|134|1.5|12.7|2.6|9|0.6|1.6|0
Bhaji, potato and onion, homemade|DR|162|2.1|16.7|3.4|10.1|6.3|2.6|0.2
Bhaji, potato, onion and mushroom, homemade|DR|211|1.7|12.1|3.5|17.3|1.2|2.2|0
Bhaji, potato, spinach and cauliflower, homemade|DR|169|2.2|7.1|1.6|15.1|9.6|1.4|0.1
Bhaji, potato, with butter ghee, homemade|DR|161|2.2|16.6|1.5|9.8|5.7|2.1|0
Bhaji, potato, with vegetable oil, homemade|DR|161|2.2|16.6|1.5|10|0.7|2.1|0
Bhaji, spinach and potato, homemade|DR|192|3.6|13.4|1.6|14.1|1|2.4|0.3
Bhaji, spinach, homemade|DR|83|3.3|2.5|2.1|6.9|3.8|2.4|0.5
Bhaji, turnip and onion, homemade|DR|126|1.2|7.1|5.9|10.6|6.2|2.2|0
Bhaji, turnip, homemade|DR|179|1.3|6.5|5.4|16.4|9.6|2.6|0
Bhaji, vegetable, Punjabi, with butter|DR|108|3.5|8.2|5.5|7.2|4.3|3.2|1.1
Bhaji, vegetable, Punjabi, with vegetable oil|DR|120|3.5|8.2|5.5|8.6|1|3.2|1
Bhaji, vegetable, with butter, homemade|DR|185|1.9|10.3|4.7|15.3|9.5|2.4|0.4
Bhaji, vegetable, with rapeseed oil, homemade|DR|213|1.8|10.1|4.6|18.5|1.6|2.4|0
Biryani, chicken, takeaway|MR|163|8.5|16.6|0.9|7.4|2|1.2|0.7
Biscuits, cheese flavoured|AM|494|10.5|53.2|2.7|28.1|11.7|4.5|2.2
Biscuits, cookies, chocolate chip, American style|AM|440|5.2|60.6|40.5|21.3|9.6|2.5|1.1
Biscuits, cookies, chocolate chip, standard|AM|471|5.4|60|30|24.9|12.2|3|0.7
Biscuits, digestive, half coated in chocolate|AM|488|6.3|61.8|24.3|25.7|12.7|2.1|0.9
Biscuits, digestive, plain|AM|463|6.2|65.6|17.5|21.3|7.7|3.8|1.4
Biscuits, digestive, with oats, plain|AM|480|6.4|66.4|25.9|22.9|5.9|7.2|0.8
Biscuits, fully coated with chocolate|AM|506|6.4|62.8|39.3|27.2|15.1|1.7|0.6
Biscuits, fully coated with chocolate, with cream|AM|496|5.2|59|37.4|28.2|15.8|3.1|0.4
Biscuits, fully coated with chocolate, with marshmallow|AM|413|4.5|59.9|41.4|19|10.6|2.7|0.3
Biscuits, ginger nuts|AM|443|4.8|75.3|31.3|15.7|7.3|2.2|1.1
Biscuits, gingernut, homemade|AM|459|4.5|70|32.6|19.8|12.3|2.1|1.6
Biscuits, iced|AM|406|4.8|77.1|44.6|10.8|5|0.6|0.7
Biscuits, jam filled|AM|428|5.2|74|33|14.4|6.8|1.2|0.4
Biscuits, plain, reduced fat|AM|432|6.6|75.7|21.2|13.5|4.3|4.4|1.2
Biscuits, sandwich, cream|AM|477|5|65.8|29.9|23.3|13.3|3.1|0.5
Biscuits, semi-sweet|AM|444|6.4|75.4|20.3|15.1|5.1|2.7|0.9
Biscuits, short or sweet, half coated in chocolate|AM|506|6|70.3|35.5|24.2|12.5|1.4|0.6
Biscuits, short, sweet|AM|479|5.6|71.7|23.8|20.9|10.1|2.2|1
Black gram, chilki urad dahl, dried, split, boiled in unsalted water|DB|90|8|13.6|0.3|0.4|0.1||0
Black gram, chilki urad dahl, split, dried, raw|DB|287|26|42.5|1.3|1.4|0.2||0.1
Black gram, duhli urad dahl, split, dried, boiled in unsalted water|DB|96|8.1|15.1|0.3|0.4|0.1||0
Black gram, duhli urad dahl, split, dried, raw|DB|298|27.2|44|1.3|1.4|0.2||0.1
Black gram, urad gram, whole, dried, boiled in unsalted water|DB|89|7.8|13.6|0.3|0.4|0.1||0
Black gram, urad gram, whole, dried, raw|DB|275|24.9|40.8|1.3|1.4|0.2||0.1
Black pudding, dry-fried|MI|297|10.3|16.6|0.2|21.5|8.5|0.2|2.4
Black pudding, raw|MI|277|9.1|14.8|0.2|20.6|7.7||2.1
Blackberries, raw|FA|27|1.1|5.6|5.6|0.2|0|3.4|0
Blackberries, stewed with sugar|FA|56|0.7|13.8|13.8|0.2|0|2.4|0
Blackberries, stewed without sugar|FA|21|0.8|4.4|4.4|0.2|0|2.6|0
Blackberry and apple, stewed with sugar|FA|63|0.4|15.8|15.8|0.2|0|1.8|0
Blackberry and apple, stewed without sugar|F|28|0.5|6.4|6.4|0.2|0|1.9|0
Blackcurrant juice drink/squash, diluted|PCC|27|0|7.2|7.2|0|0|0|0
Blackcurrant juice drink/squash, undiluted|PCC|204|0.1|54.2|54.2|0|0|0|0
Blackcurrants, raw|FA|28|0.9|6.6|6.6|0|0|3.6|0
Blackcurrants, stewed with sugar|FA|58|0.7|15|15|0|0|2.8|0
Blackcurrants, stewed without sugar|FA|24|0.8|5.6|5.6|0|0|3.1|0
Blancmange, homemade|BR|96|3.3|18.1|11.7|1.6|1|0|0.1
Bloater, flesh only, grilled|JC|251|23.5|0|0|17.4|4.4|0|1.8
Bloater, flesh only, grilled, weighed with bones and skin|JC|163|15.3|0|0|11.3|2.9|0|1.1
Blueberries|FA|40|0.9|9.1|9.1|0.2|0|1.5|0
Boal, raw|JA|86|15.4|0|0|2.7||0|
Bolognese sauce (with meat), homemade|MR|161|11.8|2.8|2.6|11.6|4.2|0.7|0.5
Bolognese sauce (with meat), made with extra lean minced beef, homemade|MR|108|13|2.8|2.6|4.9|1.5|0.6|0.5
Bombay duck|JA|283|61.7|0|0|4||0|
Bombay mix|SN|503|18.8|35.1|2.3|32.9|4|8.8|1.6
Bouillabaisse, homemade|WAA|139|11.3|2|1.7|10.5|1.3|0.4|0.1
Bounty bar and own brand equivalents|SEA|480|3.7|61|50.4|26.3|20.5|3.2|0.5
Brain, lamb, boiled|MG|126|11.6|0|0|8.8|2|0|0.5
Bran, wheat|AA|186|14.8|20.6|2.3|5.5|0.9|41.3|0
Brawn|MI|153|12.4|0|0|11.5||0|1.9
Brazil nuts, kernel only|GA|683|14.3|3.1|2.4|68.2|17.4|4.3|0
Brazil nuts, kernel only, weighed with shells|GA|314|6.5|1.4|1.1|31.4|8|2|0
Bread rolls, brown, soft|AG|236|9.9|44.8|2.8|3.2|1.1|4.3|1
Bread rolls, malted wheat|AG|238|10|42.7|3|4.2|1.1|4.4|0.9
Bread rolls, white, crusty|AG|262|9.2|54.9|2.7|2.2|0.5|2.9|1
Bread rolls, wholemeal|AG|244|10.4|46.1|2.6|3.3|0.8|5.5|1
Bread sauce, made with semi-skimmed milk, HOMEMADE|WCD|97|4|15.6|5.4|2.5|1.4||0.2
Bread sauce, made with skimmed milk, homemade|WCD|88|4.2|15.5|5.1|1.4|0.4|0.5|0.4
Bread sauce, made with whole milk, homemade|WCD|108|4.1|15.4|5|3.7|1.9|0.5|0.4
Bread, brown, average|AF|207|7.9|42.1|3.4|2|0.4|5|1
Bread, ciabatta|AF|271|10.2|52|3.1|3.9|0.6|3.3|0.9
Bread, garlic and herb, retail|AF|348|7|45.1|2.9|16.7|8.6|2.7|1.2
Bread, malt, fruited|AF|295|7.8|64.9|22.6|2.3|0.5|3.5|0.6
Bread, malted wheat|AF|237|9.6|47.4|2.9|2.3|0.6|5.3|1
Bread, naan, peshwari naan, takeaway and retail|AF|251|7.6|39.8|1.6|7.9|3.1|5.6|1
Bread, naan, retail|AF|285|7.8|50.2|3.1|7.3|1|2.9|0.9
Bread, pitta, white|AF|255|9.1|55.1|3|1.3|0.2|2.3|1
Bread, seeded|AF|270|9.9|43.8|3.8|7.4|1|6.2|0.9
Bread, wheatgerm|AF|220|11.1|39.5|3.8|3.1|0.7|5.7|1
Bread, white, crusty bloomer, unsliced, fresh, large|AF|247|9.2|52.3|2.8|1.6|0.4|2.8|1
Bread, white, Danish style|AF|228|9.1|44.5|3|2.7|0.5|3.1|1
Bread, white, farmhouse or split tin|AF|241|9|49.9|2.9|2|0.5|2.9|1
Bread, white, French stick|AF|263|9|56.1|2.8|1.9|0.3|3.3|1
Bread, white, premium|AF|230|8.3|47|2.7|2.3||2.8|1
Bread, white, sliced|AF|219|7.9|46.1|3.4|1.6|0.3|2.5|1
Bread, wholemeal, average|AF|217|9.4|42|2.8|2.5|0.5|7|1
Bread, wholemeal, toasted|AF|255|11.2|49.2|3.2|2.9|0.5|8.2|1.2
Breadfruit, boiled in unsalted water|DG|119|1.6|29|1.5|0.4|||0
Breadfruit, raw|DG|95|1.3|23.1|1.2|0.3|||0
Breadnut seeds, dried|G|367|8.6|73.8||1.7|0.5|14.9|0.1
Breadsticks, plain|AM|389|10.9|72.9|3.3|8.1|6|3.7|2
Breakfast cereal, bran flakes, fortified|AI|333|9.6|73.3|21|2.2|0.3|13.4|0.9
Breakfast cereal, bran type cereal, fortified|AI|267|12.4|49.7|20|3.4|0.5|24.6|0.9
Breakfast cereal, cornflakes, crunchy / honey nut coated, fortified|AI|384|5.3|86.6|37.4|4.2|0.7|3.8|0.9
Breakfast cereal, cornflakes, fortified|AI|376|7.1|90.9|7.3|0.8|0.1|2.6|1.1
Breakfast cereal, cornflakes, frosted, fortified|AI|350|4.7|87|38.3|0.5|0.1|2|0.8
Breakfast cereal, cornflakes, unfortified|AI|378|7.1|91.4|3|0.8|0.1|2.6|1
Breakfast cereal, crunchy clusters type, without nuts, unfortified|AI|399|7.2|71|25.3|11.6|4.2|7.2|0.1
Breakfast cereal, crunchy/crispy muesli type cereal, with nuts, unfortified|AI|450|8.4|61.9|23.1|20.5|4.6|7.9|0.3
Breakfast cereal, fruit and fibre type, fortified|AI|348|8|70.3|26.2|5.8|2.7|8.6|0.9
Breakfast cereal, honey loops and hoops, including Honey and Nut Cheerios, fortified|AI|349|6.6|78.7|34.7|3.1|0.7|4.3|0.7
Breakfast cereal, instant hot oat, plain, raw, fortified|AI|352|11|64.6|0.5|7.3|1.2|8.5|0
Breakfast cereal, malted flake, fortified|AI|373|11.8|83.4|17.2|1.4|0.3|3|1
Breakfast cereal, malted wheat, fortified|AI|339|8.7|75.7|20.3|2.3|0.3|8.6|0.6
Breakfast cereal, Oat, instant, flavoured, unfortified, made up with semi-skimmed milk|AI|98|4.4|15.6|7.8|2.4|1.1|1|0.2
Breakfast cereal, oat, instant, plain, fortified, cooked, made up with semi-skimmed milk|AI|95|4.9|14.2|4.2|2.5|1.1|2|0.1
Breakfast cereal, puffed wheat, honey coated, fortified|AI|355|4.7|86.8|36.8|1.2|0.2|3.1|0.1
Breakfast cereal, puffed wheat, unfortified|AI|341|13.2|72|0.2|2|0.3|7.8|0
Breakfast cereal, rice, chocolate flavoured, fortified|AI|375|4.6|89.6|37.7|2.3|1.2|2|0.8
Breakfast cereal, rice, toasted/crisp, fortified|AI|374|5.7|91.2|12.4|1|0.2|0.7|0.9
Breakfast cereal, Ricicles, Kellogg's|AI|377|3.8|95.4|39.1|0.4|0.1|0.3|1.2
Breakfast cereal, shredded wheat type with fruit, unfortified|AI|326|8.4|74|18.7|1.7|0.3|8.8|0.1
Breakfast cereal, shredded wheat type, unfortified|AI|333|10.9|71.2|0.6|2.5|0.3|12.2|0
Breakfast cereal, Shredded Wheat, honey nut, Nestle|AI|361|9.8|72.8|19.6|5.4|1.8|9.2|0
Breakfast cereal, wheat and multigrain, chocolate flavoured, fortified|AI|375|6.5|83.2|30.5|4.1|1.4|6.3|0.5
Breakfast cereal, wheat biscuits, Weetabix type, fortified|AI|332|10.5|72.7|3.9|1.9|0.3|9.7|0.7
Breakfast cereal, wheat biscuits, Weetabix type, unfortified|AI|332|10.5|72.7|3.9|1.9|0.3|9.7|0.7
Bream, Sea, raw|JA|96|17.5|0|0|2.9||0|0.3
Broccoli in cheese sauce, made with semi-skimmed milk, homemade|DR|118|7.3|5.9|3|7.5|4.5|2.7|0.3
Broccoli in cheese sauce, made with skimmed milk, homemade|DR|114|7.3|5.9|3|6.9|4.2|2.5|0.3
Broccoli in cheese sauce, made with whole milk, homemade|DR|124|7.3|5.8|2.9|8.2|5|2.5|0.3
Broccoli, green, boiled in salted water|DG|28|3.3|2.8|1.6|0.5|0.1|2.8|0.4
Broccoli, green, boiled in unsalted water|DG|28|3.3|2.8|1.6|0.5|0.1|2.8|0
Broccoli, green, raw|DG|34|4.3|3.2|1.9|0.6|0.2|4|0
Broccoli, green, steamed|DG|34|4.1|3.5|2|0.5|0.1|3.8|0
Broccoli, purple sprouting, boiled in unsalted water|DG|19|2.1|1.3|0.9|0.6|0.1|2.3|0
Broccoli, purple sprouting, raw|DG|35|3.9|2.6|2.1|1.1|0.2|3.5|0
Brown fruity sauce|WCN|98|1.2|22.2|19.6|0.1|0|0.7|1.3
Brown sauce, reduced salt/sugar|WCN|88|0.7|20|14.1|0.1|0|0.7|1
Brussels sprouts, boiled in unsalted water|DG|32|3.1|4.2|3.7|0.4|0.1|3.2|0
Brussels sprouts, raw|DG|42|3.5|4.1|3.1|1.4|0.3|4.1|0
Bubble and squeak, fried in rapeseed oil, homemade|DR|126|1.7|10.1|1.6|9|0.6|1.9|0
Bubble and squeak, fried in sunflower oil, homemade|DR|128|1.7|10.2|1.6|9.1|1.1|1.9|0
Buckwheat, groats|AA|364|8.1|84.9|0.4|1.5||2.1|0
Build up, powder, shake, assorted flavours|PAA|325|20.5|63|62|0.7|0.4|8.2|0.6
Build-up powder, soup, assorted flavours|PAA|407|14.4|57.3|14.3|14.9|4.6|6.5|2.5
Burger, beef, 62-85% beef, raw|MBG|219|15.9|4.9|2.7|15.2|5.7|0.7|0.8
Burger, beef, 62-85%, beef, grilled|MBG|229|18.3|8.5|2.1|13.8|5.2|0.6|1.1
Burger, beef, 98-99% beef, fried in vegetable oil|MBG|329|28.5|0.1|0.1|23.9|10.7|0.7|1.2
Burger, beef, 98-99% beef, grilled|MBG|326|26.5|0.1|0.1|24.4|10.9|0.7|1
Burger, beef, 98-99% beef, raw|MBG|291|17.1|0.1|0.1|24.7|10.7|0.5|0.7
Burger, beef, fried in rapeseed oil, homemade|MR|297|23.9|1.1|0.8|21.9|8.3|0.3|0.3
Burger, beef, grilled, homemade|MR|288|25|1.1|0.9|20.3|8.5|0.3|0.3
Burger, beef, with bun, fried in rapeseed oil, homemade|MR|291|21|10.3|1.1|18.6|6.9|0.2|0.5
Burger, beef, with bun, grilled, homemade|MR|283|21.9|10.3|1.1|17.4|7.1|0.4|0.5
Burger, Big Mac, takeaway|MBG|232|13.1|20.9|3.9|11.2|4.7|1.9|1
Burger, cheeseburger, takeaway|MBG|254|13.6|28.3|5.7|10.4|4.9|1.4|1.4
Burger, chicken, takeaway|MBG|235|12.5|23.4||10.8||1.3|1.4
Burger, chicken/turkey, coated, retail, grilled|MCA|266|14.2|18.7|0.9|15.5|2.6|0.8|1
Burger, hamburger, takeaway|MBG|246|13.5|31.2|6.6|8.3|3.5|1.8|1.2
Burger, Quarter Pounder with cheese, takeaway|MBG|263|16.3|21.2|5.5|13.2|6.8|1.6|1.2
Burger, Whopper, takeaway|MBG|223|10.4|19.2|4.2|12.1|3.3|1.2|0.9
Butter, salted|OA|744|0.6|0.6|0.6|82.2|52.1|0|1.8
Butter, spreadable (75-80% fat)|OA|715|0.4|0.5|0.5|79.1|34.2|0|1.2
Butter, spreadable, light (60% fat)|OA|547|0.5|0.8|0.8|60.2|25.7|0|1.2
Butter, unsalted|OA|744|0.6|0.6|0.6|82.2|52.1|0|0
Butteroil, unsalted|OB|896|0.6|0|0|99.3|65.6|0|0
Cabbage leaves, stuffed with lamb and rice, homemade|MR|100|7.1|8.3|1.6|4.2|1.8|1.5|0.4
Cabbage, average, boiled in unsalted water|DG|17|1.1|2.8|2.8|0.2|0|2.2|0
Cabbage, average, raw|DG|26|1.8|4.4|4.4|0.2|0|3.5|0
Cabbage, Chinese, raw|DG|12|1|1.4|1.4|0.2|0|1.2|0
Cabbage, green, boiled in unsalted water|DG|17|1.5|2.3|2.3|0.2|0|2.2|0
Cabbage, green, raw|DG|27|2.4|4.1|4.1|0.2|0|4.1|0
Cabbage, red, boiled in unsalted water|DG|15|0.8|2.3|2|0.3|0|2.3|0
Cabbage, red, cooked with apple|DR|57|0.9|7.9|7.5|2.6|0.8|0.1|0.1
Cabbage, red, raw|DG|21|1.1|3.7|3.3|0.3|0|2.9|0
Cabbage, white, boiled in unsalted water|DG|16|0.8|3.2|3.2|0.1|0|2.1|0
Cabbage, white, raw|DG|24|1.2|4.8|4.8|0.1|0|3|0
Cake bars, chocolate|AN|430|5|57.5|41.5|21.6|9.9|1.9|0.6
Cake rusks|AM|452|8.7|55.7|24.6|23.1|8.1|1.6|0.9
Cake, battenberg, retail|AN|354|4.4|65.9|56.8|9.9|3.1|1.5|0.3
Cake, carrot, iced, retail|AN|374|4.2|46.8|34.5|20.2|5.1|1.9|0.6
Cake, chocolate fudge|AN|358|5.2|55.7|43.5|14.3|4.6|1.9|0.7
Cake, chocolate, with filling and icing, retail|AN|413|4.5|48.6|36.6|23.7|9.5|2.9|0.6
Cake, fruit, retail|AN|334|4.5|55.2|39.6|12.1|4.6|3|0.5
Cake, fruit, rich, iced, homemade|AN|355|3.7|67|58.9|9.6|4.5|1.3|0.2
Cake, loaf, retail|AN|323|3.3|56.2|33.5|11|3.2|1.4|0.9
Cake, sponge, fatless, homemade|AN|292|9.9|53.9|30.6|5.6|1.6|1.2|0.2
Cake, sponge, homemade|AN|463|6.4|53.1|30.3|26.4|15.7|1.1|1.1
Cake, sponge, soft iced, retail|AN|368|4.8|55|39|15.8|6.2|1.3|0.6
Cake, sponge, with dairy cream and jam, frozen|AN|280|4.3|43.9|24.3|10.9||2.7|0.5
Cake, sponge, with jam and butter cream, retail|AN|354|3.7|55.1|37.6|14.8|7|1.2|0.6
Cake, Swiss rolls, chocolate covered and filled, retail|AN|414|4.5|51|41.2|22.7|11.7|3.1|0.6
Cakes from 'healthy eating' ranges|AN|257|3.3|58.8|47.4|2.5|1.2|2.6|0.2
Cakes, crispie, homemade|AN|460|5.5|73.7|43|18|10.6|2.1|0.4
Cakes, fancy iced, individual, retail|AN|381|3.3|57.6|44.1|16.8|5.9|1.1|0.7
Calamari, coated in batter, baked|JM|288|8.5|25.9|0|17.5|2.1|1.9|3
Callaloo and cho cho, homemade|DR|77|1.9|2.6|2.2|6.6|2.8|1.6|0.3
Callaloo and okra, homemade|DR|73|1.8|2.2|1.9|6.4|2.8|1.6|0.2
Cannelloni, spinach, homemade|DR|140|5.2|15.4|2|6.9|1.8|0.8|0.2
Cannelloni, vegetable, homemade|DR|155|4.9|15.5|2.4|8.5|2.9|0.7|0.2
Caramel bars and sweets, chocolate covered|SEA|493|4.2|70.2|56|23.6|13.8|0.7|0.4
Carbonnade of Beef, homemade|MR|134|12.7|5.2|2.7|6.5|2.1|0.8|0.6
Carp, raw|JA|112|17.5|0|0|4.7|0.9|0|0.1
Carrot juice|DG|24|0.5|5.7|5.7|0.1|0|0.6|0.1
Carrots, old, boiled in unsalted water|DG|29|0.5|6|5.5|0.5|0.2|2.8|0.1
Carrots, old, microwaved|DG|32|0.6|7.5|7.2|0.2|0.1|2.8|0.1
Carrots, old, raw|DG|34|0.5|7.7|7.2|0.4|0.1|3.9|0.1
Carrots, young, boiled in unsalted water|DG|22|0.6|4.4|4.2|0.4|0.1|2.3|0.1
Carrots, young, canned in water, re-heated, drained|DG|20|0.5|4.2|3.7|0.3|0.1|2.6|0
Carrots, young, raw|DG|30|0.7|6|5.6|0.5|0.1|2.4|0.1
Cashew fruit, flesh only|FA|33|0.9|6.8|6.8|0.4|||0
Cashew nuts, kernel only, plain|GA|573|17.7|18.1|4.6|48.2|9.5|3.2|0
Cashew nuts, kernel only, roasted and salted|GA|611|20.5|18.8|5.6|50.9|10.1|4.3|0.7
Cassava, baked|DG|155|0.7|40.1|1.6|0.2|0.1|1.7|0
Cassava, boiled in unsalted water|DG|130|0.5|33.5|1.4|0.2|0.1|1.4|0
Cassava, frozen, raw|DG|140|0.6|36.3|1|0.2|0.1|1.6|0
Cassava, raw|DG|142|0.6|36.8|1.5|0.2|0.1|1.6|0
Cassava, steamed|DG|142|0.6|36.8|1.5|0.2|0.1|1.6|0
Casserole, bean and mixed vegetable, homemade|DR|42|2.7|6.6|3.4|0.7|0.1|1.9|0.1
Casserole, bean and root vegetable, homemade|DR|48|3|8.4|3.2|0.6|0.1|1.8|0.1
Casserole, beef, made with cook-in sauce|MR|137|15|4.8|2.7|6.6|2.8|0.7|0.8
Casserole, pork and apple, homemade|MR|100|11|7.5|4.3|2.9|0.7|0.5|0.4
Casserole, pork, made with cook-in sauce|MR|154|17|4|2.3|7.9|2.7|0.7|0.5
Casserole, rabbit, homemade|MR|97|11.4|2.2|1.1|4.8|1.4|0.6|1
Casserole, sausage, homemade|MR|165|11.9|5.2|2|10.9|3.7|1.6|1.1
Casserole, sweet potato and green banana, homemade|DR|181|1.2|31.2|24.6|6.5|4.1|1.6|0.2
Casserole, vegetable, homemade|DR|52|2.1|10.6|5.1|0.4|0.1|2.4|0.1
Catfish, flesh only, steamed|JA|119|21.4|0|0|3.7|0.5|0|0.3
Catfish, flesh only, steamed, weighed with bones|JA|101|18.2|0|0|3.1|0.4|0|0.2
Catfish, raw|JA|96|17.6|0|0|2.8|0.4|0|0.2
Cauliflower cheese, made with semi-skimmed milk, homemade|DR|97|5.3|6.2|3.2|5.9|3.1|1.3|0.3
Cauliflower cheese, made with skimmed milk, homemade|DR|94|5.3|6.2|3.2|5.6|2.8|1.3|0.3
Cauliflower cheese, made with whole milk, homemade|DR|102|5.3|6.1|3.1|6.4|3.4|1.3|0.3
Cauliflower cheese, retail|DR|88|4.2|5|1.9|5.8||1.6|0.5
Cauliflower in white sauce, made with semi-skimmed milk, homemade|DR|63|2.7|6|3.3|3.2|1.8|1.4|0.1
Cauliflower in white sauce, made with skimmed milk, homemade|DR|58|2.8|6|3.3|2.8|1.5|1.4|0.1
Cauliflower in white sauce, made with whole milk, homemade|DR|72|2.7|6.2|3.2|4.2|2.4|1.4|0.1
Cauliflower with onions and chilli pepper, homemade|DR|55|1.8|4.6|3.3|3.4|0.3|2|0
Cauliflower, boiled in unsalted water|DG|29|1.9|3.5|2.4|0.9|0.2|1.9|0
Cauliflower, raw|DG|30|2.5|4.4|2.9|0.4|0.1|1.8|0
Caviare, bottled in brine, drained|JR|92|10.9|0|0|5.4|0.8|0|5.3
Celeriac, boiled in unsalted water|DG|15|0.9|1.9|1.5|0.5||3.2|0.2
Celeriac, raw|DG|18|1.2|2.3|1.8|0.4||3.7|0.2
Celery, boiled in unsalted water|DG|5.1|0.3|0.8|0.8|0.1|0|0.8|0.1
Celery, raw|DG|9|0.5|1.4|1.4|0.1|0|1.5|0.2
Cereal bars, with fruit and/or nuts, no chocolate, unfortified|AM|354|5.6|62.9|34.3|10.7|3.9|6.2|0.2
Cereal bars, with fruit and/or nuts, with chocolate, unfortified|AM|436|6|66|40.7|18.3|8.4|5.1|0.6
Chapatis, made with fat, retail|AF|328|8.1|48.3|1.8|12.8|||0.8
Chapatis, made without fat|AF|202|7.3|43.7|1.6|1|0.1||0.3
Chard, Swiss, boiled in unsalted water|DG|20|1.9|3.2|0.4|0.1|0||0.5
Chard, Swiss, raw|DG|19|1.8|2.9|0.6|0.2|0||0.5
Cheese and onion rolls, pastry, retail|AT|327|8.2|30.4|3|20|9|2.9|0.8
Cheese pudding, homemade|BV|170|10.6|11.7|3.1|9.3|5|0.3|0.7
Cheese sauce, made with semi-skimmed milk, homemade|WCD|182|8.2|9|4.2|12.8|8|0.7|0.5
Cheese sauce, made with skimmed milk, homemade|WCD|172|8.2|9.1|4.3|11.6|7.2|0.2|0.5
Cheese sauce, made with whole milk, homemade|WCD|197|8.2|8.9|4.1|14.6|9.1|0.2|0.5
Cheese sauce, packet mix, made up with semi-skimmed milk, homemade|WCD|106|5.8|9.7|5.3|5.2|3.3|0.2|1
Cheese sauce, packet mix, made up with skimmed milk, homemade|WCD|79|5.6|9.2|5.3|2.4|||1.1
Cheese sauce, packet mix, made up with whole milk, homemade|WCD|108|5.5|9|5.1|5.7|||1.1
Cheese spread, plain|BL|237|11.3|6.5|6.5|18.6|12.9|0|1.8
Cheese spread, plain, reduced fat|BL|154|15|7.9|7.3|7.2|4.6|0|1.9
Cheese straws/twists, retail|AM|510|14.1|48.3|1.6|30.3|17.5|2.5|2.4
Cheese, Brie, rind only|BL|304|16.5|||26.4|||1.4
Cheese, Brie, with outer rind removed|BL|343|20.3|0|0|29.1|18.2|0|1.4
Cheese, Caerphilly|BL|375|23.2|0.1|0.1|31.3|19.6|0|1.2
Cheese, Camembert|BL|290|21.5|0|0|22.7|14.2|0|1.5
Cheese, Cheddar type, '30% less fat'|BL|314|27.9|0.8|0.1|22.1|13.8|0|1.8
Cheese, Cheddar type, half fat|BL|273|32.7|0|0|15.8|9.9|0|1.7
Cheese, Cheddar, English|BL|416|25.4|0.1|0.1|34.9|21.7|0|1.8
Cheese, cottage, plain|BL|103|9.4|3.1|3.1|6|3.2|0|0.6
Cheese, cottage, plain, reduced fat|BL|68|10.6|3.3|3.3|1.5|1|0|0.5
Cheese, Danish blue|BL|342|20.5|0|0|28.9|19.1|0|3.1
Cheese, Derby|BL|402|24.2|0.1|0.1|33.9|21.2|0|1.5
Cheese, Dolcelatte, rind removed|BL|394|18|0|0|35.8|22.2|0|2.3
Cheese, Double Gloucester|BL|413|24.4|0.1|0.1|35|21.9|0|1.7
Cheese, Edam|BL|341|26.7|0|0|26|15.8|0|2.5
Cheese, Emmental|BL|399|30.2|0|0|30.9|20.6|0|0.5
Cheese, Feta|BL|250|15.6|1.5|1.5|20.2|13.7|0|2.5
Cheese, goats milk, full fat, soft, white rind|BL|320|21.1|1|1|25.8|17.9|0|1.5
Cheese, Gouda|BL|377|25.3|0|0|30.6|20.3|0|2.3
Cheese, Gruyere|BL|409|27.2|0|0|33.3|20.8|0|1.7
Cheese, Halloumi|BL|313|23.9|1.7|1.7|23.5|16.6|0|3
Cheese, hard, average|BL|411|24.9|0.1|0.1|34.5|21.6|0|1.7
Cheese, Lancashire|BL|382|24.1|0.1|0.1|31.7|21|0|1.4
Cheese, Mascarpone|BL|435|4.6|4.3|4.3|44.5|29.5|0|0.2
Cheese, Mozzarella, fresh|BL|257|18.6|0|0|20.3|13.8|0|1
Cheese, Paneer|BL|328|26|0.9|0.9|24.5|15.4|0|0
Cheese, Parmesan, fresh|BL|415|36.2|0.9|0.9|29.7|19.3|0|1.7
Cheese, Port Salut, St Paulin type|BL|333|25.5|0|0|25.7|18.1|0|1.7
Cheese, processed, plain|BL|297|17.8|5|5|23|14.3|0|2.5
Cheese, processed, slices, reduced fat|BL|190|16.7|9.7|7.6|9.6|5.9|0|2
Cheese, processed, smoked|BL|303|20.5|0.2|0.2|24.5|15.1|0|3.2
Cheese, Quark|BL|74|14.6|4|4|0|0|0|0.1
Cheese, Red Leicester|BL|403|25|0.1|0.1|33.6|21.1|0|1.7
Cheese, Red Windsor|BL|401|24.4|0|0|33.7|21.1|0|1.7
Cheese, Ricotta|BL|144|9.4|2|2|11|6.9|0|0.3
Cheese, Roquefort|BL|375|19.7|0|0|32.9|20.7|0|4.2
Cheese, Sage Derby|BL|402|24.2|0.1|0.1|33.9|21.2|0|1.5
Cheese, spreadable, full fat, soft, white|BL|252|5.3|3|3|24.4|16|0|0.7
Cheese, spreadable, medium fat, soft, white|BL|153|9.8|3.5|3.5|11.2|7.4|0|0.7
Cheese, spreadable, soft white, low fat|BL|99|11.9|5|5|3.6|2.4|0|0.7
Cheese, Stilton, blue|BL|410|23.7|0.1|0.1|35|23|0|2
Cheese, Stilton, white|BL|362|19.9|0.1|0.1|31.3|19.6|0|1.9
Cheese, Wensleydale|BL|381|23.7|0.1|0.1|31.8|19.7|0|1.1
Cheese, White Cheshire|BL|380|23.4|0.1|0.1|31.8|21.2|0|1.2
Cheese, white, average|BL|381|23.7|0.1|0.1|31.8|21.1|0|1.3
Cheesecake, fruit, frozen|BR|294|4|35.2|25|16.2|9.4|1|0.4
Cheesecake, fruit, individual|BR|264|6.1|34.5|25.4|12.3|7.5|1.6|0.2
Cheesecake, homemade|BR|325|6.2|25.4|15.5|22.8|13.2|0.6|0.7
Cherries, flesh and skin, raw|FA|63.2|1.2|14.6|14.6|0.4|0.1|1.9|0
Cherries, flesh and skin, raw, weighed with stones|FA|58|1.1|13.4|13.4|0.4|0.1|1.7|0
Cherries, glace|FA|294|0.4|78.1||0|0|0.9|0.1
Cherries, stewed with sugar|FA|82|0.7|21|21|0.1|0|0.7|0
Cherries, stewed with sugar, weighed with stones|FA|71|0.6|18.1|18.1|0.1|0|0.6|0
Cherries, stewed without sugar|FA|42|0.8|10.1|10.1|0.1|0|0.8|0
Cherries, stewed without sugar, weighed with stones|FA|36|0.6|8.6|8.6|0.1|0|0.7|0
Cherries, West Indian, flesh only|FA|24|0.4|5|5|0.4|||0
Chervil, dried|H|237|23.2|37.8||3.9|||0.2
Chestnuts, dried|GA|319|3.7|69|13.2|5.1|0.9|7.7|0.1
Chestnuts, kernel only, raw|GA|170|2|36.6|7|2.7|0.5|4.1|0
Chestnuts, kernel only, raw, weighed with shells|GA|140|1.6|30.4|5.8|2.2|0.4|3.4|0
Chevda/chevra/chewra, homemade|SNC|487|18.6|35.5||31.8|4.7|4.2|0.3
Chicken breast/steak, coated, baked|MCA|234|17.7|15.8|1.1|11.6|1.8|0.8|1.2
Chicken chasseur, homemade|MR|78|13.5|2.3|1.1|1.5|0.3|0.2|0.3
Chicken chasseur, homemade, weighed with bone|MR|69|12|2|1|1.3|0.2|0.2|0.3
Chicken fricassee, homemade|MR|115|10|2.8|1.5|6.1|2.4|0.5|0.7
Chicken fricassee, reduced fat, homemade|MR|101|10.2|3.2|2|4.2|1.2|0.5|0.7
Chicken in white sauce, made with semi-skimmed milk|MR|156|17|5|2.3|7.7|3.4|0.1|0.2
Chicken in white sauce, made with whole milk|MR|168|17|5.2|2.2|9|4.2|0.1|0.2
Chicken pieces, coated, takeaway|MCA|267|18.5|17.6|0|14.1|2.3|1.3|1.3
Chicken portions, battered, deep fried, takeaway|MCA|233|24.8|4.8|0|12.8|3.1|2.9|1.2
Chicken satay, takeaway|MR|191|21.7|3|1.6|10.3|3|2|1.5
Chicken slices|MI|114|23.2|2|0.2|1.5|0.4|0.3|1.5
Chicken soup, cream of, canned, condensed, as served|WAC|43|1.3|3|0.7|2.9|0.4|0|0.6
Chicken wings, marinated, meat and skin, barbecued|MR|274|27.4|4.1|3.6|16.6|4.6|0.5|1
Chicken wings, marinated, meat and skin, barbecued, weighed with bone|MR|179|17.8|2.7|2.3|10.8|3|0.3|0.6
Chicken, breast, casseroled, meat and skin|MCA|184|26.9|0|0|8.5|2.4|0|0.2
Chicken, breast, casseroled, meat and skin, weighed with bone|MCA|165|24.2|0|0|7.6|2.1|0|0.1
Chicken, breast, casseroled, meat only|MCA|160|28.4|0|0|5.2|1.5|0|0.2
Chicken, breast, grilled with skin, meat only|MCA|147|29.8|0|0|3.1|0.9|0|0.2
Chicken, breast, grilled without skin, meat only|MCA|148|32|0|0|2.2|0.6|0|0.1
Chicken, breast, grilled, meat and skin|MCA|173|28.9|0|0|6.4|0.9|0|0.2
Chicken, breast, strips, stir-fried in corn oil|MCA|161|29.7|0|0|4.6||0|0.2
Chicken, corn-fed, raw, dark meat only|MCA|143|19.5|0|0|7.2|2.1|0|0.2
Chicken, corn-fed, raw, light meat only|MCA|118|23|0|0|2.8|0.8|0|0.2
Chicken, corn-fed, raw, meat only|MCA|129|21.4|0|0|4.8|1.4|0|0.2
Chicken, corn-fed, raw, skin only|MCA|514|10.1|0|0|52.7|15.2|0|0.1
Chicken, corn-fed, roasted, dark meat only|MCA|185|24|0|0|9.8|2.8|0|0.2
Chicken, corn-fed, roasted, light meat only|MCA|141|25.8|0|0|4.2|1.2|0|0.2
Chicken, corn-fed, roasted, meat only|MCA|164|24.9|0|0|7.2|2.1|0|0.2
Chicken, dark meat, raw|MCA|109|20.9|0|0|2.8|0.8|0|0.2
Chicken, dark meat, roasted|MCA|196|24.4|0|0|10.9|2.9|0|0.3
Chicken, drumsticks, casseroled, meat and skin|MCA|217|22.3|0|0|14.2|3.8|0|0.2
Chicken, drumsticks, casseroled, meat and skin, weighed with bone|MCA|141|14.5|0|0|9.2|2.6|0|0.1
Chicken, drumsticks, casseroled, meat only|MCA|185|24.3|0|0|9.7|2.6|0|0.2
Chicken, drumsticks, roasted, meat and skin|MCA|185|25.8|0|0|9.1|2.5|0|0.3
Chicken, drumsticks, roasted, meat and skin, weighed with bone|MCA|116|16.2|0|0|5.7|1.5|0|0.2
Chicken, drumsticks, roasted, meat only|MCA|152|26.6|0|0|5.1|1.4|0|0.4
Chicken, leg quarter, casseroled, meat and skin|MCA|217|22.9|0|0|13.9|3.8|0|0.2
Chicken, leg quarter, casseroled, meat and skin, weighed with bone|MCA|137|14.4|0|0|8.8|2.4|0|0.1
Chicken, leg quarter, casseroled, meat only|MCA|176|25|0|0|8.4|2.3|0|0.2
Chicken, leg quarter, raw, meat and skin|MCA|193|18.3|0|0|13.3|3.6|0|0.2
Chicken, leg quarter, raw, meat and skin, weighed with bone|MCA|133|12.6|0|0|9.2|2.5|0|0.1
Chicken, leg quarter, roasted, meat and skin|MCA|236|20.9|0|0|16.9|4.6|0|0.2
Chicken, leg quarter, roasted, meat and skin, weighed with bone|MCA|120|10.7|0|0|8.6|2.3|0|0.1
Chicken, light meat, raw|MCA|106|24|0|0|1.1|0.3|0|0.2
Chicken, light meat, roasted|MCA|153|30.2|0|0|3.6|1|0|0.2
Chicken, meat, average, raw|MCA|108|22.3|0|0|2.1|0.6|0|0.2
Chicken, meat, average, roasted|MCA|177|27.3|0|0|7.5|2.1|0|0.2
Chicken, portions, not coated, deep-fried, meat and skin|MCA|259|26.9|0|0|16.8|4.6|0|0.4
Chicken, portions, not coated, deep-fried, meat and skin, weighed with bone|MCA|179|18.6|0|0|11.6|3.2|0|0.3
Chicken, skin, casseroled|MCA|407|13.4|0|0|39.3|11|0|0.1
Chicken, skin, raw|MCA|474|9.7|0|0|48.3|13.6|0|0.1
Chicken, skin, roasted/grilled, dry|MCA|501|21.5|0|0|46.1|12.9|0|0.2
Chicken, skin, roasted/grilled, moist|MCA|452|17|0|0|42.6|12|0|0.2
Chicken, stir-fried with mushrooms and cashew nuts, homemade|MR|160|18.4|4.8|2.2|7|1.3|0.9|0.8
Chicken, stir-fried with peppers in black bean sauce, homemade|MR|124|19|2.7|2.4|4.2||0.6|0.9
Chicken, stir-fried with rice and vegetables, retail, reheated|MR|132|6.5|17.1|3.9|4.6||1.3|
Chicken, thighs, casseroled, meat and skin|MCA|233|21.5|0|0|16.3|4.4|0|0.2
Chicken, thighs, casseroled, meat and skin, weighed with bone|MCA|193|17.8|0|0|13.5|3.7|0|0.2
Chicken, thighs, casseroled, meat only, diced|MCA|180|25.6|0|0|8.6|2.4|0|0.1
Chicken, whole, corn-fed, raw, meat and skin|MCA|218|18.8|0|0|15.9|4.6|0|0.2
Chicken, whole, corn-fed, raw, meat and skin, weighed with bone|MCA|142|12.2|0|0|10.3|3|0|0.1
Chicken, whole, corn-fed, roasted, meat and skin|MCA|215|24|0|0|13.2|3.8|0|0.2
Chicken, whole, corn-fed, roasted, meat and skin, weighed with bone|MCA|129|14.4|0|0|7.9|2.7|0|0.1
Chicken, whole, raw, meat and skin|MCA|201|19.1|0|0|13.8|3.8|0|0.2
Chicken, whole, raw, meat and skin, weighed with bone|MCA|131|12.4|0|0|9|2.5|0|0.1
Chicken, whole, roasted, meat and skin|MCA|218|26.3|0|0|12.5|3.4|0|0.2
Chicken, whole, roasted, meat and skin, weighed with bone|MCA|138|16.6|0|0|7.9|2.2|0|0.1
Chicken, wing quarter, casseroled, meat and skin|MCA|210|24.4|0|0|12.5|3.5|0|0.2
Chicken, wing quarter, casseroled, meat and skin, weighed with bone|MCA|141|16.3|0|0|8.4|2.3|0|0.1
Chicken, wing quarter, casseroled, meat only|MCA|164|26.9|0|0|6.3|1.7|0|0.2
Chicken, wing quarter, raw, meat and skin|MCA|193|20.3|0|0|12.4|3.5|0|0.2
Chicken, wing quarter, raw, meat and skin, weighed with bone|MCA|127|13.4|0|0|8.2|2.3|0|0.1
Chicken, wing quarter, roasted, meat and skin|MCA|226|24.8|0|0|14.1|3.9|0|0.3
Chicken, wing quarter, roasted, meat and skin, weighed with bone|MCA|120|13.1|0|0|7.5|2.1|0|0.1
Chicken/turkey pasties/slices, puff pastry|MI|289|8.1|23.9|1.2|18.5|9.2|2.9|0.9
Chicken/turkey pieces, coated, baked|MCA|256|14.4|19.6|1.1|13.9|2.1|2.3|0.9
Chicory, pale variety, boiled in unsalted water|DG|7|0.6|2.1|0.5|0.3|0.1|1.1|0
Chicory, pale variety, raw|DG|11|0.5|2.8|0.7|0.6|0.2|0.9|0
Chilli con carne, homemade|MR|120|9.2|4.4|2.9|7.5|2.9|1.1|0.3
Chilli con carne, retail, reheated|MR|96|7.7|7.1|2.7|4.3|1.9|1.4|0.8
Chilli con carne, retail, reheated, with rice|MR|116|5.8|18.1|1.6|2.7|1.2|0.8|0.5
Chilli sauce|WC|40|1.3|7.3|6.9|0.8|0|2.2|3.1
Chilli, bean and lentil, homemade|DR|92|5.3|13.2|3.5|2.5|0.2||0.1
Chilli, Quorn, homemade|DR|83|5.3|6.9|3.5|3.6|0.4|2.6|0.3
Chilli, vegetable, homemade|DR|49|2.5|8.6|3.8|0.8|0.1|2.6|0.3
Chital, raw|JA|90|18.1|0|0|1.9||0|0.1
Chives, fresh|H|27|3.3|1.9|1.9|0.7|0.2|2.5|0
Cho cho fritters, fried in rapeseed oil, homemade|DR|192|4.7|16.6|2.9|12.4|2.1|0.7|0.1
Cho cho, boiled in unsalted water|DG|14|0.5|2.9|2.5|0.1|0|0.9|0
Cho cho, raw|DG|17|0.7|3.7|3.1|0.1|0|1.1|0
Chocolate covered bar with caramel and cereal|SEA|501|5.2|66.2|46.4|25.8|16.3|1.9|0.4
Chocolate covered caramel and biscuit fingers|SEA|495|5|70|45.4|23.6|13.5|2.5|0.5
Chocolate covered wafer biscuit|AM|509|5.5|61.1|45.1|28.6|17.5|2.7|0.2
Chocolate nut spread|SC|549|6.2|60.5|59.7|33|9.3|3|0.1
Chocolate nut sundae|BP|271|2.6|33.5|29.9|15|8.9||0.1
Chocolate spread|SC|575|3.3|59.4|59.4|37.7|8.1|2|0.1
Chocolate, dark, with cr\xE8me or mint fondant centres|SEA|431|3.7|71.9|62.9|16.3|9.8|4.7|0
Chocolate, fancy and filled|SEA|447|4.9|62.9|60|21.3|11.3|1.3|0.2
Chocolate, milk|SEA|519|7.3|56|56|31.1|18.7|2.3|0.2
Chocolate, plain|SEA|510|5|63.5|62.6|28|16.8|2.5|0
Chocolate, white|SEA|529|8|58.3|58.3|30.9|18.4||0.3
Chorizo|MI|395|24|2.4|1.1|32.2|12|1|3.5
Chow mein, beef, retail, reheated|MR|136|6.7|14.7|2.4|6|1.3|1.8|0.5
Chow mein, chicken, takeaway|MR|147|8.5|12.7|0.3|7.2|1.2|1.5|1.2
Chow mein, pork and chicken, homemade|MR|72|9.2|5.8|1.5|1.9|0.8|0.6|0.9
Chutney, apple, homemade|WCG|190|0.8|49.2|48.4|0.2|0|0.7|0
Chutney, mango, sweet|WE|189|0.7|48.3|45.7|0.1|0||3.3
Chutney, tomato|WCG|128|1.2|31|28.1|0.2|0|1.4|1
Chutney, tomato, homemade|WE|166|1|40.8|40.2|0.2|0|1.3|0
Cider, dry|QC|36|0|2.6|2.6|0|0|0|0
Cider, low alcohol|QC|17|0|3.6|3.6|0|0|0|0
Cider, strong|QC|68|0|7.3|7.3|0|0|0|0
Cider, sweet|QC|42|0|4.3|4.3|0|0|0|0
Citrus fruit, soft/easy peelers, flesh only|FA|41|0.7|9.6|9.6|0.2|0|1.5|0
Citrus fruit, soft/easy peelers, flesh only, weighed with peel and pips|FA|32|0.5|7.5|7.5|0.2|0|1.2|0
Cockles, boiled|JM|53|12|0|0|0.6|0.2|0|1.2
Coco fritters, fried in rapeseed oil, homemade|DR|322|4.7|26.1|0.9|22.5||1.9|0.5
Cocoa butter|OE|896|0|0|0|99.5|59|0|0
Cocoa powder|BH|312|18.5|11.5|0|21.7|12.8|12.1|
Cocoa powder, made up with semi-skimmed milk|BH|58|3.7|6.7|6.5|2|1.3|0.2|0.1
Cocoa powder, made up with skimmed milk|BH|46|3.7|6.7|6.5|0.6|0.4|0.2|0.1
Cocoa powder, made up with whole milk|BH|74|3.6|6.6|6.3|3.9|2.4|0.2|0.1
Coconut ice, homemade|SEC|369|1.8|67.1|67.1|12.3|10.5|2.6|0
Coconut milk|GA|22|0.3|4.9|4.9|0.3|0.2|0|0.3
Coconut milk, reduced fat, retail|GA|79|0.7|2|1.1|7.7|6.4|0.1|0
Coconut milk, retail|GA|169|1.1|3.3|2|16.9|14.6|0.4|0
Coconut, desiccated|GA|604|5.6|6.4|6.4|62|53.4|13.7|0.1
Coconut, flesh only, fresh|GA|351|3.2|3.7|3.7|36|31.4|7.3|0
Cod, dried, salted, boiled|JA|138|32.5|0|0|0.9|0.2|0|1
Cod, flesh only, baked|JA|100|23.9|0|0|0.5|0.1|0|0.2
Cod, flesh only, baked, weighed with bones and skin|JA|89|21.3|0|0|0.4|0.1|0|0.2
Cod, flesh only, grilled|JA|106|24.6|0|0|0.8|0.2|0|0.3
Cod, flesh only, microwaved|JA|98|23.5|0|0|0.4|0.1|0|0.3
Cod, flesh only, poached in milk, butter and salt added|JA|94|20.9|0|0|1.1|0.3|0|0.3
Cod, flesh only, poached in milk, butter and salt added, weighed with bones and skin|JA|81|18.2|0|0|1|0.3|0|0.2
Cod, flesh only, raw|JA|75|17.5|0|0|0.6|0.2|0|0.2
Cod, flesh only, salted and smoked, raw|JA|79|18.3|0|0|0.6|0.1|0|1.3
Cod, flesh only, steamed|JA|98|22.8|0|0|0.8|0.2|0|0.3
Cod, flesh only, steamed, weighed with bones and skin|JA|86|19.9|0|0|0.7|0.2|0|0.3
Cod, in batter, baked|JA|229|12.3|19.7|2|11.8|1.7|1.5|1.1
Cod, in batter, fried in dripping, takeaway|JA|240|16.8|10.7|1|14.7|8.2|0.5|0.4
Cod, in batter, fried in rapeseed oil|JA|285|12.6|19.5|1.4|17.9|2.1|1.5|1.1
Cod, in batter, fried in sunflower oil, takeaway|J|240|16.8|19.5|1|14.7|1.7|0.5|0.4
Cod, in batter, fried, takeaway|JA|240|16.8|10.7|1|14.7|7.6|0.5|0.4
Cod, in breadcrumbs, baked|JA|204|13.7|19.8|0.9|8.3|1.3|1.9|0.8
Coffee and chicory essence, with water|PA|9|0.1|2.4|2.3|0|0|0|0
Coffee, cappuccino, latte|P|27|2|3.2|2.4|0.8|0.5|0|0.1
Coffee, infusion, average|PAC|2|0.2|0.3|0.3|0|0|0|0
Coffee, infusion, average, with semi-skimmed milk|PAC|7|0.6|0.7|0.7|0.2|0.1|0|0
Coffee, infusion, average, with single cream|PAC|14|0.4|0.3|0.3|1.2|0.7|0|0
Coffee, infusion, average, with whole milk|PAC|7|0.5|0.5|0.5|0.4|0.3|0|0
Coffee, infusion, strong|PAC|2|0.2|0.3|0|0|0|0|0
Coffee, infusion, weak|PAC|2|0.2|0.3|0|0|0|0|0
Coffee, instant, made up with water|PAC|0|0|0|0|0|0|0|0
Coffee, instant, made up with water and semi-skimmed milk|PAC|7|0.6|0.7|0.7|0.2|0.1|0|0
Coffee, instant, made up with water and whole milk|PAC|8|0.5|0.6|0.5|0.4|0.3|0|0
Coffee, Irish|PAC|125|0.4|2.7|2.5|8.8|5.4|0|0
Coffee, powder, instant|PAA|75|14.6|4.5|0|0|0|0|0.2
Coffeemate, whitener powder|BAR|534|2.1|57.3|9.4|34.5|26|0|1
Cola|PCA|41|0|10.9|10.9|0|0|0|0
Cola, diet|PCA|1|0|0|0|0|0|0|0
Cole leaves, dried, boiled in unsalted water|DG|19|1.7|1.2|0.9|0.8|0.1|2.1|0.2
Coleslaw, not low calorie, retail|DR|173|0.8|6|6|16.3|1.7|1.2|0.7
Coleslaw, with reduced calorie dressing, retail|DR|110|0.9|6.5|6.5|9.1|0.7|1.6|0.5
Coley, flesh only, baked|JA|111|24.4|0|0|1.5|0.3|0|0.2
Coley, flesh only, grilled|JA|105|27.2|0|0|1.4|0.3|0|0.2
Coley, flesh only, poached|JA|114|25|0|0|1.5|0.3|0|0.2
Coley, flesh only, raw|JA|82|18|0|0|1.1|0.2|0|0.2
Coley, flesh only, steamed|JA|105|23|0|0|1.4|0.3|0|0.2
Coley, flesh only, steamed, weighed with bones and skin|JA|95|20.9|0|0|1.3|0.2|0|0.2
Complan powder, original and sweet|PAA|438|15.6|64.8|42.8|14.7|6.5|0|0.5
Complan powder, savoury|PAA|439|16.1|62.5|6.2|15.6|6.6|0.2|2.3
Complan powder, savoury, made up with water|BH|97|3.6|13.9|1.4|3.5|1.5|0|0.5
Complan powder, sweet, made up with semi-skimmed milk|BH|132|6.1|17.8|13|4.5|2.3|0|0.2
Complan powder, sweet, made up with skimmed milk|BH|122|6.1|17.9|13.1|3.4|1.5|0|0.2
Complan powder, sweet, made up with water|BH|98|3.5|14.6|9.6|3.3|1.5|0|0.1
Complan powder, sweet, made up with whole milk|BH|145|6.1|17.7|12.9|6|3.2|0|0.2
Coo-coo, homemade|DR|99|2.4|17.7||1.8|0.6|0.7|0
Cooking fat, compound, not polyunsaturated|BTM|900|0|0|0|100|42.3|0|0
Coq au vin, homemade|MR|188|11|3.3|0.4|11|4.2|0.2|0.4
Coq au vin, homemade, weighed with bone|MR|150|9|2.7|0.3|9|3.4|0.2|0.4
Coriander leaves, dried|H|279|21.8|41.7||4.8|||0.5
Coriander leaves, fresh|H|18|2.1|1.2|0.9|0.5||2.8|0.1
Corn fritters, fried in rapeseed oil, homemade|DR|287|5.8|32.9|4.9|15.2|2.7|2.5|0.4
Corn pudding, homemade|DR|78|4.7|8.9|5.9|2.9|1|1.6|0.1
Corn snacks|SN|526|6|60.8|5.5|30.4|2.8|1.3|2.3
Corned beef hash, homemade|MR|141|10.5|12.3|1.9|5.9|3.3|1.3|0.8
Corned beef, canned|MI|205|25.9|1|1|10.9|5.7|0|2.2
Cornetto type ice cream cone|BP|292|3.5|39.6|27.9|14.4|11|1.2|0.2
Cornish pasty, homemade|MR|287|6.7|27.8|2.3|19.2|7.1|2.5|0.3
Cornish pasty, retail|MR|278|7|24|2.1|17.8|8.5|2.9|1.2
Cornmeal, sifted|AA|368|9.4|73.1||3.3||2.2|0
Coronation chicken, homemade|MR|362|16.6|3.5|3.4|31.4|3.3|0.2|0.3
Coronation chicken, reduced fat, homemade|MR|216|16.6|4.2|2.9|14.8|2|0.2|
Courgette, boiled in unsalted water|DG|15|1.3|1.8|1.7|0.3|0.1|0.8|0
Courgette, dried|DI|280|23.3|41.2|39.4|3.6|0.9|9|0
Courgette, fried in butter|DG|63|2.6|2.6|2.5|4.8|3.1|1.2|0
Courgette, fried in corn oil|DG|63|2.6|2.6|2.5|4.8|0.6|1.2|0
Courgette, fried in rapeseed oil|DG|63|2.6|2.6|2.5|4.8|0.4|1.2|0
Courgette, raw|DG|16|1.3|2.3|2.2|0.2|0.1|0.5|0
Courgette, roasted in rapeseed oil|DG|39|2|3.6|3.4|1.9|0.2|0.8|0
Courgettes with eggs, homemade|DR|112|3.9|2.2|2|9.7|1.7|0.9|0.1
Couscous, plain, cooked|AT|178|7.2|37.5|1|1|0.2|2.2|0
Couscous, plain, raw|AT|364|12|79.2|2.3|2.1|0.3|3.7|0
Crab, brown meat, purchased cooked|JK|145|18.8|0|0|7.8|1.3|0|0.9
Crab, canned in brine, drained|JK|77|18.1|0|0|0.5|0.1|0|1.4
Crab, purchased cooked|JK|115|19.7|0|0|4.1|0.7|0|0.8
Crab, white and brown meat, purchased cooked, weighed with shell|JK|51|8.6|0|0|1.8|0.3|0|0.4
Crab, white meat, purchased cooked|JK|85|20.5|0|0|0.3|0|0|0.8
Cranberries|FA|15|0.4|3.4|3.4|0.1|0|3|0
Cranberry fruit juice drink|PE|45|0|12.1|12.1|0|0|0|0
Crayfish, raw|JK|67|14.9|0|0|0.8|0.1|0|0.4
Cream crackers|AM|445|8.9|69.7|1.5|16.4|7.4|3.9|1
Cream of tartar|WY|239|0|0|0|0|0|0|0
Cream substitute, double|BJS|345|2.6|3.6|3.6|35.7|24.3|0.2|0.1
Cream substitute, single|BJS|158|3.1|4|4|14.5|9.2||0.2
Cream, dairy, extra thick (24% fat)|BJC|236|2.9|3.4|3.4|23.5|15.3|0|0.1
Cream, dairy, UHT, canned spray, 85% cream|BJP|252|1.9|7.2|7.2|24.2|15.2|0|0.1
Cream, dairy, UHT, half fat, canned spray|BJP|196|2.8|7.6|7.4|17.3|10.9|0|0.1
Cream, fresh, clotted|BJC|586|1.6|2.3|2.3|63.5|39.7|0|0
Cream, fresh, double, including Jersey cream|BJC|496|1.6|1.7|1.7|53.7|33.4|0|0.1
Cream, fresh, single|BJC|193|3.3|2.2|2.2|19.1|12.2|0|0.1
Cream, fresh, whipping|BJC|381|2|2.7|2.7|40.3|25.2|0|0.1
Cream, half, fresh|BJC|148|3|4.3|4.3|13.3|8.3|0|0.1
Cr\xE8me caramel, homemade|BR|157|5.1|28.7|28.7|3.3|1.2|0|0.2
Creme caramel, retail|BR|104|3|20.6|18|1.6|0.9||0.2
Creme egg|SEA|425|4|71|58|15.9|9.7|0.5|0.2
Creme fraiche, full fat|BJC|378|2.2|2.4|2.1|40|27.1|0|0.1
Creme fraiche, half fat|BJC|162|2.7|4.4|3|15|10.2|0|0.1
Crispbread, rye|AM|284|8.6|63.4|3.4|1.4|0.2|20|0.7
Croissants|AG|373|8.3|43.3|5.3|19.7|9.8|3.1|0.8
Crumble, fruit, wholemeal, homemade|AS|198|2.5|32.7|21.3|7.3|4.4|2.6|0.2
Crumble, vegetable, with tinned tomatoes, homemade|DR|174|3.1|20.1|4.9|9.6|2.3|1.8|0.2
Crumble, vegetable, with tinned tomatoes, wholemeal, homemade|DR|170|3.6|18.1|5|9.7|2.3|2.8|0.2
Crumble, vegetable, with white sauce, homemade|DR|165|4.9|19.6|4|7.9|2.7|1.9|0.2
Crumble, vegetable, with white sauce, wholemeal, homemade|DR|171|5.4|20.8|4.6|7.9|2.7|2.4|0.4
Crumpets, toasted|AP|207|6.9|45.4|3.1|1|0.1|3.1|2.6
Cucumber, raw, flesh and skin|DG|14|1|1.2|1.2|0.6||0.7|0
Curly kale, boiled in unsalted water|DG|26|2.7|1|0.9|1.3|0.2|3.5|0
Curly kale, raw|DG|33|3.4|1.4|1.3|1.6|0.2|3.1|0.1
Currant buns, toasted|AP|311|8.9|58.4|17.8|6.2|2.1|3.2|0.7
Currants|FA|267|2.3|67.8|67.8|0.4||1.9|0
Curry leaves, fresh|H|97|7.9|13.3||1.3|||
Curry paste|WC|253|4.7|11.3|7|21.3||6.8|3.8
Curry powder|H|233|9.5|26.1||10.8||23|1.1
Curry powder, mixed flavours|H|316|13|34.7||13.9|||1
Curry, almond, homemade|DR|328|5.7|3.3|1.1|33.4|14.2|1.9|0.1
Curry, beef and spinach, homemade|MR|94|11.4|3.6|2.8|4.4|1.3|0.8|0.1
Curry, beef, homemade|MR|209|17.7|1.2|0.6|15.4|2.6|0.1|0.1
Curry, beef, reduced fat, homemade|MR|139|18.8|1.3|0.7|7.1|2.3|1|0.2
Curry, beef, retail, reheated|MR|137|13.5|6.3|4.5|6.6|3.1|2.4|0.5
Curry, beef, retail, reheated, with rice|MR|147|9.5|18.2|2.6|4.6|1.9|1.8|0.4
Curry, bhindi subji, homemade|DR|71|2.9|4.9|4.4|4.6|0.4|7.2|1.1
Curry, black gram, whole and red kidney bean, homemade|DR|94|4.5|8.4|1.2|5|0.4||0.1
Curry, black gram, whole, Bengali, homemade|DR|76|4.4|8.5|1.6|2.8|1.6||0.1
Curry, black gram, whole, Gujerati, homemade|DR|154|8.4|15.3|2.5|6.7|4||0.2
Curry, black-eye bean, homemade|DR|139|8.1|18.4|1|4.4|0.4|2.8|0.1
Curry, black-eye bean, Punjabi, homemade|DR|111|6|13.7|1.1|4|2.5|2.4|
Curry, Bombay potato, homemade|DR|118|1.8|13.8|1.2|6.7|0.5|1.9|0
Curry, cabbage, masala, homemade|DR|83|1.7|8.1|6.4|4.9|0.3|3.2|0.1
Curry, cauliflower and potato, homemade|DR|60|2.6|6.7|2.7|2|0.2|2.1|0
Curry, chick pea dahl and spinach, with butter, homemade|DR|182|6.4|12.9|0.9|12|6.7||0.3
Curry, chick pea dahl and spinach, with vegetable oil, homemade|DR|201|6.3|12.8|0.9|14.2|1||0.1
Curry, chick pea dhal, homemade|DR|152|7.9|17.8|1.9|6.1|0.7||0.1
Curry, chick pea, UK type, homemade|DR|109|5.9|14.3|2.7|3.5|0.3|3.3|0
Curry, chick pea, whole and potato, homemade|DR|119|5.9|12.6|2.1|5.4|0.7|2.4|0
Curry, chick pea, whole and tomato, Gujerati, with butter ghee, homemade|DR|237|7.7|20.1|3.8|14.4|7.6|4.2|0
Curry, chick pea, whole and tomato, Gujerati, with vegetable oil, homemade|DR|238|7.7|20.1|3.8|14.7|1|4.2|0
Curry, chick pea, whole and tomato, Punjabi, with butter, homemade|DR|107|5.6|12.4|1.1|4.3|2|2.9|
Curry, chick pea, whole and tomato, Punjabi, with vegetable oil, homemade|DR|112|5.6|12.4|1.1|4.9|0.5|2.9|
Curry, chick pea, whole, Gujerati type, homemade|DR|183|9.7|21.8|1.2|7.6|0.6|4.7|0.1
Curry, chicken balti, retail|MR|105|10.5|4.8|3.5|5|0.9|2|0.6
Curry, chicken korma, homemade|MR|127|14.6|4.6|2.8|5.1|1.2|0.7|0.2
Curry, chicken tandoori, retail, reheated|MR|214|27.4|2|1|10.8|3.3|0.8|
Curry, chicken tikka masala, retail, reheated|MIG|156|12.4|4.9|3.6|9.8|3.3|1.4|0.6
Curry, chicken vindaloo, homemade|MR|192|18.5|2.6|1.7|12.5|1.2|0.7|0.2
Curry, chicken vindaloo, reduced fat, homemade|MR|121|19.6|2.7|1.8|4.1|0.4|0.3|0.2
Curry, chicken, average, retail, reheated|MR|149|12.1|5.4|4.4|8.9|4|1.5|0.6
Curry, chicken, average, retail, reheated with rice|MR|154|8.5|18.2|2.4|5.8|2.3|1.3|0.5
Curry, chicken, average, takeaway|MR|145|11.7|2.5|1.2|9.8|2.9|2.2|0.9
Curry, chicken, made with cook-in sauce|MR|144|18.6|5.5|3.9|5.4|1|1.5|0.6
Curry, chicken, Thai green, takeaway and restaurant|MR|119|8.8|1.5|0.5|8.7|5.3|2.6|1.4
Curry, courgette and potato, homemade|DR|96|1.8|9.6|1.8|5.9|0.4|1.2|0
Curry, dudhi, kofta, homemade|DR|111|2.6|9.3||6.9|1.9||0
Curry, egg and potato, homemade|DR|138|7.5|6.5|1.5|9.3|1.6|1.1|0.2
Curry, egg, in sweet sauce, UK type, homemade|DR|112|6.3|5.9|3.4|7.3|1.9|0.8|0.2
Curry, egg, with butter, homemade|DR|135|5.4|4.7|3.4|10.6|5.6|1.4|0.3
Curry, egg, with rapeseed oil, homemade|DR|149|5.3|4.7|3.3|12.2|1.5|1.4|0.2
Curry, fish and vegetable, Bangladeshi, homemade|J|118|9.1|1.4|1.1|8.7||0.5|
Curry, fish, Bangladeshi, homemade|JR|125|12.4|1.5|1.2|8|0.8|0.8|
Curry, fish, homemade|JR|139|11.3|1.9|1.9|9.6|1.7|2.1|1.1
Curry, green bean, masala, homemade|DR|130|1.7|4.4|2.6|12.5|0.9|3.1|0
Curry, haddock, Bengali, homemade|JR|263|11.4|4.2|3.2|22|13.8|1.1|0.6
Curry, herring, Bengali, homemade|JR|327|11.4|4.2|3.2|29.6|15.9|1.1|0.7
Curry, karela, homemade|DR|111|1.6|4.6|3.3|9.7|1.4|1.2|0
Curry, lamb biryani, homemade|MR|195|7.1|20.9|2|9.2|1.8|0.6|0.1
Curry, lamb biryani, reduced fat, homemade|MR|150|7.4|21.9|2|3.7|1.3|0.6|0.1
Curry, lamb rogan josh, homemade|MR|149|14.4|3.9|3|9.1|3.6|1.8|0.1
Curry, lamb vindaloo, homemade|MR|199|19.8|2.7|1.8|12.9|5.1|0.9|0.1
Curry, lamb, made with cook-in sauce|MR|242|15.5|5.5|3.9|17.7|7.1|1.5|0.6
Curry, lentil, red/masoor dahl and mung bean dahl, homemade|DR|116|4.8|10.1|0.9|6.7|0.5||0
Curry, lentil, red/masoor dahl and tomato, Punjabi, homemade|DR|93|3.2|8.5|2.4|5.5|2.4|1.3|0
Curry, lentil, red/masoor dahl and tomato, with butter, homemade|DR|104|4.3|10.6|1.1|5.3|3.2|1|0.1
Curry, lentil, red/masoor dahl and tomato, with vegetable oil, homemade|DR|113|4.3|10.6|1.1|6.3|0.5|1|0
Curry, lentil, red/masoor dahl and vegetable, UK type, homemade|DR|112|5.7|14.8|2.4|3.8|0.3|1.8|0
Curry, lentil, red/masoor dahl, mung bean dahl and tomato, homemade|DR|92|4.4|9.7|0.8|4.3|0.5|1.6|
Curry, lentil, red/masoor dahl, Punjabi, homemade|DR|141|7.2|19.3|3.9|4.6|0.4|2|0.1
Curry, lentil, red/masoor dahl, with butter, homemade|DR|161|7.6|19.3|2.2|6.6|3.9|1.9|0.2
Curry, lentil, red/masoor dahl, with vegetable oil, homemade|DR|173|7.6|19.2|2.2|7.9|0.6|1.9|0.1
Curry, lentil, whole/masoor, Gujerati, homemade|DR|137|6.5|17|3.1|5.3|3.6|1.6|0.1
Curry, lentil, whole/masoor, Punjabi, homemade|DR|148|5.7|13.9|1.4|8.3|0.6|1.3|0.1
Curry, mung bean dahl and spinach, homemade|DR|102|7.8|12.3|3|2.9|0.3||0.4
Curry, mung bean dahl and tomato, homemade|DR|95|5.6|11.2|0.8|3.6|0.4|2.6|
Curry, mung bean dahl, Bengali, homemade|DR|74|4.2|7.4|0.5|3.4|2||0.1
Curry, mung bean, whole and turnip leaves, homemade|DR|169|4.4|6.2|0.3|14.4|7.5||0.2
Curry, mung bean, whole, Gujerati, homemade|DR|126|6|13.2|2.5|5.9|0.5|2.7|0
Curry, mung bean, whole, Punjabi, homemade|DR|74|4.2|8.8|1|2.8|1.6|1.9|0.6
Curry, pea and potato, homemade|DR|147|2.5|10.2|2.7|11|0.8|2.8|0.1
Curry, pigeon pea dahl and tomato, homemade|DR|56|2.3|7.3|1.5|2.2|0.2|1.1|0
Curry, pigeon pea dahl with tomatoes and peanuts, homemade|DR|121|6.9|16.9|1|3.3|0.5|3|0
Curry, pigeon pea dahl, with butter, homemade|DR|108|4.6|13.5|2.1|4.7|2.7|2.1|0.1
Curry, pigeon pea dahl, with vegetable oil, homemade|DR|116|4.6|13.5|2.1|5.5|0.4|2.1|0.1
Curry, potato and pea, homemade|DR|92|2.7|13|3.7|3.7|0.3|3.1|0.1
Curry, potato, Gujerati, homemade|DR|94|1.5|11.8|2.1|5.4|0.4|1.4|0.1
Curry, potato, Punjabi, homemade|DR|94|1.8|13.8|2.4|4|2.5|2|0.1
Curry, prawn and mushroom, homemade|J|164|5.7|2.7|1.7|14.3|1|1.1|0.2
Curry, Prawn bhuna, takeaway|JR|120|8.6|1.8|1.2|8.7|1.4|2.5|0.8
Curry, Prawn madras, takeaway|JR|115|7.8|2.5|1.2|8.3|1.4|2.4|0.8
Curry, prawn, takeaway|JR|118|8.2|2.3|1.4|8.5|1.4|2.5|0.8
Curry, red kidney and mung bean, whole, homemade|DR|153|3.9|7.6|0.4|12.1|3|2.1|0.1
Curry, red kidney bean, Gujerati, homemade|DR|107|4|9.7|2.3|6.1|0.4|2.8|0
Curry, red kidney bean, Punjabi, homemade|DR|106|4.7|10.1|1.2|5.6|0.6|3.8|
Curry, spinach and potato, masala, homemade|DR|110|2.2|7.4|4.9|8.2|0.6|1.7|0.1
Curry, Thai, stir-fry vegetable, takeaway and restaurant|DR|101|3.8|3.3|1.6|8.2|4|3.1|1.4
Curry, tinda gourd and potato, homemade|DR|74|1.6|8.5|3.5|3.9|0.6||0.1
Curry, vegetable, frozen mixed vegetables, homemade|DR|90|2.5|7.2|2.9|6.1|0.4||0.1
Curry, vegetable, in sweet sauce, UK type, homemade|DR|51|1.3|7.3|3.9|2.1|0.5|1.3|0
Curry, vegetable, Islami, homemade|DR|81|2.2|8.4|4|4.6|0.3|1.8|0.1
Curry, vegetable, Pakistani, homemade|DR|64|2.3|9.2|3.9|2.6|0.9|2.2|0.1
Curry, vegetable, ready meal, without rice, cooked|DR|94|2.1|8.4|3.4|6|1.9|1.8|0.5
Curry, vegetable, retail, with rice|DR|125|3|20.2|1.9|4.1|1.2|1.5|0.4
Curry, vegetable, West Indian, homemade|DR|60|2.4|4.1|2.1|4|0.4|3.1|0.1
Curry, vegetable, with yogurt, UK type, homemade|DR|64|2.2|4.7|4|4|0.4||0
Custard apple/Bullock's heart, flesh only|FA|70|1.5|16.1|14.9|0.4|||0
Custard, confectioners'|BR|153|6.6|24.8|19|3.8|1.5|0.3|0.2
Custard, egg|BR|95|5.9|10.9|10.9|3.4|1.6|0|0.2
Custard, made up with semi-skimmed milk|BR|95|4|16.4|11.2|2|1.2|0|0.2
Custard, made up with skimmed milk|BR|81|4|16.5|11.3|0.3|0.2|0|0.2
Custard, made up with whole milk|BR|114|4|16.3|11.1|4.2|2.6|0|0.2
Custard, ready to eat, canned and tetra-pak|BR|98|2.7|16.3|12.8|2.9|1.9|0|0.1
Cuttlefish, raw|JM|71|16.1|0|0|0.7|0.2|0|0.9
Dab, raw|JA|74|15.7|0|0|1.2||0|0.2
Dahl, mixed, homemade|DB|60|4.9|9.1|0.5|0.7|0.1|3.1|0.6
Dal Dhokari, homemade|DR|123|5.6|19.2|1.2|3.3|0.5||0.9
Damsons, flesh and skin, raw|FA|38|0.5|9.6|9.6|0|0|1.8|0
Damsons, flesh and skin, raw, weighed with stones|FA|34|0.5|8.6|8.6|0|0|1.6|0
Damsons, stewed with sugar|FA|74|0.4|19.3|19.3|0|0|1.5|0
Damsons, stewed with sugar, weighed with stones|FA|68|0.4|17.6|17.6|0|0|1.4|0
Damsons, stewed without sugar|FA|34|0.5|8.7|8.7|0|0|1.6|0
Damsons, stewed without sugar, weighed with stones|FA|31|0.4|7.9|7.9|0|0|1.5|0
Dates, dried, flesh and skin|FA|235|2.4|58.7|58|0.6|0.3|7.5|0
Dates, dried, flesh and skin, weighed with stones|FA|197|2|49.3|48.7|0.5|0.3|6.3|0
Dates, raw, flesh and skin|FA|124|1.5|31.3|31.3|0.1|0|1.8|0
Dates, raw, flesh and skin, weighed with stones|FA|107|1.3|26.9|26.9|0.1|0|1.5|0
Desserts, dairy, chocolate|BR|214|4.3|26.7|24|10.7|6.3|0|0.2
Devilled kidneys, homemade|MR|129|13.7|1.4|1.5|7.7|3.1|0.3|0.5
Dill, dried|H|253|19.9|42.2|37.6|4.4||13.6|0.5
Dill, fresh|H|25|3.7|0.9|0.8|0.8||2.5|0.1
Dips, sour-cream based, assorted flavours|WCG|360|2.9|4|2|37|||0.8
Dips, sour-cream based, reduced fat|WCG|180|3.9|7.3|3.4|15.2|4.4|0.1|0.4
Doner kebab in pitta bread with salad|MR|248|14.1|12.5|1.1|16|7.5|0.9|
Doner kebabs, meat only|MR|377|23.5|0|0|31.4|15|0|
Dosa, filling, vegetable, homemade|DR|97|1.8|10.2|4.1|6.3|0.7|1.5|1.1
Doughnuts, ring, iced|AP|413|5.8|42.3|16.2|25.7|14.1|2.7|0.8
Doughnuts, with jam|AP|321|5.4|48.4|20.3|13.1|5|1.7|1
Dover sole, raw|JA|89|18.1|0|0|1.8||0|0.3
Dressing, blue cheese|WCG|368|2|9.8|7.7|35.9|6.6|1.3|2.1
Dressing, French|WCG|335|0.3|11.7|6.7|32.2||0.5|1.5
Dressing, French, fat free|WCG|33|0.1|8.7|8.6|0|0|0.5|3
Dressing, French, homemade|WC|680|0.1|0.2|0.2|74.9|10.7|0|0
Dressing, oil and lemon, homemade|WC|652|0.1|3.4|3.4|72.4|4.8|0.1|0
Dressing, thousand island|WCG|210|0.7|15.9|13.4|16.4|2|0.4|1.2
Dressing, yogurt, homemade|WC|72|5.3|7.1|7|2.7|1.7|0.1|0.2
Dried mixed fruit|FA|268|2.3|68.1|68.1|0.4||2.2|0.1
Drinking chocolate powder, made up with semi-skimmed milk|PAA|74|3.7|10.9|10.7|2|1.3||0.1
Drinking chocolate powder, made up with skimmed milk|PAA|62|3.7|10.9|10.8|0.7|0.4||0.1
Drinking chocolate powder, made up with whole milk|PAA|89|3.6|10.8|10.6|3.8|2.4||0.1
Drinking chocolate, powder|PAA|377|6.4|79.7|77.7|5.8|3.4||0.6
Drinking chocolate, powder, reduced fat|PAA|354|6.4|82.1|82.1|2.3|1.4||0.6
Dripping, beef|OF|891|0|0|0|99|50.6|0|0
Drumstick leaves, boiled in unsalted water|DG|70|6.6|11.2||1|||0
Drumstick leaves, raw|DG|72|7.4|9.2||1.5|||0
Drumstick pods, boiled in unsalted water|DG|36|2.1|6.1||0.2|0||0.1
Drumstick pods, raw|DG|37|2.1|7.2||0.2|0||0.1
Duck a l'orange, excluding fat and skin, homemade|MR|122|11.2|4|1|6.5|2.6|0|0.6
Duck a l'orange, including fat and skin, homemade|MR|236|9.8|3.7|0.9|20|6.5|0|0.6
Duck with pineapple, homemade|MR|313|13.8|6.7|4.9|25.5|7.6|0.3|0.7
Duck, crispy, chinese style, meat and skin|MCC|331|27.9|0.3|0|24.2|7.2|0|1.1
Duck, meat only, raw|MCC|137|19.7|0|0|6.5|2|0|0.3
Duck, raw, meat only, weighed with fat, skin and bone|MCC|38|5.5|0|0|1.8|0.6|0|0.1
Duck, raw, meat, fat and skin|MCC|388|13.1|0|0|37.3|10.7|0|0.2
Duck, roasted, meat only|MCC|195|25.3|0|0|10.4|3.3|0|0.2
Duck, roasted, meat only, weighed with fat, skin and bone|MCC|41|5.3|0|0|2.2|0.7|0|0.1
Duck, roasted, meat, fat and skin|MCC|423|20|0|0|38.1|11.4|0|0.2
Dumplings, homemade|AT|211|2.7|25.4|0.2|11.7|6.6|1.2|0.3
Durian, flesh only|FA|136|2.4|28.4|23.2|1.4|||0
Eccles cakes, retail|AN|365|4.4|48.8|34|18.3|9.4|3.6|0.6
Eel, conger, flesh only, grilled|JA|137|21.7|0|0|5.5||0|0.2
Eel, conger, flesh only, grilled, weighed with bones and skin|JA|71|11.3|0|0|2.9||0|0.1
Eel, conger, flesh only, raw|JA|114|18.1|0|0|4.6||0|0.1
Eel, yellow, raw|JC|168|16.6|0|0|11.3|2.9|0|0.2
Egg fu yung|CDE|229|10.2|2.5|1.9|19.3|2.5|1.2|0.6
Egg nog, homemade|QI|98|4|9.6|9.6|2.3|1.1|0|0.1
Eggs, chicken, scrambled, with semi-skimmed milk|CD|237|11|0.7|0.7|21.2|10.8|0.1|0.6
Eggs, chicken, white, boiled|CA|52|13|0|0|0|0|0|0.4
Eggs, chicken, white, dried|CA|327|81.7|0|0|0|0|0|3.5
Eggs, chicken, white, raw|CA|43|10.8|0|0|0|0|0|0.5
Eggs, chicken, whole, boiled|CA|143|14.1|0|0|9.6|2.7|0|0.4
Eggs, chicken, whole, dried|CA|507|48.6|0|0|34.7|9.7|0|1.5
Eggs, chicken, whole, fried in sunflower oil|CA|200|14.7|0|0|15.7|3.4|0|0.4
Eggs, chicken, whole, fried, without fat|CA|167|16|0|0|11.4|3.2|0|0.5
Eggs, chicken, whole, poached|CA|149|13.3|0|0|10.6|3|0|0.3
Eggs, chicken, whole, raw|CA|131|12.6|0|0|9|2.5|0|0.4
Eggs, chicken, whole, scrambled, without milk|CA|152|14.6|0|0|10.4|2.9|0|0.4
Eggs, chicken, yolk, boiled|CA|360|16.7|0|0|32.6|9.2|0|0.1
Eggs, chicken, yolk, raw|CA|347|16.4|0|0|31.3|8.8|0|0.1
Eggs, duck, boiled and salted|CA|198|14.6|0|0|15.5|3.8|0|4.2
Eggs, duck, whole, raw|CA|163|14.3|0|0|11.8|2.9|0|0.3
Eggs, quail, whole, raw|CA|151|12.9|0|0|11.1|3.1|0|
Eggs, turkey, whole, raw|CA|165|13.7|0|0|12.2|3.7|0|
Elderberries, whole fruit|FA|35|0.7|7.4|7.4|0.5|||0
Enchiladas, beef, homemade|MR|153|9.6|11.1|2.7|8.2|3.5|0.5|0.5
Endive, raw|DG|13|1.8|1|1|0.2|0.1|2|0
Energy drink, carbonated|PCA|42|0|11.1|11.1|0|0|0|0.2
Faggots in gravy, retail, reheated|MR|148|8.2|12.6|1.7|7.5|2.5|0.2|1.4
Fajita, chicken, meat only, takeaway and restaurant|MR|125|16.8|0.3|0|6.3|2.1|0.8|0.8
Falafel, fried in rapeseed oil, homemade|DR|183|6.4|15.9|2.7|11.2|0.7|3.5|0.2
Fat spread, low fat (26-39%), not polyunsaturated, including dairy type|OA|354|0.2|0.7|0.4|39|9.8|0|1.7
Fat spread, low fat (26-39%), not polyunsaturated, with olive oil|OA|353|0.1|0.5|0.5|38.9|8.9|0|1.2
Fat spread, low fat (26-39%), polyunsaturated|OA|339|0|1.8|1.3|36.9|8.6|0|1.2
Fat spread, reduced fat (41-62%), not polyunsaturated|OA|552|0.4|1.3|1.3|60.6|15.6|0|1.7
Fat spread, reduced fat (41-62%), not polyunsaturated, with olive oil|OA|537|0.2|1.1|1.1|59.1|13.2|0|1.4
Fat spread, reduced fat (41-62%), polyunsaturated|OA|533|0|0|0|59.2|13.2|0|1.5
Fat spread, reduced fat (62-75%), not polyunsaturated|OA|660|0.3|0|0|73.2|24.4|0|1.9
Fat spread, reduced fat (62-75%), polyunsaturated|OA|620|0.4|0.6|0.6|68.5|15|0|1.5
Feijoa, flesh only|FA|47|0.9|10.3|10|0.5|||0
Fennel, Florence, boiled in unsalted water|DG|11|0.9|1.5|1.4|0.2|0|2.3|0
Fennel, Florence, raw|DG|12|0.9|1.8|1.7|0.2|0|2.4|0
Fenugreek leaves, raw|DG|35|4.6|4.8||0.2|||0.2
Fig Rolls|AM|363|4.2|66.8|43.8|10.6|4.8|3.9|0.7
Figs, dried, stewed with sugar|FA|143|1.9|34.3|34.3|0.8||3.9|0.1
Figs, dried, stewed without sugar|FA|126|2|29.4|29.4|0.9||4.2|0.1
Figs, ready-to-eat, semi-dried|FA|186|3.1|43.3|43.3|1.2|0.1|10|0.3
Figs, whole fruit, dried|FA|227|3.6|52.9|52.9|1.6||7.5|0.2
Figs, whole green fruit, raw|FA|43|1.3|9.5|9.5|0.3|0.1|1.5|0
Fish balls, steamed|JR|74|11.8|5.5|0|0.5||0|1.9
Fish fingers, cod, fried in rapeseed oil|JR|240|13|19.9|1.3|12.6|1.4|1.8|0.7
Fish fingers, cod, fried in sunflower oil|JR|240|13|19.9|1.3|12.6|1.6|1.8|0.7
Fish fingers, cod, grilled/baked|JR|223|14.3|22|1.5|9.2|1.2|2|0.8
Fish fingers, pollock, grilled|JR|213|13.9|20|1.3|9.2|1.2|2|1
Fish fingers, salmon, grilled/baked|JR|247|17.2|20.7|1.1|11.2|1.1|2|0.7
Fish paste|JR|170|15.3|3.7|0.5|10.5||2.6|1.1
Fishcakes, cod, homemade|JR|235|11.3|15.2|0.7|14.7|1.3|0.7|0.2
Fishcakes, salmon, coated in breadcrumbs, baked|JR|245|11.4|20.4|1.6|13.7|2|1.7|0.8
Fishcakes, salmon, homemade|JR|287|11.4|15.2|0.7|20.5|2.4||0.2
Fishcakes, white fish, coated in breadcrumbs, baked|JA|206|9.3|22.6|1.8|9.4|1|1.7|0.9
Flan, cheese and mushroom, homemade|DR|282|10.8|16|2.2|19.9|8.9|1.8|0.6
Flan, cheese and mushroom, wholemeal, homemade|DR|272|11.3|17.1|2.3|18.1|10.5|2.7|0.6
Flan, cheese, onion and potato, homemade|DR|355|13|18|1|26.2|13.3|1.8|1
Flan, cheese, onion and potato, wholemeal, homemade|DR|345|13.6|19.1|1|24.3|14.8|2.7|1
Flan, lentil and tomato, homemade|DR|169|7.4|23.6|2.5|5.7|2.1|1.8|0.2
Flan, lentil and tomato, wholemeal, homemade|DR|165|7.7|22|2.6|5.8|2.1|2.6|0.2
Flan, spinach, homemade|DR|211|8.6|13.4|1.8|14.7|5.3|1.4|0.5
Flan, spinach, wholemeal, homemade|DR|206|9|11.3|1.9|13.4|6.4|2.3|0.5
Flan, vegetable, homemade|DR|229|5.3|18.2|2.7|15.6|6.7|2.5|0.4
Flan, vegetable, wholemeal, homemade|DR|191|5.4|16.7|2.7|11.9|7.3|3.1|0.4
Flapjacks, retail|AM|434|5.1|55.7|29.2|22.8|10.3|5.2|0.5
Flounder, flesh only, steamed|JA|101|20.3|0|0|2.2|0.4|0|0.3
Flounder, flesh only, steamed, weighed with bones and skin|JA|57|11.4|0|0|1.2|0.2|0|0.2
Flounder, raw|JA|82|16.4|0|0|1.8|0.4|0|0.2
Flour, chapati, brown|AA|332|10.3|73|1.1|1.9|0.3|7.9|0
Flour, chapati, white|AA|345|9.7|78.3|0.6|1.4|0.4|3.6|0
Flour, gari (cassava flour)|AA|361|0.7|95.1|0|0.2|0|4.6|0
Flour, gram|AA|353|22.7|57|2.3|5.4|0.6|10.1|0
Flour, millet, foxtail|AA|354|5.8|75.4||1.7|||0.1
Flour, rice|AA|366|6.4|80.1||0.8||2|0
Flour, rye|AA|319|7.3|73.5|1.5|1.6|0.2|14.1|0
Flour, soya|AA|409|34.3|18.7|6.4|22.4|2.7|18|0
Flour, wheat, bread/strong, white|AA|353|11.3|79.2|0.5|1.2|0.3|3.3|0
Flour, wheat, brown|AA|339|12.2|72.5|1|2|0.3|7.7|0
Flour, wheat, brown, bread/strong|AA|341|13.4|72|1|1.9||6|0
Flour, wheat, white, plain, soft|AA|352|9.1|80.9|0.6|1.4|0.4|4|0
Flour, wheat, white, self raising|AA|348|8.9|79.6|0.6|1.5|0.4|4|0.9
Flour, wheat, wholemeal|AA|327|11.6|69.9|1.4|2|0.3|10.1|0
Flour, wheat, wholemeal, bread/strong|AA|327|14.2|66.7|1.1|2.2||10|0
Flour, wheat, wholemeal, self raising|AA|359|10.8|69.3|1.1|1.9|||1
Flying fish, raw|JA|86|21|0|0|0.3||0|0.2
Frankfurter|MI|287|13.6|1.1|1.1|25.4|9.2|0.1|1.8
Frankfurter with bun|MI|264|10.7|35.6|2.1|9.8|3.3|1.8|1.3
Frankfurter with bun, ketchup, fried onions and mustard|MI|194|6.8|26.5|6.7|7.4|2.1|2|1.2
Fromage frais, fruit, children's, fortified|BNS|99|5.8|13.2|11.8|2.9|1.9|0.2|0.2
Fromage frais, virtually fat free, fruit|BN|50|6.8|5.6|4.9|0.2|0.1|0.7|0.1
Fromage frais, virtually fat free, natural|BN|49|7.7|4.6|4.4|0.1|0.1|0|0.1
Fruit cocktail, canned in juice, whole contents|FA|45|0.4|11.7|11.7|0|0|1|0
Fruit cocktail, canned in syrup, whole contents|FA|57|0.4|14.8|14.8|0|0|1|0
Fruit fool, homemade|BR|163|1|20.2|16.1|9.3|5.8|1.2|0
Fruit gums/jellies|SEC|324|6.5|79.5|58.7|0|0||0.1
Fruit juice drink, carbonated, no added sugar, ready to drink|PCA|2|0|0.6|0.6|0|0|0|0
Fruit juice drink, carbonated, ready to drink|PCA|27|0|7.2|7.2|0|0|0|0
Fruit juice drink, no added sugar, ready to drink|PCC|4|0.2|0.9|0.9|0|0|0|0
Fruit juice drink/squash, diluted|PCC|7|0|1.8|1.8|0|0|0|0
Fruit juice drink/squash, no sugar added, diluted|PCC|1|0|0.3|0.3|0|0|0|0.1
Fruit juice drink/squash, no sugar added, undiluted|PCC|6|0.1|1.4|1.4|0|0|0|0.3
Fruit juice drink/squash, ready to drink|PCC|37|0.1|9.8|9.8|0|0|0|0
Fruit juice drink/squash, undiluted|PCC|34|0.1|8.9|8.9|0|0|0|0.1
Fruit juice, mixed|PE|40|0.4|10.3|10.3|0|0|0.8|0
Fruit pastilles|SEC|327|2.8|84.2|59.3|0|0||0.1
Fruit salad, homemade|FA|59|0.7|14.3|14|0.3||1.1|0
Fudge, homemade|SEC|435|3.4|80.8|80.8|13.1|8.3|0|0.4
Fu-fu, sweet potato, homemade|DR|109|1.6|25.9||0.3|0.1|2.3|0.1
Fu-fu, yam, homemade|DR|155|2.1|37.4||0.3|0.1|1.5|0
Gajjeralla|AS|272|3.6|39.3|39.3|12.3|4.8|2.1|0.2
Garam masala|H|379|15.6|45.2||15.1|||0.2
Garlic mushrooms, not coated, homemade|DR|134|1.2|0.5|0.4|14.1|8.9|1.3|0.3
Garlic powder|H|246|18.7|42.7|4.2|1.2|0.2|9.9|0
Garlic, raw|DG|98|7.9|16.3|1.6|0.6|0.1|4.1|0
Gateau, chocolate based, frozen|AN|295|3.5|37.2|17.4|15.7|10.3|1|0.4
Gateau, fruit, frozen|AN|248|3.2|33.3|14.9|12.3|7.9|0.9|0.3
Gelatine|WY|338|84.4|0|0|0|0|0|0.8
Ghee made from vegetable oil|BTM|900|0.1|0|0|100|46.7|0|0
Ghee, butter|OF|878|0.1|0|0|97.6|58.4|0|0
Gherkins, pickled, drained|DG|14|0.9|2.6|2.4|0.1|0|1.5|1.7
Gherkins, raw|DG|12|1|1.8|1.6|0.1|0|0.8|0
Giblets, chicken, boiled|MG|156|22.9|0|0|7.1||0|0.2
Giblets, chicken, raw|MG|142|17.1|0|0|8.2||0|0.2
Giblets, turkey, boiled|MG|192|28.1|0|0|8.8||0|0.2
Ginger, fresh|H|44|1.8|8.1|1.7|0.8|0.2|2|0
Ginger, ground|H|284|7.4|60|19.8|3.3|1.6|14.1|0.1
Glucose liquid, BP|SC|318|0|84.7|40.2|0|0|0|0.4
Goose, meat, raw, fat and skin|MCE|361|16.5|0|0|32.8|9.5|0|0.2
Goose, meat, roasted, fat and skin|MCE|301|27.5|0|0|21.2|6.6|0|0.2
Gooseberries, cooking, raw|FA|19|1.1|3|3|0.4||2.4|0
Gooseberries, cooking, stewed with sugar|FA|54|0.7|12.9|12.9|0.3||1.9|0
Gooseberries, cooking, stewed without sugar|FA|16|0.9|2.5|2.5|0.3||2|0
Gooseberries, dessert, raw|FA|40|0.7|9.2|9.2|0.3|0.1|2.4|0
Goulash, homemade|MR|79|6.9|6.5|1.7|3|0.8|0.8|0.6
Gourd, ash, raw|DG|12|0.5|2.3||0.1|0||0
Gourd, bottle, raw|DG|13|0.4|2.7||0.1|0||0
Gourd, kantola, raw|DG|28|1.9|3|0.9|1|||0
Gourd, karela, raw|DG|11|1.6|0.8|0|0.2||2.6|0
Gourd, ridge, raw|DG|17|0.8|3.3|3.1|0.1|0||0
Gourd, snake, raw|DG|21|0.5|4.1||0.3|||0.1
Gourd, tinda, raw|DG|21|1.4|3.6|2.8|0.2|||0.1
Grape juice, unsweetened|PE|62|0.3|16|16|0.1|0|0|0
Grapefruit juice, unsweetened|PE|33|0.4|8.3|8.3|0.1|0|0|0
Grapefruit, canned in juice, whole contents|FA|30|0.6|7.3|7.3|0|0|0.4|0
Grapefruit, flesh only, raw|FA|34.1|0.9|6.9|6.9|0.5|0.1|0.9|0
Grapefruit, flesh only, raw, weighed with peel and pips|FA|24|0.6|4.9|4.9|0.4|0.1|0.6|0
Grapes, average|FA|65|0.7|16.1|16.1|0.2|0.1|1.3|0
Grapes, average, weighed with pips|FA|64|0.7|15.8|15.8|0.2|0.1|1.3|0
Grapes, green|FA|62|0.7|15.2|15.2|0.2|0.1|1.2|0
Grapes, red|FA|67|0.6|17|17|0.1|0|1.3|0
Gravy instant granules|WY|407|4.4|65.2|5.3|16.1|10.7|1.6|13.3
Gravy instant granules, made up with water|WY|30|0.3|4.7|0.4|1.2|0.8|0.1|1
Green beans, dried|DI|246|21.6|31.9|22.6|4.4|0.8|35|0
Greengages, raw|FA|41|0.8|9.7|9.7|0.1|0|2.1|0
Greengages, raw, weighed with stones|FA|38|0.7|9.2|9.2|0.1|0|2|0
Greengages, stewed with sugar|FA|81|0.7|20.7|20.7|0.1|0|1.9|0
Greengages, stewed with sugar, weighed with stones|FA|78|0.7|19.9|19.9|0.1|0|1.8|0
Greengages, stewed without sugar, weighed with stones|FA|34|0.6|8.3|8.3|0.1|0|1.8|0
Greengages, stones, removed, stewed without sugar|FA|36|0.7|8.7|8.7|0.1|0|1.9|0
Grenadillas, flesh and seeds|FA|42|2.8|7.5|7.5|0.3|0.1|3.3|0.1
Grouse, meat only, roasted|MCG|128|27.6|0|0|2|0.5|0|0.3
Grouse, meat only, roasted, weighed with bone|MCG|59|12.7|0|0|0.9|0.2|0|0.1
Guacamole, homemade|WC|128|1.4|2.2|1.3|12.7|2.7|2.5|0
Guava, flesh only, raw|FA|26|0.8|5|4.9|0.5||3.7|0
Guava, raw, weighed with skin and pips|FA|24|0.7|4.5|4.4|0.5||3.3|0
Haddock, coated in crumbs, frozen, fried in blended oil|JA|196|14.7|12.6|0|10||0.6|0.7
Haddock, coated in crumbs, frozen, fried in blended oil, weighed with bones and skin|JA|157|11.8|10.1|0|8||0.5|0.6
Haddock, coated in crumbs, frozen, raw|JA|141|13.8|10.5|0|5.2||0.6|0.7
Haddock, fillets, flesh only, in flour, fried in blended oil, weighed with bones and skin|JA|120|18.4|3.9|0|3.6|0.4|0.2|0.2
Haddock, fillets, flesh only, in flour, fried in dripping|JA|138|21.1|4.5|0|4.1|2.3|0.2|0.2
Haddock, fillets, flesh only, in flour, fried in dripping, weighed with bones and skin|JA|120|18.4|3.9|0|3.6|2|0.2|0.2
Haddock, fillets, flesh only, in flour, fried in sunflower oil|JA|138|21.1|4.5|0|4.1|0.5|0.2|0.2
Haddock, fillets, flesh only, in flour, fried in sunflower oil, weighed with bones and skin|JA|120|18.4|3.9|0|3.6|0.4|0.2|0.2
Haddock, flesh only, grilled|JA|98|23.9|0|0|0.3|0.1|0|0.2
Haddock, flesh only, grilled, fillets weighed with bones and skin|JA|87|21|0|0|0.3|0.1|0|0.2
Haddock, flesh only, poached|JA|96|22.8|0|0|0.5|0.1|0|0.2
Haddock, flesh only, poached, fillets weighed with bones and skin|JA|84|19.8|0|0|0.5|0.1|0|0.2
Haddock, flesh only, raw|JA|75|17.8|0|0|0.4|0.1|0|0.2
Haddock, flesh only, smoked, poached|JA|92|21.8|0|0|0.5|0.1|0|1.2
Haddock, flesh only, smoked, poached, fillets weighed with bones and skin|JA|80|19.2|0|0|0.4|0.1|0|1
Haddock, flesh only, smoked, raw|JA|83|19.7|0|0|0.5|0.1|0|1.1
Haddock, flesh only, smoked, steamed|JA|95|22.5|0|0|0.5|0.1|0|1.4
Haddock, flesh only, smoked, steamed, weighed with bones and skin|JA|84|20|0|0|0.5|0.1|0|1.2
Haddock, flesh only, steamed|JA|93|21.8|0|0|0.6|0.1|0|0.2
Haddock, flesh only, steamed, fillets weighed with bones and skin|JA|81|19|0|0|0.5|0.1|0|0.2
Haddock, in batter, fried in blended oil|JA|232|17.1|10|0|14|1.5|0.4|0.5
Haddock, in batter, fried in dripping|JA|232|17.1|10|0|14|7.8|0.4|0.5
Haddock, in batter, fried in retail blend oil|JA|232|17.1|10|0|14|7.2|0.4|0.5
Haddock, in batter, fried in sunflower oil|JA|232|17.1|10|0|14|2|0.4|0.5
Haggis, boiled|MI|310|10.7|19.2|0|21.7|7.6|0.2|1.9
Hake, flesh only, grilled|JA|113|22.2|0|0|2.7|0.4|0|0.3
Hake, flesh only, grilled, weighed with bones and skin|JA|74|14.4|0|0|1.8|0.3|0|0.2
Hake, flesh only, raw|JA|92|18|0|0|2.2|0.3|0|0.3
Halibut, flesh only, grilled|JA|121|25.3|0|0|2.2|0.4|0|0.2
Halibut, flesh only, poached|JA|154|24.7|1.1|1.1|5.7|2.7|0|0.3
Halibut, flesh only, poached, weighed with bones and skin|JA|142|22.7|1|1|5.3|2.5|0|0.2
Halibut, flesh only, raw|JA|103|21.5|0|0|1.9|0.3|0|0.2
Halibut, grilled, weighed with bones and skin|JA|95|19.7|0|0|1.7|0.3|0|0.1
Halva, carrot, homemade|SEC|354|4.8|44|43.3|16.6|7.4|4.7|0.2
Halva, semolina, homemade|SEC|342|2.2|49.1|37.6|16.7|7|0.5|0
Ham|MAA|107|18.4|1|1|3.3|1.1|0.1|2
Ham, gammon joint, boiled|MAA|204|23.3|0|0|12.3|4.1|0|3
Ham, gammon joint, raw|MAA|138|17.5|0|0|7.5|2.5|0|2.2
Ham, gammon rashers, grilled|MAA|199|27.5|0|0|9.9|3.4|0|3.4
Hare, meat only, stewed|MEA|192|29.9|0|0|8||0|0.1
Hare, meat only, stewed, weighed with bone|MEA|139|21.8|0|0|5.8||0|0.1
Hazelnuts, kernel only|GA|650|14.1|6|4|63.5|4.6|6.9|0
Hazelnuts, kernel only, weighed with shells|GA|247|5.4|2.3|1.5|24.1|1.7|2.6|0
Heart, lamb, raw|MG|129|17.1|0|0|6.8|2.1|0|0.4
Heart, lamb, roasted|MG|226|25.3|0|0|13.9||0|0.2
Heart, ox, raw|MG|104|18.2|0|0|3.5|1.7|0|0.2
Heart, ox, stewed|MG|157|27.8|0|0|5.1|2.5|0|0.2
Heart, pig, raw|MG|97|17.1|0|0|3.2|1.2|0|0.2
Heart, pig, stewed|MG|162|25.1|0|0|6.8||0|0.2
Herring, flesh only, grilled|JC|181|20.1|0|0|11.2|2.8|0|0.4
Herring, flesh only, grilled, weighed with bones and skin|JC|123|13.7|0|0|7.6|1.9|0|0.3
Herring, flesh only, raw|JC|190|17.8|0|0|13.2|3.7|0|0.3
Herring, pickled|JC|209|16.7|10|10|11.1||0|2.1
High juice drink, diluted|PCC|32|0.1|8.5|8.5|0|0|0|0
High juice drink, no added sugar, undiluted|PCC|18|0.3|4.6|4.6|0|0|0|0.3
High juice drink, undiluted|PCC|161|0.3|42.6|42.6|0|0|0|0
Hilsa, raw|JC|262|21.8|0|0|19.4||0|0.1
Hoki, grilled|JA|121|24.1|0|0|2.7|0.5|0|0.3
Hoki, raw|JA|85|16.9|0|0|1.9|0.3|0|0.2
Hollandaise sauce, homemade|WC|717|5.1|0.9|0.5|77.9|46.4|0.1|1.6
Honey|SC|288|0.4|76.4|76.4|0|0|0|0
Honey and comb|SC|281|0.6|74.4|74.4|4.6|0|0|0
Horlicks powder, made up with semi-skimmed milk|PAA|83|4.1|13.5|8.5|1.8|1.1|0.4|0.2
Horlicks powder, made up with skimmed milk|PAA|72|4.1|13.5|8.5|0.6|0.3|0.4|0.2
Horlicks powder, made up with whole milk|PAA|98|4.1|13.3|8.4|3.5|2.2|0.4|0.2
Horlicks, powder|PAA|379|9.4|83.7|38.9|3.1|1.3|3.4|1.3
Horseradish sauce|WCN|153|2.5|17.9|15|8.4|1.1|2.5|2.3
Horseradish, raw|DG|62|4.5|11|7.3|0.3||6.2|0
Hot pot, lamb/beef with potatoes, retail, reheated|MR|108|7.2|10.6|1|4.4|1.7|1.9|0.5
Houmous|DB|307|6.8|10.5|0.6|26.7||4.9|1
Ice cream bars/choc ices, chocolate coated, luxury|BP|336|3.9|34.9|32.9|21.1|14.2|0|0.2
Ice cream bars/choc ices, non-dairy, with chocolate flavoured coating|BP|295|3.2|23.2|20.5|21.7|18.4|0|0.2
Ice cream desserts, frozen|BP|251|3.5|21|19.7|17.6|14.2|0|0.2
Ice cream sauce, topping, strawberry and chocolate flavours|SC|276|0.4|72.7|62.3|0.2|0||0
Ice cream with cone, non-dairy, vanilla|BP|200|2.9|32|22.6|7.5|4.8|0.3|0.2
Ice cream with wafers, non-dairy, vanilla|BP|199|2.9|31.7|22.7|7.5|4.8|0.3|0.2
Ice cream, dairy, luxury, with chocolate/caramel|BP|262|4.2|32.2|28.4|13.9|9|1.3|0.2
Ice cream, dairy, vanilla, soft scoop|BP|169|3.2|22|22|8.2|5.2|0.2|0.2
Ice cream, non dairy, vanilla, soft scoop|BP|192|2.6|29.8|23.5|7.7|5|0.2|0.2
Ice cream, virtually fat free alternative|BP|102|4.4|20.6|19|0.8||0|
Iced buns, retail|AN|322|6|60.8|25.8|7.8|3.6|2.5|0.6
Icing, butter, homemade|S|507|0.2|63.4|62.8|29.4|18.6|0|0.7
Icing, fondant, homemade|S|343|1.3|90.1|88.9|0|0|0|0.1
Icing, glace, homemade|SC|333|0|88.9|88|0|0|0|0
Icing, Royal, homemade|SC|354|1.1|93.4|92.4|0|0|0|0.1
Instant dessert powder, made up with skimmed milk|BR|96|3.3|14.4|11|3.2|2.9||0.6
Instant dessert powder, made up with whole milk|BR|121|3.2|14.3|10.9|6|4.7||0.6
Instant drinks powder, chocolate, low calorie|PAA|359|16|52|33.6|11.1|8.1||2.9
Instant drinks powder, malted, unfortified|PAA|388|5.7|82.5|54.8|6.2|3.8|2.1|1
Jackfish, raw|JC|108|21.7|0|0|2.4||0|0.1
Jackfruit, raw|DG|88|1.3|21.4|20.6|0.3|||0
Jaffa cakes|AM|354|4.4|69.3|51.6|8.5|4.3|1.5|0.2
Jam tarts, retail|AS|353|3.2|58.2|32.1|13.5|5.5|1.4|0.1
Jam, fruit with edible seeds|SC|261|0.6|69|69|0|0||0.1
Jam, reduced sugar|SC|123|0.5|31.9|31.9|0.1|0|1.7|0.1
Jam, stone fruit|SC|261|0.4|69.3|69.3|0|0|1|0.1
Jambu fruit, flesh only|FA|55|0.7|12.4||0.3|0.1||0.1
Jelly, made with skimmed milk|BR|73|2.6|16.8|16.8|0|0|0|0.1
Jelly, made with water|BR|61|1.2|15.1|15.1|0|0|0|0
Jelly, sugar free, made with water|BR|6|1.6|0|0|0|0|0|0
John Dory, raw|JA|89|19|0|0|1.4|0.3|0|0.2
Jujube, flesh only|FA|87|1.5|19.7|19.7|0.3|0.1||0
Kalabasu, raw|JA|68|14.7|0|0|1||0|
Katla, raw|JA|100|19.5|0|0|2.4||0|0.1
Kebabs, pork and pineapple, homemade|MR|170|14.4|5.9|6.1|9.9|2.4|0.8|0.2
Kedgeree, homemade|JR|167|15.9|9.1|0|7.7|2.4|0.2|0.9
Khadhi|DR|63|3.4|6.6|4.5|2.8|1.6|0.5|0.1
Khatiyu|DR|192|8.5|25.8|3.8|7|0.5|0.1|0.1
Kheema, beef, homemade|MR|160|11.7|4.6|2.6|10.8|3.7|1.1|0.1
Kheema, lamb, homemade|MR|178|11|4|2.4|13.4|3.8|1.5|0.1
Kheema, lamb, reduced fat, homemade|MR|142|11.4|3.2|1.6|9.4|3.3|1.6|0.1
Khichadi, with butter ghee|DR|169|4.8|27.3|0.2|5.2|3|1.4|1.2
Khichadi, with vegetable oil|DR|169|4.8|27|0.2|5.2|0.8|1.4|1.2
Kidney, lamb, fried in corn oil|MG|188|23.7|0|0|10.3||0|0.6
Kidney, lamb, raw|MG|91|17|0|0|2.6|0.9|0|0.4
Kidney, ox, raw|MG|88|17.2|0|0|2.1|0.8|0|0.4
Kidney, ox, stewed|MG|138|24.5|0|0|4.4|1.4|0|0.4
Kidney, pig, fried|MG|202|29.2|0|0|9.5||0|0.6
Kidney, pig, raw|MG|86|15.5|0|0|2.7|0.9|0|0.5
Kidney, pig, stewed|MG|153|24.4|0|0|6.1|2|0|0.9
Kippers, flesh only, boil in the bag, with butter, cooked|JC|193|18.6|0|0|13.2|3|0|2.2
Kippers, flesh only, grilled|JC|245|21.7|0|0|17.6|3.7|0|2.4
Kippers, flesh only, grilled, fillets weighed with bones and skin|JC|219|19.3|0|0|15.7|3.3|0|2.1
Kiwi fruit, flesh only, raw|FA|44|0.8|8.6|8.3|0.9|0.1|2.7|0
Kiwi fruit, flesh only, raw, weighed with skin|FA|32|0.6|6.2|6|0.7|0.1|2|0
Knickerbocker glory, homemade|BP|128|2.4|16.4|14.1|6.3|2.8|1.3|0.1
Kofta, beef, homemade|MR|290|25.3|1.3|0.8|20.5|8.5|0.3|0.3
Kofta, lamb, coated with breadcrumbs, homemade|MR|277|23.8|9.7|0.9|16|7.1|0.4|0.3
Kohl rabi, boiled in unsalted water|DG|18|1.2|3.1|3|0.2|0|1.9|0
Kohl rabi, raw|DG|23|1.6|3.7|3.6|0.2|0|2.2|0
Kulfi, homemade|BP|457|5.7|13.8|13.6|42.4|24.2|0.5|0.1
Kumquats, whole fruit, raw|FA|43|0.9|9.3|9.3|0.5||3.8|0
Lager, alcohol-free|QA|7|0.4|1.5|1.2|0|0|0|0
Lager, extra strong|QA|60|0.3|2.4|2.4|0|0|0|0
Lager, low alcohol|QA|16|0.3|0.5|0.5|0|0|0|0
Lager, premium|QA|29|0.3|0|0|0|0|0|0
Lager, standard|QA|24|0.3|0|0|0|0|0|0
Lamb stir-fried with vegetables, homemade|MR|244|16.4|2.3|2|18.4|7.4|0.6|0.6
Lamb, average, raw, lean and fat|MAE|187|19|0|0|12.3|5.4|0|0.1
Lamb, best end neck cutlets, barbecued, lean|MAE|236|27.7|0|0|13.9|6.5|0|0.2
Lamb, best end neck cutlets, barbecued, lean and fat|MAE|342|24.3|0|0|27.2|13.2|0|0.2
Lamb, best end neck cutlets, barbecued, lean and fat, weighed with bone|MAE|246|17.5|0|0|19.6|9.5|0|0.1
Lamb, best end neck cutlets, barbecued, lean, weighed with fat and bone|MAE|120|14.1|0|0|7.1|3.3|0|0.1
Lamb, best end neck cutlets, grilled, lean|MAE|238|28.5|0|0|13.8|6.5|0|0.2
Lamb, best end neck cutlets, grilled, lean and fat|MAE|367|24.5|0|0|29.9|14.5|0|0.2
Lamb, best end neck cutlets, grilled, lean and fat, weighed with bone|MAE|259|17.6|0|0|21|10.4|0|0.1
Lamb, best end neck cutlets, grilled, lean, weighed with fat and bone|MAE|114|13.7|0|0|6.6|3.1|0|0.1
Lamb, best end neck cutlets, raw, lean and fat|MAE|316|16.3|0|0|27.9|13.6|0|0.1
Lamb, best end neck cutlets, raw, lean and fat, weighed with bone|MAE|231|11.9|0|0|20.4|9.9|0|0.1
Lamb, breast, raw, lean|MAE|179|19.6|0|0|11.2|5.2|0|0.2
Lamb, breast, raw, lean and fat|MAE|287|16.2|0|0|24.7|11.9|0|0.2
Lamb, breast, roasted, lean|MAE|273|26.7|0|0|18.5|8.6|0|0.2
Lamb, breast, roasted, lean and fat|MAE|359|22.4|0|0|29.9|14.3|0|0.2
Lamb, chump chops, fried, lean|MAE|213|28.1|0|0|11.2|5|0|0.2
Lamb, chump chops, fried, lean and fat|MAE|308|24.7|0|0|23.2|10.8|0|0.2
Lamb, chump chops, fried, lean and fat, weighed with bone|MAE|256|20.5|0|0|19.3|9|0|0.2
Lamb, chump chops, fried, lean, weighed with fat and bone|MAE|135|17.7|0|0|7.1|3.2|0|0.1
Lamb, chump chops, raw, lean and fat|MAE|242|18.3|0|0|18.8|8.8|0|0.1
Lamb, chump chops, raw, lean and fat, weighed with bone|MAE|211|15.9|0|0|16.4|7.6|0|0.1
Lamb, chump steaks, fried, lean and fat|MAE|283|24.8|0|0|20.4|9.4|0|0.2
Lamb, chump steaks, raw, lean and fat|MAE|222|18.6|0|0|16.4|7.6|0|0.1
Lamb, fat, average, cooked|MAE|568|15.4|0|0|56.3|28.4|0|0.2
Lamb, fat, average, raw|MAE|518|13.3|0|0|51.6|26.3|0|0.1
Lamb, fat, raw, average, extra trimmed|MAE|721|6.5|0|0|77.2||0|
Lamb, lean only, raw, average|MAE|153|20.2|0|0|8|3.5|0|0.2
Lamb, lean only, raw, average, extra trimmed|MAE|148|20|0|0|7.5||0|
Lamb, leg chops, grilled, lean and fat|MAE|221|28.3|0|0|12|5|0|0.2
Lamb, leg chops, grilled, lean and fat, weighed with bone|MAE|186|23.8|0|0|10.1|4.2|0|0.1
Lamb, leg joint, roasted, lean|MAE|210|30.8|0|0|9.6|3.4|0|0.2
Lamb, leg joint, roasted, lean and fat|MAE|236|29.7|0|0|13|4.7|0|0.2
Lamb, leg steaks, grilled, lean|MAE|198|29.2|0|0|9|3.6|0|0.2
Lamb, leg steaks, grilled, lean and fat|MAE|231|28|0|0|13.2|5.5|0|0.2
Lamb, leg, half fillet, braised, lean|MAE|204|27.3|0|0|10.5|4.6|0|0.1
Lamb, leg, half fillet, braised, lean and fat|MAE|256|25.6|0|0|17.1|7.7|0|0.2
Lamb, leg, half knuckle, pot-roasted, lean|MAE|201|29.4|0|0|9.3|3.9|0|0.1
Lamb, leg, half knuckle, pot-roasted, lean and fat|MAE|237|28.1|0|0|13.8|6|0|0.2
Lamb, leg, half knuckle, pot-roasted, lean and fat, weighed with bone|MAE|173|20.5|0|0|10.1|4.4|0|0.1
Lamb, leg, whole, roasted well done, lean|MAE|208|31.3|0|0|9.2|3.7|0|0.2
Lamb, leg, whole, roasted well done, lean and fat|MAE|242|29.8|0|0|13.6|5.7|0|0.2
Lamb, leg, whole, roasted, lean and fat|MAE|240|28.1|0|0|14.2|5.9|0|0.2
Lamb, leg, whole, roasted, lean only|MAE|203|29.7|0|0|9.4|3.8|0|0.2
Lamb, loin chops, grilled, lean|MAE|213|29.2|0|0|10.7|4.9|0|0.2
Lamb, loin chops, grilled, lean and fat|MAE|305|26.5|0|0|22.1|10.5|0|0.2
Lamb, loin chops, grilled, lean and fat, weighed with bone|MAE|247|21.5|0|0|17.9|8.5|0|0.2
Lamb, loin chops, grilled, lean, weighed with fat and bone|MAE|130|17.8|0|0|6.5|3|0|0.1
Lamb, loin chops, microwaved, lean|MAE|242|32.4|0|0|12.5|5.7|0|0.2
Lamb, loin chops, microwaved, lean and fat|MAE|352|27.5|0|0|26.9|12.8|0|0.2
Lamb, loin chops, microwaved, lean and fat, weighed with bone|MAE|289|22.5|0|0|22.1|10.5|0|0.2
Lamb, loin chops, microwaved, lean, weighed with fat and bone|MAE|141|18.8|0|0|7.3|3.3|0|0.1
Lamb, loin chops, raw, lean and fat|MAE|277|17.6|0|0|23|10.8|0|0.2
Lamb, loin chops, raw, lean and fat, weighed with bone|MAE|216|13.7|0|0|17.9|8.4|0|0.1
Lamb, loin chops, roasted, lean|MAE|257|34.4|0|0|13.3|6.1|0|0.2
Lamb, loin chops, roasted, lean and fat|MAE|359|29.1|0|0|26.9|12.8|0|0.2
Lamb, loin chops, roasted, lean and fat, weighed with bone|MAE|316|22.4|0|0|20.7|11.3|0|0.2
Lamb, loin chops, roasted, lean, weighed with fat and bone|MAE|144|19.3|0|0|7.4|3.4|0|0.1
Lamb, loin joint, raw, lean and fat|MAE|307|16.9|0|0|26.6|12.6|0|0.2
Lamb, loin joint, raw, lean and fat, weighed with bone|MAE|236|13|0|0|20.5|9.7|0|0.1
Lamb, loin joint, roasted, lean|MAE|209|28.2|0|0|10.7|4.9|0|0.2
Lamb, loin joint, roasted, lean and fat|MAE|303|25.3|0|0|22.4|10.6|0|0.2
Lamb, loin joint, roasted, lean and fat, weighed with bone|MAE|224|18.7|0|0|16.6|7.8|0|0.2
Lamb, mince, raw|MAE|196|19.1|0|0|13.3|6.2|0|0.2
Lamb, mince, stewed|MAE|208|24.4|0|0|12.3|5.9|0|0.1
Lamb, mince, stewed with onions|MR|129|10.6|2.8|0.6|8.5|3.3|0.4|0.8
Lamb, neck fillet, raw, lean|MAE|203|19.4|0|0|13.9|6.4|0|0.2
Lamb, neck fillet, raw, lean and fat|MAE|232|18.4|0|0|17.6|8.3|0|0.1
Lamb, neck fillet, slices, grilled, lean|MAE|284|27.9|0|0|19.1|8.7|0|0.2
Lamb, neck fillet, slices, grilled, lean and fat|MAE|302|26.3|0|0|21.9|10.3|0|0.2
Lamb, neck fillet, strips, stir-fried  in corn oil, lean|MAE|278|24.4|0|0|20|8.2|0|0.2
Lamb, neck fillet, strips, stir-fried in corn oil, lean and fat|MAE|301|23.2|0|0|23.1|9.9|0|0.2
Lamb, New Zealand, leg, whole, chilled, roasted, lean|MAE|207|28.8|0|0|10.2|4.4|0|0.2
Lamb, New Zealand, leg, whole, chilled, roasted, lean and fat|MAE|230|28|0|0|13.1|5.8|0|0.2
Lamb, New Zealand, leg, whole, frozen, raw, lean and fat, weighed with bone|MAE|160|15|0|0|11.1|3.7|0|0.1
Lamb, New Zealand, leg, whole, frozen, roasted, lean|MAE|206|30.6|0|0|9.3|4|0|0.2
Lamb, New Zealand, leg, whole, frozen, roasted, lean and fat|MAE|243|29|0|0|14.1|6.5|0|0.2
Lamb, New Zealand, leg, whole, frozen, roasted, lean and fat, weighed with bone|MAE|178|21.2|0|0|10.3|4.9|0|0.1
Lamb, New Zealand, loin chops, frozen, grilled, lean|MAE|249|31.4|0|0|13.7|6.2|0|0.2
Lamb, New Zealand, loin chops, frozen, grilled, lean and fat|MAE|364|26.9|0|0|28.5|13.5|0|0.2
Lamb, New Zealand, loin chops, frozen, grilled, lean and fat, weighed with bone|MAE|287|21.2|0|0|22.5|10.7|0|0.2
Lamb, New Zealand, loin chops, frozen, grilled, lean, weighed with fat and bone|MAE|147|18.5|0|0|8.1|3.7|0|0.2
Lamb, New Zealand, mince, frozen, stewed|MAE|243|20.9|0|0|17.7|8.8|0|0.2
Lamb, New Zealand, shoulder, whole, frozen, roasted, lean|MAE|251|27.6|0|0|15.6|7.1|0|0.2
Lamb, New Zealand, shoulder, whole, frozen, roasted, lean and fat|MAE|350|24.6|0|0|27.9|13.3|0|0.2
Lamb, rack of, lean, roasted|MAE|225|27.1|0|0|13|6.2|0|0.2
Lamb, rack of, raw, lean and fat|MAE|283|17.3|0|0|23.8|11.5|0|0.2
Lamb, rack of, raw, lean and fat, weighed with bone|MAE|204|12.5|0|0|17.1|8.3|0|0.1
Lamb, rack of, roasted, lean and fat|MAE|363|23|0|0|30.1|14.8|0|0.2
Lamb, shoulder joint, roasted, lean|MAE|235|28.4|0|0|13.5|6.2|0|0.2
Lamb, shoulder joint, roasted, lean and fat|MAE|282|25.9|0|0|19.8|9.3|0|0.2
Lamb, shoulder, diced, kebabs, grilled, lean and fat|MAE|288|28.5|0|0|19.3|9|0|0.2
Lamb, shoulder, half bladeside, pot-roasted, lean|MAE|234|26.2|0|0|14.3|6.4|0|0.2
Lamb, shoulder, half bladeside, pot-roasted, lean and fat|MAE|324|23.5|0|0|25.6|12|0|0.2
Lamb, shoulder, half knuckle, braised, lean|MAE|212|25.1|0|0|12.4|5.4|0|0.2
Lamb, shoulder, half knuckle, braised, lean and fat|MAE|302|22.9|0|0|23.4|10.8|0|0.2
Lamb, shoulder, raw, lean and fat|MAE|235|17.6|0|0|18.3|8.5|0|0.2
Lamb, shoulder, raw, lean and fat, weighed with bone|MAE|188|14.1|0|0|14.6|6.8|0|0.1
Lamb, shoulder, whole, roasted, lean|MAE|218|27.2|0|0|12.1|5.5|0|0.2
Lamb, shoulder, whole, roasted, lean and fat|MAE|298|24.7|0|0|22.1|10.4|0|0.2
Lamb, shoulder, whole, roasted, lean and fat, weighed with bone|MAE|235|19.5|0|0|17.5|8.2|0|0.2
Lamb, stewing, pressure cooked, lean|MAE|248|28.7|0|0|14.8|6.5|0|0.2
Lamb, stewing, pressure cooked, lean and fat|MAE|291|25.7|0|0|20.9|9.6|0|0.2
Lamb, stewing, raw, lean and fat|MAE|203|22.5|0|0|12.6|5.9|0|0.2
Lamb, stewing, raw, lean and fat, weighed with bone|MAE|136|15.1|0|0|8.4|3.9|0|0.1
Lamb, stewing, stewed, lean|MAE|240|26.6|0|0|14.8|6.5|0|0.1
Lamb, stewing, stewed, lean and fat|MAE|279|24.4|0|0|20.1|9.2|0|0.1
Lamb's heart casserole, homemade|MR|161|11.8|9.9|0.6|8.1|2.9|0.4|1
Lancashire hotpot, homemade|MR|119|7.3|7.4|1.4|6.9|3|1.1|0.3
Langoustine, boiled|JK|86|19.7|0|0|0.8|0.2|0|0.5
Lard|OF|891|0|0|0|99|40.3|0|0
Lasagne, homemade|MR|180|9.6|15.2|2.8|9.6|4.2|1|0.6
Lasagne, homemade, with extra lean minced beef|MR|160|10.1|15.2|2.8|7|3.1|1|0.6
Lasagne, retail, reheated|MR|143|7.4|15.7|3|6.1|2.8|1.7|0.5
Lasagne, spinach, wholemeal, homemade|DR|93|4.2|13|2.2|3.1|1.3|2.3|0.3
Lasagne, vegetable, retail|DR|117|4.8|13.4|4.4|5.3|||0.5
Lasagne, vegetable, wholemeal, homemade|DR|106|4.8|12.4|3|4.6|2.2|2.1|0.3
Lassi, sweetened|BN|65|2.6|12.3|11.9|0.9|0.6|0|0.1
Laverbread|DR|52|3.2|1.6|0|3.7|||1.4
Leeks in cheese sauce, made with semi-skimmed milk, homemade|DR|82|4|4.6|2.6|5.5|3.2|1.4|0.2
Leeks in cheese sauce, made with skimmed milk, homemade|DR|79|4|4.6|2.6|5|2.9|1.4|0.2
Leeks in cheese sauce, made with whole milk, homemade|DR|87|4|4.5|2.5|6|3.6|1.2|0.2
Leeks, boiled in unsalted water|DG|16|1.2|2.5|2.3|0.2|0|1.9|0
Leeks, raw|DG|23|1.5|4.1|3.8|0.2|0|2.8|0
Leeks, roasted in rapeseed oil|DG|41|1.7|4.5|4.2|1.9|0.2|3.1|0
Lemon chicken, homemade|MR|150|16.9|7.1|3.3|6.2|0.6|0|0.1
Lemon curd|SC|266|0.6|58.4|52.5|4.9|1.5|0.2|0.2
Lemon curd, homemade|S|350|4.2|50.7|50.7|16|9.1|0|0.4
Lemon juice, fresh|PE|7|0.3|1.6|1.6|0|0|0.1|0
Lemon juice, fresh, weighed as whole fruit|FC|2|0.1|0.6|0.6|0|0|0|0
Lemon sole, flesh only, grilled|JA|91|21.5|0|0|0.6|0.2|0|0.4
Lemon sole, flesh only, raw|JA|73|16.7|0|0|0.7|0.2|0|0.3
Lemon sole, flesh only, steamed|JA|95|21.7|0|0|0.9|0.2|0|0.4
Lemon sole, flesh only, steamed, weighed with bones and skin|JA|73|16.7|0|0|0.7|0.2|0|0.3
Lemon sole, goujons, baked|JA|187|16|14.7|0.9|14.6|0||0.5
Lemonade|PCA|22|0|5.8|5.8|0|0|0|0
Lemonade, homemade|PCC|63|0|16.7|16.7|0|0|0.1|0
Lemons, flesh only, raw, weighed with peel and pips|FA|9|0.5|1.4|1.4|0.2|0.1||0
Lemons, peeled, flesh only|FA|14|0.8|2.2|2.2|0.3|0.1||0
Lemons, whole, without pips|FA|19|1|3.2|3.2|0.3|0.1||0
Lentil and nut roast, homemade|DR|222|10.6|18.8|2.7|12.1|1.8|3.8|0.7
Lentil and nut roast, with egg, homemade|DR|218|10.8|17.6|2.6|12.1|1.9|3.6|0.6
Lentil and potato pie, homemade|DR|111|5.3|18.6|1.4|2.2|0.4|2.3|0.8
Lentil and rice roast, homemade|DR|131|5.1|25.2|1.1|1.8|0.2|1.7|0.3
Lentil and rice roast, with egg, homemade|DR|131|5.5|24.1|1.1|2.1|0.3|1.6|0.3
Lentil cutlets, fried in vegetable oil, homemade|DR|199|8.5|24.2|1.2|8.3|0.6|1.7|0.1
Lentil pie, homemade|DR|175|6.9|29.1|4.2|4.3|0.3||0.2
Lentil roast, homemade|DR|139|7.7|21.9|2.5|3|0.4|3.4|0.7
Lentil roast, with egg, homemade|DR|141|8.2|20.3|2.3|3.6|0.6|3.1|0.7
Lentils, green and brown, whole, dried, boiled in unsalted water|DB|92|7.8|14.5|0.2|0.7|0.1|7.4|0
Lentils, green and brown, whole, dried, raw|DB|297|24.3|48.8|1.2|1.9|0.2|8.9|0
Lentils, red, split, dried, boiled in unsalted water|DB|102|8.1|16.9|0.4|0.7|0|6.3|0
Lentils, red, split, dried, raw|DB|311|25.6|51.2|1.3|1.8|0.3|17.4|0
Lettuce, average, raw|DG|11|1.2|1.4|1.4|0.1|0|1.5|0
Lime juice cordial, diluted|PCC|22|0|6|6|0|0|0|0
Lime juice cordial, undiluted|PCC|112|0.1|29.8|29.8|0|0|0|0
Lime juice, fresh|FC|9|0.4|1.6|1.6|0.1|0|0.1|0
Limes, flesh only|FA|9|0.7|0.8|0.8|0.3|0.1||0
Limes, flesh only, weighed with peel and pips|FA|6|0.5|0.6|0.6|0.2|0||0
Ling, raw|JA|82|18.8|0|0|0.7||0|0.3
Liqueurs, cream|QI|305|3|21.8|21.8|13|8.2|0|0.2
Liqueurs, high strength|QI|314|0|24.4|24.4|0|0|0|0
Liqueurs, low-medium strength|QI|262|0|32.8|32.8|0|0|0|0
Liquorice allsorts|SEC|349|3.7|76.7|62.4|5.2|3.6|2|0.1
Liver and bacon, fried, homemade|MR|247|28.9|0|0|14.7||0|0.9
Liver and onions, stewed, homemade|MR|142|14.7|5.4|4.3|6.9|1.3|1.5|0.1
Liver sausage|MI|226|13.4|6|1|16.7|5.3|0.7|2
Liver, calf, fried in corn oil|MG|176|22.3|0|0|9.6||0|0.2
Liver, calf, raw|MG|104|18.3|0|0|3.4|1|0|0.2
Liver, chicken, fried in corn oil|MG|169|22.1|0|0|8.9||0|0.2
Liver, chicken, raw|MG|92|17.7|0|0|2.3|0.7|0|0.2
Liver, lamb, fried in corn oil|MG|237|30.1|0|0|12.9||0|0.2
Liver, lamb, raw|MG|137|20.3|0|0|6.2|1.7|0|0.2
Liver, ox, raw|MG|155|21.1|0|0|7.8|2.9|0|0.2
Liver, ox, stewed|MG|198|24.8|3.6|0|9.5|3.5|0|0.3
Liver, pig, raw|MG|113|21.3|0|0|3.1|1|0|0.2
Liver, pig, stewed|MG|189|25.6|3.6|0|8.1|2.5|0|0.3
Lobster, boiled|JK|103|22.1|0|0|1.6|0.2|0|0.8
Lobster, boiled, weighed with shell|JK|37|8|0|0|0.6|0.1|0|0.3
Loganberries, raw|FA|17|1.1|3.4|3.4|0||2.5|0
Loganberries, stewed with sugar|FA|50|0.8|12.5|12.5|0|0|2|0
Loganberries, stewed without sugar|FA|14|0.9|2.9|2.9|0|0|2.1|0
Lollies, containing ice-cream|BP|118|1.4|20.9|20.9|3.8|2.1|0|0.1
Lollies, with real fruit juice|BP|73|0.1|18.6|17.8|0.3||0|0
Longans, canned in syrup, drained|FA|67|0.4|17.1|17|0.3|0.1||0.1
Longans, canned in syrup, whole contents|FA|63|0.3|16.5|16.4|0.2|0||0.1
Longans, flesh only, dried|FA|286|4.9|72|71.5|0.4|0.1||0.1
Loquats, flesh only, raw|FA|28|0.7|6.3|6.3|0.2|0||0
Lotus tubers, raw|DG|51|2.1|11|5.5|0.1|0||0.1
Lucozade|PCA|60|0|16|11.1|0|0|0|0.1
Luncheon meat, Chinese, steamed|MI|288|11.9|10.5||22.3||0|1.7
Lychees, flesh only, raw, weighed with skin and stone|FA|36|0.5|8.9|8.9|0.1|0|0.4|0
Lychees, raw, flesh only|FA|58|0.9|14.3|14.3|0.1|0|0.7|0
Macadamia nuts, salted|G|748|7.9|4.8|4|77.6|11.2|5.3|1
Macaroni cheese, homemade|AD|183|7.8|19.8|2.8|8.6|4.5|1.1|0.4
Macaroon, homemade|CDH|442|9.9|64|62|17.8|1.4|2.4|0.1
Mackerel, flesh only, grilled|JC|283|20.3|0|0|22.4|5.1|0|0.4
Mackerel, flesh only, grilled, fillets weighed with bones and skin|JC|278|19.9|0|0|22|5|0|0.4
Mackerel, flesh only, raw|JC|233|18|0|0|17.9|3.9|0|0.4
Mackerel, flesh only, smoked|JC|301|21.1|0|0|24.1|5|0|1.9
Maltesers and similar products|SEA|476|7.6|63|55.5|23.3|14.2|1.7|0.4
Mammie apple, flesh only|FA|60|0.5|14.4|14.4|0.4|||0
Mandarin oranges, canned in juice, whole contents|FA|32|0.7|7.7|7.7|0|0|0.3|0
Mango, unripe, green flesh, raw|DG|46|0.5|11.2|5.6|0.2|0.1|2.9|0.1
Mangoes, ripe, flesh only, raw|FA|48|0.7|10.7|10.4|0.6|0.2|1.1|0
Mangoes, ripe, flesh only, raw, weighed with skin and stone|FA|30|0.4|6.7|6.5|0.4|0.1|0.7|0
Mangosteen, flesh only|FA|73|0.6|16.4|16.1|0.5|||0
Marjoram, dried|H|271|12.7|42.5||7|||0.2
Marmalade|SC|261|0.1|69.5|69.5|0|0|0.5|0.2
Marrow, boiled in unsalted water|DG|9|0.4|1.6|1.4|0.2|0|0.6|0
Marrow, parwal, raw|DG|14|1.6|2.1|0.8|0|0||0
Marrow, raw|DG|12|0.5|2.2|2.1|0.2|0|0.5|0
Mars bar and own brand equivalents|SEA|404|4.1|66.6|63.3|15.3|7.3|1.5|0.4
Marshmallows|SEC|327|3.9|83.1|64.5|0|0|0|0.1
Marzipan, homemade|GA|460|10.4|50.1|48.7|25.7|2.2|3.3|0.1
Marzipan, white and yellow, retail|GA|389|5.3|67.6|67.6|12.7|1|2.4|0.1
Matoki, boiled in unsalted water|DG|91|1.3|22.3|0.6|0.2|0.1|1.5|0
Matoki, raw|DG|90|1.2|22.3|0.9|0.2|0.1|1.5|0
Mayonnaise, homemade|WC|786|1.7|0.1|0.1|84.2|12.2|0|0
Mayonnaise, reduced fat|WCG|288|1|8.2|4.6|28.1|2.1|0|
Mayonnaise, standard, retail|WCG|686|1.1|2.4|2.4|74.8|5.7|0|0.3
Mchicha, homemade|DR|73|3.6|4|3|4.7|0.4|3.3|0.4
Meat loaf, homemade|MR|213|16.6|12.7|1.5|10.9|4|0.4|0.4
Meat samosas, takeaway|MR|272|11.4|18.9|1.9|17.3|4.5|2.4|1
Meat spread|MI|192|15.7|2.3|0.2|13.4|5.5|2.2|1.5
Meatballs, pork and beef, in tomato sauce, homemade|MR|123|10|4.6|2.8|7.2|2.7|0.9|0.2
Medlars, flesh only|FA|42|0.5|10.6|10.6|0|0||0
Melon seeds|GA|583|28.5|9.9||47.7|12||0.2
Melon, Canteloupe-type, flesh only|FA|19|0.6|4.2|4.2|0.1|0|1.8|0
Melon, Canteloupe-type, flesh only, weighed whole|FA|12|0.4|2.5|2.5|0.1|0|1.1|0
Melon, Canteloupe-type, flesh only, weighed with skin|FA|13|0.4|2.8|2.8|0.1|0|1.2|0
Melon, flesh only, average|FA|24|0.5|5.5|5.5|0.1|0|1.3|0
Melon, flesh only, average, weighed whole|FA|15|0.3|3.5|3.5|0.1|0|0.8|0
Melon, flesh only, average, weighed with skin|FA|16|0.3|3.7|3.7|0.1|0|0.9|0
Melon, Galia, flesh only|FA|24|0.5|5.6|5.6|0.1|0|0.4|0.1
Melon, Galia, flesh only, weighed whole|FA|16|0.3|3.6|3.6|0.1|0|0.3|0.1
Melon, Galia, flesh only, weighed with skin|FA|16|0.3|3.8|3.8|0.1|0|0.3|0.1
Melon, Honeydew, flesh only, weighed whole|FA|17|0.3|4|4|0.1|0|0.4|0
Melon, Honeydew, flesh only, weighed with skin|FA|18|0.3|4.3|4.3|0.1|0|0.4|0
Melon, watermelon, flesh only|FA|31|0.5|7.1|7.1|0.3|0.1|0.1|0
Melon, watermelon, flesh only, weighed whole|FA|18|0.3|4|4|0.2|0|0.1|0
Melon, yellow flesh, flesh only|FA|29|0.5|6.8|6.8|0.1|0|0.7|0
Meringue, homemade|BR|385|6.3|96|96|0|0|0|0.3
Meringue, with cream, homemade|BR|331|2.9|27.2|27.2|24.2|15.1|0|0.1
Methi aloo, homemade|DR|142|2.7|10.1|1.5|10.4|1.1|2.9|1.3
Milk drink, fermented, with probiotics|BH|70|3|12.7|12.3|1.2|0.8|0.1|0.1
Milk shake, powder|PAA|388|1.3|98.3|98.3|1.6||0|0.1
Milk shake, powder, made up with semi-skimmed milk|BH|70|3.3|11.2|11.2|1.7||0|0.1
Milk shake, powder, made up with skimmed milk|BH|59|3.3|11.3|11.3|0.3||0|0.1
Milk shake, powder, made up with whole milk|BH|86|3.3|11.1|11.1|3.5||0|0.1
Milk, 1% fat, pasteurised|BA|41|3.5|4.8|4.8|1|0.6|0|0.1
Milk, Channel Islands, whole, pasteurised|BAB|72|3.5|4.3|4.3|4.7|3|0|0.1
Milk, Channel islands, whole, summer|BAB|73|3.9|4.1|4.1|4.7|3|0|0.1
Milk, Channel islands, whole, winter|BAB|72|3.2|4.4|4.4|4.7|3.3|0|0.1
Milk, condensed, whole, sweetened|BAR|310|7.4|55.5|55.5|8|5|0|0.2
Milk, evaporated, light|BAR|107|7.8|10.3|10.3|4.1|2.5|0|0.3
Milk, evaporated, whole|BAR|166|8.4|12.7|12.7|9.4|5.9|0|0.5
Milk, flavoured, pasteurised, chocolate|BAR|72|3.6|11.7|11|1.5|1|0|0.1
Milk, flavoured, pasteurised, strawberry, banana|BAR|64|3.6|9.6|8.9|1.5|1|0|0.1
Milk, goats, pasteurised|BC|62|3.1|4.4|4.4|3.7|2.4|0|0.1
Milk, human, colostrum|BC|56|2|6.6|6.6|2.6|1.1|0|0.1
Milk, human, mature|BC|69|1.3|7.2|7.2|4.1|1.9|0|0
Milk, human, transitional|BC|67|1.5|6.9|6.9|3.7|1.5|0|0.1
Milk, semi-skimmed, pasteurised, average|BAH|46|3.5|4.7|4.7|1.7|1.1|0|0.1
Milk, semi-skimmed, pasteurised, summer and autumn|BAH|46|3.5|4.5|4.5|1.7|1|0|0.1
Milk, semi-skimmed, pasteurised, winter and spring|BAH|47|3.4|4.9|4.9|1.7|1|0|0.1
Milk, semi-skimmed, UHT|BAH|46|3.3|4.9|4.9|1.6|1.1|0|0.1
Milk, sheeps, raw|BC|93|5.4|5.1|5.1|5.8|3.6|0|0.1
Milk, skimmed, dried, fortified|BAR|348|36.1|52.9|52.9|0.6|0.4|0|1.4
Milk, skimmed, pasteurised, average|BAE|34|3.5|4.8|4.8|0.3|0.1|0|0.1
Milk, skimmed, pasteurised, summer|BAE|32|3.5|4.4|4.4|0.2|0.1|0|0.1
Milk, skimmed, pasteurised, winter|BAE|32|3.5|4.2|4.2|0.2|0.1|0|0.1
Milk, skimmed, UHT|BAE|33|3.4|4.9|4.9|0.1||0|0.1
Milk, soya, non-dairy alternative to milk, sweetened, fortified|BC|43|3.1|2.5|2.2|2.4|0.4|0.5|0.1
Milk, soya, non-dairy alternative to milk, unsweetened, fortified|BC|26|2.4|0.5|0.2|1.6|0.2|0.5|0
Milk, whole, pasteurised, average|BAK|63|3.4|4.6|4.6|3.6|2.3|0|0.1
Milk, whole, pasteurised, summer and autumn|BAK|61|3.4|4.1|4.1|3.6|2.3|0|0.1
Milk, whole, pasteurised, winter and spring|BAK|64|3.3|5|5|3.6|2.3|0|0.1
Milk, whole, UHT|BAK|66|3.2|4.8|4.8|3.9|2.4|0|0.1
Milkshake, thick, takeaway|BAR|88|3.7|15.3|11.1|1.8|1.2|0|0.1
Milky Way and own brand equivalents|SEA|444|3.8|76.6|69.7|15.7|7.7|1|0.6
Mince pies, retail|AS|377|3.8|60.7|35.5|14.9|6|2.6|0.3
Mincemeat|SC|274|0.6|62.1|62.1|4.3||1.3|0
Mincemeat, vegetarian, homemade|S|306|1.7|43.8|42.5|9.5|4.4|1.4|0.2
Minibreads, toasted, retail|AM|423|10.5|68.9|3.3|13.6|3.2|4.2|2.2
Mint sauce|WCN|101|1.6|21.5|21.5|0|0||1.2
Mint sauce, homemade|WC|85|0.8|19.4||0.1|0||0
Mint, dried|H|279|24.8|34.6||4.6|||0.2
Mint, fresh|H|43|3.8|5.3||0.7|||0
Mixed herbs, dried|H|261|12.1|36.3||8.5|||0.2
Molasses|SC|266|0|68.8|59.4|0.1|0|0|0.1
Monkfish, flesh only, grilled|JA|96|22.7|0|0|0.6|0.1|0|0.1
Monkfish, flesh only, grilled, weighed with bones|JA|74|17.5|0|0|0.4|0.1|0|0.1
Monkfish, flesh only, raw|JA|66|15.7|0|0|0.4|0.1|0|0
Mooli paratha, homemade|AF|171|5.9|33.8|1.8|2.3|0.4|4.8|1
Moussaka, homemade|MR|128|8.5|4.5|2.7|8|3.4|1|0.2
Moussaka, retail, reheated|MR|140|8.3|8.6|2|8.3|2.9|1.9|0.7
Moussaka, vegetable, homemade|DR|133|4.4|8.7|2.4|8.6|2.4|1.2|0.2
Moussaka, vegetable, retail|DR|98|5.9|8|4.5|4.9|||0.5
Mousse, chocolate, low fat|BR|123|5.5|18|15.8|3.7|2.5||0.2
Mousse, fruit|BR|143|4.5|18|18|6.4|4.1||0.2
Muesli, Swiss style, no added sugar or salt, unfortified|AI|357|9.8|70.7|13|5.9|1.2|8.5|0.2
Muesli, Swiss style, unfortified|AI|366|9.2|72.6|21.3|6.3|1.3|8.8|0.3
Muffins, American, chocolate, retail|AN|436|5.5|49.5|30.9|25.4|4.8|1|1
Muffins, American, not chocolate, retail|AN|375|5|47.8|27.7|19.5|2.4|1.8|0.6
Muffins, English style, white|AP|223|10|44.2|3.4|1.9|0.4|2.6|1.1
Muffins, English style, white, toasted|AP|261|11.3|51|3.8|2.7|0.4|3|1.2
Mulberries, whole fruit, raw|FA|36|1.3|8.1|8.1|0|||0
Mulberries, whole fruit, stewed with sugar|FA|65|1|16.2|16.2|0|0||0
Mulberries, whole fruit, stewed without sugar|FA|30|1.1|6.9|6.9|0|0||0
Mullet, Grey, flesh only, grilled|JA|150|25.7|0|0|5.2|1.4|0|0.2
Mullet, Grey, flesh only, raw|JA|115|19.8|0|0|4|1.1|0|0.2
Mullet, Grey, grilled, weighed with bones and skin|JA|82|14.1|0|0|2.9|0.8|0|0.1
Mullet, Red, flesh only, grilled|JA|121|20.4|0|0|4.4||0|0.3
Mullet, Red, flesh only, grilled, weighed with bones and skin|JA|57|9.6|0|0|2.1||0|0.1
Mullet, Red, flesh only, raw|JA|109|18.7|0|0|3.8||0|0.2
Mushroom, dried|DI|159|21.8|4.8|3.6|6|1.2|13.3|0.2
Mushrooms, Chinese, dried, raw|DG|284|10|59.9||1.8|||0.1
Mushrooms, Jew's ear, tender, dried, raw|DG|279|6.9|62.4||1|||0.2
Mushrooms, Jew's ear, tender, dried, soaked, raw|DG|29|0.7|5.7||0.7|||0
Mushrooms, Jew's ear, tough, dried, raw|DG|325|4.8|68.7||2|||0.3
Mushrooms, Jew's ear, tough, dried, soaked, raw|DG|76|1.1|15.1||0.2|||0.1
Mushrooms, oyster, raw|DG|8|1.6|0|0|0.2|0||0.2
Mushrooms, shiitake, cooked|DG|55|1.6|12.3||0.2|0.1||0
Mushrooms, shiitake, dried, raw|DG|296|9.6|63.9||1|0.2||0
Mushrooms, white, fried in corn oil|DG|106|1.4|0.4|0.4|11|1.6|1|0
Mushrooms, white, fried in rapeseed oil|DG|106|1.4|0.4|0.4|11|0.8|1|0
Mushrooms, white, fried in salted butter|DG|106|1.4|0.4|0.4|11|7.4|1|0.4
Mushrooms, white, raw|DG|7|1|0.3|0.3|0.2|0|0.7|0
Mushrooms, white, stewed in unsalted water|DG|9|1.4|0.1|0|0.3|0.1|2.6|0
Mussels in white wine sauce, cooked|JM|82|9.7|3.7|0.8|3.2|1.3|0|1.5
Mussels, purchased cooked|JM|104|17.7|3.5|0|2.2|0.3|0|1
Mussels, raw|JM|74|12.1|2.5|0|1.8|0.4|0|0.7
Mustard and cress, raw|DG|13|1.6|0.4|0.4|0.6|0|1.1|0
Mustard leaves, boiled in unsalted water|DG|17|2|1.9|0.5|0.2|0||0
Mustard leaves, raw|DG|27|2.5|3.6|0.8|0.3|0||0.1
Mustard powder|WY|452|28.9|20.7||28.7|1.5||0
Mustard, powder, made up|WY|226|14.5|10.4||14.4|0.8||0
Mustard, smooth|WY|139|7.1|9.7|7.8|8.2|0.5||7.4
Mustard, wholegrain|WY|140|8.2|4.2|3.9|10.2|0.6|4.9|4.1
Nectarines, flesh and skin, raw|FA|43|1|9.8|9.8|0.3|0|1.3|0
Nectarines, flesh and skin, raw, weighed with stones|FA|40|0.9|9|9|0.3|0|1.2|0
Noodles, egg, dried, raw|AD|338|12|72.6|1.7|2|0.3|3.9|1.3
Noodles, egg, fine, dried, boiled in unsalted water|AD|129|4.7|27.5|0|0.8|0.1|2.3|0.3
Noodles, egg, medium, dried, boiled in unsalted water|AD|166|5.8|35.7|0|1|0.2|3|0.4
Noodles, egg, thick, dried, boiled in unsalted water|AD|143|5|30.7|0|0.9|0.1|2.6|0.3
Noodles, rice, fine, dried, boiled in unsalted water|AD|89|1.9|21.3|0|0.2|0.1|1.1|0
Nougat, homemade|SEC|413|5.2|80|79.6|10.2|1.6|1.1|0.3
Nut and rice roast, mixed nuts with egg, homemade|DR|333|12.1|23.5|2.7|21.9|3.5|3.5|1.1
Nut and rice roast, mixed nuts, homemade|DR|346|12|25.2|2.9|22.6|3.5|3.7|1.1
Nut and seed roast, mixed nuts and sunflower seeds with egg, homemade|DR|335|13|18.1|2.7|23.9|3.4|3.9|0.8
Nut and seed roast, mixed nuts and sunflower seeds, homemade|DR|349|12.9|19.6|2.9|24.9|3.4|4.2|0.8
Nut and vegetable roast, mixed nuts with egg, homemade|DR|304|11.3|18.3|3.6|21.2|3.3|3.6|0.7
Nut and vegetable roast, mixed nuts, homemade|DR|314|11.1|19.6|3.8|21.9|3.2|3.9|0.8
Nut croquettes, fried in sunflower oil, homemade|DR|351|9.3|21.6|2.5|26.2|3.6|3.4|0.6
Nut croquettes, fried in vegetable oil, homemade|DR|351|9.3|21.6|2.5|26.2|3.4|3.4|0.6
Nut cutlets, retail, fried in sunflower oil|DR|289|4.8|18.7|1.3|22.3|2.5|1.7|0.5
Nut cutlets, retail, fried in vegetable oil|DR|289|4.8|18.7|1.3|22.3|2.4|1.7|0.5
Nut cutlets, retail, grilled|DR|212|5.1|19.9|1.4|13|1.4|1.8|0.6
Nut roast, homemade|DR|335|13.2|18.8|4.1|23.5|3.6|4|0.4
Nut roast, mixed nuts with egg, homemade|DR|338|13.3|16.9|3|24.7|3.9|3.9|0.8
Nut, mushroom and rice roast, homemade|DR|260|7.8|24.3|2.8|15.3|2.2|2.7|0.7
Nuts, mixed|GA|581|23.8|11.6|5.6|49.1|7.7|6.2|0
Oatcakes, plain, retail|AM|453|9.3|62.8|3.2|20|5.7|9.4|2
Octopus, raw|JM|83|17.9|0|0|1.3|0.3|0|
Oil, coconut|OC|899|0|0|0|99.9|86.5|0|0
Oil, cod liver|OC|899|0|0|0|99.9|21.1|0|0
Oil, corn|OC|899|0|0|0|99.9|14.4|0|0
Oil, cottonseed|OC|891|0|0|0|99|26.1|0|0
Oil, evening primrose|OC|899|0|0|0|99.9|7.8|0|0
Oil, grapeseed|OC|899|0|0|0|99.9|11.1|0|0
Oil, hazelnut|OC|899|0|0|0|99.9|7.8|0|0
Oil, olive|OC|899|0|0|0|99.9|14.3|0|0
Oil, palm|OC|899|0|0|0|99.9|47.8|0|0
Oil, peanut (groundnut)|OC|899|0|0|0|99.9|20|0|0
Oil, rapeseed|OC|899|0|0|0|99.9|6.6|0|0
Oil, safflower|OC|899|0|0|0|99.9|9.7|0|0
Oil, sesame|OC|898|0.2|0|0|99.7|14.6|0|0
Oil, soya|OC|899|0|0|0|99.9|15.6|0|0
Oil, sunflower|OC|899|0|0|0|99.9|12|0|0
Oil, vegetable, average|OC|899|0|0|0|99.9|6.6|0|0
Oil, walnut|OC|899|0|0|0|99.9|9.1|0|0
Oil, wheatgerm|OC|899|0|0|0|99.9|18.6|0|0
Okra with tomatoes and onion, Greek, homemade|DR|180|2.8|5|4.2|16.7|2.5|4.1|0
Okra with tomatoes and onion, West Indian, homemade|DR|98|3|4.7|4|7.7|0.7|4.2|0.1
Okra, boiled in unsalted water|DG|16|1.8|1.9|1.4|0.2|0.1|3.1|0
Okra, raw|DG|31|2.8|3|2.5|1|0.3|4|0
Okra, stir-fried in corn oil|DG|269|4.3|4.4|3.6|26.1|3.3|6.3|0
Olives, green, in brine, drained, flesh and skin|FA|103|0.9|0|0|11|1.7|2.9|3.3
Olives, green, in brine, drained, flesh and skin, weighed with stones|FA|82|0.7|0|0|8.8|1.4|2.3|2.7
Omelette, cheese, homemade|CD|268|15.9|0|0|22.7|9.6|0|0.8
Omelette, curried, homemade|CDE|370|8.4|3.5|1.4|36|20.5|1.6|1
Omelette, plain, homemade|CD|191|10.9|0|0|16.4|3.2|0|0.3
Omelette, Spanish, homemade|CD|112|5.6|5.9|3.2|7.6|1.2|1.3|0.1
Onion sauce, made with semi-skimmed milk, homemade|WCD|88|3|9|4.8|4.7|1.9|1|0.2
Onion sauce, made with skimmed milk, homemade|WCD|80|3.1|9|4.8|3.8|1.3|1|0.2
Onion sauce, made with whole milk, homemade|WCD|91|3.3|7.8|4.8|5.5|2.7|0.7|0.1
Onions, baked|DG|43|1.2|9.9|7.7|0.2|0|2.7|0
Onions, boiled in unsalted water|DG|25|0.7|5.4|4.2|0.3|0|2.3|0
Onions, dried, raw|DG|309|8.8|70.2|54.4|1.2||19.3|0.3
Onions, fried in butter|D|95|1.2|11.2|8.6|5.3|3.5|3|
Onions, fried in corn oil|DG|95|1.2|11.2|8.6|5.3|0.7|3|0
Onions, fried in lard|DG|95|1.2|11.2|8.6|5.3|2.1|3|0
Onions, fried in rapeseed oil|DG|95|1.2|11.2|8.6|5.3|0.3|3|0
Onions, fried in sunflower oil|DG|95|1.2|11.2|8.6|5.3|0.6|3|0
Onions, pickled, drained|DG|24|0.9|4.9|3.5|0.2|0|1.6|1.1
Onions, raw|DG|35|1|8|6.2|0.1|0|2.2|0
Orange juice, ambient, UHT|FC|34|0.6|8.5|8.5|0|0|0|0
Orange juice, chilled|FC|36|0.9|8.6|8.6|0|0|0|0
Orange juice, freshly squeezed|FC|33|0.6|8.1|8.1|0|0|0.1|0
Orange juice, freshly squeezed, weighed as whole fruit|FC|15|0.3|3.7|3.7|0|0|0|0
Orange roughy, raw|JC|126|14.7|0|0|7|0.3|0|0.2
Oranges, flesh only|FA|36|0.8|8.2|8.2|0.2|0.1|1.2|0
Oranges, flesh only, weighed with peel and pips|FA|27|0.8|5.8|5.8|0.2|0|1.2|0
Ortaniques, flesh only|FA|49|1|11.7|11.7|0.2|0|1.7|0
Ovaltine powder, made up with semi-skimmed milk|PAA|81|3.9|13.4|9.5|1.7|1.1|0.5|0.1
Ovaltine powder, made up with skimmed milk|PAA|70|3.9|13.5|9.6|0.4|0.3|0.5|0.1
Ovaltine powder, made up with whole milk|PAA|96|3.8|13.3|9.4|3.4|2.2|0.5|0.1
Ovaltine, powder|PAA|358|7.3|83.1|48.3|1.9|1.4|4.3|0.3
Oxtail, meat only, stewed with added salt|MG|243|30.5|0|0|13.4||0|0.5
Oxtail, meat only, stewed, weighed with fat and bones|MG|92|11.6|0|0|5.1||0|0.2
Oxtail, raw|MG|171|20|0|0|10.1|4.2|0|0.3
Oysters, raw|JM|65|10.8|2.7|0|1.3|0.2|0|1.3
Oysters, raw, weighed with shells|JM|9|1.5|0.4|0|0.2|0|0|0.2
Pak choi, steamed|DG|14|1.5|1.9|1.5|0.1|0|2|0.1
Pakora, vegetable, takeaway and restaurant|DR|293|8.4|16.5|1.5|22|3.7|3.3|1.2
Pakora/bhajia, aubergine, fried in vegetable oil, homemade|DR|294|7.9|17.2|2.1|22.5|1.6|4.8|0
Pakora/bhajia, cauliflower, fried in vegetable oil, homemade|DR|320|9.2|18.2|2.8|23.9|1.7|4.7|0.1
Pakora/bhajia, onion, fried in vegetable oil, homemade|DR|270|11.2|24.6|3.4|14.7|1.1|5.7|0
Pakora/bhajia, potato and cauliflower, fried in vegetable oil, homemade|DR|325|8.6|23.9|2|22.3|1.8|4|0
Pakora/bhajia, potato, carrot and pea, fried in vegetable oil, homemade|DR|355|12.5|28.9|1.9|22.7|1.7|6.1|0
Pakora/bhajia, potato, fried in vegetable oil, homemade|DR|315|9.2|28.4|1.4|19.6|1.4|5|0.1
Pakora/bhajia, spinach, fried in vegetable oil, homemade|DR|360|14.6|30|1.9|22.2|1.7|7|0.2
Pakora/bhajia, vegetable, retail|DR|238|6.4|21.4|2.4|14.7|1|3.6|1.1
Pancakes (served with crispy duck), pancakes only, takeaway|AT|305|7.8|53.3|5.2|7.9|||0.3
Pancakes, savoury, made with semi-skimmed milk, homemade|AT|203|6.9|26.6|3.8|8.4|2|1.1|0.1
Pancakes, stuffed with vegetables, homemade|DR|113|4.1|15.8|4.4|4.2|1|1.2|0.1
Pancakes, stuffed with vegetables, wholemeal, homemade|DR|115|4.4|14.2|4.5|5|1.4|2.1|0.1
Pangasius, flesh only, baked|JA|109|21.8|0|0|2.3|0.7|0|0.7
Pangasius, flesh only, poached|JA|102|20.5|0|0|2.2|0.7|0|0.7
Pangasius, flesh only, raw|JA|74|14.9|0|0|1.6|0.5|0|0.5
Papadums, takeaway|AF|501|11.5|28.3|0|38.8|8|6.3|
Papaya, flesh only, raw|FA|44|0.7|9.5|9.5|0.6|0.2|1.8|0
Papaya, flesh only, raw, weighed with skin and pips|FA|27|0.4|5.7|5.7|0.4|0.1|1.1|0
Papaya, unripe, green flesh, raw|DG|27|0.9|5.5||0.1|0|1.5|0
Parrot fish, raw|JA|83|19.9|0|0|0.4|0.1|0|0.2
Parsley, dried|H|181|15.8|14.5|12.4|7||26.9|0.5
Parsley, fresh|H|34|3|2.7|2.3|1.3||5|0.1
Parsnip, boiled in unsalted water|DG|66|1.2|14.7|4.3|0.7|0.1|2.6|0
Parsnip, raw|DG|64|1.8|12.5|5.7|1.1|0.2|4.7|0
Parsnip, roasted in rapeseed oil|DG|158|2.4|28.8|8.4|4.5|0.4|5.1|0
Partridge, meat only, roasted|MCI|212|36.7|0|0|7.2|1.9|0|0.3
Partridge, meat only, roasted, weighed with bone|MCI|127|22|0|0|4.3|1.1|0|0.2
Passion fruit juice|FC|47|0.8|10.7|10.7|0.1|0|0|0
Passion fruit, flesh and pips|FA|36|2.6|5.8|5.8|0.4|0.1|3.3|0
Passion fruit, flesh and pips, weighed with skin|FA|22|1.7|3.5|3.5|0.2|0|2|0
Pasta and sauce mixes, dried, raw|AD|358|12.8|70|8.1|4.9|2.3|4.5|2.9
Pasta shapes, coloured, flavoured, dried, raw|AD|341|11|75.4|2.3|1.6|0.2|5.5|0
Pasta with ham and mushroom sauce, homemade|MR|132|5.7|16.2|1|5.3|3.2|1.2|0.2
Pasta with meat and tomato sauce, homemade|MR|140|6.6|20.4|1.9|4.1|1.4|2.1|0.2
Pasta, egg, fresh, filled with cheese and tomato, boiled in unsalted water|AD|193|8.7|28.1|0.2|5.9|3.1|2.3|0.5
Pasta, egg, fresh, filled with cheese only, boiled in unsalted water|AD|216|10.5|30.2|2.2|6.7|3.5|2.2|0.6
Pasta, egg, fresh, filled with green vegetables/herbs and cheese, boiled in unsalted water|AD|195|8.7|28.7|0.1|5.8|3.2|1.6|0.6
Pasta, egg, fresh, filled with meat, boiled in unsalted water|AD|200|10.1|31.3|1|4.7|1.8|1.9|0.7
Pasta, egg, fresh, filled with mushrooms, boiled in unsalted water|AD|173|8.1|27.1|0.7|4.3|2.3|1.9|0.5
Pasta, egg, fresh, raw|AD|282|10.6|57|2.1|2.9|0.7|3.3|0.1
Pasta, egg, white, dried, raw|AD|365|12.9|74.8|2.1|3.6|0.9|3.9|0.1
Pasta, egg, white, tagliatelle, fresh, boiled in unsalted water|AD|152|5.8|30.6|0|1.6|0.4|2|0
Pasta, plain, fresh, boiled|AD|159|6.6|31.8|0.6|1.5|0.3|1.9|0
Pasta, ravioli, meat filling, canned in tomato sauce|AD|77|2.3|14.8|3.4|1.4|0.5|1.1|0.7
Pasta, spaghetti, canned, in tomato sauce|AD|72|2.1|16.2|5.5|0.3|0.1|0.9|0.5
Pasta, white,  twists, fusilli, dried, boiled in unsalted water|AD|146|4.8|32.9|0.6|0.4|0.1|2.6|0
Pasta, white, dried, raw|AD|343|11.3|75.6|2.1|1.6|0.2|3.7|0
Pasta, white, spaghetti, dried, boiled in unsalted water|AD|141|4.4|31.5|1|0.6|0.1|1.7|0
Pasta, white, twists, fusilli, dried, boiled in salted water|AD|150|5|32.9|0.6|0.7|0.1|2.6|0.4
Pasta, wholewheat, spaghetti, dried, boiled in unsalted water|AD|134|5.2|27.5|0|1.1|0.2|4.2|0
Pasta, wholewheat, spaghetti, dried, raw|AD|329|12.6|68.3|3.9|2.5|0.4|11.7|0
Pastichio|DR|150|7|17.2|2.8|6.3|3.7|1.6|0.2
Pastries, Asian|AP|538|6.3|43|22.6|39.1|||0.5
Pastries, chocolate eclairs, cream filled, retail|AP|387|6.1|28.2|24|28.5|13.6|1.4|0.3
Pastries, cream filled, retail|AP|415|3.3|41.4|27.3|27.4|16.1|2.9|0.5
Pastries, Danish, retail|AP|446|4.9|43.6|17.3|29.2|11.8|2.1|0.6
Pastries, Greek, baklava, retail|AP|456|6.7|54.1|29|25.1|9.7|2|0.4
Pastry, cheese, shortcrust, homemade|AO|491|13.2|39.2|0.5|32.4|20.2|1.9|1
Pastry, filo, retail, cooked|AO|363|10|77.1|3.1|3.8|0.4|4.5|1.2
Pastry, filo, retail, uncooked|AO|278|7.6|58.9|2.4|2.9|0.3|3.4|0.9
Pastry, flaky/puff, retail, cooked|AO|486|6.7|42.8|1.9|33.2|15.9|3.5|1.1
Pastry, flaky/puff, retail, uncooked|AO|384|5.3|33.7|1.5|26.2|12.6|2.8|0.8
Pastry, shortcrust, retail, cooked|AO|547|6.9|47.5|1|37.9|14.1|4.1|0.7
Pastry, shortcrust, retail, uncooked|AO|453|5.7|39.4|0.9|31.4|11.7|3.4|0.6
Pastry, wholemeal, cooked, homemade|AO|487|8.3|48.9|1.2|30|18.4|7.1|0.6
Pasty, vegetable, homemade|DR|301|4.2|30|1.8|19.1|7.1|2.8|0.3
Pasty, vegetable, wholemeal, homemade|DR|272|4.9|30.7|1.9|15.2|9.2|4|0.3
Pate, liver|MI|349|12.6|1.2|0.4|32.7|9.5|0.6|1.9
Pate, meat, reduced fat|MI|191|18|3|1.3|12|3.5|0.8|1.8
Pate, tuna|JR|312|16.2|1.5|0.4|26.8|3.9|0.7|1
Patra leaves, raw|DG|39|4|2.6|2.2|1.5|0.3||0
Pavlova, toffee/chocolate, no fruit|BR|370|3.8|47.4|45.3|19.7|10.8|1.1|0.2
Pavlova, with fruit and cream|BR|244|2.7|42.2|41|8.3|4.6|1.9|0.1
Peach melba, homemade|BP|170|1.7|18.1|14.9|10.5|6.7|0.4|0.1
Peaches, canned in juice, whole contents|FA|39|0.6|9.7|9.7|0|0|0.8|0
Peaches, canned in syrup, whole contents|FA|55|0.5|14|14|0|0|0.9|0
Peaches, flesh and skin, raw, weighed with stone|FA|30|0.9|6.8|6.8|0.1|0|1.3|0
Peaches, raw, flesh and skin|FA|33|1|7.6|7.6|0.1|0|1.5|0
Peanut brittle, homemade|SEC|483|8.6|73.8|71.8|19|5.3|2|0.3
Peanut butter, smooth|GA|607|22.8|13.1|6.7|51.8|12.8|6.6|0.9
Peanuts and raisins|GA|436|15.4|37.5|34|25.9|4.9|4.4|0.1
Peanuts, dry roasted|GA|590|25.7|10.3|3.8|49.8|8.9|7.6|2
Peanuts, kernel only, plain, unsalted|GA|564|25.8|12.5|6.2|46|8.7|6.2|0
Peanuts, kernel only, plain, weighed with shells|GA|389|17.7|8.6|4.3|31.8|6|4.3|0
Peanuts, raisins and chocolate chips|GA|445|12.4|44.4|42|25.4||3.4|0.1
Peanuts, roasted and salted|GA|602|24.7|7.1|3.8|53|9.5|8|1
Pears, average, flesh and skin, raw, weighed with core and stalk|FA|37|0.3|9.2|9.2|0.1|0|2.3|0
Pears, average, raw, flesh only|F|44|0.3|11.3|11.3|0.1|0|2.7|0
Pears, average, stewed with sugar|F|72|0.2|18.8|18.8|0.1|0|2.1|0
Pears, average, stewed without sugar|F|38|0.3|9.8|9.8|0.1|0|2.3|0
Pears, canned in juice, whole contents|FA|33|0.3|8.5|8.5|0|0|1.4|0
Pears, dried|FA|207|1.6|52.4|52.4|0.5||8.3|0
Pears, Nashi, flesh and skin, raw|FA|29|0.3|7.1|7.1|0.1|0|1.5|0
Pears, Nashi, flesh and skin, raw, weighed with core|FA|26|0.3|6.3|6.3|0.1|0|1.3|0
Pears, raw, flesh and skin|FA|43|0.3|10.9|10.9|0.1|0|2.7|0
Pears, raw, flesh only, peeled, weighed with skin and core|F|31|0.2|7.9|7.9|0.1|0|1.9|0
Peas, boiled in unsalted water|DF|79|6.7|10|1.2|1.6|0.3|5.6|0
Peas, canned in water, re-heated, drained|DF|59|5.3|8|1.7|0.9|0.2|5.3|0
Peas, dried, boiled in unsalted water|DF|109|6.9|19.9|0.9|0.8|0.3|5.5|0
Peas, dried, raw|DF|303|21.6|52|2.4|2.4|0.4|13|0.1
Peas, frozen, boiled in unsalted water|DF|70|5.5|11.2|5.9|0.7|0.1|5.5|0
Peas, frozen, microwaved|DF|71|5.7|10.8|6.6|0.9|0.2|5.6|0
Peas, frozen, raw|DF|68|5.3|10.7|5.7|0.7|0.1|5.3|0
Peas, mange-tout, boiled in unsalted water|DF|32|3.3|4.2|3.7|0.4|0.1|1.6|0
Peas, mange-tout, raw|DF|32|3.6|4.2|3.4|0.2||2.3|0
Peas, mange-tout, stir-fried in rapeseed oil|DF|69|2.8|3.6|3.2|4.9|0.3|1.4|0
Peas, marrowfat, canned, re-heated, drained|DF|87|6.9|13.8|0.9|0.8|0.1|5|0.4
Peas, mushy, canned, re-heated|DF|81|5.8|13.8|1.7|0.7|0.1|3.1|0.6
Peas, raw|DF|83|6.9|11.3|2.3|1.5|0.6|5.3|0
Peas, split, dried, boiled in unsalted water|DF|126|8.3|22.7|0.9|0.9|0.2|2.7|0
Peas, split, dried, raw|DF|328|22.1|58.2|1.9|2.4|0.4|6.3|0.1
Peas, sugar-snap, boiled in unsalted water|DG|33|3.1|4.7|3.4|0.3||1.3|0
Peas, sugar-snap, raw|DF|34|3.4|5|3.7|0.2||1.5|0
Pecan nuts, kernel only|GA|689|9.2|5.8|4.3|70.1|5.7|4.7|0
Pecan nuts, kernel only, weighed with shells|GA|337|4.5|2.8|2.1|34.3|2.8|2.3|0
Peel, mixed|FA|287|0.3|74.1|51.2|0.9||4.5|0.7
Pepper, capsicum, red, boiled in unsalted water|DG|17|0.8|3.4|3.3|0.1|0|2.4|0
Pepper, capsicum, red, raw|DG|21|0.8|4.3|4.2|0.2|0.1|2.2|0
Pepper, capsicum, yellow, boiled in unsalted water|DG|26|0.9|5.3|5.1|0.3|0|2.4|0
Pepper, capsicum, yellow, raw|DG|23|0.8|4.6|4.4|0.2|0|2.2|0
Pepper, cayenne, ground|H|318|12|31.7||17.3|2.6||0.1
Peppermint creams, homemade|SEC|366|0.7|96.9|95.9|0|0|0|0.1
Peppermints|SEC|393|0.5|102.7|102.7|0.7||0|0
Peppers, capsicum, chilli, green, raw|DG|20|2.9|0.7|0.7|0.6|||0
Peppers, capsicum, chilli, red, raw|DG|26|1.8|4.2|4.2|0.3|0||0
Peppers, capsicum, green, boiled in unsalted water|DG|18|1|2.6|2.3|0.5|0.1|1.8|0
Peppers, capsicum, green, raw|DG|15|0.8|2.6|2.4|0.3|0.1|1.6|0
Peppers, green, stuffed with rice, homemade|DR|77|1.7|14.4|5.5|1.9|0.2|1.3|0
Peppers, green, stuffed with vegetables, cheese topping, homemade|DR|80|2.6|5.2||5.6|||0.1
Peppers, stuffed with beef, rice and vegetables, homemade|MR|99|6.2|9.2|2.5|4.3|1.8|1|0.1
Pesto sauce, homemade|DR|501|19|2.4||46.2|12.3||0.7
Pesto, green|WC|420|5.6|3.9|2.3|42.5|6.5|1.1|2.1
Pesto, red|WC|317|5|5.9|5.2|30.6|4.7|3.3|1.9
Pheasant, meat only, roasted|MCK|220|27.9|0|0|12|4.1|0|0.2
Pheasant, meat only, roasted, weighed with bone|MCK|114|14.5|0|0|6.2|2.1|0|0.1
Physalis, fruit only|FA|53|1.8|11.1|11.1|0.2|0||0
Piccalilli|WCN|84|1|17.6|14.8|0.5|0.1|1|1.9
Pickle, sweet|WCG|111|0.6|28|24.6|0.1|0|1.2|2.8
Pie, apple, pastry, double crust, deep filled, retail|AS|256|3.3|38.5|18|10.9|||0.4
Pie, apple, pastry, double crust, retail|AS|245|3.8|30.3|7|12.9|4|2.6|0.4
Pie, banoffee|BR|319|3.8|32.9|20.9|20|11.2|1.8|0.4
Pie, beef, puff or shortcrust pastry, family size, retail|MR|220|8.9|18.1|1.2|13|5.5|2|0.8
Pie, beef, puff or shortcrust pastry, individual, retail|MR|292|9.2|25.5|1.2|17.7|7.9|2.1|0.9
Pie, cheese and potato, homemade|BV|132|5|12.6|1.5|7.2|3.3|1.1|0.3
Pie, chicken and mushroom, single crust, homemade|MR|202|13.6|14.3|2|10.4|4.4|1|0.3
Pie, chicken, individual, baked|MI|288|9|24.6|1.6|17.7|7|1.7|0.7
Pie, Cottage, homemade|MR|126|6.3|10.4|1.6|6.3|2.4|1.3|0.4
Pie, Cottage/Shepherd's, reheated|MR|111|4.5|11.9|1.6|5.4|2.4|1.2|0.6
Pie, fish, white fish, homemade|JR|101|8.6|12.7|1.5|2.1|0.8|1|0.1
Pie, fish, white fish, retail, baked|JR|124|6.6|14.4|1.8|4.8|2.6|2.1|0.6
Pie, fruit, individual, retail|AS|361|3.1|60|31|13.7|4.9|4.3|0.3
Pie, game, homemade|MI|381|12.2|34.7|3.4|22.5|7.9|1.3|1.1
Pie, lemon meringue, retail|AS|251|2.9|43.5|29.3|8.5|3.1|0.7|0.3
Pie, lentil and cheese, homemade|DR|182|11|14.5|1.5|9.3|3.8|2.3|0.4
Pie, Quorn and vegetable|DR|174|7.6|13.2|3.4|10.4|4.9|3.4|0.5
Pie, spinach, homemade|DR|177|6.2|8.6|2.6|13.3|5.6|2|0.8
Pie, steak and kidney, double crust, homemade|MR|305|14.6|22.2|0.9|18.1|8.5|1.8|0.7
Pie, steak and kidney, single crust, homemade|MI|243|17|15.3|0.6|13.1|6.1|1.2|0.5
Pie, turkey, single crust, homemade|MR|205|13.8|14.9|2.4|10.4|4.3|1.5|0.3
Pie, vegetable, homemade|DR|160|2.9|17.1|2.8|9.4|2.6|1.5|0.3
Pie, vegetable, wholemeal, homemade|DR|151|3.4|18|3|7.8|4.7|2.5|0.3
Pigeon, meat only, roasted|MCM|187|29|0|0|7.9||0|0.2
Pigeon, meat only, roasted, weighed with bone|MCM|88|13.6|0|0|3.7||0|0.1
Pilaf, rice with spinach, homemade|DR|104|3.7|17.8|1.6|1.9|0.3|1.7|0.3
Pilaf, rice with tomato, homemade|DR|147|2.9|27.9|0.9|2.6|0.4|0.7|0.8
Pilau, egg and potato, brown rice, homemade|DR|117|4.7|19.5|1.6|2.8|0.6|1.4|0.1
Pilau, egg and potato, homemade|DR|124|4.4|22.4|1.4|2.5|0.5|1|0.1
Pilau, mushroom, homemade|DR|138|2.5|23.9|0.8|3.5|2|0.7|0
Pilau, prawn, homemade|JR|149|5.2|24.8|0.8|3.2|1.9|0.6|0.2
Pilau, vegetable, homemade|DR|112|3.3|22.6|0.3|1.5|0.3|2.2|0.4
Pine nuts, kernel only|GA|688|14|4|3.9|68.6|4.6|1.9|0
Pineapple juice, unsweetened|PE|41|0.3|10.5|10.5|0.1|0|0|0
Pineapple, canned in juice, whole contents|FA|47|0.3|12.2|12.2|0|0|0.5|0
Pineapple, canned in syrup, whole contents|FA|64|0.5|16.5|16.5|0|0|0.7|0
Pineapple, dried|FA|303|3.3|75.7|75.7|0.7|0|8|0
Pineapple, flesh only, raw|FA|45|0.5|11.4|11.4|0.1|0|1.2|0
Pineapple, flesh only, raw, weighed with skin and top|FA|20|0.2|5|5|0.1|0|0.5|0
Pistachio nuts, kernel only, roasted and salted|GA|601|17.9|8.2|5.7|55.4|7.4|7.4|1.3
Pistachio nuts, kernel only, roasted and salted, weighed with shells|GA|331|9.9|4.6|3.2|30.5|4.1|3.3|0.7
Pizza, cheese and tomato, retail|A|272|12.2|36.1|3.9|9.8|4.1|2.9|1
Pizza, tomato, homemade|DR|193|3.3|22.6|3|10.6|1.5|1.4|0.9
Plaice, flesh only, baked|JA|99|21.3|0|0|1.6|0.3|0|0.5
Plaice, flesh only, raw|JA|76|16.4|0|0|1.2|0.2|0|0.4
Plaice, flesh only, steamed|JA|91|19.5|0|0|1.4|0.3|0|0.4
Plaice, flesh only, steamed, fillets weighed with bones and skin|JA|68|14.5|0|0|1.1|0.2|0|0.3
Plaice, in batter, fried in blended oil|JA|257|15.2|12|0|16.8|1.8|0.5|0.5
Plaice, in batter, fried in retail blend oil|JA|257|15.2|12|0|16.8|8.7|0.5|0.5
Plaice, in batter, fried in sunflower oil|JA|257|15.2|12|0|16.8|8.7|0.5|0.5
Plaice, in breadcrumbs, baked|JA|243|14.4|21.5|1.3|11.6|1.2|1.5|0.7
Plantain, boiled in unsalted water, flesh only|DG|112|0.8|28.5|5.5|0.2|0.1|1.2|0
Plantain, green flesh, raw|DG|117|1.1|29.4|5.7|0.3|0.1|1.3|0
Plantain, ripe, fried in rapeseed oil|DG|267|1.5|47.5|11.5|9.2|0.7|2.3|0
Plums, average, flesh and skin, stewed with sugar, weighed with stones|FA|67|0.5|17|17|0.1|0|1.2|0
Plums, average, flesh and skin, stewed without sugar|FA|30|0.5|7.3|7.3|0.1|0|1.3|0
Plums, average, flesh and skin, stewed without sugar, weighed with stones|FA|29|0.5|6.9|6.9|0.1|0|1.2|0
Plums, average, stewed with sugar, flesh and skin|FA|70|0.5|17.9|17.9|0.1|0|1.3|0
Plums, dessert, flesh and skin, raw|FA|41|0.6|9.7|9.7|0.3|0|1.3|0
Plums, dessert, flesh and skin, raw, weighed with stones|FA|40|0.6|9.4|9.4|0.2|0|1.3|0
Plums, Victoria, flesh and skin, raw|FA|39|0.6|9.6|9.6|0.1|0|1.8|0
Plums, Victoria, flesh and skin, raw, weighed with stones|FA|37|0.5|9|9|0.1|0|1.7|0
Plums, Victoria, stewed without sugar|FA|34|0.5|8.3|8.3|0.1|0|1.6|0
Plums, Victoria, stewed without sugar, weighed with stones|FA|33|0.5|7.9|7.9|0.1|0|1.5|0
Plums, yellow, flesh and skin, raw|FA|25|0.5|5.9|5.9|0.1|0|1|0
Plums, yellow, flesh and skin, raw, weighed with stones|FA|24|0.5|5.7|5.7|0.1|0|1|0
Polenta, hydrated, raw|AT|68|1.9|15.2|0|0.4|0.1|1.7|1.4
Pollock, Alaskan, flesh only, baked|JA|124|28.2|0|0|1.2|0.2|0|0.3
Pollock, Alaskan, flesh only, raw|JA|72|16.4|0|0|0.7|0.1|0|0.2
Pollock, Alaskan, flesh only, steamed|JA|120|27.4|0|0|1.2|0.2|0|0.3
Pomegranate juice drink|FC|44|0.2|11.6|11.6|0|0|0|0
Pomegranate, flesh and pips|FA|51|1.3|11.8|11.8|0.2|0|3.4|0
Pomegranate, flesh and pips, weighed with skin|FA|33|0.9|7.7|7.7|0.1||2.2|0
Pomelo, flesh only|FA|30|0.6|6.8|6.8|0.2|0||0
Pomelo, flesh only, weighed with peel and pips|FA|18|0.4|4.1|4.1|0.1|||0
Pomfret, black, raw|JA|99|18.8|0|0|2.6|0.7|0|0.3
Pomfret, white, raw|JA|92|18.3|0|0|2.1|0.6|0|0.2
Popcorn, candied|SN|469|6.9|60.7|15|23.8||9.5|0
Popcorn, salted, retail|SN|470|9|59.3|0.6|23.5||9.3|1.8
Pork chops in mustard and cream, homemade|MR|263|15.5|1|1|19.4|7.6|0.2|0.5
Pork chops in mustard and cream, homemade, weighed with bone|MR|230|13.6|0.9|0.9|17|6.7|0.1|0.4
Pork pie, individual|MR|370|9.9|25.7|1.5|26|10.1|2.9|1.4
Pork scratchings|SN|606|47.9|0.2|0.2|46|16.6|0.3|3.3
Pork, belly joint, roasted, lean and fat|MAG|293|25.1|0|0|21.4|7.4|0|0.2
Pork, belly joint/slices, grilled, lean and fat|MAG|320|27.4|0|0|23.4|8.2|0|0.2
Pork, belly joint/slices, raw, lean and fat|MAG|258|19.1|0|0|20.2|7.3|0|0.2
Pork, belly joint/slices, raw, lean and fat, weighed with bone|MAG|238|17.6|0|0|18.6|6.7|0|0.2
Pork, crackling, cooked|MAG|550|36.2|0|0|45|15.3|0|
Pork, diced, casseroled, lean|MAG|195|36.8|0|0|5.3|1.8|0|0.2
Pork, diced, casseroled, lean and fat|MAG|203|36.3|0|0|6.4|2.1|0|0.2
Pork, diced, kebabs, grilled, lean|MAG|200|37.9|0|0|5.4|1.8|0|0.2
Pork, diced, kebabs, grilled, lean and fat|MAG|208|37.4|0|0|6.5|2.2|0|0.2
Pork, diced, raw, lean|MAG|122|23.1|0|0|3.3|1.1|0|0.1
Pork, diced, raw, lean and fat|MAG|132|22.8|0|0|4.5|1.5|0|0.1
Pork, fat, average, cooked|MAG|515|14.2|0|0|50.9|17.9|0|0.2
Pork, fat, average, raw|MAG|548|10.1|0|0|56.4|20.4|0|0.1
Pork, fillet medallions, grilled lean|MAG|152|36.3|0|0|0.8|0.3|0|0.2
Pork, fillet medallions, grilled, lean and fat|MAG|161|35.9|0|0|1.9|0.7|0|0.2
Pork, fillet medallions, raw, lean|MAG|96|22.8|0|0|0.5|0.2|0|0.1
Pork, fillet medallions, raw, lean and fat|MAG|106|22.6|0|0|1.8|0.7|0|0.1
Pork, fillet strips, stir-fried in rapeseed oil, lean|MAG|168|35.8|0|0|2.7|0.4|0|0.2
Pork, hand, shoulder joint, raw, lean|MAG|121|20.8|0|0|4.2|1.4|0|0.2
Pork, hand, shoulder joint, raw, lean and fat|MAG|218|18.1|0|0|16.2|5.3|0|0.2
Pork, hand, shoulder joint, roasted, lean|MAG|202|30.8|0|0|8.8|3|0|0.2
Pork, hand, shoulder joint, roasted, lean and fat|MAG|259|27.5|0|0|16.5|5.7|0|0.2
Pork, lean, average, raw|MAG|116|22.2|0|0|3.1|1|0|0.1
Pork, leg joint, raw, lean|MAG|122|23.1|0|0|3.3|1.1|0|0.1
Pork, leg joint, raw, lean and fat|MAG|215|19.9|0|0|15|5.3|0|0.1
Pork, leg joint, raw, lean and fat, trimmed|MAG|142|22.4|0|0|5.8|2|0|0.1
Pork, leg joint, roasted, lean and fat|MAG|261|29.6|0|0|15.9|5.6|0|0.1
Pork, leg joint, roasted, lean and fat, trimmed|MAG|203|32.5|0|0|8.1|2.9|0|0.1
Pork, leg joint, roasted, lean|MAG|186|33.3|0|0|5.9|2|0|0.1
Pork, loin chops, grilled, lean|MAG|194|35.1|0|0|5.9|2.2|0|0.1
Pork, loin chops, grilled, lean and fat|MAG|237|33.3|0|0|11.5|4.3|0|0.1
Pork, loin chops, raw, lean and fat|MAG|191|21.3|0|0|11.7|4.4|0|0.1
Pork, loin chops, raw, lean and fat, weighed with bone|MAG|162|18.1|0|0|10|3.7|0|0.1
Pork, loin chops, roasted, lean|MAG|196|39.6|0|0|4.2|1.5|0|0.2
Pork, loin chops, roasted, lean and fat|MAG|247|36.2|0|0|11.4|4|0|0.2
Pork, loin chops, roasted, lean and fat, weighed with bone|MAG|191|27.9|0|0|8.8|3.1|0|0.1
Pork, loin medallions, raw, lean|MAG|116|24.8|0|0|1.9|0.7|0|0.1
Pork, loin medallions, raw, lean and fat|MAG|141|23|0|0|5.4|2|0|0.1
Pork, loin medallions, raw, lean and fat, trimmed|MAG|122|23.4|0|0|3.1|1.1|0|0.1
Pork, loin steaks, fried in rapeseed oil, lean|MAG|178|33.9|0|0|4.7|1.1|0|0.2
Pork, loin steaks, fried in rapeseed oil, lean and fat|MAG|235|31.7|0|0|12|3.9|0|0.2
Pork, loin steaks, grilled, lean|MAG|194|35.1|0|0|5.9|2.2|0|0.1
Pork, loin steaks, grilled, lean and fat|MAG|247|32.7|0|0|12.9|4.8|0|0.1
Pork, loin steaks, grilled, lean and fat, trimmed|MAG|210|34.4|0|0|8|2.9|0|0.1
Pork, loin steaks, raw, lean|MAG|110|23.2|0|0|1.9|0.7|0|0.1
Pork, loin steaks, raw, lean and fat|MAG|187|21.4|0|0|11.2|4.2|0|0.1
Pork, loin steaks, raw, lean and fat, trimmed|MAG|140|22.5|0|0|5.5|2|0|0.1
Pork, loin steaks, stewed, lean|MAG|157|33.2|0|0|2.7|0.9|0|0.2
Pork, loin steaks, stewed, lean and fat|MAG|212|31.3|0|0|9.7|3.6|0|0.2
Pork, mince, raw|MAG|164|19.2|0|0|9.7|3.6|0|0.2
Pork, mince, stewed|MAG|191|24.4|0|0|10.4|3.9|0|0.2
Pork, shoulder chops (collar), braised, lean|MAG|213|30.5|0|0|10.1|3.6|0|0.1
Pork, shoulder chops (collar), braised, lean and fat|MAG|247|28.1|0|0|15|5.5|0|0.1
Pork, shoulder chops (collar), braised, lean and fat, weighed with bone|MAG|190|21.6|0|0|11.5|4.2|0|0.1
Pork, shoulder chops (collar), raw, lean and fat|MAG|186|18.5|0|0|12.4|4.5|0|0.2
Pork, shoulder chops (collar), raw, lean and fat, weighed with bone|MAG|147|14.6|0|0|9.8|3.5|0|0.1
Pork, shoulder joint (collar), pot-roasted, lean|MAG|201|30|0|0|9|3.2|0|0.2
Pork, shoulder joint (collar), pot-roasted, lean and fat|MAG|260|24.4|0|0|18|6.7|0|0.2
Pork, shoulder joint (collar), raw, lean and fat|MAG|218|17.6|0|0|16.4|6|0|0.2
Pork, shoulder joint (collar), raw, lean and fat, weighed with bone|MAG|161|13.1|0|0|12.1|4.4|0|0.1
Pork, shoulder steaks (collar), grilled, lean and fat|MAG|292|29.2|0|0|19.5|7.5|0|0.4
Pork, shoulder steaks (collar), grilled, lean and fat, weighed with bone|MAG|132|13.1|0|0|8.8|3.4|0|0.2
Pork, shoulder steaks (collar), raw, lean and fat|MAG|168|18.7|0|0|10.4|3.7|0|0.2
Pork, shoulder steaks (collar), raw, lean and fat, weighed with bone|MAG|94|9|0|0|6.4|2.5|0|0.1
Pork, spare ribs, 'barbecue style', homemade|MR|302|20.8|4.9|5|22.3|6.1|0.8|1.9
Pork, spare ribs, 'barbecue style', homemade, weighed with bone|MR|142|9.7|2.3|2.3|10.4|2.8|0.4|0.9
Pork, spare ribs, 'barbecue style', meat only, retail, reheated, weighed with bone|MR|98|9.2|2|1.5|6|2.2|0|0.4
Pork, spare ribs, 'barbecue style', meat only, retail, reheated|MR|281|26.3|5.8|4.4|17.1|6.2|0.6|1.1
Pork, spare ribs, in black bean sauce, meat and sauce only, homemade|MR|216|14.3|5.8|5.1|14.5||0.3|1.9
Pork, spare ribs, in black bean sauce, meat and sauce only, homemade, weighed with bone|MR|123|8.2|3.3|2.9|8.2||0.3|1.1
Pork, spare ribs, raw, lean and fat|MAG|195|18.7|0|0|13.4|5.3|0|0.2
Pork, stir-fried with vegetables, homemade|MR|103|16.4|2.6|1.2|2.9|0.6|0.5|0.8
Pork, sweet and sour, made with lean pork, homemade|MR|162|14.5|11|7.2|6.3|1|0.5|0.2
Pork, sweet and sour, made with sweet and sour cook in sauce|MR|148|15.3|11.4|10|4.9|1.1|0.4|0.4
Pork, trotters and tails, boiled with added salt|MG|280|19.8|0|0|22.3||0|4.1
Porridge oats, unfortified|A|381|10.9|70.7|0.3|8.1|1.3|7.8|0
Porridge oats, unfortified, cooked, made up with semi-skimmed milk|A|84|4.6|12.1|4.1|2.3|1|1|0.1
Port|QF|157|0.1|12|12|0|0|0|0
Pot savouries|SN|365|11.6|58.8|8.2|10.9|||1.5
Pot savouries, made up|SN|103|3.3|16.7|2.3|3.1|||0.4
Potato cakes, fried in rapeseed oil|DR|210|3.9|31.4|1.1|8.4|1.8|2.1|0.1
Potato chips, crinkle cut, frozen, fried in corn oil|DAP|290|3.6|33.4|0.9|16.7|3.1|2.2|0.2
Potato chips, fine cut, from fast food outlets|DAP|290|3.5|39.7|0.3|14.2|2.5|3.8|0.5
Potato chips, fine cut, frozen, fried in blended vegetable oil|DAP|364|4.5|41.2|0.6|21.3|1.8|2.4|0.2
Potato chips, fine cut, frozen, fried in corn oil|DAP|364|4.5|41.2|0.6|21.3|4|2.7|0.2
Potato chips, fine cut, frozen, fried in dripping|DAP|364|4.5|41.2|0.6|21.3|11.8|2.7|0.2
Potato chips, fried in beef dripping, from takeaway fish and chip shops|DAR|214|3.5|33.2|0.6|8.4|4.2|3.2|0
Potato chips, fried in commercial oil, from takeaway fish and chip shops|DAP|214|3.5|33.2|0.6|8.4|4.3|3.2|0
Potato chips, fried in palm oil, from takeaway fish and chip shops|DAR|214|3.5|33.2|0.6|8.4|4|3.2|0
Potato chips, fried in rapeseed oil, from takeaway fish and chip shops|DAR|214|3.5|33.2|0.6|8.4|0.6|3.2|0
Potato chips, homemade, fried in corn oil|DAP|197|3.2|33.1|1.5|6.7|1|3.4|0
Potato chips, homemade, fried in dripping|DAP|197|3.2|33.1|1.5|6.7|3.4|3.4|0
Potato chips, homemade, fried in rapeseed oil|DAP|202|3.6|34.1|0.9|6.7|0.4|3.4|0
Potato chips, homemade, fried in sunflower oil|DAP|197|3.2|33.1|1.5|6.7|0.8|3.4|0
Potato chips, microwave, cooked|DAP|221|3.6|32.1|0.6|9.6|0.6|2.9|0.1
Potato chips, oven ready, no batter, baked|DAP|189|3.2|35.3|1|4.9|0.8|3.5|0.1
Potato chips, oven ready, with batter, baked|DAP|202|3.4|35.6|0.4|6.1|1.3|3.3|0.5
Potato chips, straight cut, frozen, fried in blended oil|DAP|273|4.1|36|0.7|13.5|1.2|2.4|0.1
Potato chips, straight cut, frozen, fried in corn oil|DAP|273|4.1|36|0.7|13.5|2.5|2.4|0.1
Potato chips, straight cut, frozen, fried in dripping|DAP|273|4.1|36|0.7|13.5|7.5|2.4|0.1
Potato chips, thick cut, frozen, fried in corn oil|DAP|234|3.6|34|0.8|10.2|1.9|2.4|0.1
Potato crisps, fried in sunflower oil|SNA|493|6.2|55.8|0.9|28.8|2.5|4.4|1.5
Potato crisps, low fat|SN|458|6.6|63.5|1.5|21.5|1.9|5.9|1.8
Potato croquettes, fried in blended oil|DAR|214|3.7|21.6|0.5|13.1|1.7|1.3|1.1
Potato powder, instant, made up with semi-skimmed milk|DAR|67|2.4|14.2|1.5|0.5|0.3|1|0.3
Potato powder, instant, made up with skimmed milk|DAR|66|2.4|14.2|1.5|0.1|0|1|0.3
Potato powder, instant, made up with water|DAR|57|1.5|13.5|0.7|0.1|0|1.2|0.3
Potato powder, instant, made up with whole milk|DAR|76|2.4|14.8|2|1.2||1|0.3
Potato powder, instant, raw|DAR|320|8.4|74.9|4.1|0.6|0.1|7.7|1.1
Potato products, shaped, frozen, baked|DA|190|2.5|28.1|0.4|8.3|0.9|2.7|0.6
Potato rings|SN|480|3.6|70.5|0.3|22.4|1.9|2.6|2.1
Potato snacks, pringle-type, fried in vegetable oil|SNA|519|4.3|57.4|1.5|31.8|8.4|2.9|1.5
Potato wedges, retail, cooked|DAR|176|2.8|30.6|0.8|5.5|2.5|4.3|0.5
Potato, leek and celery bake|DR|122|4.4|12.6|1.6|6.5|3.9|0.8|1.2
Potatoes with onions and eggs, fried|DR|316|7.8|19.1|1.4|23.8|4.3|1.4|1.4
Potatoes, duchesse|DR|124|3.1|17.5|0.8|5.1|2.9|1.6|0.1
Potatoes, new and salad, boiled in salted water, flesh and skin|DAE|68|1.8|14.9|1.1|0.1|0|1.8|0.1
Potatoes, new and salad, boiled in unsalted water, flesh and skin|DAE|68|1.8|14.9|1.1|0.1|0|1.8|0
Potatoes, new and salad, flesh only, raw|DAE|68|1.7|16.1|1.3|0.1|0|1.8|0
Potatoes, new, frozen, \`roast' in corn oil|DAE|157|2.5|23.4|1|6.6|0.8|3|0.3
Potatoes, old, baked, flesh and skin|DAM|97|2.5|22.6|1.4|0.2|0.1|2.6|0
Potatoes, old, baked, flesh only|DAM|77|2.2|18|0.7|0.1|0|1.4|0
Potatoes, old, baked, flesh only, weighed with skin|DAM|52|1.5|12.1|0.5|0.1|0|0.9|0
Potatoes, old, boiled in salted water, flesh only|DAM|74|1.8|17.5|0.8|0.1|0|1.6|0.2
Potatoes, old, boiled in unsalted water, flesh only|DAM|74|1.8|17.5|0.8|0.1|0|1.6|0
Potatoes, old, mashed with butter|DAM|102|1.9|15.9|1|3.9|2.4|1.4|0.1
Potatoes, old, mashed with reduced fat spread|DAM|93|1.8|15.9|1|2.8|0.7|1.4|0.1
Potatoes, old, microwaved, flesh and skin|DAM|92|2.6|21.5|2.1|0.1|0|2.7|0
Potatoes, old, potato wedges, with skin, cooked in sunflower oil, homemade|DAM|145|2.9|26.5|1.7|3.8|0.5|3|0
Potatoes, old, raw, flesh only|DAM|82|1.9|19.6|0.9|0.1|0|2|0
Potatoes, old, roasted in corn oil|DAM|161|2.6|26.4|1.2|5.7|0.8|2.7|0
Potatoes, old, roasted in lard|DAM|161|2.6|26.4|1.2|5.7|2.3|2.7|0
Potatoes, old, roasted in rapeseed oil|DA|161|2.6|26.4|1.2|5.7|0.4|2.7|0
Potatoes, old, roasted in sunflower oil, flesh only|DAM|161|2.6|26.4|1.2|5.7|0.7|2.7|0
Potatoes, old, wedges, with skin, homemade, cooked in rapeseed oil|DAM|145|2.9|26.5|1.7|3.8|0.3|3|0
Poussin, raw, meat and skin|MCA|202|19.1|0|0|13.9|3.8|0|0.2
Poussin, raw, meat and skin, weighed with bone|MCA|117|11.1|0|0|8.1|2.2|0|0.1
Prawns, king, grilled from raw|JK|102|23.5|0|0|0.9|0.2|0|0.8
Prawns, king, purchased cooked|JK|68|16.2|0|0|0.4|0.1|0|1.6
Prawns, king, purchased cooked, weighed with shells|JK|37|8.7|0|0|0.2|0.1|0|0.9
Prawns, king, raw|JK|77|17.6|0|0|0.7|0.2|0|0.5
Prawns, standard, dried|JK|377|83.1|0|0|4.9|0.8|0|7.9
Prawns, standard, purchased cooked|JK|70|15.4|0|0|0.9|0.2|0|1.5
Pre-mixed spirit based drinks|Q|52|0|8|8|0|0|0|
Prickly pears, flesh and seeds|FA|49|0.7|11.5|11.5|0.3|0.1||0
Profiteroles with sauce, frozen|BR|346|5.5|24.6|17|25.7|14|1.4|0.3
Prune juice|FC|57|0.5|14.4|14.4|0.1|0|0|0
Prunes, canned in juice, whole contents|FA|79|0.7|19.7|19.7|0.2|0|2.4|0
Prunes, flesh and skin|FA|160|2.8|38.4|38.4|0.5||6.5|0
Prunes, flesh and skin, stewed with sugar|FA|103|1.3|25.5|25.5|0.2|0|3.1|0
Prunes, flesh and skin, stewed with sugar, weighed with stones|FA|95|1.2|23.5|23.5|0.2|0|2.9|0
Prunes, flesh and skin, stewed without sugar|FA|81|1.4|19.5|19.5|0.3|0.1|3.3|0
Prunes, flesh and skin, stewed without sugar, weighed with stones|FA|74|1.3|17.8|17.8|0.2|0|3|0
Prunes, flesh and skin, weighed with stones|FA|134|2.4|32.3|32.3|0.4||5.5|0
Prunes, ready-to-eat, semi-dried|FA|149|2.3|36.5|36.5|0.3|0.1|5.2|0
Prunes, ready-to-eat, semi-dried, weighed with stones|FA|128|2|31.4|31.4|0.3|0.1|4.5|0
Pudding, rice, canned|BR|85|3.3|16.1|8.7|1.3|0.8|0.1|0.1
Pudding, rice, canned, low fat|BR|81|3.5|16|8.7|0.8|0.5|0.1|0.1
Pudding, rice, homemade, with semi-skimmed milk|BR|127|4.2|19|10.3|4.4|2.8|0.1|0.2
Pudding, rice, homemade, with skimmed milk|BR|114|4.3|19.1|10.4|2.9|1.8|0.1|0.2
Pudding, rice, homemade, with whole milk|BR|145|4.2|18.9|10.2|6.5|4.1|0.1|0.2
Pumpkin seeds|GA|565|24.4|15.2|1.1|45.6|7|5.3|0
Pumpkin, flesh only, boiled in unsalted water|DG|12|0.6|1.9|1.8|0.3|0.1|1.1|0
Pumpkin, flesh only, raw|DG|13|0.7|2.2|1.7|0.2|0.1|1|0
Puri, homemade|AF|366|7.2|36.5|1.2|22.3|2.7|3.5|0.7
Quiche, cheese and egg, homemade|CD|305|12.5|14.6|1.6|22.3|10.4|1.2|0.8
Quiche, cheese and egg, wholemeal, homemade|CD|294|13|15.6|1.6|20.4|11.8|2.1|0.8
Quiche, Lorraine, homemade|CD|358|15.3|16.8|2.2|26|11.2|1.3|1.5
Quiche, Lorraine, shortcrust pastry, retail|CD|269|9.1|19.7|3.2|17.6|8.3|1.3|0.8
Quiche, Lorraine, wholemeal pastry, homemade|CD|354|15.8|18|2.2|24.9|13.4|2.3|1.5
Quiche, mushroom, homemade|CD|278|9.9|15.5|1.3|20|9|1.4|0.6
Quiche, mushroom, wholemeal, homemade|CD|267|10.5|16.6|1.3|18.1|10.6|2.4|0.6
Quiche, vegetable, retail|CD|289|8.1|21.2|3.5|19.7|8.3|2.8|0.5
Quinces, flesh only|FA|26|0.3|6.3|6.3|0.1|0||0
Quinoa, raw|GA|309|13.8|55.7|6.1|5|0.5|7|0.2
Quorn korma|DR|140|3.7|16.7|1.3|7|3.7||0.5
Quorn, pieces, as purchased|DG|73|14|1.1|0.4|1.4|0.4|8.3|0.8
Rabbit, raw, meat only|MEC|137|21.9|0|0|5.5|2.1|0|0.2
Rabbit, stewed, meat only|MEC|114|21.2|0|0|3.2|1.7|0|0.1
Rabbit, stewed, meat only, weighed with bone|MEC|68|12.7|0|0|1.9|1|0|0.1
Raddiccio, raw|DG|14|1.4|1.7|1.7|0.2||1.8|0
Radish leaves, raw|DG|33|3.5|3.5||0.5|||0.3
Radish, red, flesh and skin, raw|DG|12|0.7|1.4|1.4|0.4|0.2|1.1|0.1
Radish, white/mooli, raw|DG|15|0.8|2.9|2.9|0.1|0||0.1
Raisins, dried|FA|256|3|62.6|62.6|1|0.2|2.7|0
Raita, homemade|WC|57|4.4|5.8|5.8|2.4|1.3|0.4|0.2
Raita, yogurt and gram flour, homemade|BV|103|3.3|8.1|5.3|6.6|3.8|1.4|0.1
Rambutan, flesh only|FA|69|1|16.3|16.3|0.4|||0
Rape leaves, raw|DG|37|3.8|4.8||0.3|||
Raspberries, raw|FA|25|0.8|5.1|5.1|0.3|0.1|3.7|0
Raspberries, stewed with sugar|FA|63|1.2|15|15|0.3|0.1|2.2|0
Raspberries, stewed without sugar|FA|24|1.4|4.4|4.4|0.3|0.1|2.4|0
Ratatouille, homemade|DR|82|1.2|3.8|3.3|7|0.9|1.7|0
Red pea loaf|DR|127|9.2|15.6|0.9|3.4|0.8|6|0.1
Red rice, boiled in unsalted water|AC|129|3|28.2|0.2|1.2|0.2|1.4|0
Red snapper, flesh only, fried in blended oil, weighed with bones and skin|JA|126|24.5|0|0|3.1|0.6|0|0.3
Red snapper, flesh only, fried in blended oil, weighed with bones and skin|JA|64|12.5|0|0|1.6|0.3|0|0.1
Red snapper, flesh only, fried in sunflower oil|JA|126|24.5|0|0|3.1|0.7|0|0.3
Red snapper, flesh only, fried in sunflower oil, weighed with bones and skin|JA|64|12.5|0|0|1.6|0.3|0|0.1
Red snapper, flesh only, raw|JA|90|19.6|0|0|1.3|0.3|0|0.2
Redcurrants, raw|FA|21|1.1|4.4|4.4|0||3.4|0
Redcurrants, stewed with sugar|FA|53|0.9|13.3|13.3|0|0|2.7|0
Redcurrants, stewed without sugar|FA|17|0.9|3.8|3.8|0|0|2.9|0
Redfish, raw|JA|98|18.4|0|0|2.7|0.5|0|0.2
Re-fried beans|DR|169|7.1|15|1.4|8.6|2.5|5.6|0.2
Relish, corn/cucumber/onion|WCN|144|1|36.6|28.9|0.3|0|1.5|1.1
Relish, tomato based|WCN|114|1.2|27.6|25.1|0.1|0|1.3|1.2
Rhubarb, stems only, raw|FA|7|0.9|0.8|0.8|0.1|0|1.4|0
Rhubarb, stems only, stewed with sugar|FA|48|0.9|11.5|11.5|0.1|0|1.2|0
Rhubarb, stems only, stewed without sugar|FA|14|1|1.2|1.2|0.6|0.1|1.3|0
Rice and black-eye beans|DR|170|5.6|34.1|0.9|2.2|1|1.4|0
Rice and black-eye beans, brown rice|DR|164|5.9|31.6|1|2.4|1|1.8|0
Rice and pigeon peas|DR|163|4.9|33.1|0.7|2.2|0.9||0
Rice and pigeon peas, brown rice|DR|157|5.2|30.8|0.8|2.3|0.9||0
Rice and red kidney beans|DR|158|5.2|31.5|0.5|2.1|0.9|2.3|0
Rice and red kidney beans, brown rice|DR|152|5.5|29.1|0.6|2.3|0.9|2.4|0
Rice and split peas|DR|186|5.8|37.3|0.8|2.5|1|1.2|0.1
Rice and split peas, brown rice|DR|179|6.2|34.7|0.9|2.7|1|1.7|0.1
Rice, brown, basmati, boiled in unsalted water|AC|131|3.3|28.7|0.3|1.1|0.2|1.2|0
Rice, brown, basmati, raw|AC|355|8.9|77.6|0.8|3.1|0.6|3.3|0
Rice, brown, easy cook, boiled in unsalted water|AC|157|3.2|35.3|0.3|1.3||1.5|0
Rice, brown, easy cook, raw|AC|366|7.5|82.1|0.7|3.1||3.5|0
Rice, brown, wholegrain, boiled in unsalted water|AC|132|3.6|29.2|0.1|0.9|0.2|1.5|0
Rice, brown, wholegrain, raw|AC|333|7.7|77|0.7|1.5|0.3|3|0
Rice, egg fried, ready cooked, re-heated, retail, not takeaway|AC|169|3.9|28.1|0|5.3|0.7|2.8|1
Rice, egg fried, takeaway|AC|186|4.3|33.3|0|4.9|0.6|1.1|1
Rice, pilau, plain, homemade|AC|134|2.5|24.3|0.8|3.7|0.5|0.6|0
Rice, ready-cooked, "plain", re-heated|AC|161|4.1|33.9|0|1.9|0.3|1.1|0.4
Rice, red, raw|AC|356|7|80.4|0.9|2.9|0.5|4.1|0
Rice, savoury, including chicken, beef, mushroom and vegetable varieties, dried, cooked|AC|155|3.7|34|3.2|1.4|0.5|1.7|0.7
Rice, savoury, including chicken, beef, mushroom and vegetable varieties, dried, uncooked|AC|369|8|83.3|6.7|2.7|0.9|3.6|3.1
Rice, Thai fragrant, boiled in unsalted water|AC|133|2.3|32.1|0|0.4|0.1|0|0
Rice, Thai fragrant, raw|AC|352|6.4|84.5|0.1|1.1|0.3|0.8|0
Rice, white, basmati, boiled in unsalted water|AC|117|2.8|26.5|0|0.7|0.2|0.6|0
Rice, white, basmati, easy cook, boiled in unsalted water|AC|138|3.5|32.2|0|0.4|0.1|0|0
Rice, white, basmati, easy cook, raw|AC|350|8.1|83.8|0.6|0.4|0.1|1.4|0
Rice, white, basmati, raw|AC|351|8.1|83.7|0.1|0.5|0.1|1.1|0
Rice, white, Italian "Arborio" risotto, boiled in unsalted water|AC|138|3.2|32.2|0|0.5|0.1|0|0
Rice, white, Italian Arborio risotto, raw|AC|354|6.4|85.2|0.2|1|0.2|1.4|0
Rice, white, long grain, boiled in unsalted water|AC|131|2.8|31.1|0|0.4|0.1|0.5|0
Rice, white, long grain, easy cook, boiled in unsalted water|AC|146|3|34.7|0|0.4|0.1|0.7|0
Rice, white, long grain, easy cook, raw|AC|347|7|82.3|0|1.1|0.2|1.7|0
Rice, white, long grain, raw|AC|355|6.7|85.1|0.2|1|0.3|1.1|0
Rice, white, pudding, raw|AC|352|5.6|85.6|0.2|0.9|0.2|1|0
Rice, wild, boiled in unsalted water|AC|145|5.3|31.7|0.4|0.6|0.1|2.5|0
Rice, wild, raw|AC|343|12.2|75.8|0.1|1.1|0.3|4.3|0
Risotto, chicken, homemade|MR|173|8.9|25.3||3.3|1.5|0.8|0.9
Risotto, plain, homemade|AT|184|3.3|35.6|1|4.7|0.7|0.9|1.1
Risotto, vegetable, brown rice|DR|136|4|17.3|1.8|6.2|0.7|2.4|0.2
Risotto, white rice, vegetable, homemade|DR|139|3.8|18.5|1.7|6.1|0.7|2.2|0.2
Rissoles, brown rice, fried in sunflower oil|DR|216|5.6|30.8|1.5|8.8|1.3|2.5|0.9
Rissoles, brown rice, fried in vegetable oil|DR|216|5.6|30.8|1.5|8.8|1.2|2.5|0.9
Rissoles, chick pea, fried in sunflower oil|DR|243|8|16|0.4|16.7|2.1|4.1|0
Rissoles, chick pea, fried in vegetable oil|DR|243|8|16|0.4|16.7|1.3|4.1|0
Rissoles, lentil, fried in sunflower oil|DR|211|8.9|22|2|10.5|1.4|3.6|0.6
Rissoles, lentil, fried in vegetable oil|DR|211|8.9|22|2|10.5|1.3|3.6|0.6
Rissoles, vegetable, fried in sunflower oil|DR|121|1.5|13.2|1.6|7.2|1.2|1.3|0.1
Rissoles, vegetable, fried in vegetable oil|DR|121|1.5|13.2|1.6|7.2|0.9|1.3|0.1
Rock Salmon/Dogfish, in batter, fried in blended oil|JA|295|14.7|10.3|0|21.9|2.9|0.4|0.4
Rock Salmon/Dogfish, in batter, fried in blended oil, weighed with bones|JA|274|13.7|9.6|0|20.4|2.7|0.4|0.4
Rock Salmon/Dogfish, in batter, fried in dripping|JA|295|14.7|10.3|0|21.9|9.6|0.4|0.4
Rock Salmon/Dogfish, in batter, fried in dripping, weighed with bones|JA|274|13.7|9.6|0|20.4|8.9|0.4|0.4
Rock Salmon/Dogfish, in batter, fried in retail blend oil|JA|295|14.7|10.3|0|21.9|5.3|0.4|0.4
Rock Salmon/Dogfish, in batter, fried in retail blend oil, weighed with bones|JA|274|13.7|9.6|0|20.4|4.9|0.4|0.4
Rock Salmon/Dogfish, in batter, fried in sunflower oil|JA|295|14.7|10.3|0|21.9|3.1|0.4|0.4
Rock Salmon/Dogfish, in batter, fried in sunflower oil, weighed with bones|JA|274|13.7|9.6|0|20.4|2.9|0.4|0.4
Rock Salmon/Dogfish, raw|JA|154|16.6|0|0|9.7|1.4|0|0.3
Rocket, raw|DG|18|3.6|0|0|0.4|0.1|1.7|0.1
Roe, cod, hard, coated in batter, fried|JR|189|12.4|8.9|0|11.8||0.2|1.3
Roe, cod, hard, raw|JR|104|21.7|0|0|1.9|0.4|0|0.3
Roe, herring, soft, raw|JR|91|16.8|0|0|2.6|0.5|0|0.3
Rohu, raw|JA|79|16.6|0|0|1.4||0|0.3
Rosemary, dried|H|331|4.9|46.4||15.2|7.4|42.6|0.1
Rosemary, fresh|H|99|1.4|13.5||4.4|2.2|12.4|0
Roulade, spinach|DR|182|10.1|4.5|2|13.3|7.3|1.1|0.7
Rusks|AK|396|6.5|73|23.4|10.7|4.6|2.4|0.2
Saag, homemade|DR|111|3.3|5|1.7|8.8|1.5|2.3|1
Saffron|H|310|11.4|61.5|42.4|5.9|||0.4
Sage, dried, ground|H|315|10.6|42.7||12.7|7||0
Sage, fresh|H|119|3.9|15.6||4.6|2.6||0
Sago, raw|AA|355|0.2|94|0|0.2|0.1|0.5|0
Salad cream|WCG|326|1.5|21.2|16.7|26.7||0.5|1.8
Salad cream, reduced fat|WCG|157|1|15.5|9.2|10.6|1.6|0.5|1.3
Salad, beetroot and onion in French dressing|DR|71|1.9|9.5|8.2|3.1|||0.3
Salad, Greek|DR|131|2.7|1.9|1.8|12.6|3.3|0.9|0.5
Salad, green|DR|13|1|1.6|1.6|0.4|0|1.1|0
Salad, pasta, vegetables and mayonnaise|DR|150|3.7|17.5|1.9|7.9|0.8|1.4|0.1
Salad, potato, with French dressing|DR|111|1.5|15.8|2.1|5||1.5|0.2
Salad, potato, with mayonnaise|DR|239|1.6|12.7|1.5|20.6|1.6|1.2|0.1
Salad, potato, with mayonnaise, retail|DR|158|1.5|12.3|1.9|11.8||1.2|0.4
Salad, rice, brown|DR|160|3.5|21.6|5|7.3|0.9|1.2|0.4
Salad, rice, homemade|DR|168|3.1|24.5|4.9|7|1|0.8|0.4
Salad, tomato and onion|DR|45|0.6|4.9|4.1|2.7||1.3|0.1
Salad, Waldorf|DR|196|1.5|7.9|7.9|17.8|1.5|1.1|0.1
Salad, wholemeal pasta, with vegetables and mayonnaise|DR|131|3.1|13.8|2.6|7.5|1.1|2.7|0.2
Salami|MI|438|20.9|0.5|0.5|39.2|14.6|0.4|3.8
Salami snack|MI|504|25.1|1.9|1.9|44|16.8|0.5|4
Salmis of pheasant, homemade|MR|106|9.9|2.4|1.4|5.6||0.4|0.5
Salmon en croute, retail|JR|288|11.8|18|0.9|19.1|||0.5
Salmon, farmed, flesh only, baked|J|232|25.2|0|0|14.6|2.8|0|0.1
Salmon, farmed, flesh only, grilled|J|239|24.6|0|0|15.6|3|0|0.1
Salmon, farmed, flesh only, grilled, weighed with bones and skin|JC|208|21.4|0|0|13.6|2.6|0|0.1
Salmon, farmed, flesh only, raw|J|217|20.4|0|0|15|2.8|0.2|0.1
Salmon, farmed, flesh only, steamed|J|261|23.6|0|0|18.5|3.5|0|0.1
Salmon, farmed, flesh only, steamed, fillets weighed with bones and skin|JC|227|20.5|0|0|16.1|3|0|0.1
Salmon, pink, canned in brine, drained|JC|138|23.6|0|0|4.8|0.9|0|0.9
Salmon, red, canned in brine, drained|JC|160|23.5|0|0|7.3|1.4|0|1.1
Salmon, red, canned in brine, skinless and boneless, drained|JC|153|23.2|0|0|6.7|1.3|0|0.9
Salmon, smoked (cold-smoked)|JC|184|22.8|0.5|0.5|10.1|2.2|0|3
Salmon, smoked (hot-smoked)|JC|186|25.4|1.3|1.3|8.8|1.9|0|2.1
Salmon, wild, baked|JC|215|26.5|0|0|12.1|2.5|0|0.1
Salmon, wild, flesh only, raw|J|179|22.1|0|0|10.1|2.1|0|0.1
Salmon, wild, grilled|JC|210|25.9|0|0|11.8|2.5|0|0.1
Salmon, wild, steamed|JC|206|25.3|0|0|11.6|2.4|0|0.1
Salsify, flesh only, boiled in unsalted water|DG|23|1.1|8.6|1.4|0.4||3.5|0
Salsify, flesh only, raw|DG|27|1.3|10.2|1.5|0.3||3.2|0
Salted fish, Chinese, bones removed, steamed|JA|155|33.9|0|0|2.2||0|13.9
Sambar, homemade|DR|49|3.1|7.7|1.9|0.9|0.2|2.4|1.1
Samosas, lamb, baked, homemade|MR|288|11.1|23.1|1.6|17.5|3.4|2.3|0.1
Samosas, lamb, deep fried in rapeseed oil, homemade|MI|379|8.1|16.9|1.2|31.5|3.7|1.7|0.1
Samosas, vegetable, retail|DR|217|5.1|30|2.7|9.3|1.1|3.5|1
Sandwich, white bread, bacon, lettuce and tomato|AB|230|8.2|24.1|2.4|11.9|2.5|1.5|1.2
Sandwich, white bread, cheddar cheese and pickle|AB|282|12|27.7|4.6|14.4|7.4|1.5|1.5
Sandwich, white bread, chicken salad|AB|172|10.7|22.5|2.1|4.9|1.2|1.4|0.6
Sandwich, white bread, egg mayonnaise|AB|243|8.8|28.5|2.2|11.2|1.9|1.5|0.8
Sandwich, white bread, ham salad|AB|163|8.2|25|2.5|4.1|0.9|1.6|1
Sandwich, white bread, tuna mayonnaise|AB|237|12.5|25.3|2.1|10.2|1.3|1.4|0.9
Sapodilla, flesh only|FA|69|0.6|15.5|14.7|0.9|||0
Sardines, canned in brine, drained|JC|170|22.1|0|0|9.1|2.6|0|0.9
Sardines, canned in olive oil, drained|JC|220|23.3|0|0|14.1|3.3|0|1
Sardines, canned in sunflower oil, drained|JC|220|23.3|0|0|14.1|3.2|0|1
Sardines, canned in tomato sauce, whole contents|JC|175|18.5|0.9|0.9|10.8|2.9|0|0.8
Sardines, flesh only, grilled|JC|172|25.4|0|0|7.8|2.4|0|0.4
Sardines, flesh only, grilled, weighed with skin and bones|JC|108|16|0|0|4.9|1.5|0|0.3
Sardines, flesh only, raw|JC|134|19.8|0|0|6.1|1.8|0|0.3
Sauce, cheese, packet mix, dry|BV|486|19.3|40.9|5.6|28.4|17.6|1.7|6.8
Sauce, Chinese cook in, sweet & sour|WC|94|0.5|22.1|19.4|1|0|0.8|0.6
Sauce, Chinese stir fry|WC|92|1.4|19.9|16.7|1.3|0.1|0.9|1.4
Sauce, curry, onion, with butter, homemade|DR|252|1.2|6.6|4.4|24.7|15.5|1.6|0.6
Sauce, curry, onion, with vegetable oil, homemade|DR|298|1|6.5|4.2|30|2|1.6|0
Sauce, curry, sweet, UK type, homemade|DR|92|1.1|9.8|5.7|5.7|1.4|1.4|0
Sauce, curry, tomato and onion, homemade|DR|201|1.7|6.1|4.6|19.2|1.3|2|0.1
Sauce, dry, casserole mix|WC|330|9.7|68.2|12.2|3.9|||13.5
Sauce, dry, casserole mix, made up|WC|35|1.1|7.3|1.2|0.4|||1.5
Sauce, duck a l'orange|MR|66|0.5|7.1|1.8|3.7|2.1|0|1
Sauce, Indian cook in, korma/tikka masala|WC|133|1.7|10.9|7.4|9.5|4.4|2.5|0.7
Sauce, pasta, carbonara type|WC|151|4.9|3.8|0.8|13|7.7|1.3|0.9
Sauce, pasta, four cheese|WC|129|5.1|5.8|1.9|9.7|5.7|1.3|0.8
Sauce, pasta, tomato based, for bolognese|WC|44|1.5|6.9|6.1|1.3|0.2|2|0.7
Sauce, pasta, tomato based, napoletana|WC|65|1.5|6.5|6.3|3.8|0.5|2.3|0.7
Sauce, pasta, tomato based, reduced fat|WC|33|1.4|6.7|5.6|0.3|0.1|2|0.6
Sauce, pasta, tomato based, with added vegetables|WC|46|1.4|5.7|5.1|2.1|0.3|2.4|0.6
Sauce, pasta, white, with ham and mushrooms, homemade|WC|129|7.3|1|1|10.6|6.6|0.4|0.5
Sauce, sweet and sour, take-away|WCN|157|0.2|32.8|27.5|3.4|||0.4
Sauce, tomato and mushroom, homemade|DR|46|1.4|6|4.7|2|0.2|1.5|0
Sauce, tomato based, homemade|WC|70|1.5|6.5|5.1|4.5|0.6|1.3|0
Sauce, traditional cook in, tomato based|WC|43|0.9|8.1|4.9|1|0.2|1.5|0.8
Sauce, traditional cook in, white sauce based|WC|105|1.6|5.7|2.8|8.6|1.7|2.3|0.9
Sauces, Indian cook in, other|WC|67|1.4|8.7|6.1|3.2|0.5|2.5|0.8
Sauerkraut|DR|9|1.1|1.1|1.1|0|0|2.2|1.5
Sausage roll, flaky pastry, ready-to-eat, retail|MI|352|8.4|27|1.3|24.1|10.4|3.4|1.4
Sausage rolls, short pastry, homemade|MI|395|9.9|25.6|2.1|28.8|10.7|3.3|0.9
Sausages, beef, fried in vegetable oil|MI|267|17.6|10.7|2.6|17.4|7.6|1.6|1.2
Sausages, beef, grilled|MI|265|17.2|11|2.4|17.2|7.9|1.6|1.3
Sausages, beef, raw|MI|258|12.7|8.4|2.6|19.5|7.6|1.5|1
Sausages, pork, chilled, fried in vegetable oil|MI|308|13.9|9.9|1.6|23.9|8.5|2.1|1.6
Sausages, pork, chilled, grilled|MI|294|14.5|9.8|1.5|22.1|8|2.3|1.6
Sausages, pork, frozen, fried in vegetable oil|MI|316|13.8|10|0.5|24.8|8.8|2.1|1.6
Sausages, pork, frozen, grilled|MI|289|14.8|10.5|0.5|21.2|7.6|2.3|1.6
Sausages, pork, raw|MI|309|11.9|9.6|2.8|25|9.2|2.8|1.2
Sausages, pork, reduced fat, fried in vegetable oil|MI|144|14.9|8.8|2.6|5.7|1.9|2.3|1.4
Sausages, pork, reduced fat, grilled|MI|160|16.2|10.7|3.4|6.1|2.2|2.5|1.7
Sausages, pork, reduced fat, raw|MI|141|14.4|8.7|3.5|5.6|2.1|2.3|1.3
Sausages, premium, fried in vegetable oil|MI|256|17.9|2.5|1|19.5|7.5||1.4
Sausages, premium, grilled|MI|275|19|2.3|0.9|21.1|8|0.6|1.4
Sausages, premium, raw|MI|254|13.8|2.6|1.5|21|8.2|0.5|1.3
Sausages, vegetarian, baked/grilled|DR|179|14.9|9.2|1.3|9.4|2.3|2.6|1.4
Saveloy, unbattered, takeaway|MI|296|13.8|10.8|1.3|22.3|7.5|0.8|2.9
Scallops, steamed|JM|118|23.2|3.4|0|1.4|0.4|0|0.5
Scampi, coated in breadcrumbs, baked|JR|232|11.6|24.3|0.8|10.5|0.9|1.5|1.4
Scampi, coated in breadcrumbs, fried in sunflower oil|JK|243|10.6|22.2|0.7|13|1.2|1.4|1.3
Scampi, in breadcrumbs, frozen, fried in rapeseed oil|JK|243|10.6|22.2|0.7|13|1|1.4|1.3
Scones, fruit, retail|AP|338|6.5|56.2|18.9|11.2|6.3|2.9|1
Scones, plain, homemade|AP|352|7.2|55.9|5.4|12.7|4.4|2.4|1.6
Scones, plain, retail|AN|346|7.2|55.2|12.7|12.3|6.4|2.2|1.5
Scotch broth, homemade|WAA|74|6.8|4|1.6|3.5|1.6|0.9|0.1
Scotch eggs, retail|MI|241|12|13.1|0|16|4.3|1.7|0.8
Scotch pancakes, retail|AP|270|5.6|43|21.5|9.6|0.7|1.9|1
Seafood selection|JR|87|15.6|2.9|0|1.5|0.3|0|1.6
Seafood sticks|JR|102|7.3|14.9|4.8|1.9|0.3|0|1.8
Seakale, stem only, boiled in unsalted water|DG|8|1.4|0.6|0.6|0|0||0
Seaweed, Irish moss, raw|DG|8|1.5|0|0|0.2|0|12.3|0.2
Seaweed, kombu, dried, raw|DG|43|7.1|0|0|1.6|0.5|58.7|4.6
Seaweed, nori, dried, raw|DG|136|30.7|0|0|1.5|0.4|44.4|2
Seaweed, wakame, dried, raw|DG|71|12.4|0|0|2.4|0.3|47.1|8.1
Semolina, raw|AA|349|10.6|77.9|0.6|1.6|0.2|2.9|0
Sesame prawn toast, takeaway|JR|382|12.9|16.7|0.8|29.8|3.8|3.6|1.2
Sesame seeds|GA|598|18.2|0.9|0.4|58|10.5|7.9|0.1
Sev/ganthia, homemade|SNC|478|18.8|47.1|1.9|25.1|1.9|8.4|0
Sevyian, homemade|AS|119|3.8|20.2|13.6|3.1|1.9|1|0.1
Shallots, raw|DG|20|1.5|3.3|3.3|0.2|0|1.4|0
Shandy, 50% lager, homemade|QA|23|0.2|2.9|2.9|0|0|0|0
Shandy, bottled or canned|QA|24|0|5|5|0|0|0|0
Shark, raw|JA|102|23|0|0|1.1|0.2|0|0.4
Sharon fruit, flesh only|FA|73|0.8|18.6|18.6|0|0|1.6|0
Shepherd's pie, homemade|MR|107|5.9|9.5|0.9|5.4|2|0.9|0.6
Shepherd's pie, vegetable|DR|114|4.5|16.1|1.5|3.9|0.3|2.4|0
Shepherd's pie, vegetable, retail|DR|101|1.9|13.3|1.7|4.9|2|1.2|0.5
Sherry, medium|QF|116|0.1|5.9|5.9|0|0|0|0.1
Shish kebab in pitta bread with salad|MR|149|13.6|15.4|1.3|4.1|1.5|1.2|0.8
Shish kebab, meat only|MR|206|29|0|0|10|3.9|0|1.3
Shish kebabs, with onions and peppers, homemade|MR|206|12.8|4.6|3|15.2|5.6|1.2|0.1
Shortbread|AM|515|5.3|62.2|15.6|29|17.5|2.2|0.8
Shortcake, caramel, chocolate covered, retail|AN|466|4.7|53.6|36.2|27.3|15.2|2.3|0.6
Shrimps, boiled|JK|117|23.8|0|0|2.4|0.4|0|9.6
Shrimps, boiled, weighed with shells|JK|39|7.9|0|0|0.8|0.1|0|3.2
Shrimps, canned in brine, drained|JK|94|20.8|0|0|1.2|0.2|0|2.5
Shrimps, dried|JK|245|55.8|0|0|2.4|0.4|0|10.8
Shrimps, frozen|JK|73|16.5|0|0|0.8|0.1|0|1
Skate, grilled|JA|79|18.9|0|0|0.5|0.1|0|0.4
Skate, grilled, weighed with bones|JA|59|14|0|0|0.3|0|0|0.3
Skate, raw|JA|64|15.1|0|0|0.4|0|0|0.3
Smartie-type sweets|SEA|456|5.4|73.9|70.8|17.5|10.4||0.1
Smoothies|PE|49|0.5|12.2|11.6|0.1|0|1|0
Sole, flesh only, grilled, fillets weighed with skin|JA|71|16.6|0|0|0.5|0.1|0|0.3
Sorbet, fruit|BP|97|0.2|24.8|23.3|0.3||1|0
Souffle, cheese, homemade|CD|237|11.6|10.8|2.3|16.8|7.4|0.4|0.7
Souffle, plain, homemade|CD|177|7.7|10.5|2.5|11.9|4|0.4|0.4
Soup, broccoli and stilton, carton, chilled|WA|51|2.3|3.8|1.5|3.1|1.7||0.5
Soup, carrot and coriander, carton, chilled|WA|45|0.9|4.7|3|2.6|1.4|1|0.5
Soup, carrot and orange, homemade|WAA|20|0.3|3.8|3.5|0.5|0.2|1.7|0
Soup, chicken noodle, dried|WAE|322|17.1|56|4.4|4.8||4.3|9.4
Soup, chicken noodle, dried, as served|WAE|19|1|3.2|0.3|0.3||0.2|0.6
Soup, chicken, cream of, canned|WAC|58|1.7|4.5|1.1|3.8|0.6|0|0.6
Soup, chicken, cream of, canned, condensed|WAC|85|2.6|6|1.4|5.8|0.8|0|1.2
Soup, cream of tomato, canned|WAC|51|0.9|7.8|5.5|2|0.3|0.6|0.6
Soup, French onion, homemade|WAA|41|0.9|5|3.7|2.2|0.2|1.3|0.6
Soup, gazpacho, homemade|WAA|46|0.8|2.9|2.5|3.6|0.5|0.7|0.3
Soup, goulash, homemade|WAA|106|7.7|7.2|1.9|5.8|1.1|1.2|1.4
Soup, instant, dried, as purchased|WAE|384|5.9|64.1|17.4|13.4|8.7|5.6|5.9
Soup, instant, dried, as served|WAE|37|0.6|6.2|1.7|1.3|0.8|0.5|0.6
Soup, lentil, canned|WAC|46|3.1|8.5|1.2|0.2||1.2|0.5
Soup, lentil, homemade|WAA|121|5.9|14.6|1.7|4.8|2.8|1.4|0.1
Soup, low calorie, canned|WAC|33|0.9|6.2|2.4|0.7|0.2|0.7|0.4
Soup, minestrone, canned|WA|31|1.1|6.6|1.8|0.2|0.1|0.9|0.5
Soup, minestrone, homemade|WAA|60|2.1|7.6|1.4|2.3|0.6|0.9|1
Soup, mulligatawny, homemade|WAA|90|1.9|8.1|2.9|6.4|3.7|0.8|1.2
Soup, mushroom, carton, chilled|WA|48|1.5|4.9|1.4|2.7|1.4|0.3|0.7
Soup, mushroom, cream of, canned|WAC|46|1.1|3.9|0.8|3|0.5|0.1|0.6
Soup, oxtail, canned|WAC|44|2.4|5.1|0.9|1.7|0.6|0.1|0.6
Soup, pea and ham, homemade|WAA|73|4.1|9.8|1.5|2.2|1.1|1.4|0.6
Soup, potato and leek, homemade|WAA|56|1.5|6.2|1.5|2.2|1.3|0.8|0.1
Soup, tomato, carton, chilled|WA|37|0.9|4.3|3.3|1.9|0.9|1.4|0.5
Soup, vegetable, canned|WAC|39|1.4|7.4|2.6|0.6||1.5|0.6
Soup, vegetable, homemade|WAA|55|1|3.7|1.8|4.2|2.4|0.9|0.8
Soy sauce, light and dark varieties|WCN|79|3|17.9|16.4|0|0|0|13.8
Spaghetti bolognese, homemade|MR|151|8.1|17.2|1.8|6.1|2.2|1.2|0.2
Spaghetti bolognese, retail, meat and sauce only, reheated|MR|108|9.3|5.3|3|5.7|2.3|0.9|0.7
Spaghetti bolognese, retail, reheated, with spaghetti|MR|126|6.6|20|1.9|2.8|1.1|1.2|0.5
Spinach, baby, boiled in unsalted water|DG|20|3.2|0.2|0|0.7|0.2|1.2|0.1
Spinach, baby, raw|DG|16|2.6|0.2|0|0.6|0.1|1|0.1
Spinach, dried|DI|211|24.3|13.8|12.9|6.9|0.9|18.2|3.1
Spinach, frozen, boiled in unsalted water|DG|21|3.1|0.5|0.3|0.8|0.1|2.1|0
Spinach, mature, boiled in unsalted water|DG|19|2.2|0.8|0.8|0.8|0.1|2.1|0.3
Spinach, mature, raw|DG|25|2.8|1.6|1.5|0.8|0.1|2.1|0.4
Spirits, 40% volume|QK|222|0|0|0|0|0|0|0
Sprats, fried|JC|415|24.9|0|0|35|5.3|0|0.6
Sprats, fried, weighed with bones|JC|249|14.9|0|0|21|3.2|0|0.4
Sprats, raw|JC|172|18.3|0|0|11|2.2|0|0.5
Spring greens, boiled in unsalted water|DG|20|1.9|1.6|1.4|0.7|0.1|2.6|0
Spring greens, raw|DG|33|3|3.1|2.7|1|0.1|3.4|0.1
Spring onions, bulbs and tops, raw|DG|23|2|3|2.8|0.5|0.1|1.5|0
Spring onions, bulbs only, raw|DG|35|0.9|8.5|8.5|0|0|1.7|0
Spring rolls, meat, takeaway|MR|242|6.5|18.2|1.8|16.4|3.8|2|1.2
Squash, acorn, baked|DG|56|1.1|12.6|1.6|0.1|0|3.2|0
Squash, acorn, raw|DG|40|0.8|9|1|0.1|0|2.3|0
Squash, butternut, baked|DG|39|1.4|8.4|8.4|0.2|0|2.1|0
Squash, butternut, boiled in unsalted water|DG|24|0.9|5.1|5.1|0.1|0|1.3|0
Squash, butternut, raw|DG|36|1.1|8.3|4.5|0.1|0|1.6|0
Squash, spaghetti, baked|DG|23|0.7|4.3|3.4|0.3|0.1|2.1|0
Squash, spaghetti, raw|DG|26|0.6|4.6|3.6|0.6|0.1|2.3|0
Squid, dried|JM|313|63.3|4.8|0|4.6|1|0|2.4
Squid, raw|JM|81|15.4|1.2|0|1.7|0.4|0|0.3
Star fruit|FA|32|0.5|7.3|7.1|0.3|0.1|1.3|0
Steak and kidney pudding, homemade|MI|210|10.7|18.6|0.8|10.9|5.8|0.9|0.2
Stew, beef, homemade|MR|105|11.9|4.8|2|4.6|1.5|1.1|0.6
Stew, beef, made with lean beef, homemade|MR|93|12.2|4.8|2|3.1|0.9|1.1|0.7
Stew, beef, with dumplings, homemade|MR|190|10.1|16.2|1.6|10|4.8|0.9|0.6
Stew, Irish, homemade|MR|119|7.3|9.4|1.9|6.2|2.9|1.5|0.3
Stew, Irish, made with lean lamb, homemade|MR|107|7.6|8.6|1.8|4.9|2.2|1.5|0.1
Stir-fry beef with green peppers and blackbean sauce, takeaway|MR|103|10.5|2.7|1|5.6|1.4||1.4
Stock gel|WY|163|6.7|27.8|5.7|3.6|1.7|1.8|16.1
Stock, chicken, ready made, retail|WY|12|2.3|0.2|0.1|0.2|0.1|0.3|0.6
Stout, Guinness|QA|37|0.4|3.2|3.2|0|0|0|0
Strawberries, raw|FA|30|0.6|6.1|6.1|0.5|0|3.8|0
Strudel, fruit filled, retail, frozen|AS|241|2.7|29.1|10.6|13.5|5|5.4|
Stuffing mix, dried|AT|338|9.9|67.2|4.4|5.2|2.4|4.7|3.7
Stuffing mix, dried, assorted flavours, made up|AT|97|2.8|19.3|1.3|1.5|0.8|1.3|1.1
Suet, shredded|OF|826|0|12.1|0.2|86.7|49.9|0.5|0
Suet, vegetable, reduced fat|OF|718|2.5|31.1|1.4|65.7|32.8|1.3|0
Sugar apple, flesh only|FA|69|1.6|16.1|14.9|0.3|||0
Sugar, brown|SC|380|0.1|101.3|101.3|0|0|0|0.1
Sugar, Demerara|SC|394|0.5|104.5|104.5|0|0|0|0
Sugar, icing|SC|393|0|104.9|103.8|0|0|0|0
Sugar, white|SC|394|0|105|105|0|0|0|0
Sultanas|FA|275|2.7|69.4|69.4|0.4||2|0
Sunflower seeds|GA|576|19.8|18.6|1.7|47.5|6.6|6|0
Sunflower seeds, toasted|GA|602|20.5|19.3|1.8|49.2|6.8|6.2|0
Sushi, salmon nigiri|JR|152|8.7|25.2|3.2|2.5|0.5|1.2|0.9
Sushi, tuna nigiri|JR|170|8.4|30.3|4.7|2.5|0.7|1.2|0.8
Sushi, vegetable|DR|148|3.4|32.8|7|1.3||1.6|1.3
Swede, flesh only, boiled in unsalted water|DG|26|0.7|5.8|5.7|0.1|0|3|0
Swede, flesh only, raw|DG|24|0.7|5|4.9|0.3|0|1.9|0
Sweet and sour chicken, takeaway|MR|194|7.6|19.7|10.7|10|1.3||0.6
Sweet and sour pork, battered, takeaway|MR|240|7.8|22.4|11.5|13.9|2.3|1.2|0.6
Sweet and sour pork, homemade|MR|176|12.7|11.6|7.8|8.3|2|0.5|0.7
Sweet potato and onion layer|DR|124|3.4|23.3|6.8|1.8|1|2.2|0.2
Sweet potato, baked|DG|115|1.6|27.9|14.5|0.4|0.2|5.2|0.1
Sweet potato, flesh only, boiled in unsalted water|DG|58|1.7|13|9.4|0.2|0.1|2.7|0.1
Sweet potato, raw, flesh only|DG|87|1.2|21.3|5.7|0.3|0.1|2.4|0.1
Sweet potato, steamed|DG|84|1.1|20.4|8.4|0.3|0.1|2.7|0.1
Sweet potato, wedges, flesh and skin, baked in rapeseed oil|DG|139|2.9|24.7|18.8|3.9|0.4|5.2|0.2
Sweetbread, lamb, fried in corn oil|MG|217|28.7|0|0|11.4||0|0.1
Sweetbread, lamb, raw|MG|131|15.3|0|0|7.8|3|0|0.2
Sweetcorn, baby, boiled in unsalted water|DG|31|2.2|4.6|3.8|0.6|0.1|2.4|0
Sweetcorn, baby, stir-fried in rapeseed oil|DG|84.3|2.5|5.4|4.5|6|0.5|2.8|0
Sweetcorn kernels, canned in water, drained|DG|78|2.6|13.9|7.5|1.7|0.3|3.1|0
Sweetcorn, dried|DI|251|13.4|35.5|9.4|7.1|0.9|9.7|0
Sweetcorn, kernels, boiled 'on the cob' in unsalted water|DG|67|3.6|9.5|2.5|1.9|0.3|5.1|0
Sweetcorn, kernels, boiled 'on the cob' in unsalted water, weighed with core|DG|39|2.1|5.6|1.5|1.1|0.2|3|0
Sweetcorn, kernels, 'on-the-cob', raw, weighed with core|DG|36|2|4.8|1.2|1.1|0.1|0.9|0
Sweetcorn, kernels, raw|DG|60|3.4|8.1|2|1.8|0.2|1.5|0
Sweets, boiled|SEC|327|0|87.1|86.7|0|0|0|0.1
Sweets, chew sweets|SEC|377|0.9|85.1|54.5|6|3.6|0|0.1
Sweets, sherbert|SEC|355|0.6|93.9|93.9|0|0|0|
Swordfish, flesh only, grilled|JC|139|22.9|0|0|5.2|1.2|0|0.4
Swordfish, flesh only, grilled, weighed with bones and skin|JC|123|20.4|0|0|4.6|1.1|0|0.4
Swordfish, flesh only, raw|JC|109|18|0|0|4.1|0.9|0|0.3
Syrup, corn, dark|SC|282|0|76.6|28.1|0|0|0|0.4
Syrup, golden|SC|298|0.3|79|79|0|0|0|0.7
Szechuan prawns with vegetables, takeaway|JR|83|7.8|2.5|0.8|4.7|0.7|1.2|1.3
Tabouleh|DR|119|2.6|17.2|0.7|4.6|0.3||0
Tahini paste|GA|607|18.5|0.9|0.4|58.9|8.4|8|0.1
Tamarillos, flesh and seeds|FA|28|2|4.7|4.7|0.3|0.1||0
Tamarind|FA|238|2.3|56.5||0.3|0.1||0
Tamarind leaves, fresh|H|115|5.8|18.2||2.1|||
Tamarind pulp, flesh only|H|273|3.2|64.5|64.5|0.3|||
Tannia, raw|DG|107|1.3|24.5|0.2|0.4||2.3|0
Tapioca, raw|AA|359|0.4|95|0|0.1|0|0.4|0
Taramasalata|JR|517|3.2|7.4|1.2|52.9|4.1|0.3|1.1
Taro leaves, raw|DG|35|4.4|2.6|2.2|0.9|0.2||0
Taro leaves, steamed|DG|19|2.4|1.4|1.2|0.5|0.1||0
Taro, baked|DG|130|1.7|32.4|1.4|0.2||3|0
Taro, boiled in unsalted water|DG|91|1.2|22.4|0.9|0.2||2.1|0
Taro, raw|DG|106|1.4|26.2|1.1|0.2||2.4|0
Taro, steamed|DG|99|1.3|24.5|1|0.2||2.2|0
Tarragon, dried, ground|H|295|22.8|42.8||7.2|||0.2
Tarragon, fresh|H|49|3.4|6.3||1.1|||0
Tartare sauce|WCN|299|1.3|17.9|16.2|24.6||0.6|2.7
Tarts, bakewell, iced, retail|AS|411|3.1|65.9|45.2|16.8|6.9|1.1|0.3
Tarts, custard, individual|BR|263|6.7|28.7|14.2|14.3|5.9|1.1|0.3
Tea, black, infusion, average|PAA|0|0.1|0|0|0|0|0|0
Tea, black, infusion, strong|PAC|0|0.1|0|0|0|0|0|0
Tea, black, infusion, weak|PAC|0|0.1|0|0|0|0|0|0
Tea, Chinese, leaves, infusion|PAC|1|0.1|0.2|0|0|0|0|0
Tea, green, infusion|PAC|0|0.1|0|0|0|0|0|0
Tea, herbal, infusion|PAC|1|0|0.2|0|0|0|0|0
Tea, infusion, average, with semi-skimmed milk|PAC|7|0.5|0.7|0.7|0.2|0.1|0|0
Tea, infusion, average, with whole milk|PAC|8|0.4|0.5|0.5|0.4|0.3|0|0
Tempeh|DB|166|20.7|6.4|0.9|6.4||4.3|0
Tempeh burgers, fried in vegetable oil|DR|188|8.3|22.2|1|7.9||1.3|0.3
Thyme, dried, ground|H|276|9.1|45.3|1.7|7.4|2.7|37|0.1
Thyme, fresh|H|95|3|15.1|0.6|2.5|1.2|12.3|0
Tigernuts|GA|403|4.3|45.7|16.1|23.8|4|11.7|0
Tilapia, raw|JA|85|17.8|0|0|1.5|0.3|0|0.1
Tinda subji, homemade|DR|95|1.6|4.1|4.1|8.1|0.8|2.8|1
Tiramisu|BR|244|4.2|27.1|21.1|14|8.6|1|0.2
Toad in the hole, homemade|MR|285|12|20.2|3.3|17.9|6.6|2.4|0.8
Toad in the hole, made with skimmed milk and reduced fat sausages, homemade|MR|175|13.6|19.7|3.8|5.2|1.8|2.1|0.9
Toffees, mixed|SEC|387|2.1|62.9|39.1|15.9|8.6|0|0.8
Tofu burger, baked|DR|115|7.3|13.2|2.6|4|0.5||0.5
Tofu spread|DR|208|4.4|2.4|2.3|20.1|1.6||0.6
Tofu, soya bean, steamed|DB|73|8.1|0.7|0.3|4.2|0.5||0
Tofu, soya bean, steamed, fried|DB|261|23.5|2|0.9|17.7|||0
Tomato juice|PE|14|0.8|3|3|0|0|0.6|0.6
Tomato ketchup|WCN|115|1.6|28.6|27.5|0.1|0|0.9|2
Tomato puree|DG|67|4.4|12.9|12.9|0.2|0|4.7|0.1
Tomatoes, canned, whole contents|DG|19|1.1|3.8|3.8|0.1|0|0.8|0
Tomatoes, cherry, raw|DG|22|1.1|3.6|3.6|0.5|0.1|1.3|0
Tomatoes, standard, fried in corn oil|DG|89|0.8|4.5|4.5|7.7|1.1|1.5|0
Tomatoes, standard, fried in rapeseed oil|DG|89|0.8|4.5|4.5|7.7|0.5|1.5|0
Tomatoes, standard, grilled, flesh and seeds only|DG|17|0.6|3.4|3.4|0.2|0|0|0
Tomatoes, standard, raw|DG|14|0.5|3|3|0.1|0|1|0
Tomatoes, stuffed with rice|DR|212|2.1|22.2|7.7|13.4|2|1.1|0.2
Tomatoes, stuffed with vegetables|DR|95|1.7|8.9|7.4|6|0.5|2.6|0
Tongue, lamb, raw|MG|193|15.3|0|0|14.6||0|1.1
Tongue, ox, meat only, pickled, raw|MG|220|15.7|0|0|17.5||0|3
Tongue, ox, meat only, pickled, stewed|MG|293|19.5|0|0|23.9||0|2.5
Tongue, ox, meat only, stewed|MG|242|19.4|0|0|18.3||0|2.2
Tongue, sheep, meat only, stewed|MG|289|18.2|0|0|24||0|0.2
Tonic water|PCA|22|0|5.9|5.9|0|0|0|0
Topic/Snickers and own brand equivalents|SEA|479|7.5|52.1|46.1|28.2|9.2|2.8|0.5
Tori ki subji, homemade|DR|108|1.9|3.9|3.9|9.5|1|3|1.1
Torte, fruit|BR|258|3.8|27.7|17.4|15.5|9.4|1.2|0.2
Tortilla chips fried in sunflower oil|SN|504|7.2|60.8|2.5|27.4|2.9|5.9|1.6
Tortilla, wheat, soft|AF|285|7.8|53.9|2|5.7|2.5|3.6|1.6
Trail mix|GA|432|9.1|37.2|37.1|28.5||5.1|0.1
Treacle, black|SC|257|1.2|67.2|66.8|0|0|0|0.5
Trifle, fruit, retail|BR|164|2.6|19.5|15.3|9|5.6|2.4|0.2
Trifle, homemade|BR|167|2.7|21.6|16.7|7.9|4.4|0.4|0.2
Trifle, with Dream Topping|BR|152|2.8|22.1|17.1|5.9|3.4|0.4|0.2
Tripe and onions, stewed, homemade|MR|93|8.4|9.4|4.8|1.4|0.8|1|0.2
Tripe, dressed, raw|MG|33|7.1|0|0|0.5|0.2|0|0.1
Tripe, dressed, stewed in milk|MG|100|14.8|0|0|4.5|2.4|0|0.2
Trout, brown, raw|JC|112|19.4|0|0|3.8||0|0.1
Trout, brown, steamed|JC|135|23.5|0|0|4.5|1|0|0.2
Trout, brown, steamed, weighed with bones|JC|89|15.5|0|0|3|0.7|0|0.1
Trout, rainbow, baked, flesh only, fillets weighed with bones and skin|JC|131|20.7|0|0|5.3|1.3|0|0.2
Trout, rainbow, flesh only, baked|JC|150|23.8|0|0|6.1|1.4|0|0.2
Trout, rainbow, flesh only, raw|JC|127|19.9|0|0|5.3|1.2|0|0.3
Truffles, mocha, homemade|SEA|488|6.2|63.8|62.9|24.9|15|2|0.1
Truffles, rum, homemade|SEA|529|6|54.2|53.4|32.9|19|2.1|0.1
Tuna, canned in brine, drained|JC|109|24.9|0|0|1|0.3|0|0.7
Tuna, canned in sunflower oil, drained|JC|159|25.4|0|0|6.4|0.8|0|0.9
Tuna, flesh only, baked|JC|136|32.3|0|0|0.8|0.3|0|0.2
Tuna, flesh only, raw|JC|107|25.2|0|0|0.7|0.2|0|0.2
Turbot, flesh only, grilled|JA|122|22.7|0|0|3.5|0.9|0|0
Turbot, flesh only, grilled, weighed with bones and skin|JA|76|14.1|0|0|2.1|0.5|0|0
Turbot, flesh only, raw|JA|95|17.7|0|0|2.7|0.7|0|0.2
Turkey and pasta bake, homemade|MR|130|12|7.2|2|5.6|2.5|1|0.4
Turkey slices|MI|114|23|1.2|0.4|1.9|0.6|0|1.5
Turkey, breast, fillet, grilled, meat only|MCO|155|35|0|0|1.7|0.6|0|0.2
Turkey, dark meat, raw|MCO|104|20.4|0|0|2.5|0.8|0|0.2
Turkey, dark meat, roasted|MCO|177|29.4|0|0|6.6|2|0|0.3
Turkey, drumsticks, roasted, meat and skin|MCO|186|27.4|0|0|8.5|2.6|0|0.3
Turkey, drumsticks, roasted, meat and skin, weighed with bone|MCO|134|19.7|0|0|6.1|1.8|0|0.2
Turkey, drumsticks, roasted, meat only|MCO|162|27.5|0|0|5.8|1.7|0|0.3
Turkey, light meat, raw|MCO|105|24.4|0|0|0.8|0.3|0|0.1
Turkey, light meat, roasted|MCO|153|33.7|0|0|2|0.7|0|0.1
Turkey, meat, average, raw|MCO|105|22.6|0|0|1.6|0.5|0|0.2
Turkey, meat, average, roasted|MCO|166|31.2|0|0|4.6|1.4|0|0.2
Turkey, mince, stewed|MCO|176|28.6|0|0|6.8|2|0|0.1
Turkey, self-basting, light meat, roasted|MCO|163|31.7|0|0|4|1.2|0|0.2
Turkey, skin, dry, roasted|MCO|481|29.9|0|0|40.2|13.2|0|0.3
Turkey, skin, moist, roasted|MCO|372|21.6|0|0|31.7|10.5|0|0.3
Turkey, skin, raw|MCO|332|14|0|0|30.7|10.1|0|0.2
Turkey, stir-fried with vegetables, homemade|MR|82|11.1|3.6|2.1|2.3|0.3|1.1|0.5
Turkey, strips, stir-fried in corn oil|MCO|164|31|0|0|4.5||0|0.2
Turkey, thighs, diced, casseroled, meat only|MCO|181|28.3|0|0|7.5|2.5|0|0.2
Turkey, whole, raw|MCO|133|21.6|0|0|5.2|1.7|0|0.2
Turkey, whole, raw, weighed with bone|MCO|93|15.1|0|0|3.6|1.1|0|0.1
Turkey, whole, roasted, meat and skin|MCO|190|30.9|0|0|7.4|2.3|0|0.2
Turkey, whole, roasted, meat and skin, weighed with bone|MCO|124|20.1|0|0|4.8|1.5|0|0.2
Turkish delight, with nuts, homemade|SEC|348|4.1|82|81.8|2.6|0.4|0.3|0.2
Turkish delight, without nuts|SEC|295|0.6|77.9|68.6|0|0|0|0.1
Turnip tops, boiled in unsalted water|DG|13|2.7|0.2|0.1|0|||0
Turnip, boiled in unsalted water|DG|12|0.6|2|1.9|0.2|0|1.9|0.1
Turnip, flesh only, raw|DG|23|0.9|4.7|4.5|0.3|0|2.4|0
Twiglets|SN|393|12.3|63.3|0.6|11.8|1.6|12.4|2
Tzatziki|BN|76|3.4|3.4|3|5.5|3.6|0.3|0.9
Urad dahl, homemade|DR|81|4.8|8.7|0.8|3.2|0.4|2.7|0.8
Veal, escalope, fried in corn oil|MAI|196|33.7|0|0|6.8|1.8|0|0.2
Veal, escalope, raw|MAI|106|22.7|0|0|1.7|0.6|0|0.1
Veal, mince, raw|MAI|144|20.3|0|0|7|2.9|0|0.2
Veal, mince, stewed|MAI|205|26.3|0|0|11.1|4.7|0|0.2
Vegeburger, retail, grilled|DR|161|16.6|8|3.6|7.2||4.5|1.2
Vegetable and cheese grill/burger, in crumbs, baked/grilled|DR|240|7|23|1.3|14|4.6|1.6|0.7
Vegetable bake, homemade|DR|121|4.3|13.7|4.6|5.9|2.7|1.2|0.3
Vegetable stir fry mix, fried in corn oil|DR|64|2|6.4|3.9|3.6|0.5||0
Vegetable stir fry mix, fried in rapeseed oil|DR|64|2|6.4|3.9|3.6|0.2||0
Vegetable stir fry mix, fried in sunflower oil|DR|64|2|6.4|3.9|3.6|0.4||0
Vegetables, mixed, cooked with onion, spice and tomatoes, homemade|DR|82|2.4|6.6|3.4|5.3|0.7|3.3|0.9
Vegetables, mixed, frozen, boiled in unsalted water|DG|42|3.3|6.6|3.6|0.5|||0
Vegetables, mixed, stir-fry type, frozen, fried in rapeseed oil|DG|64|2|6.4|3.9|3.6|||0
Vegetables, stir-fried, takeaway|DR|52|1.8|2.1|0.2|4.1|0.8|2.1|1
Venison in red wine and port, homemade|MR|88|9.7|3.4|1.6|2.5|1.5|0.6|0.5
Venison, meat only, raw|MEE|103|22.2|0|0|1.6|0.8|0|0.1
Venison, roast|MEE|165|35.6|0|0|2.5||0|0.1
Vermouth, dry|QG|109|0.1|3|3|0|0|0|0
Vine leaves, stuffed with rice|DR|263|2.6|23.8|10.5|17.8|2.6||1.4
Vinegar|WY|22|0.4|0.6|0.6|0|0|0|0
Wafers, plain ice cream wafers, not filled|AM|368|10.5|79.7|3.5|3|0.6|3.4|0.5
Walnuts, kernel only|GA|688|14.7|3.3|2.6|68.5|7.5|3.5|0
Walnuts, kernel only, weighed with shells|GA|295|6.3|1.4|1.1|29.4|3.2|1.5|0
Water chestnuts, raw|DG|46|1.4|10.4|4.8|0.2|||0
Water, distilled|WY|0|0|0|0|0|0|0|0
Watercress, raw|DG|10|1.9|0|0|0.3|0.1|1.5|0.1
Welsh rarebit, homemade|BV|398|13.9|23.1|2.4|28.4|17.4|1.2|1.5
Welsh rarebit, wholemeal, homemade|BV|387|14.4|22.1|2.1|27.4|16.6|3.5|1.5
Wheat, bulgur, raw|AA|352|10.6|77.8|1.1|2|0.3|6.7|0
Wheatgerm|AA|352|27.3|44.7|16|8.4|1.1|13.9|0
Whelks, boiled|JM|89|19.5|0|0|1.2|0.2|0|0.7
Whelks, boiled, weighed with shells|JM|30|6.6|0|0|0.4|0.1|0|0.2
White fish, dried, salted|JA|148|34.5|0|0|1.1||0|18.8
White sauce, savoury, made with semi-skimmed milk, homemade|WCD|131|4.4|11.1|5.1|8|5|0.3|0.3
White sauce, savoury, made with skimmed milk, homemade|WCD|118|4.5|11.1|5.2|6.5|4|0.3|0.3
White sauce, savoury, made with whole milk, homemade|WCD|158|4.4|11.6|4.9|10.8|6.8|0.3|0.3
White sauce, sweet, made with semi-skimmed milk, homemade|WCD|146|4|18.6|13.2|6.7|2.7|0.3|0.2
White sauce, sweet, made with skimmed milk, homemade|WCD|134|4.1|18.7|13.3|5.3|1.8|0.3|0.2
White sauce, sweet, made with whole milk, homemade|WCD|163|4|18.6|13.1|8.6|3.9|0.3|0.2
Whitebait, in flour, fried|JC|525|19.5|5.3|0.1|47.5||0.2|0.6
Whitecurrants, raw|FA|26|1.3|5.6|5.6|0|0|3.4|0
Whitecurrants, stewed with sugar|FA|57|1|14.2|14.2|0|0|2.7|0
Whitecurrants, stewed without sugar|FA|22|1.1|4.8|4.8|0|0|2.9|0
Whiting, flesh only, raw|JA|81|18.7|0|0|0.7|0.1|0|0.2
Whiting, flesh only, steamed|JA|92|20.9|0|0|0.9|0.1|0|0.3
Whiting, flesh only, steamed, weighed with bones and skin|JA|85|19.4|0|0|0.8|0.1|0|0.3
Whiting, in crumbs, fried in blended oil|JA|191|18.1|7|0.2|10.3|1.1|0.2|0.5
Whiting, in crumbs, fried in blended oil, weighed with bones and skin|JA|172|16.3|6.3|0.2|9.3|1|0.2|0.5
Whiting, in crumbs, fried in dripping|JA|191|18.1|7|0.2|10.3|5.7|0.2|0.5
Whiting, in crumbs, fried in dripping, weighed with bones and skin|JA|172|16.3|6.3|0.2|9.3|5.2|0.2|0.5
Whiting, in crumbs, fried in sunflower oil|JA|191|18.1|7|0.2|10.3|1.2|0.2|0.5
Whiting, in crumbs, fried in sunflower oil, weighed with bones and skin|JA|172|16.3|6.3|0.2|9.3|1.1|0.2|0.5
Wiener schnitzel, homemade|MR|213|21.2|13.4|0.7|8.5|1.2|0.2|0.3
Wine, mulled wine, homemade|QE|155|0.3|20.2|20.2|0.2|0.1|0.4|0
Wine, red|QE|76|0.1|0.2|0.2|0|0|0|0
Wine, rose, medium|QE|79|0.1|2.5|2.5|0|0|0|0
Wine, white, dry|QE|75|0.1|0.6|0.6|0|0|0|0
Wine, white, medium|QE|75|0.1|3|3|0|0|0|0
Wine, white, sparkling|QE|84|0.3|5.1|5.1|0|0|0|0
Wine, white, sweet|QE|94|0.2|5.9|5.9|0|0|0|0
Winkles, boiled|JM|72|15.4|0|0|1.2|0.2|0|1.9
Winkles, boiled, weighed with shells|JM|14|2.9|0|0|0.2|0|0|0.4
Worcestershire sauce|WCN|113|1.4|28.3|21.5|0.1|0|0|3.8
Yam, baked|DG|153|2.1|37.5|0.9|0.4|0.1|1.7|0
Yam, flesh only, boiled in unsalted water|DG|118|1.6|29.3|1.9|0.2|0.1|2.3|0
Yam, flesh only, raw|DG|114|1.5|28.2|0.7|0.3|0.1|1.3|0
Yam, steamed|DG|114|1.5|28.2|0.7|0.3|0.1|1.3|0
Yeast extract|WY|180|40.7|3.5|1.6|0.4||0|10.8
Yeast, bakers, compressed|WY|53|11.4|1.1|0|0.4|||0
Yeast, dried|WY|169|35.6|3.5|0|1.5|||0.1
Yogurt, Greek style, fruit|BN|137|4.8|11.2|10.5|8.4|5.6|0|0.2
Yogurt, Greek style, plain|BN|133|5.7|4.8|4.5|10.2|6.8|0|0.2
Yogurt, low fat, fruit|BN|78|4.2|13.7|12.7|1.1|0.8|0.3|0.2
Yogurt, low fat, hazelnut|BNH|91|4.4|16|14.9|1.5|0.6|0.9|0.1
Yogurt, low fat, plain|BN|57|4.8|7.8|7.5|1|0.7||0.2
Yogurt, low fat, toffee|BNH|91|3.8|18|16.8|0.9|0.6|0|0.2
Yogurt, soya, non-dairy alternative to yogurt, fruit, fortified|BN|72|3.3|11|10.7|2|0.3|1|0.1
Yogurt, virtually fat free/diet, fruit|BN|59|4.8|10.1|9.4|0.2|0.1|0.4|0.2
Yogurt, virtually fat free/diet, plain|BN|54|5.4|8.2|7.9|0.2|0.1|0|0.2
Yogurt, whole milk, fruit|BN|109|4|17.7|16.6|3|2||0.1
Yogurt, whole milk, infant, fruit flavour|BN|90|3.8|11.1|10.4|3.7|2.5|0.2|0.1
Yogurt, whole milk, plain|BNE|79|5.7|7.8|7.8|3|1.9|0|0.2
Yogurt, whole milk, twin pot, not fruit|BN|148|4.2|21.5|18.2|5.6|3.2|0.3|0.3
Yogurt, whole milk, twin pot, thick and creamy with fruit|BN|106|4.1|16.2|15.6|3.2||1|0.1
Yorkshire pudding, made with semi-skimmed milk, homemade|AT|197|6.7|25.6|3.5|8.3|1.9|1.1|0.1`;var P=(kcal,protein,carbs,sugar,fat,satFat,fibre,salt)=>({kcal,protein,carbs,sugar,fat,satFat,fibre,salt});var INGREDIENTS={greek_yog:{name:"Fat free Greek style yogurt",brand:"Brooklea (Aldi)",stores:["aldi"],per100:P(55,7.3,5.3,5.3,.4,.3,.4,.2),check:"Brooklea pot not in Open Food Facts \u2014 using Tesco fat free Greek (55 kcal/100 g); scan your pot to replace"},flax:{name:"Milled flaxseed",brand:"Alesto (Aldi)",stores:["aldi"],per100:P(492,21.4,1.3,.9,38,4,28.8,.13)},chia:{name:"Chia seeds",brand:"",stores:[],per100:P(482,20,35.1,.7,35,3.8,28,.04),check:"Linwoods label; check yours"},honey:{name:"Clear honey",brand:"",stores:[],per100:P(329,.5,81.5,81.5,0,0,0,0)},walnuts:{name:"Walnuts",brand:"",stores:[],per100:P(700,14.7,3.3,0,68.5,0,0,0)},whey:{name:"Whey protein (1 scoop = 25 g)",brand:"Myprotein Impact (assumed)",stores:[],per100:P(412,82,4,0,7.5,0,0,0),check:"brand not given \u2014 using Myprotein Impact Whey; tell me or scan yours"},banana:{name:"Banana (medium, peeled)",brand:"",stores:[],per100:P(90,1.2,20.3,0,.1,0,0,0)},wrap:{name:"Protein tortilla wrap (61 g)",brand:"Village Bakery (Aldi)",stores:["aldi"],per100:P(294,16,47.6,3.1,3.8,.9,2.4,1),barcode:"4088600550572"},mayo:{name:"Light mayonnaise",brand:"Bramwells (Aldi)",stores:["aldi"],per100:P(262,.6,6.4,1.3,25.9,2,.5,1.7),check:"Bramwells light not in Open Food Facts \u2014 using a UK light mayo (262 kcal/100 g)"},ketchup:{name:"Tomato ketchup",brand:"Bramwells (Aldi)",stores:["aldi"],per100:P(108,1.5,24.2,21.1,.2,0,1.4,1.7),barcode:"4061459494884"},kbbq:{name:"Korean style BBQ sauce",brand:"Bramwells (Aldi)",stores:["aldi"],per100:P(125,1.6,20.3,15.2,4,0,.7,2),barcode:"4061461341084"},olives:{name:"Pitted black olives",brand:"",stores:[],per100:P(155,1.3,3.3,.1,14.5,3.1,3.1,2)},cheddar:{name:"Lighter mature cheddar",brand:"",stores:[],per100:P(314,27.9,.8,.1,22.1,0,0,1.8)},chicken:{name:"Chicken breast fillets (raw)",brand:"Ashfield Farm (Aldi)",stores:["aldi"],per100:P(106,24,.5,0,1,.3,0,.4),barcode:"25312799"},peppers:{name:"Bell peppers",brand:"",stores:[],per100:P(29,1,4.8,4.5,.3,0,1.6,0)},mushrooms:{name:"Closed cup mushrooms",brand:"",stores:[],per100:P(8,1,.5,.5,.5,0,.7,0)},onion:{name:"Brown onion",brand:"",stores:[],per100:P(38,1,7.6,5.9,.5,0,1.1,0)},salmon:{name:"Salmon fillet (raw)",brand:"",stores:[],per100:P(222,23.6,0,0,14.2,0,0,.1)},stirveg:{name:"Mixed stir-fry vegetables",brand:"",stores:[],per100:P(37,1.1,6.3,3.2,0,0,2.1,.1)},teriyaki:{name:"Teriyaki sauce",brand:"Kikkoman",stores:[],per100:P(99,7,12,11,0,0,0,10)}};var MY_MEALS=[{id:"rec_ahmed_breakfast",name:"My Greek yogurt breakfast bowl",meal:"breakfast",ingredients:[["greek_yog",300],["flax",20],["chia",20],["honey",20],["walnuts",20],["whey",25],["banana",120]]},{id:"rec_ahmed_burrito",name:"My chicken burrito",meal:"lunch",note:"peppers, mushrooms and onion: 50 g each assumed; chicken weighed raw",ingredients:[["wrap",61],["mayo",5],["ketchup",5],["kbbq",5],["olives",25],["cheddar",25],["chicken",200],["peppers",50,true],["mushrooms",50,true],["onion",50,true]]},{id:"rec_ahmed_salmon",name:"My salmon & teriyaki veg",meal:"dinner",note:"teriyaki sauce 30 g assumed",ingredients:[["salmon",200],["stirveg",300],["teriyaki",30,true]]}];var COFID=null;var cofidFoods=()=>COFID??(COFID=parseCofid(cofid_default));var OFF="https://world.openfoodfacts.org";var SAL="https://search.openfoodfacts.org";var FIELDS="code,product_name,product_name_en,generic_name,brands,stores_tags,nutriments,serving_size,serving_quantity,product_quantity,product_quantity_unit,quantity,categories_tags,image_front_small_url";var APP="app_name=Sphinx&app_version=1";var sleep=ms=>new Promise(r=>setTimeout(r,ms));var slug=s=>String(s).toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");var greggsCache;function greggsFoods(){if(greggsCache)return greggsCache;const rows=greggs_default.trim().split(/\r?\n/).slice(1);greggsCache=rows.map(line=>{const m=line.match(/^"([^"]+)",(.*)$/)??line.match(/^([^,]+),(.*)$/);const[portion,kcal,fat,sat,carbs,sugar,fibre,protein,salt]=m[2].split(",").map(Number);const per=v=>Math.round(v/portion*1e3)/10;const name=m[1];const drink=/\b(latte|americano|cappuccino|mocha|flat white|espresso|coffee|tea|hot chocolate|lemonade|juice|matcha)\b/i.test(name)&&!/\b(cake|cookie|doughnut|bun)\b/i.test(name);return{id:`greggs_${slug(name)}`,name,brand:"Greggs",stores:["greggs"],per100:{kcal:Math.round(kcal/portion*100),protein:per(protein),carbs:per(carbs),sugar:per(sugar),fat:per(fat),satFat:per(sat),fibre:per(fibre),salt:Math.round(salt/portion*1e4)/100},unit:drink?"ml":"g",servingG:portion,servingLabel:`1 (${portion}${drink?" ml":" g"})`,source:"greggs",snack:isSnack({name})||/doughnut|cookie|scone|slice|danish|bun|flapjack|brownie|shortbread|crispy|yum yum|eclair|éclair/i.test(name)}});return greggsCache}var PANTRY="sphinx-hotep-pantry";var pdb;function pantryDb(){if(pdb)return pdb;pdb=new Promise((res,rej)=>{const r=indexedDB.open(PANTRY,1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore("items",{keyPath:"id"});s.createIndex("barcode","barcode");r.result.createObjectStore("state")};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return pdb}var tx=async(store,mode,fn)=>{const d=await pantryDb();return new Promise((res,rej)=>{const t=d.transaction(store,mode);const out=fn(t.objectStore(store));t.oncomplete=()=>res(typeof IDBRequest!=="undefined"&&out instanceof IDBRequest?out.result:out);t.onerror=()=>rej(t.error)})};var pantryAll=()=>tx("items","readonly",s=>s.getAll());var pantryByBarcode=code=>tx("items","readonly",s=>s.index("barcode").get(code));var pantryPut=items=>tx("items","readwrite",s=>items.forEach(i=>s.put(i)));var stateGet=k=>tx("state","readonly",s=>s.get(k));var stateSet=(k,v)=>tx("state","readwrite",s=>s.put(v,k));async function offFetch(url,{tries=4,timeout=12e3}={}){for(let i=0;i<tries;i++){const ac=new AbortController;const to=setTimeout(()=>ac.abort(),timeout);try{const r=await fetch(url,{signal:ac.signal});const t=await r.text();if(r.ok&&t.startsWith("{"))return JSON.parse(t);if(r.status===404)return null}catch{if(typeof navigator!=="undefined"&&navigator.onLine===false)throw new Error("offline")}finally{clearTimeout(to)}await sleep(8e3*(i+1))}throw new Error("Open Food Facts is busy \u2014 try again in a minute")}async function stockPantry({pages=3,force=false,onProgress}={}){const last=await stateGet("stockedAt");if(!force&&last&&Date.now()-Date.parse(last)<7*864e5)return{skipped:true};if(stockPantry.running)return{running:true};stockPantry.running=true;let added=0;try{const jobs=STORES.filter(s=>s.id!=="greggs").flatMap(s=>Array.from({length:s.id==="costa"?1:pages},(_,p)=>({s,p:p+1})));const done=new Set(await stateGet("jobsDone")??[]);for(const[i,{s,p}]of jobs.entries()){const key=`${s.id}:${p}`;if(done.has(key)&&!force)continue;const url=`${OFF}/api/v2/search?stores_tags=${s.tags.join("|")}&sort_by=unique_scans_n&page_size=100&page=${p}&fields=${FIELDS}&${APP}`;const j=await offFetch(url);const items=(j?.products??[]).map(x=>fromOff(x,{store:s.id})).filter(Boolean);const merged=await Promise.all(items.map(async it=>{const old=await tx("items","readonly",st=>st.get(it.id));return old?{...it,stores:[...new Set([...old.stores??[],...it.stores])]}:it}));await pantryPut(merged);added+=merged.length;done.add(key);await stateSet("jobsDone",[...done]);onProgress?.({store:s.label,page:p,done:i+1,of:jobs.length,added});await sleep(7e3)}await stateSet("stockedAt",new Date().toISOString());await stateSet("jobsDone",[]);return{added}}finally{stockPantry.running=false}}var myFoods=()=>db.t("foods").toArray().then(a=>a.filter(f=>!f.deletedAt));async function keepFood(food){const t=db.t("foods");const old=await t.get(food.id);if(old&&!old.deletedAt)return old;const{image,cats,...rest}=food;return create("foods",{...rest,...old?{id:old.id}:{}})}async function lookupBarcode(raw){const code=String(raw??"").replace(/\D/g,"");if(!validBarcode(code))return{food:null,reason:"invalid",code};const mine=await db.t("foods").where("barcode").equals(code).first();if(mine&&!mine.deletedAt)return{food:mine,from:"mine",code};const p=await pantryByBarcode(code).catch(()=>null);if(p)return{food:p,from:"pantry",code};try{const j=await offFetch(`${OFF}/api/v2/product/${code}.json?fields=${FIELDS}&${APP}`,{tries:2});if(!j||j.status===0||!j.product)return{food:null,reason:"not-found",code};const f=fromOff({...j.product,code});if(!f)return{food:null,reason:"no-calories",code,name:j.product.product_name};await pantryPut([f]).catch(()=>{});return{food:f,from:"off",code}}catch(e){return{food:null,reason:/offline/.test(e.message)?"offline":"busy",code}}}async function searchLocal(q,{logs}={}){const[mine,pantry]=await Promise.all([myFoods(),pantryAll().catch(()=>[])]);const freq=new Map;for(const l of logs??await db.t("foodLogs").toArray())if(!l.deletedAt&&l.foodId)freq.set(l.foodId,(freq.get(l.foodId)??0)+1);const seen=new Set(mine.map(f=>f.id));return searchFoods([...mine,...greggsFoods().filter(g=>!seen.has(g.id)),...pantry.filter(p=>!seen.has(p.id)),...cofidFoods().filter(c=>!seen.has(c.id))],q,{freq,limit:60})}var SAL_FIELDS="code,product_name,product_name_en,brands,stores_tags,countries_tags,nutriments,serving_size,serving_quantity,product_quantity,quantity,categories_tags";var salHits=q=>offFetch(`${SAL}/search?q=${encodeURIComponent(q)}&page_size=50&fields=${SAL_FIELDS}`,{tries:1,timeout:9e3}).then(j=>j?.hits??[]).catch(()=>[]);async function searchOnline(q){const groups=wordGroups(q);const vars=queryVariants(q,4);let raw=(await Promise.all(vars.map(salHits))).flat();if(raw.length<8&&groups.length>1)raw=raw.concat(await salHits(groups.slice(0,-1).map(g=>g[0]).join(" ")));const seen=new Set;const out=[];for(const h of raw){const f=fromOff(h);if(!f)continue;const key=f.id||`${f.name}|${f.brand}`;if(seen.has(key))continue;seen.add(key);const m=matchScore(f,groups);const uk=(h.countries_tags??[]).includes("en:united-kingdom");out.push({f,s:(m===groups.length?100:m*10)+(uk?8:0)+(f.servingG?1:0)-f.name.length/100,full:m===groups.length})}out.sort((a,b)=>b.s-a.s);const full=out.filter(x=>x.full);return(full.length>=3?full:out).slice(0,40).map(x=>x.f)}var logsFor=date=>db.t("foodLogs").where("date").equals(date).toArray().then(a=>a.filter(l=>!l.deletedAt));async function syncCalories(date){const t=dayTotals(await logsFor(date),date);if(t.count>0)await setLog(CAL_ID,date,t.total.kcal,"Offering Table");return t}async function logFood({food,grams,servings,meal,date,when=new Date,kcal,label,extra}){const d=date??new Date(when.getTime()-when.getTimezoneOffset()*6e4).toISOString().slice(0,10);if(food)food=await keepFood(food);const rec=await create("foodLogs",{...makeLog({food,grams,servings,meal,date:d,when,kcal,label}),...extra??{}});await syncCalories(d);linkHabitsFromFood(d).catch(()=>{});return rec}async function editLog(id,patch){const l=await db.t("foodLogs").get(id);if(!l)return null;const next={...l,...patch};if(next.per100&&patch.grams!==void 0){const f=next.grams/100;Object.assign(patch,{kcal:Math.round(next.per100.kcal*f),protein:Math.round(next.per100.protein*f*10)/10,carbs:Math.round(next.per100.carbs*f*10)/10,fat:Math.round(next.per100.fat*f*10)/10})}await update("foodLogs",id,patch);await syncCalories(l.date);if(patch.date&&patch.date!==l.date)await syncCalories(patch.date);return{...l,...patch}}async function removeLog(id){const l=await db.t("foodLogs").get(id);await softDelete("foodLogs",id);if(l)await syncCalories(l.date);if(l)linkHabitsFromFood(l.date).catch(()=>{})}async function scanAndLog(code,opts={}){const r=await lookupBarcode(code);if(!r.food)return r;const log=await logFood({food:r.food,...opts});return{...r,log}}function buildMyMeals(){const ing=Object.fromEntries(Object.entries(INGREDIENTS).map(([k,v])=>[k,{id:`mine_${k}`,...v,unit:"g",source:"mine",snack:false}]));const meals=MY_MEALS.map(m=>{const parts=m.ingredients.map(([k,g,assumed])=>({foodId:ing[k].id,name:ing[k].name,grams:g,per100:ing[k].per100,...assumed?{assumed:true}:{}}));const f=recipeFood({id:m.id,name:m.name,servings:1,ingredients:parts});return{...f,fav:true,usualMeal:m.meal,ingredients:parts,note:m.note,servingLabel:"1 bowl/plate (your usual)"}});return{ingredients:Object.values(ing),meals}}async function ensureMyMeals(){const KEY="hotep.mymeals.v1";if(await db.meta.get(KEY))return 0;const{ingredients,meals}=buildMyMeals();let n=0;for(const f of[...ingredients,...meals]){if(await db.t("foods").get(f.id))continue;await create("foods",f);n++}await db.meta.put({key:KEY,value:{at:new Date().toISOString(),added:n}});return n}var favourites=()=>myFoods().then(a=>a.filter(f=>f.fav).sort((x,y)=>["breakfast","lunch","dinner","snacks"].indexOf(x.usualMeal)-["breakfast","lunch","dinner","snacks"].indexOf(y.usualMeal)));async function logUsual(meal,date){const favs=await favourites();const pick=meal==="day"?favs.filter(f=>f.usualMeal&&f.usualMeal!=="snacks"):favs.filter(f=>f.usualMeal===meal);const out=[];for(const f of pick)out.push(await logFood({food:f,meal:f.usualMeal,date,grams:f.servingG}));return out}async function saveUnit(food,label,g){const f=await keepFood(food);const units=[...(f.units??[]).filter(u=>u.label!==label),{label:String(label).trim(),g:Number(g)}];await update("foods",f.id,{units});return{...f,units}}var META_K=(hid,date)=>`hotep.ticked.${hid}.${date}`;async function habitFor(link){return(await db.t("habits").toArray()).find(h=>!h.deletedAt&&!h.archived&&link.habit.test(h.name??""))}async function habitLogOf(h,date){return(await db.t("habitLogs").where("[habitId+date]").equals([h.id,date]).toArray()).find(x=>!x.deletedAt)}var linking=false;async function linkHabitsFromFood(date){if(linking)return;linking=true;try{const logs=await logsFor(date);const{s:setHabit,t:target}=await import("./c-habits-8zD_yj-s.js");for(const link of HABIT_LINKS){const h=await habitFor(link);if(!h)continue;const lg=await habitLogOf(h,date);const cur=Number(lg?.count)||0;const has=logs.some(l=>foodMatches(link,l));if(has&&cur<target(h,lg)){await setHabit(h,date,target(h,lg));await db.meta.put({key:META_K(h.id,date),value:true})}else if(!has&&cur>0&&await db.meta.get(META_K(h.id,date))){await setHabit(h,date,0);await db.meta.delete(META_K(h.id,date))}}}finally{linking=false}}async function linkFoodsFromHabits(dates){if(linking)return;linking=true;try{for(const date of dates){const logs=await db.t("foodLogs").where("date").equals(date).toArray();for(const link of HABIT_LINKS){const h=await habitFor(link);if(!h)continue;const lg=await habitLogOf(h,date);const on=(Number(lg?.count)||0)>0;const auto=logs.filter(l=>l.fromHabit===h.id);const live=logs.filter(l=>!l.deletedAt);if(on&&!live.some(l=>foodMatches(link,l))&&!auto.length&&!await db.meta.get(META_K(h.id,date))){let food=null;let grams;if(link.usual.lastMatching){const prev=(await db.t("foodLogs").toArray()).filter(l=>!l.deletedAt&&l.foodId&&foodMatches(link,l)).sort((a,b)=>(b.createdAt??"").localeCompare(a.createdAt??""))[0];if(prev)food=await db.t("foods").get(prev.foodId),grams=prev.grams}food=food??await db.t("foods").get(link.usual.foodId);if(!food&&link.id==="tea")food=await keepFood({id:"mine_green_tea",name:"Green tea (no milk)",brand:"",stores:[],per100:{kcal:0,protein:0,carbs:0,sugar:0,fat:0,satFat:0,fibre:0,salt:0},unit:"ml",servingG:250,servingLabel:"1 mug",source:"mine",snack:false});if(!food)continue;await create("foodLogs",{...makeLog({food,grams:grams??food.servingG,meal:link.usual.meal,date}),fromHabit:h.id});await syncCalories(date)}else if(!on){for(const l of auto.filter(x=>!x.deletedAt))await softDelete("foodLogs",l.id);if(auto.some(x=>!x.deletedAt))await syncCalories(date)}}}}finally{linking=false}}var quickSaves=()=>myFoods().then(a=>a.filter(f=>f.quick).sort((x,y)=>String(y.quickUsed??"").localeCompare(String(x.quickUsed??""))));async function saveQuick({label,kcal,protein,carbs,fat}){const id=`quick_${slug(label)}`;const rec=quickFood({id,label,kcal,protein,carbs,fat});const old=await db.t("foods").get(id);if(old&&!old.deletedAt){await update("foods",id,{name:rec.name,per100:rec.per100,quickUsed:rec.quickUsed});return{...old,...rec}}return create("foods",rec)}async function logQuick({food,kcal,label,protein=0,carbs=0,fat=0,meal,date}){const k=food?food.per100.kcal:Number(kcal);if(food)update("foods",food.id,{quickUsed:new Date().toISOString()}).catch(()=>{});return logFood({kcal:k,label:food?food.name:label,meal,date,extra:food?{foodId:food.id,protein:food.per100.protein,carbs:food.per100.carbs,fat:food.per100.fat}:{protein:Number(protein)||0,carbs:Number(carbs)||0,fat:Number(fat)||0}})}var forgetQuick=id=>softDelete("foods",id);export{HABIT_LINKS,MEALS,MEAL_LABEL,NUTRIENTS,RI,STORES,buildMyMeals,cofidFoods,copyLogs,dayTotals,defaultGrams,editLog,ensureMyMeals,favourites,foodMatches,forGrams,forgetQuick,frequent,fromOff,greggsFoods,guessMeal,insights,isSnack,keepFood,linkFoodsFromHabits,linkHabitsFromFood,logFood,logNutrients,logQuick,logUsual,logsFor,lookupBarcode,macroSplit,makeLog,manualFood,matchScore,myFoods,pantryAll,pantryByBarcode,pantryPut,parseCofid,parseMfpCsv,parsePhotoGuess,parseQty,parseServing,parseWebFoods,photoFood,portionUnits,queryVariants,quickFood,quickSaves,recipeFood,remaining,removeLog,saveQuick,saveUnit,scanAndLog,searchFoods,searchLocal,searchOnline,series,stockPantry,suggestNow,syncCalories,targets,validBarcode,wordGroups};
