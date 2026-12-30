// What a character shows: armour, or the cosmetic layer over it, with dyes
import{ITEMS}from'../data/items.js';import{set}from'../core/settings.js';
export const VSL=['head','shoulders','chest','hands','legs','feet','back'];
export function visEq(c,own=true){const o={};for(const s of VSL){const cs=c.cos?.[s];if(cs==='hide')continue;const e=cs?ITEMS[cs]:c.eq[s]?ITEMS[c.eq[s].i]:null;if(!e||!e.vis)continue;if(own&&s==='head'&&!set.showhelm)continue;if(own&&s==='back'&&!set.showcape)continue;if(!cs&&c.sdye?.[s]){const L=startLook(c.cls,s);if(L){o[s]=L;continue}}const d=cs&&c.sdye?.[s]?null:c.dyes?.[s];const v={s:e.vis.s,c:[...e.vis.c]};if(d){if(d[0])v.c[0]=d[0];if(d[1])v.c[1]=d[1]}o[s]=v}return o}
// what each class sets out in (as long as the starting piece is still worn): [main, second, metal, leather]
const F_={boots:['#4a3524','#2e2116','#8a7a5c','#2a1c12'],hands:['#4a3422','#2a1c12','#8a7a5c','#2a1c12']};
const START={
 warrior:{chest:['hauberk',['#8b8f94','#5d5b54','#a08a58','#5a3a22']],legs:['pants',['#3c3830','#4a3422','#8a7a5c','#3a2616']]},
 paladin:{chest:['tabard',['#b9ad92','#6d6a62','#94979c','#5a3a22']],legs:['chain',['#8a8d92','#5a5a5a','#a08a58','#4a3220']]},
 barb:{chest:['barbarian',['#6d553c','#8a7a60','#9a8450','#4d3220']],legs:['fur',['#5a452f','#43301f','#8a7a5c','#3a2616']]},
 ranger:{chest:['ranger',['#4d5a3c','#8c8266','#8a7a50','#5c3f26']],legs:['pants',['#4a4232','#4a3422','#8a7a5c','#3a2616']]},
 rogue:{chest:['assassin',['#46424a','#2f2b2c','#8a8478','#3a271a']],legs:['leather',['#332c28','#241c17','#8a7a5c','#241810']]},
 mage:{chest:['robe',['#3f4c68','#6b6450','#a08a58','#54381f']],legs:['pants',['#3a3a40','#3a2a1c','#8a7a5c','#3a2616']]},
 warlock:{chest:['warlock',['#3b2f42','#7a3f86','#8a8478','#33241c']],legs:['pants',['#2c2830','#241c17','#8a7a5c','#241810']]},
 cleric:{chest:['priest',['#b5a98e','#7d3f34','#a88c50','#5a3a22']],legs:['pants',['#6a6250','#4a3422','#8a7a5c','#3a2616']]},
 monk:{chest:['monk',['#7a5636','#5d4a34','#8a7a5c','#4a3220']],legs:['wraps',['#5a4a36','#857a62','#8a7a5c','#3a2616']],feet:['wraps',['#5a4632','#857a62','#8a7a5c','#3a2616']]},
 druid:{chest:['druid',['#55583a','#7a6c4e','#8a7a50','#533a24']],legs:['pants',['#4d4533','#4a3422','#8a7a5c','#3a2616']]},
 zerk:{chest:['zerk',['#3a3b40','#5a2422','#8d9096','#33231a']],legs:['leather',['#2e2a28','#3a2618','#8d9096','#241810']]},
 dual:{chest:['duel',['#333c49','#5d6a78','#9aa0a8','#3e2b1d']],legs:['leather',['#2c2f36','#3a2618','#8d9096','#241810']]}};
export const startLook=(cls,s)=>{const S=START[cls]?.[s];if(S)return{s:S[0],c:[...S[1]]};if(s==='feet')return{s:'boots',c:[...F_.boots]};if(s==='hands')return{s:'fingerless',c:[...F_.hands]};return null};
// plain early weapons of these two classes get their own finish; rarer ones keep the item's colours
const plainWp=v=>{const c=v.c;return v.t==='shield'?['#5e2f28','#7d8084','#7d8084',...c.slice(3)]:[['staff','bow','wand','orb','tome'].includes(v.t)?c[0]:'#8b9097','#7b6c4c',['staff','bow','wand'].includes(v.t)?'#5a4028':'#3e2a1c',...c.slice(3)]};
export function visWp(c){const f=s=>{const I=c.eq[s]&&ITEMS[c.eq[s].i];if(!I?.vis)return null;const v=I.vis,low=I.rar<2;if(c.cls==='zerk'&&v.t==='greatsword')return{...v,big:1,...low&&{c:['#5c6370','#7a5a34','#3a2222',...v.c.slice(3)]}};if(c.cls==='dual'&&v.t==='sword'&&low)return{...v,s:2,l:1.14,c:[s==='off'?'#a8d4ea':'#d4dce6','#4a6a94','#1c2438',...v.c.slice(3)]};if(low&&I.lvl<12&&v.c)return{...v,c:plainWp(v)};return v};return[f('main'),f('off')]}
