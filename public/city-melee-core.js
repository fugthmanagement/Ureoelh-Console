// Shared fictional arcade action selection. No real-world injury model.
import {FIREARM_IDS} from './city-weapon-catalog.js?v=325';
const GUNS=new Set(FIREARM_IDS);
export function actionFor({weapon='Fists',aim=false,passenger=false,range=false,grounded=false,close=false,unarmedStyle='Punch'}={}){
 if(range||passenger&&GUNS.has(weapon))return 'Shoot';
 if(GUNS.has(weapon)){if(aim)return 'Shoot';return grounded?'Stomp':close?'Melee':'Shoot'}
 if(grounded)return 'Stomp';
 if(weapon==='Knife')return 'Stab';
 if(weapon==='Bat')return 'Swing';
 return weapon==='Fists'&&['Slap','Backhand'].includes(unarmedStyle)?unarmedStyle:'Punch';
}
export const gameMelee=Object.freeze({Punch:{damage:20,pose:'melee-punch'},Slap:{damage:6,pose:'slap',nonlethal:true},Backhand:{damage:7,pose:'backhand',nonlethal:true},Swing:{damage:40,pose:'melee-prop'},Stab:{damage:28,pose:'knife-swing'},Melee:{damage:16,pose:'melee-prop'},Stomp:{damage:10,pose:'stomp'}});
export const canGroundContact=({down=false,dead=false,settled=false,carried=false,vehicle=false}={})=>!carried&&!vehicle&&(dead?!!settled:!!down);
