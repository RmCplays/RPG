// Item kinds inside each type (sword, greatsword, bow...), shared by the bag, the shop and crafting
import{t}from'../core/i18n.js';import{CLASSES}from'../data/defs.js';import{canEquip}from'../game/inv.js';import{G}from'../game/ctx.js';
const WO=['sword','greatsword','axe','greataxe','mace','hammer','dagger','claws','spear','halberd','scythe','bow','crossbow','staff','wand','orb','tome','shield'],SO=['head','shoulders','chest','hands','waist','legs','feet','back','neck','ring','trinket'];
const FAB=/^(cotton|linenb|woolb|silkb|velvetb|moonb|hide|thickhide|scalehide|spidersilk|rope|parchment|feather)$/,STO=/^(wood|hardwood|elderwood|plank|stone|brick|marble|glass|nail|coal)$/,MAG=/^(ess|arcane|runestone)/,GEAR=['weapon','armor','jewel'];
export const kindOf=I=>{switch(I.cat){case'weapon':return I.w;case'armor':case'jewel':case'cosmetic':case'vehicle':return I.slot;case'tool':case'mount':return I.b;case'potion':return I.use?.buff?'elixir':'restore';case'rune':return/_(fire|ice|light|holy|shadow|poison)$/.test(I.b)?'elem':'stats';case'material':return/bar$/.test(I.key)?'bars':FAB.test(I.key)?'fabric':STO.test(I.key)?'stone':MAG.test(I.key)?'magic':'other'}return''};
export const kindName=(cat,k)=>cat==='weapon'?t('wt.'+k):['armor','jewel','cosmetic','vehicle'].includes(cat)?t('sl.'+k):cat==='tool'||cat==='mount'?t('j.'+k):k==='stats'?t('ui.stats'):t('u.'+k);
const OR={weapon:WO,armor:SO,jewel:SO,cosmetic:SO,material:['bars','fabric','stone','magic','other'],vehicle:['cart','boat','glider'],potion:['restore','elixir'],rune:['elem','stats']};
// [kind, items] in a fixed order; the weapons of the player's class come first
export function byKind(cat,L){const m=new Map();for(const x of L){const k=kindOf(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)}const o=OR[cat]||[],C=G.char&&CLASSES[G.char.cls];const ix=k=>{const i=o.indexOf(k);return(i<0?99:i)+(cat==='weapon'&&C&&!C.wp.includes(k)?100:0)};return[...m].sort((a,b)=>ix(a[0])-ix(b[0]))}
export const isGear=I=>GEAR.includes(I.cat);
export const mine=I=>!isGear(I)||canEquip({...G.char,lv:99},I)===null;
