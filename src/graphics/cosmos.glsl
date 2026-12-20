uniform highp sampler3D cloud;
uniform float ratio;
uniform float sweep;
uniform vec2 focus;

float sat(float v){return clamp(v,0.,1.);}
float ramp(float a,float b){return smoothstep(a,b,stage);}
float gaussian(float d){return exp(-d*d);}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float n3(vec3 p){return texture(cloud,p/64.).r;}
float fbm(vec3 p){
 float s=0.,a=.49;
 for(int i=0;i<7;i++){
  s+=a*n3(p);p=p.yzx*2.087+7.13;a*=.53;
 }
 return s;
}
// A comoving patch of hot plasma. Colour and contrast encode cooling and density.
vec3 plasma(vec2 d){
 float cool=ramp(.05,1.95);
 vec2 p=rot(.64)*d*exp(-stage*.79)/(.5+.5*ratio);
 vec3 a=vec3(p*vec2(2.4,3.8),6.73+time*.014);
 float w=fbm(a),l=fbm(a.yzx+vec3(3.,w*1.6,time*.009));
 vec3 eddies=a+vec3(l,w,l-w)*2.1;
 float f=fbm(eddies*2.75);
 float y=p.y+.33*(w-.50)+.13*(l-.50)+.06*(f-.5)+.055*sin(p.x*7.+w*8.);
 float lane=exp(-abs(y)*8.5);
 float glow=exp(-length(p*vec2(1.75,3.45))*2.4);
 float detail=fbm(eddies*8.+f*2.);
 float t=1.5*(w-.5)+2.25*(f-.49)+1.2*(detail-.49);
 float gas=exp(t*3.4)*(.025+.65*lane+1.35*glow);
 gas*=.84+.55*n3(eddies*1024.);
 vec3 col=vec3(.012,.009,.019)+vec3(.16,.064,.03)*glow;
 col+=vec3(.17,.18,.29)*(.13+.47*cool)*exp((l-.51)*6.)*(1.-lane);
 col+=1.-exp(-vec3(1.,.345,.085)*gas*vec3(1.,.95,.84));
 col+=vec3(1.,.61,.3)*(glow*glow*1.9+lane*lane*.47);
 col+=vec3(1.,.87,.64)*pow(lane,10.)*(.22+glow*2.)*exp(t*2.);
 return mix(col,vec3(.16,.032,.009)*gas,cool*.94)*(1.-ramp(1.15,2.4));
}
// Analytic luminous disc in the plane of the 3D spiral population.
vec3 spiral(vec2 d){
 vec2 p=rot(.47)*d;
 p.y/=.51;
 float r=length(p);
 float a=atan(p.y,p.x)+time*.015;
 float angle=2.*a-9.*log(r+.18);
 vec3 q=vec3(p*8.,4.);
 float f=fbm(q);
 float arm=pow(.5+.5*cos(angle+f*3.),3.);
 float ridges=fbm(q*3.5+f*3.);
 float band=arm*exp((ridges-.5)*5.5);
 float falloff=exp(-r*3.7);
 vec3 light=mix(vec3(1.,.59,.31),vec3(.19,.39,1.),smoothstep(.015,.39,r));
 vec3 glow=light*falloff*(.42+.2*f+band*2.4);
 glow*=smoothstep(.22,.54,f*.52+ridges*.48);
 glow+=vec3(1.,.79,.57)*exp(-r*16.)*2.7;
 glow+=vec3(.85,.28,.08)*exp(-length(d)*8.)*.55;
 glow+=vec3(.83,.22,.35)*pow(sat(band)*ridges,4.);
 return glow;
}
vec3 beacon(vec2 d,float power){
 float r=length(d);
 return vec3(.72,.86,1.)*power*(.2*exp(-r*9.)+2.*exp(-r*135.)+3.*exp(-r*650.)
  +.65*exp(-abs(d.y)*1100.-abs(d.x)*12.)+.32*exp(-abs(d.x)*1000.-abs(d.y)*22.));
}
vec3 sun(vec2 p,float r,float age){
 vec2 q=p/r;
 float d=length(q);
 vec3 normal=vec3(q,sqrt(max(0.,1.-d*d)));
 normal.xz=rot(.034*time+stage*.7)*normal.xz;
 float gran=fbm(normal*11.+time*.044);
 float cells=fbm(normal*58.+gran*4.+time*.12);
 vec3 hot=mix(vec3(.29,.61,1.),vec3(1.,.165,.018),age);
 vec3 white=mix(vec3(.97,1.,1.),vec3(1.,.6,.15),age);
 float intensity=(.47+gran*.64+cells*.52)*(.63+.45*sqrt(max(0.,1.-d*d)));
 vec3 surface=mix(hot,white,smoothstep(.31,.77,gran*.4+cells*.6))*intensity*1.45;
 float edge=abs(d-1.);
 vec3 wind=vec3(q/(d+.001),time*.035)*vec3(7.,7.,1.);
 float gas=fbm(wind+vec3(0.,0.,edge*3.4));
 float flame=exp(-edge*max(2.,40.-gas*45.))*smoothstep(.39,.75,gas);
 vec3 halo=hot*(.8*exp(-edge*8.)+.31*exp(-edge*1.82)+flame*1.25);
 halo+=white*exp(-edge*50.)*1.1;
 return mix(surface,halo,smoothstep(.99,1.,d)) + hot*.15*exp(-d*.95);
}
// Ray / sphere and ray / ring-plane intersections in planet radii.
vec3 planet(vec3 bg,vec2 p,vec3 lamp,float moon){
 vec2 uv=rot(-.34)*p;
 vec3 L=normalize(vec3(rot(-.34)*lamp.xy,lamp.z));
 float d=length(uv);
 vec3 N=vec3(uv,sqrt(max(0.,1.-d*d)));
 vec3 normal=normalize(vec3(0.,1.,.23));
 vec3 P=vec3(uv,-uv.y/.23);
 float R=length(P);
 float density=smoothstep(1.22,1.25,R)*(1.-smoothstep(2.21,2.26,R))*(1.-moon);
 density*=.38+.51*noise(vec2(R*156.,1.))+.18*sin(R*70.);
 density*=.12+.88*smoothstep(.008,.025,abs(R-1.865));
 vec3 tone=vec3(.86,.71,.50);
 if(d<1.){
  float lat=dot(normal,N);
  vec3 u=N;u.xz=rot(time*.025+stage)*u.xz;
  float turbulence=fbm(u*6.);
  float bands=noise(vec2(51.*lat+turbulence*2.,1.))+sin(lat*32.)*.21;
  vec3 rgb=mix(vec3(.32,.23,.22),vec3(.94,.78,.56),bands);
  rgb=mix(rgb,vec3(.85,.86,.75),smoothstep(.65,.97,abs(lat)));
  rgb=mix(rgb,vec3(.24,.28,.34)*(.25+1.55*turbulence),moon);
  float lighting=max(0.,dot(N,L));
  float k=-dot(normal,N)/dot(normal,L);
  float rr=length(N+k*L);
  if(k>0.&&rr>1.22&&rr<2.25&&moon<.5)lighting*=.46;
  bg=rgb*(.024+1.32*pow(lighting,.71))+vec3(.005,.007,.016);
  bg+=vec3(.60,.78,1.)*pow(d,28.)*sat(dot(N,L)+.27);
  if(P.z<N.z)density=0.;
 }else bg+=vec3(.31,.48,.76)*exp((1.-d)*58.)*max(dot(N,L),0.);
 float shadow=dot(P,L)<0.&&length(cross(P,L))<1.?.12:1.;
 return mix(bg,tone*shadow,density);
}
// Faint galaxies at several depths, with varying inclination and bulge size.
vec3 deepField(vec2 p,float seed){
 vec2 cell=floor(p);
 float h=hash(cell+seed);
 vec2 center=.22+.56*vec2(hash(cell+7.+seed),hash(cell+seed+27.));
 vec2 v=rot(h*23.)*(fract(p)-center);
 v.y*=1.24+2.93*hash(cell-13.);
 float r=length(v)*mix(18.,68.,h);
 float bulge=exp(-r*3.2);
 float swirl=.54+.46*sin(2.*atan(v.y,v.x)+3.6*r);
 return (vec3(.99,.75,.49)*bulge+mix(vec3(.44,.55,.95),vec3(.81,.37,.14),h)*(.25+.75*swirl)*exp(-r*1.1))*smoothstep(.2,.8,hash(cell+54.));
}
vec3 cosmos(vec2 d){
 vec3 col=vec3(.009,.013,.028);
 if(stage<2.4)col+=plasma(d);
 if(stage>1.){
  vec2 s=d/(1.+stage*.041)+vec2(.12*stage,.4);
  float f=fbm(vec3(s*3.,4.));
  float lane=fbm(vec3(s*5.,3.)+f*2.);
  vec3 haze=mix(vec3(.07,.14,.4),vec3(.32,.115,.084),f);
  col+=(haze*pow(lane,4.)*2.6+vec3(.9,.89,1.)*(stars(s,15.)*.7+stars(s,37.)*.3))*ramp(1.71,2.61);
 }
 if(stage>2.08&&stage<4.96){
  float t=stage-2.08;
  vec3 field=deepField(d*8.*exp(-t*.31)+.17,42.)+.64*deepField(d*16.*exp(-t*.14)-.21,6.);
  col+=field*ramp(2.08,2.74)*(1.-ramp(3.4,4.96));
 }
 if(stage>2.22&&stage<6.)col+=spiral(d/sweep)*ramp(2.22,3.5)*(1.-ramp(4.4,6.));
 if(stage>4.4&&stage<9.){
  float x=stage-7.45;
  vec2 light=vec2(.16,.115)+vec2(.021*x,-.04*x);
  col+=beacon(d-light,ramp(4.4,6.)*(1.-ramp(7.7,9.)));
  vec2 off=vec2(-.32*x+.015,-.13*x-.01)*(.4+.6*ratio);
  float r=(.007+.225*gaussian(x*1.44))*(.26+.74*ratio);
  vec3 L=vec3(light-off,-.073);
  vec3 globe=planet(col,(d-off)/r,L,0.);
  vec2 satellite=off+r*vec2(.98*cos(x*2.),-1.16+.42*sin(x*2.));
  globe=planet(globe,(d-satellite)/(.19*r),vec3(light-satellite,-.06),1.);
  col=mix(col,globe,ramp(5.3,6.5)*(1.-ramp(8.,8.93)));
 }
 if(stage>7.72&&stage<12.){
  float age=ramp(9.1,10.48),collapse=ramp(10.68,11.67);
  vec2 origin=vec2(.16,.09)*(1.-ramp(7.72,9.32));
  float r=(mix(.0007,.126,ramp(7.72,9.28))+.23*age)*(.36+.64*ratio);
  r*=max(.002,pow(1.-collapse,.68));
  vec3 light=sun(d-origin,r,age);
  col*=smoothstep(.975,1.,length(d-origin)/r);
  col+=light*ramp(7.72,8.48)*vec3(1.,1.-collapse*.69,1.-collapse*.9)*(1.-ramp(11.25,11.71));
 }
 return col;
}
void main(){
 vec2 d=(vUv-focus)*resolution/resolution.y;
 vec3 c=vec3(0.);
 float hole=ramp(11.25,11.92);
 if(hole<1.)c=cosmos(d);
 if(hole>0.){
  vec2 p=rot(.12)*d*scale;
  vec3 bh=trace(p);
  float ca=inversesqrt(1.+dot(p,p)),b=length(p)*ca/(invRadius*(1.-sqrt(2.*invRadius)*ca));
  if(abs(b-bc)<.38){
   vec2 eps=vec2(.34,.17)*scale/resolution.y;
   bh=(bh+trace(p+eps)+trace(p-eps)+trace(p+vec2(-eps.y,eps.x))+trace(p+vec2(eps.y,-eps.x)))*.2;
  }
  c=mix(c,bh,hole);
 }
 c*=1.-.33*dot(vUv-.5,vUv-.5);
 c+=(hash(gl_FragCoord.xy)-.5)*.021;
 gl_FragColor=vec4(c,1.);
}
