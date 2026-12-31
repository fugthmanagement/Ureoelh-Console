// Stylized fictional character animation choices, never an assessment of real people.
export function pointedReaction({caution=.5,patience=.5,armed=false,angry=false,officer=false}={}){
 if(officer||angry)return 'challenge';
 if(armed&&caution<.3&&patience<.5)return 'challenge';
 if(caution>.78)return 'cower';
 return 'hands-up';
}
export function aimReactionActive({playing,aiming,weapon,visible,blocked,vehicle,down,modal}={}){
 return !!(playing&&aiming&&weapon&&visible&&!blocked&&!vehicle&&!down&&!modal);
}
