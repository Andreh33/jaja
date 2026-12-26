// Support follows the lowest corner of the current cross-section. Short
// impulses can strand a car on a door or the roof, with time to get out.
export function rollover(width:number,height:number){
  let direction=1,duration=0,age=0,air=0,turn=0,recovery=0,origin=0;
  function support(theta:number){
    return .5*width*Math.abs(Math.sin(theta))+height*Math.max(0,-Math.cos(theta));
  }
  const state={
    angle:0,lift:0,active:false,stranded:false,
    strike(lateral:number){
      if(state.active||!Number.isFinite(lateral))return;
      const threshold=9.9*Math.sqrt(width*1.5/(height*1.85));
      if(Math.abs(lateral)<threshold)return;
      direction=-Math.sign(lateral);
      const energy=Math.min(1,(Math.abs(lateral)-threshold)/9);
      const ratio=Math.abs(lateral)/threshold;
      turn=direction*Math.PI*(ratio<1.135?.5:ratio<1.32?1:2);
      duration=(1.48-.34*energy)*Math.sqrt(Math.abs(turn)/(Math.PI*2));
      air=1.5+energy*1.24;
      age=recovery=0;state.active=true;
    },
    reset(){state.active=state.stranded=false;age=recovery=state.lift=state.angle=0},
    recover(){
      if(!state.stranded||recovery>0)return;
      origin=state.angle;recovery=.73;
    },
    step(dt:number){
      if(!state.active||dt<=0||!Number.isFinite(dt))return;
      age+=dt;
      if(recovery>0){
        recovery=Math.max(0,recovery-dt);
        if(!recovery){state.reset();return}
        const t=recovery/.73;
        state.angle=origin*t*t*(3-2*t);
        state.lift=support(state.angle)+.115*Math.sin(t*Math.PI);
        return;
      }
      if(age>=duration){
        if(Math.abs(turn)>Math.PI){state.reset();return}
        state.stranded=true;
        const t=age-duration;
        state.angle=turn+direction*.069*Math.sin(t*23)*Math.exp(-t*7);
        state.lift=support(state.angle);
        if(t>4.5)state.recover();
        return;
      }
      const t=age/duration;
      const theta=turn*(t+.058*Math.sin(t*Math.PI));
      state.angle=theta;
      state.lift=support(theta)+Math.max(0,age*(air-4.905*age));
    },
  };
  return state;
}
