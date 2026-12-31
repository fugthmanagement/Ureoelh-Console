// Shared fictional arcade action selection. No real-world injury model.
import {FIREARM_IDS} from './city-weapon-catalog.js?v=321';
const GUNS=new Set(FIREARM_IDS);
export function actionFor({weapon='Fists',aim=false,passenger=false,range=false,grounded=false,close=false}={}){
 if(range||passenger&&GUNS.has(weapon))return 'Shoot';
 if(GUNS.has(weapon)){if(aim)return 'Shoot';return grounded?'Stomp':close?'Melee':'Shoot'}
 if(grounded)return 'Stomp';
 if(weapon==='Knife')return 'Stab';
 if(weapon==='Bat')return 'Swing';
 return 'Punch';
}
export const gameMelee=Object.freeze({Punch:{damage:20,pose:'melee-punch'},Swing:{damage:40,pose:'melee-prop'},Stab:{damage:28,pose:'knife-swing'},Melee:{damage:16,pose:'melee-prop'},Stomp:{damage:10,pose:'stomp'}});
export const canGroundContact=({down=false,dead=false,carried=false,vehicle=false}={})=>!!down&&!dead&&!carried&&!vehicle;
