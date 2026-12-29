// What a character shows: armour, or the cosmetic layer over it, with dyes
import{ITEMS}from'../data/items.js';import{set}from'../core/settings.js';
export const VSL=['head','shoulders','chest','hands','legs','feet','back'];
export function visEq(c,own=true){const o={};for(const s of VSL){const cs=c.cos?.[s];if(cs==='hide')continue;const e=cs?ITEMS[cs]:c.eq[s]?ITEMS[c.eq[s].i]:null;if(!e||!e.vis)continue;if(own&&s==='head'&&!set.showhelm)continue;if(own&&s==='back'&&!set.showcape)continue;const d=cs&&c.sdye?.[s]?null:c.dyes?.[s];const v={s:e.vis.s,c:[...e.vis.c]};if(d){if(d[0])v.c[0]=d[0];if(d[1])v.c[1]=d[1]}o[s]=v}return o}
export function visWp(c){const a=c.eq.main?ITEMS[c.eq.main.i].vis:null,b=c.eq.off?ITEMS[c.eq.off.i].vis:null;return[a,b]}
