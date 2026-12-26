import * as T from 'three'
import { random } from '../voyage/world.js'
import { vector } from './materials.js'

// Far field. One draw for the entire star cloud, one for all remote planets.
// This avoids retaining a texture or material per ticket.
export function stars() {
  const g = new T.BufferGeometry(),
    r = random(202662),
    v = [],
    lum = []
  for (let i = 0; i < 3400; i++) {
    const a = r() * Math.PI * 2,
      h = (r() - 0.5) * 1.4,
      z = 145 + r() * 125
    v.push(z * Math.cos(a), z * h, z * Math.sin(a))
    lum.push(r() ** 4, r() * 5, r())
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('lum', new T.Float32BufferAttribute(lum, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, ratio: { value: 1 }, rush: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 lum; varying vec3 star;varying vec2 direction;uniform float time,ratio,rush;
     void main(){star=lum;star.x*=.8+.2*sin(time*.73+lum.y*4.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      direction=normalize(gl_Position.xy*vec2(1.,-1.)+vec2(.0001));
      gl_PointSize=ratio*(2.+lum.x*8.+rush*rush*lum.x*32.);}`,
    fragmentShader: `varying vec3 star;varying vec2 direction;uniform float rush;
      void main(){vec2 p=gl_PointCoord*2.-1.;
      float s=rush*rush;
      float d=length(vec2(dot(p,direction)*(1.-s*.56),dot(p,vec2(-direction.y,direction.x))*(1.+s*3.82)));
      float l=(.1+star.x)*(1.-smoothstep(.72,1.,length(p)))*(.15*exp(-d*2.)+exp(-d*d*27.));
      gl_FragColor=vec4(mix(vec3(.55,.8,1.),vec3(1.,.78,.54),star.z),l);}`,
  })
  const field = new T.Points(g, mat)
  field.frustumCulled = false
  return field
}
export function system(positions, bodies, tracks) {
  const root = new T.Group()
  const lines = [],
    count = 192
  for (const radius of tracks)
    if (radius > 0) {
      for (let j = 0; j < count; j++) {
        for (const n of [j, j + 1]) {
          const t = (n / count) * Math.PI * 2
          lines.push(Math.cos(t) * radius, 0.45 * Math.sin(3 * t), Math.sin(t) * radius)
        }
      }
    }
  const orbits = new T.BufferGeometry()
  orbits.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  const path = new T.LineSegments(
    orbits,
    new T.LineBasicMaterial({
      color: 0xb4dfff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  )
  root.add(path)
  const geometry = new T.InstancedBufferGeometry(),
    base = new T.PlaneGeometry(1, 1)
  geometry.index = base.index
  geometry.attributes = base.attributes
  geometry.instanceCount = bodies.length
  function attribute(key, len, fn) {
    geometry.setAttribute(
      key,
      new T.InstancedBufferAttribute(Float32Array.from(bodies.flatMap(fn)), len),
    )
  }
  attribute('point', 3, (_, i) => positions[i].toArray())
  attribute('tint', 3, (x) => vector(x.colors[3]).toArray())
  attribute('extras', 4, (x, i) => [i, x.tilt, x.rings, x.shift])
  const material = new T.ShaderMaterial({
    uniforms: { hide: { value: 0 }, scale: { value: 1 }, opacity: { value: 1 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec3 point,tint; attribute vec4 extras;
      uniform float hide,scale;varying vec2 p;varying vec3 ink;varying vec4 param;
      void main(){
        ink=tint;param=extras;p=position.xy*4.;
        vec4 eye=modelViewMatrix*vec4(point,1.);
        eye.xy+=position.xy*4.*scale;
        gl_Position=projectionMatrix*eye;
        if(abs(hide-extras.x)<.5)gl_Position=vec4(4.,4.,4.,1.);
      }`,
    fragmentShader: `uniform float opacity;varying vec2 p; varying vec3 ink; varying vec4 param;
      void main(){
        float d=length(p);
        vec2 q=mat2(cos(param.y),sin(param.y),-sin(param.y),cos(param.y))*p;
        float ring=length(q*vec2(1.,3.7));
        float a=smoothstep(1.21,1.31,ring)*(1.-smoothstep(1.56,1.8,ring));
        if(param.z>.5&&a>.02&&(d>=1.||q.y<0.)){
          gl_FragColor=vec4(mix(ink,vec3(1.,.9,.67),.72),a*.82*opacity);return;
        }
        if(d>1.){gl_FragColor=vec4(ink*.88,exp(-(d-1.)*5.3)*.62*opacity);return;}
        vec3 n=vec3(p,sqrt(1.-d*d));
        float l=dot(n,normalize(vec3(-.8,.61,.32)));
        float v=smoothstep(-.15,.92,l);
        float h=sin(25.*q.y+sin(q.x*8.+param.w)*.68);
        vec3 stripes=mix(ink,vec3(1.,.85,.7),.27+.21*h);
        gl_FragColor=vec4(mix(ink*.17+vec3(.01,.035,.084),stripes,v)+ink*pow(d,9.)*.35,opacity);
      }`,
  })
  const group = new T.Mesh(geometry, material)
  group.frustumCulled = false
  root.add(group)
  return { root, material, path }
}
