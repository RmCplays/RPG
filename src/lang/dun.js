// Chests, dungeons and monster abilities. One line per text: key|pt|en|es|fr|de|it|ru|zh|ja|ko
import{XK,XL}from'./extra.js';const O=['pt','en','es','fr','de','it','ru','zh','ja','ko'];
const add=s=>{for(const l of s.trim().split('\n')){const[k,...v]=l.split('|');if(v.length!==O.length){console.warn('lang',k,v.length);continue}XK.push(k);O.forEach((o,i)=>XL[o]+='|'+v[i])}};
add(`
chestfree|Baú liberado! Siga a luz dourada|Chest unlocked! Follow the golden light|¡Cofre liberado! Sigue la luz dorada|Coffre libéré ! Suivez la lumière dorée|Truhe freigegeben! Folge dem goldenen Licht|Forziere sbloccato! Segui la luce dorata|Сундук открыт! Идите на золотой свет|宝箱已解锁！跟随金光|宝箱が解放された！金色の光をたどろう|상자가 열렸습니다! 황금빛을 따라가세요
chestsfree|{0} baús liberados! Siga a luz dourada|{0} chests unlocked! Follow the golden light|¡{0} cofres liberados! Sigue la luz dorada|{0} coffres libérés ! Suivez la lumière dorée|{0} Truhen freigegeben! Folge dem goldenen Licht|{0} forzieri sbloccati! Segui la luce dorata|Открыто сундуков: {0}! Идите на золотой свет|{0} 个宝箱已解锁！跟随金光|宝箱が{0}個解放された！金色の光をたどろう|상자 {0}개가 열렸습니다! 황금빛을 따라가세요
`);
