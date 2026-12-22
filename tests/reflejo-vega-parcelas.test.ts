import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fieldMargins } from '../src/components/reflejo/vega/parcelas'
import { channelStart,channelEnd,streamZ } from '../src/components/reflejo/vega/cabrillas-lecho'
import { outerLanes, type Valley } from '../src/components/reflejo/vega/data'
import type { Rivers } from '../src/components/reflejo/vega/cauces'

const read = (file:string) => JSON.parse(readFileSync('public/district/reflejo/vega/'+file+'.json','utf8'))
const data:Valley=read('valle')
outerLanes(data,read('vias-v1'))
const water:Rivers=read('terreno-v1-cauces')

// Match the four triangles around each centre vertex in pass.ts.
function sample(mask:ReturnType<typeof fieldMargins>,x:number,z:number,plane=mask.edges) {
  const u=Math.floor(x/10)*10,v=Math.floor(z/10)*10
  const dx=(x-u-5)/5,dz=(z-v-5)/5
  const major=Math.abs(dx)>=Math.abs(dz)
  const X=major && dx>0 ? 10 : 0, Z=!major && dz>0 ? 10 : 0
  const t=Math.max(Math.abs(dx),Math.abs(dz)),d=major ? dz : dx
  const a=plane[mask.index(u+X,v+Z)],b=plane[mask.index(u+(major?X:10),v+(major?10:Z))]
  return plane[mask.index(u+5,v+5)]*(1-t)+a*(t-d)/2+b*(t+d)/2
}

test('Both banks of Cabrillas retain seven metres of vegetation before the first furrow',()=>{
  const mask=fieldMargins()
  mask.fill(2810,440,data,water)
  for(let x=channelStart;x<channelEnd;x+=.5) {
    for(const side of [-1,1]) {
      const z=streamZ(x)+side*(4.45+7)
      assert.ok(sample(mask,x,z)<1.5,'plough approaching bank at '+x)
    }
  }
  for(const [x,z] of [[2775,395],[2814,390],[2690,437]]) {
    assert.ok(sample(mask,x,z)>8)
    assert.ok(sample(mask,x,z,mask.plots)>8)
  }
})

test('Street, industrial and built-up plots stay clear of crops',()=>{
  const mask=fieldMargins()
  for (const [x,z] of [[3469,-675],[2722,877],[3163,225],[3074,278],[3068,426]]) {
    mask.fill(x,z,data,water)
    assert.ok(sample(mask,x,z,mask.plots)<1, 'vacant or civic plot at '+x+', '+z)
  }
  mask.fill(2800,440,data,water)
  for(const [,lanes] of Object.values(data.tiles)) for(const [x,z,u,v] of lanes) {
    const a=(x+u)*.005, b=(z+v)*.005
    if(Math.abs(a-2800)>420 || Math.abs(b-440)>420) continue
    assert.ok(sample(mask,a,b)<2.4, 'farm lane at '+a+', '+b)
  }
})

test('Fields stay fixed when the ground grid scrolls, reverses direction or teleports',()=>{
  const rolling=fieldMargins()
  for(const [x,z] of [[2800,400],[3040,400],[3280,160],[3040,160],[2800,400],[3440,-720]]) {
    assert.equal(rolling.fill(x,z,data,water),true)
    assert.equal(rolling.fill(x+40,z+40,data,water),false)
    const fresh=fieldMargins()
    fresh.fill(x,z,data,water)
    for(let i=x-460;i<=x+460;i+=10)for(let j=z-460;j<=z+460;j+=10) {
      const a=rolling.index(i,j),b=fresh.index(i,j)
      assert.ok(Math.abs(rolling.edges[a]-fresh.edges[b])<.001)
      assert.ok(Math.abs(rolling.plots[a]-fresh.plots[b])<.001)
    }
  }
})
