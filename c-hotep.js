var MEALS=["breakfast","lunch","dinner","snacks"];var MEAL_LABEL={breakfast:"Breakfast",lunch:"Lunch",dinner:"Dinner",snacks:"Snacks"};var NUTRIENTS=["kcal","protein","carbs","sugar","fat","satFat","fibre","salt"];var STORES=[{id:"aldi",label:"Aldi",tags:["aldi"]},{id:"tesco",label:"Tesco",tags:["tesco"]},{id:"asda",label:"Asda",tags:["asda"]},{id:"ms",label:"M&S",tags:["marks-spencer","marks-and-spencer","m-s"]},{id:"greggs",label:"Greggs",tags:["greggs"]},{id:"costa",label:"Costa",tags:["costa","costa-coffee"]}];var num=v=>{if(v===null||v===void 0||v==="")return null;const n=typeof v==="number"?v:Number(String(v).replace(",",".").replace(/[^\d.\-]/g,""));return Number.isFinite(n)?n:null};var r1=n=>Math.round(n*10)/10;var clean=s=>String(s??"").replace(/\s+/g," ").trim();var stripLang=s=>clean(s).replace(/^[a-z]{2}:/,"");function parseQty(text){const s=String(text??"").toLowerCase().replace(",",".");const multi=s.match(/(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/);const m=multi?null:s.match(/(\d+(?:\.\d+)?)\s*(kg|g|gr|grams?|ml|cl|l|litres?)\b/);if(!multi&&!m)return null;let q=multi?Number(multi[1])*Number(multi[2]):Number(m[1]);const u=multi?multi[3]:m[2];if(/^kg$/.test(u))q*=1e3;if(/^cl$/.test(u))q*=10;if(/^(l|litres?)$/.test(u))q*=1e3;return q>0?{qty:r1(q),unit:/ml|cl|^l|litre/.test(u)?"ml":"g"}:null}var SNACK_CATS=/(^|:)(snacks|sweet-snacks|salty-snacks|crisps|chips-and-fries-snacks|confectioneries|chocolate-candies|chocolates|candies|biscuits|biscuits-and-cakes|cakes|cereal-bars|bars|popcorn|nuts|crackers|appetizers|protein-bars|sweets|ice-creams)$/;var SNACK_WORDS=/\b(crisps|pringles|kit ?kat|chocolate|choc|biscuits?|cookie|flapjack|protein bar|cereal bar|popcorn|doritos|walkers|twix|snickers|mars|bounty|haribo|sweets|wafer|brownie|muffin|doughnut|donut|cake|tiffin|rice cakes?)\b/i;function fromOff(p,{store}={}){if(!p)return null;const code=clean(p.code??p._id);const name=clean(p.product_name_en||p.product_name||p.generic_name_en||p.generic_name);if(!name)return null;const n=p.nutriments??{};let kcal=num(n["energy-kcal_100g"]);if(kcal===null){const kj=num(n["energy-kj_100g"])??(n.energy_unit==="kcal"?null:num(n.energy_100g));if(kj!==null)kcal=kj/4.184;else if(n.energy_unit==="kcal")kcal=num(n.energy_100g)}if(kcal===null)return null;const sodium=num(n.sodium_100g);const per100={kcal:Math.round(kcal),protein:r1(num(n.proteins_100g)??0),carbs:r1(num(n.carbohydrates_100g)??0),sugar:r1(num(n.sugars_100g)??0),fat:r1(num(n.fat_100g)??0),satFat:r1(num(n["saturated-fat_100g"])??0),fibre:r1(num(n.fiber_100g)??0),salt:Math.round((num(n.salt_100g)??(sodium!==null?sodium*2.5:0))*100)/100};const servingQ=num(p.serving_quantity);const servingParsed=parseQty(p.serving_size);const servingG=servingQ&&servingQ>0&&servingQ<5e3?servingQ:servingParsed?.qty??null;const pack=num(p.product_quantity)??parseQty(p.quantity)?.qty??null;const unit=/ml|cl|litre|\bl\b/i.test(`${p.product_quantity_unit??""} ${p.quantity??""} ${p.serving_size??""}`)?"ml":"g";const brandsRaw=Array.isArray(p.brands)?p.brands:String(p.brands??"").split(",");const brand=brandsRaw.map(stripLang).filter(Boolean)[0]??"";const cats=(p.categories_tags??[]).slice(-8);const storeTags=Array.isArray(p.stores_tags)?p.stores_tags:[];const stores=[...new Set([store,...STORES.filter(s=>s.tags.some(t=>storeTags.includes(t))).map(s=>s.id)].filter(Boolean))];return{id:code?`off_${code}`:`off_${name.toLowerCase().replace(/\W+/g,"_").slice(0,40)}`,barcode:/^\d{6,14}$/.test(code)?code:void 0,name,brand,stores,per100,unit,servingG:servingG?r1(servingG):void 0,servingLabel:clean(p.serving_size)||void 0,packG:pack&&pack>0&&pack<2e4?r1(pack):void 0,snack:isSnack({name,brand,cats}),cats,source:"off",image:p.image_front_small_url||p.image_small_url||void 0}}var isSnack=({name="",brand="",cats=[]})=>cats.some(c=>SNACK_CATS.test(c))||SNACK_WORDS.test(`${brand} ${name}`);function guessMeal(food,when=new Date){if(food?.snack)return"snacks";const h=when.getHours()+when.getMinutes()/60;if(h>=4&&h<11)return"breakfast";if(h>=11&&h<15)return"lunch";if(h>=17&&h<22)return"dinner";return"snacks"}function defaultGrams(food){if(food?.servingG)return food.servingG;if(food?.packG&&food.packG<=100)return food.packG;return 100}function forGrams(per100,grams){const f=(Number(grams)||0)/100;const out={};for(const k of NUTRIENTS)out[k]=(per100?.[k]??0)*f;return out}function makeLog({food,grams,date,meal,when=new Date,servings,kcal,label}){if(!food){const k=Math.round(Number(kcal)||0);return{date,meal:meal??guessMeal(null,when),quick:true,name:clean(label)||"Quick add",grams:0,per100:null,kcal:k,protein:0,carbs:0,fat:0}}const g=grams??(servings&&food.servingG?servings*food.servingG:defaultGrams(food));const n=forGrams(food.per100,g);return{date,meal:meal??guessMeal(food,when),foodId:food.id,name:food.name,brand:food.brand||void 0,grams:r1(g),unit:food.unit??"g",per100:{...food.per100},kcal:Math.round(n.kcal),protein:r1(n.protein),carbs:r1(n.carbs),fat:r1(n.fat)}}function logNutrients(l){if(!l||l.deletedAt)return forGrams(null,0);if(l.quick||!l.per100)return{...forGrams(null,0),kcal:l.kcal??0,protein:l.protein??0,carbs:l.carbs??0,fat:l.fat??0};return forGrams(l.per100,l.grams)}var add=(a,b)=>{for(const k of NUTRIENTS)a[k]=(a[k]??0)+(b[k]??0);return a};var round=o=>Object.fromEntries(NUTRIENTS.map(k=>[k,k==="kcal"?Math.round(o[k]??0):r1(o[k]??0)]));function dayTotals(logs=[],date){const live=logs.filter(l=>!l.deletedAt&&(!date||l.date===date));const meals=Object.fromEntries(MEALS.map(m=>[m,{items:[],total:forGrams(null,0)}]));const total=forGrams(null,0);for(const l of live){const m=meals[l.meal]??meals.snacks;const n=logNutrients(l);m.items.push(l);add(m.total,n);add(total,n)}for(const m of MEALS)meals[m].total=round(meals[m].total);return{date,total:round(total),meals,count:live.length}}function targets({kcal=2500,kg,protein,fat,carbs,fibre=30,salt=6}={}){const p=protein??Math.round(kg?kg*1.8:kcal*.25/4);const f=fat??Math.round(kcal*.3/9);const c=carbs??Math.max(0,Math.round((kcal-p*4-f*9)/4));return{kcal:Math.round(kcal),protein:p,fat:f,carbs:c,fibre,salt}}function remaining(total,t,burned=0){return{kcal:Math.round(t.kcal+burned-total.kcal),protein:r1(t.protein-total.protein),carbs:r1(t.carbs-total.carbs),fat:r1(t.fat-total.fat)}}function frequent(logs=[],{since,limit=30,meal}={}){const by=new Map;for(const l of logs){if(l.deletedAt||!l.foodId||since&&l.date<since)continue;const e=by.get(l.foodId)??{foodId:l.foodId,name:l.name,count:0,last:"",meals:{},grams:l.grams};e.count++;if(l.date>=e.last){e.last=l.date;e.grams=l.grams}e.meals[l.meal]=(e.meals[l.meal]??0)+1;by.set(l.foodId,e)}return[...by.values()].map(e=>({...e,meal:Object.entries(e.meals).sort((a,b)=>b[1]-a[1])[0]?.[0]})).filter(e=>!meal||e.meal===meal).sort((a,b)=>b.count-a.count||b.last.localeCompare(a.last)).slice(0,limit)}function copyLogs(logs=[],from,to,meal){return logs.filter(l=>!l.deletedAt&&l.date===from&&(!meal||l.meal===meal)).map(({id,createdAt,updatedAt,deletedAt,...rest})=>({...rest,date:to}))}function searchFoods(foods=[],query="",{favStores=["aldi","tesco","ms","asda","greggs","costa"],freq=new Map,limit=40}={}){const words=clean(query).toLowerCase().split(" ").filter(w=>w.length>0);if(!words.length)return[];const out=[];for(const f of foods){if(!f||f.deletedAt)continue;const hay=`${f.name} ${f.brand??""} ${(f.stores??[]).join(" ")} ${f.alias??""}`.toLowerCase();if(!words.every(w=>hay.includes(w)))continue;let s=0;const nm=f.name.toLowerCase();if(nm.startsWith(words[0]))s+=3;if(words.every(w=>nm.includes(w)))s+=2;s+=Math.min(5,(freq.get(f.id)??0)*.5);if(f.source==="mine"||f.source==="recipe")s+=2;if((f.stores??[]).some(x=>favStores.includes(x)))s+=1;s-=nm.length/200;out.push([s,f])}return out.sort((a,b)=>b[0]-a[0]).slice(0,limit).map(x=>x[1])}function recipeFood({id,name,ingredients=[],servings=1,cookedG}){const tot=forGrams(null,0);let raw=0;for(const i of ingredients){add(tot,forGrams(i.food?.per100??i.per100,i.grams));raw+=Number(i.grams)||0}const weight=Number(cookedG)||raw||100;const per100=round(Object.fromEntries(NUTRIENTS.map(k=>[k,tot[k]/weight*100])));return{id,name,brand:"",stores:[],per100,unit:"g",servingG:r1(weight/Math.max(1,servings)),servingLabel:`1 of ${servings}`,source:"recipe",snack:false}}function manualFood({id,name,brand="",per=100,kcal,protein=0,carbs=0,sugar=0,fat=0,satFat=0,fibre=0,salt=0,servingG,barcode,store,unit="g"}){const f=100/(Number(per)||100);const v=x=>r1((Number(x)||0)*f);return{id,barcode:barcode||void 0,name:clean(name),brand:clean(brand),stores:store?[store]:[],per100:{kcal:Math.round((Number(kcal)||0)*f),protein:v(protein),carbs:v(carbs),sugar:v(sugar),fat:v(fat),satFat:v(satFat),fibre:v(fibre),salt:Math.round((Number(salt)||0)*f*100)/100},unit,servingG:servingG?Number(servingG):per!==100?Number(per):void 0,source:"mine",snack:isSnack({name,brand})}}function validBarcode(code){const s=String(code??"").replace(/\D/g,"");if(![8,12,13,14].includes(s.length))return false;const d=s.split("").map(Number);const check=d.pop();const sum=d.reverse().reduce((a,x,i)=>a+x*(i%2===0?3:1),0);return(10-sum%10)%10===check}function parseMfpCsv(text){const rows=String(text??"").split(/\r?\n/).filter(l=>l.trim());if(rows.length<2)return[];const split=l=>{const out=[];let cur="";let q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===","&&!q){out.push(cur);cur=""}else cur+=ch}out.push(cur);return out.map(x=>x.trim())};const head=split(rows[0]).map(h=>h.toLowerCase());const col=re=>head.findIndex(h=>re.test(h));const ci={date:col(/^date/),meal:col(/^meal/),kcal:col(/^calories/),fat:col(/^fat/),carbs:col(/^carbohydrates/),protein:col(/^protein/)};if(ci.date<0||ci.kcal<0)return[];return rows.slice(1).map(split).map(c=>{const meal=String(c[ci.meal]??"").toLowerCase();return{date:c[ci.date],meal:MEALS.find(m=>meal.startsWith(m.slice(0,5)))??"snacks",kcal:Math.round(num(c[ci.kcal])??0),fat:r1(num(c[ci.fat])??0),carbs:r1(num(c[ci.carbs])??0),protein:r1(num(c[ci.protein])??0)}}).filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.kcal>0)}import{d as db,q as create,v as update,w as softDelete}from"./index-4dAy0vD7.js";import{s as setLog,C as CAL_ID}from"./c-trackers-B4ZpdvVN.js";var greggs_default=`name,portion,kcal,fat,sat,carbs,sugar,fibre,protein,salt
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
`;var OFF="https://world.openfoodfacts.org";var SAL="https://search.openfoodfacts.org";var FIELDS="code,product_name,product_name_en,generic_name,brands,stores_tags,nutriments,serving_size,serving_quantity,product_quantity,product_quantity_unit,quantity,categories_tags,image_front_small_url";var APP="app_name=Sphinx&app_version=1";var sleep=ms=>new Promise(r=>setTimeout(r,ms));var slug=s=>String(s).toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");var greggsCache;function greggsFoods(){if(greggsCache)return greggsCache;const rows=greggs_default.trim().split(/\r?\n/).slice(1);greggsCache=rows.map(line=>{const m=line.match(/^"([^"]+)",(.*)$/)??line.match(/^([^,]+),(.*)$/);const[portion,kcal,fat,sat,carbs,sugar,fibre,protein,salt]=m[2].split(",").map(Number);const per=v=>Math.round(v/portion*1e3)/10;const name=m[1];const drink=/latte|americano|cappuccino|mocha|flat white|espresso|coffee|tea|hot chocolate|lemonade|juice|matcha/i.test(name);return{id:`greggs_${slug(name)}`,name,brand:"Greggs",stores:["greggs"],per100:{kcal:Math.round(kcal/portion*100),protein:per(protein),carbs:per(carbs),sugar:per(sugar),fat:per(fat),satFat:per(sat),fibre:per(fibre),salt:Math.round(salt/portion*1e4)/100},unit:drink?"ml":"g",servingG:portion,servingLabel:`1 (${portion}${drink?" ml":" g"})`,source:"greggs",snack:isSnack({name})||/doughnut|cookie|scone|slice|danish|bun|flapjack|brownie|shortbread|crispy|yum yum|eclair|éclair/i.test(name)}});return greggsCache}var PANTRY="sphinx-hotep-pantry";var pdb;function pantryDb(){if(pdb)return pdb;pdb=new Promise((res,rej)=>{const r=indexedDB.open(PANTRY,1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore("items",{keyPath:"id"});s.createIndex("barcode","barcode");r.result.createObjectStore("state")};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return pdb}var tx=async(store,mode,fn)=>{const d=await pantryDb();return new Promise((res,rej)=>{const t=d.transaction(store,mode);const out=fn(t.objectStore(store));t.oncomplete=()=>res(typeof IDBRequest!=="undefined"&&out instanceof IDBRequest?out.result:out);t.onerror=()=>rej(t.error)})};var pantryAll=()=>tx("items","readonly",s=>s.getAll());var pantryByBarcode=code=>tx("items","readonly",s=>s.index("barcode").get(code));var pantryPut=items=>tx("items","readwrite",s=>items.forEach(i=>s.put(i)));var stateGet=k=>tx("state","readonly",s=>s.get(k));var stateSet=(k,v)=>tx("state","readwrite",s=>s.put(v,k));async function offFetch(url,{tries=4,timeout=12e3}={}){for(let i=0;i<tries;i++){const ac=new AbortController;const to=setTimeout(()=>ac.abort(),timeout);try{const r=await fetch(url,{signal:ac.signal});const t=await r.text();if(r.ok&&t.startsWith("{"))return JSON.parse(t);if(r.status===404)return null}catch{if(typeof navigator!=="undefined"&&navigator.onLine===false)throw new Error("offline")}finally{clearTimeout(to)}await sleep(8e3*(i+1))}throw new Error("Open Food Facts is busy \u2014 try again in a minute")}async function stockPantry({pages=3,force=false,onProgress}={}){const last=await stateGet("stockedAt");if(!force&&last&&Date.now()-Date.parse(last)<7*864e5)return{skipped:true};if(stockPantry.running)return{running:true};stockPantry.running=true;let added=0;try{const jobs=STORES.filter(s=>s.id!=="greggs").flatMap(s=>Array.from({length:s.id==="costa"?1:pages},(_,p)=>({s,p:p+1})));const done=new Set(await stateGet("jobsDone")??[]);for(const[i,{s,p}]of jobs.entries()){const key=`${s.id}:${p}`;if(done.has(key)&&!force)continue;const url=`${OFF}/api/v2/search?stores_tags=${s.tags.join("|")}&sort_by=unique_scans_n&page_size=100&page=${p}&fields=${FIELDS}&${APP}`;const j=await offFetch(url);const items=(j?.products??[]).map(x=>fromOff(x,{store:s.id})).filter(Boolean);const merged=await Promise.all(items.map(async it=>{const old=await tx("items","readonly",st=>st.get(it.id));return old?{...it,stores:[...new Set([...old.stores??[],...it.stores])]}:it}));await pantryPut(merged);added+=merged.length;done.add(key);await stateSet("jobsDone",[...done]);onProgress?.({store:s.label,page:p,done:i+1,of:jobs.length,added});await sleep(7e3)}await stateSet("stockedAt",new Date().toISOString());await stateSet("jobsDone",[]);return{added}}finally{stockPantry.running=false}}var myFoods=()=>db.t("foods").toArray().then(a=>a.filter(f=>!f.deletedAt));async function keepFood(food){const t=db.t("foods");const old=await t.get(food.id);if(old&&!old.deletedAt)return old;const{image,cats,...rest}=food;return create("foods",{...rest,...old?{id:old.id}:{}})}async function lookupBarcode(raw){const code=String(raw??"").replace(/\D/g,"");if(!validBarcode(code))return{food:null,reason:"invalid",code};const mine=await db.t("foods").where("barcode").equals(code).first();if(mine&&!mine.deletedAt)return{food:mine,from:"mine",code};const p=await pantryByBarcode(code).catch(()=>null);if(p)return{food:p,from:"pantry",code};try{const j=await offFetch(`${OFF}/api/v2/product/${code}.json?fields=${FIELDS}&${APP}`,{tries:2});if(!j||j.status===0||!j.product)return{food:null,reason:"not-found",code};const f=fromOff({...j.product,code});if(!f)return{food:null,reason:"no-calories",code,name:j.product.product_name};await pantryPut([f]).catch(()=>{});return{food:f,from:"off",code}}catch(e){return{food:null,reason:/offline/.test(e.message)?"offline":"busy",code}}}async function searchLocal(q,{logs}={}){const[mine,pantry]=await Promise.all([myFoods(),pantryAll().catch(()=>[])]);const freq=new Map;for(const l of logs??await db.t("foodLogs").toArray())if(!l.deletedAt&&l.foodId)freq.set(l.foodId,(freq.get(l.foodId)??0)+1);const seen=new Set(mine.map(f=>f.id));return searchFoods([...mine,...greggsFoods().filter(g=>!seen.has(g.id)),...pantry.filter(p=>!seen.has(p.id))],q,{freq})}async function searchOnline(q){const url=`${SAL}/search?q=${encodeURIComponent(q)}&langs=en&page_size=40&fields=code,product_name,product_name_en,brands,stores_tags,countries_tags,nutriments,serving_size,serving_quantity,product_quantity,quantity,categories_tags`;const j=await offFetch(url,{tries:2});const hits=(j?.hits??[]).map(h=>({f:fromOff(h),uk:(h.countries_tags??[]).includes("en:united-kingdom")})).filter(x=>x.f);return hits.sort((a,b)=>b.uk-a.uk).map(x=>x.f)}var logsFor=date=>db.t("foodLogs").where("date").equals(date).toArray().then(a=>a.filter(l=>!l.deletedAt));async function syncCalories(date){const t=dayTotals(await logsFor(date),date);if(t.count>0)await setLog(CAL_ID,date,t.total.kcal,"Offering Table");return t}async function logFood({food,grams,servings,meal,date,when=new Date,kcal,label}){const d=date??new Date(when.getTime()-when.getTimezoneOffset()*6e4).toISOString().slice(0,10);if(food)food=await keepFood(food);const rec=await create("foodLogs",makeLog({food,grams,servings,meal,date:d,when,kcal,label}));await syncCalories(d);return rec}async function editLog(id,patch){const l=await db.t("foodLogs").get(id);if(!l)return null;const next={...l,...patch};if(next.per100&&patch.grams!==void 0){const f=next.grams/100;Object.assign(patch,{kcal:Math.round(next.per100.kcal*f),protein:Math.round(next.per100.protein*f*10)/10,carbs:Math.round(next.per100.carbs*f*10)/10,fat:Math.round(next.per100.fat*f*10)/10})}await update("foodLogs",id,patch);await syncCalories(l.date);if(patch.date&&patch.date!==l.date)await syncCalories(patch.date);return{...l,...patch}}async function removeLog(id){const l=await db.t("foodLogs").get(id);await softDelete("foodLogs",id);if(l)await syncCalories(l.date)}async function scanAndLog(code,opts={}){const r=await lookupBarcode(code);if(!r.food)return r;const log=await logFood({food:r.food,...opts});return{...r,log}}export{MEALS,MEAL_LABEL,NUTRIENTS,STORES,copyLogs,dayTotals,defaultGrams,editLog,forGrams,frequent,fromOff,greggsFoods,guessMeal,isSnack,keepFood,logFood,logNutrients,logsFor,lookupBarcode,makeLog,manualFood,myFoods,pantryAll,pantryByBarcode,pantryPut,parseMfpCsv,parseQty,recipeFood,remaining,removeLog,scanAndLog,searchFoods,searchLocal,searchOnline,stockPantry,syncCalories,targets,validBarcode};
