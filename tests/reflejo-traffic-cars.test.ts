import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {commutersCars} from '../src/components/reflejo/traffic/cars'

for(const mobile of [true,false])test('commuters share castings, steer and adapt to distance on '+(mobile?'mobile':'desktop'),()=>{
 const {cars,motion,dispose}=commutersCars(mobile)
 assert.equal(new Set(cars).size,8)
 const shell=cars[0].getObjectByName('Carrocería') as T.Mesh
 const near=shell.geometry
 const wheels=cars[0].getObjectByName('Ruedas') as T.InstancedMesh
 const cockpit=cars[0].getObjectByName('Conductor y asientos')!
 assert.equal((cars[4].getObjectByName('Carrocería') as T.Mesh).geometry,near)
 assert.equal(wheels.count,4)
 assert.ok(cockpit.visible)
 motion(0,0,1,true,87,1)
 assert.ok(!cockpit.visible)
 assert.ok(shell.geometry.index!.count<near.index!.count*.5)
 const m=new T.Matrix4()
 wheels.getMatrixAt(3,m)
 assert.ok(m.elements[8]<0)
 assert.ok(Math.abs(m.elements[13]-.338)<.001)
 motion(0,.1,0,false,3,0)
 assert.equal(shell.geometry,near)
 assert.ok(cockpit.visible)
 dispose()
 assert.ok(cars.every(c=>!c.children.length))
})
