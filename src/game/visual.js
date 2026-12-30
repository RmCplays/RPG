// What a character shows: armour, or the cosmetic layer over it, with dyes
import{ITEMS}from'../data/items.js';import{set}from'../core/settings.js';
export const VSL=['head','shoulders','chest','hands','legs','feet','back'];
export function visEq(c,own=true){const o={};for(const s of VSL){const cs=c.cos?.[s];if(cs==='hide')continue;const e=cs?ITEMS[cs]:c.eq[s]?ITEMS[c.eq[s].i]:null;if(!e||!e.vis)continue;if(own&&s==='head'&&!set.showhelm)continue;if(own&&s==='back'&&!set.showcape)continue;const d=cs&&c.sdye?.[s]?null:c.dyes?.[s];const v={s:e.vis.s,c:[...e.vis.c]};if(d){if(d[0])v.c[0]=d[0];if(d[1])v.c[1]=d[1]}o[s]=v}return o}
// plain early weapons of these two classes get their own finish; rarer ones keep the item's colours
export function visWp(c){const f=s=>{const I=c.eq[s]&&ITEMS[c.eq[s].i];if(!I?.vis)return null;const v=I.vis,low=I.rar<2;if(c.cls==='zerk'&&v.t==='greatsword')return{...v,big:1,...low&&{c:['#5c6370','#7a5a34','#3a2222',...v.c.slice(3)]}};if(c.cls==='dual'&&v.t==='sword'&&low)return{...v,s:2,l:1.14,c:[s==='off'?'#a8d4ea':'#d4dce6','#4a6a94','#1c2438',...v.c.slice(3)]};return v};return[f('main'),f('off')]}
