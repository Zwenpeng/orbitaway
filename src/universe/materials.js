// A tile of interpolated 3D noise avoids polar seams on globes and makes
// clouds, continents and city lights independent of the camera position.
import * as T from 'three'
import { random } from '../voyage/world.js'

export function cloudTexture() {
  const r = random(13469)
  const field = new T.Data3DTexture(
    Uint8Array.from({ length: 64 ** 3 }, () => r() * 256),
    64,
    64,
    64,
  )
  field.format = T.RedFormat
  field.type = T.UnsignedByteType
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping
  field.minFilter = field.magFilter = T.LinearFilter
  field.needsUpdate = true
  return field
}
const vertexShader = `
varying vec3 P;
varying vec3 N;
varying vec3 V;
void main(){
  P=position;
  N=normalize(normalMatrix*normal);
  vec4 eye=modelViewMatrix*vec4(position,1.);
  V=-eye.xyz;
  gl_Position=projectionMatrix*eye;
}`
const air = `
uniform vec3 ink[8];
uniform float kind;
uniform float shift;
uniform float swell;
uniform float time;
uniform float lamps;
uniform float longitude;
uniform float aurora;
uniform float rings;
uniform vec3 sun;
varying vec3 P;
varying vec3 N;
varying vec3 V;
precision highp sampler3D;
uniform sampler3D field;
float n(vec3 x){ return texture(field,x*.015625).r; }
float cloud(vec3 p) {
  return n(p)*.51+n(p*2.07+32.)*.255+n(p*4.23)*.131+n(p*8.63+11.)*.069+n(p*17.14)*.035;
}
float fleck(vec2 st) {return fract(52.982*fract(dot(st,vec2(.06711056,.00583715))));}
`
const surface =
  air +
  `
void main(){
  vec3 p=normalize(P),v=normalize(V),normal=normalize(N);
  vec3 base=p;
  p.xz=mat2(cos(longitude),sin(longitude),-sin(longitude),cos(longitude))*p.xz;
  vec3 seed=vec3(shift,shift*.4,11.);
  vec3 q=p*(swell+1.32)+seed;
  float hill=cloud(q);
  float curl=cloud(q*1.77+hill*2.64+seed*.15)-.5;
  float lace=cloud(q*4.75+curl*4.16);
  q+=.43*(lace-.5)+1.37*curl;
  float water=kind==2.?.552:(kind==0.?.43:.5);
  float h=cloud(q)*.71+hill*.29;
  float detail=cloud(q*13.5+hill*1.7);
  h+=.125*(detail-.5);
  float y=abs(p.y);
  float band=y*.115+curl*.064;
  vec3 wind=p+vec3(curl*.04+time*.00085,0.,0.);
  float stratus=cloud(wind*vec3(4.,14.,5.)+seed+curl*3.42);
  float cirrus=cloud(wind*vec3(8.,21.,8.)+seed+curl*6.65+lace*.85);
  float mist=clamp((stratus*.48+cirrus*.52-.485)*3.2,0.,1.);
  vec3 ocean=mix(ink[1],ink[2],smoothstep(.22,water,h));
  vec3 stone=mix(ink[3],ink[4],smoothstep(water,water+.175,h+curl*.072));
  float coast=smoothstep(water-.006,water+.004,h);
  vec3 land=mix(ocean,stone,coast);
  float frost=smoothstep(.65,.92,y+curl*.28+(h-.49)*.96);
  if(kind==0.)frost=max(frost,smoothstep(.53,.637,h+band-.015));
  if(kind==3.){
    float lava=smoothstep(.78,.98,detail+curl*.6);
    land=mix(land,ink[5],lava);
    mist*=.47;
    frost*=.19;
  }
  if(kind==1.){
    float jovian=sin(p.y*41.+curl*6.+lace*1.4);
    land=mix(ink[1],ink[4],smoothstep(-.97,1.12,jovian*.47+curl*.52+stratus*.84-.1));
    land=mix(land,ink[3],smoothstep(.52,.8,cirrus));
    mist=clamp(mist*1.33+.05,0.,1.);
    coast=1.;
    frost*=.35;
  }
  land=mix(land,ink[5],frost*.88);
  vec3 rock=mix(land,ink[5],mist*.84);
  float elevation=coast*.3+h*3.+lace*.24+detail*.58+mist*.21;
  // Screen-space relief with a bounded slope for distant or grazing terrain.
  vec2 slope=clamp(vec2(dFdx(elevation),dFdy(elevation)),vec2(-.14),vec2(.14));
  vec3 bump=normalize(normal-vec3(slope,0.)*(.24+coast*.45)*(1.-.7*mist));
  vec3 l=normalize(vec3(-.81,.5,.34));
  float diffuse=dot(bump,l);
  float day=dot(normal,l);
  float daylight=smoothstep(-.24,.35,day);
  float edge=clamp(1.-dot(normal,v),0.,1.);
  vec3 halfWay=normalize(v+l);
  float sparkle=pow(max(dot(bump,halfWay),0.),49.)*(1.-coast)*(1.-mist);
  vec3 twilight=vec3(1.,.67,.44)*pow(max(0.,1.-abs(day+.04)),8.)*.16;
  float city=step(.53,detail)*step(.57,lace)*smoothstep(water-.01,water+.06,h);
  float dust=pow(n(p*177.),6.)+pow(n(p*490.),7.)*.67;
  float lights=city*dust*(.85+lamps*4.)*(1.-daylight);
  vec3 night=ink[0]*.65+rock*.112+vec3(1.,.65,.31)*lights;
  vec3 lit=rock*(.227+pow(max(0.,diffuse),.66)*.78)+sparkle*ink[5]*.74;
  if(rings>0.){
    float distanceToRing=-p.y/(sun.y+.0001);
    float radius=length(base+sun*distanceToRing);
    float shadow=smoothstep(1.23,1.35,radius)*(1.-smoothstep(1.8,1.92,radius));
    if(distanceToRing>0.)lit*=1.-shadow*.33;
  }
  vec3 color=mix(night,lit,daylight)+twilight*rock;
  float horizon=pow(edge,2.72)*(.15+daylight*.65);
  color+=ink[6]*horizon*.5;
  color+=vec3(.43,.66,1.)*pow(edge,9.)*(.45+.55*daylight);
  float poles=abs(p.y+.047*curl+.035*lace);
  color+=aurora*vec3(.1,1.,.74)*smoothstep(.64,.86,poles)*(1.-smoothstep(.86,.97,poles))*(.39+.36*sin(78.*p.x+time*.4))*(1.-.6*daylight);
  color+=vec3(1.,.91,.71)*pow(edge,5.)*smoothstep(0.,.45,day)*.59;
  color=clamp(color,0.,.87)+.14*(1.-exp(-max(color-.87,0.)*4.));
  color+=(fleck(gl_FragCoord.xy)-.5)*.026;
  gl_FragColor=vec4(color,1.);
}`
const icyRing =
  air +
  `
void main(){
  float d=length(P.xy);
  vec3 pos=vec3(P.x,0.,-P.y);
  float proj=dot(pos,sun);
  float eclipse=1.-smoothstep(.96,1.04,length(pos-sun*proj));
  float light=proj>0.?1.:1.-.83*eclipse;
  float grain=n(vec3(d*179.,shift,4.));
  float ridge=n(vec3(d*33.,shift,8.));
  float haze=smoothstep(1.2,1.39,d)*(1.-smoothstep(1.63,1.91,d));
  float gap=smoothstep(.006,.016,abs(d-1.68));
  float band=.41+.28*grain+.37*ridge;
  float line=1.-smoothstep(.002,.009,fwidth(d));
  float threads=mix(.29,pow(.5+.5*sin(d*269.),4.),line);
  float alpha=haze*gap*(band*.78+.22*threads);
  if(d<1.28)alpha+=max(0.,1.-abs(1.244-d)*260.)*.33;
  if(rings>1.)alpha+=smoothstep(1.907,1.934,d)*(1.-smoothstep(1.946,1.989,d))*(grain+.15);
  vec3 c=mix(ink[7],ink[5],ridge*.6+threads*.25)*light+ink[6]*.09;
  gl_FragColor=vec4(c,clamp(alpha,0.,.92));
}`

const auraShader = `
varying vec2 coord;
uniform vec3 haze;
uniform float power;
void main(){
 vec2 p=coord*2.-1.;
 float d=length(p);
 float mu=dot(normalize(p),normalize(vec2(-.81,.5)));
 float side=pow(clamp(mu,0.,1.),6.);
 float spread=max(0.,d-.5);
 float halo=exp(-spread*13.)*.18+exp(-spread*73.)*.42+exp(-spread*205.)*.57;
 vec3 color=(haze*halo+vec3(.62,.79,1.)*exp(-spread*90.)*.39)*(.28+side*.88);
 color+=haze*side*exp(-spread*5.)*.18;
 color*=smoothstep(.486,.502,d)*(1.-smoothstep(.84,1.,d))*power;
 float alpha=max(color.r,max(color.g,color.b));
 if(alpha<.002)discard;
 gl_FragColor=vec4(color/alpha,min(1.,alpha));
}`
export function glow(ink) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { haze: { value: ink }, power: { value: 1 } },
    vertexShader: `varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: auraShader,
  })
}
export const vector = (c) => new T.Vector3(...c.map((x) => x / 255))
export function moonMaterial(field) {
  const fragmentShader = `
    precision highp sampler3D;
    uniform sampler3D field;
    uniform float shift;
    varying vec3 P,N,V;
    float grain(vec3 p){return texture(field,p*.015625).r;}
    float crater(vec3 p){
      vec3 center=floor(p)+.5;
      float radius=.19+.22*grain(center+11.);
      float d=distance(center,p);
      float edge=1.-smoothstep(.01,.081,abs(d-radius));
      return edge*.32-.4*(1.-smoothstep(radius*.45,radius,d));
    }
    void main(){
      vec3 q=normalize(P)+shift;
      float dust=grain(q*9.)*.4+grain(q*25.)*.35+grain(q*56.)*.25;
      float rock=grain(q*4.)*.5+dust*.5;
      float ridge=crater(q*4.)+crater(q*9.)*.45;
      float h=rock+ridge*.45;
      vec2 slope=clamp(vec2(dFdx(h),dFdy(h)),vec2(-.16),vec2(.16));
      vec3 n=normalize(N-vec3(slope*.43,0.));
      float l=dot(n,normalize(vec3(-.81,.5,.34)));
      vec3 regolith=mix(vec3(.24,.28,.4),vec3(1.,.86,.67),smoothstep(.13,.8,h));
      float light=smoothstep(-.13,.49,l);
      float rim=pow(max(0.,1.-dot(normalize(N),normalize(V))),3.);
      vec3 col=mix(vec3(.055,.072,.145)+regolith*.11,regolith*(.24+.98*max(l,0.)),light);
      gl_FragColor=vec4(col+rim*vec3(.29,.35,.5)*(.3+light),1.);
    }
  `
  return new T.ShaderMaterial({
    uniforms: { field: { value: field }, shift: { value: 0 } },
    vertexShader,
    fragmentShader,
  })
}
function profile(info) {
  return {
    ink: info.colors.map(vector),
    kind: info.kind,
    shift: info.shift,
    swell: info.scale,
    longitude: info.longitude * Math.PI * 2,
    lamps: Number(info.effects.some((x) => x === 'beacon' || x === 'festival')),
    aurora: Number(info.effects.includes('aurora')),
    rings: info.rings,
  }
}
export function makeMaterials(field, info) {
  const u = { field, ...profile(info), time: 0, sun: new T.Vector3(-0.81, 0.5, 0.34).normalize() }
  const uniforms = Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }]))
  const aura = glow(u.ink[6])
  return {
    surface: new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader: surface }),
    ring: new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: icyRing,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
    }),
    aura,
    uniforms,
    apply(next) {
      for (const [k, v] of Object.entries(profile(next))) uniforms[k].value = v
      aura.uniforms.haze.value = uniforms.ink.value[6]
    },
  }
}
