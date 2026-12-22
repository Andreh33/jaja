// Rotation about the long axis. Keep the lowest corner of the current
// cross-section on the road, plus a short ballistic hop at take-off.
export function rollover(width:number,height:number){
  let direction=1,duration=0,age=0,air=0;
  const state={
    angle:0,lift:0,active:false,
    strike(lateral:number){
      if(state.active||!Number.isFinite(lateral))return;
      // A low, wide car resists tripping more than a tall crossover.
      const threshold=9.9*Math.sqrt(width*1.5/(height*1.85));
      if(Math.abs(lateral)<threshold)return;
      direction=-Math.sign(lateral);
      const energy=Math.min(1,(Math.abs(lateral)-threshold)/9);
      duration=1.48-.34*energy;
      air=1.5+energy*1.24;
      age=0;state.active=true;
    },
    reset(){state.active=false;age=state.lift=state.angle=0},
    step(dt:number){
      if(!state.active||dt<=0)return;
      age+=dt;
      if(age>=duration){state.reset();return}
      const t=age/duration;
      const theta=direction*Math.PI*2*(t+.058*Math.sin(t*Math.PI));
      state.angle=theta;
      const support=.5*width*Math.abs(Math.sin(theta))+height*Math.max(0,-Math.cos(theta));
      const hop=Math.max(0,age*(air-4.905*age));
      state.lift=support+hop;
    },
  };
  return state;
}
