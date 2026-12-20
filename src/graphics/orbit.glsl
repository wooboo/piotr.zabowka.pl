uniform vec2 resolution;
uniform vec2 center;
uniform float time;
uniform float scale;
uniform float stage;
uniform float invRadius;
uniform float disc;
varying vec2 vUv;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float dust(vec2 p){
 float v=0.,a=.55;
 for(int i=0;i<5;i++){
  v+=a*noise(p);p=mat2(1.63,1.27,-1.27,1.63)*p+13.;a*=.5;
 }
 return v;
}
float fall(float x){return 1./(1.+x*x);}
float stars(vec2 p,float count){
 vec2 grid=p*count, id=floor(grid);
 float h=hash(id);vec2 uv=fract(grid)-.16-.68*vec2(hash(id+39.),hash(id-18.));
 float d=length(uv);
 float s=fall(d*(18.+h*10.));
 return step(.8,h)*s*(.55+pow(h,24.)*2.)*(.84+.16*sin(h*3000.+time));
}
uniform sampler2D paths;
uniform float tilt;
const float PI=3.14159265359,bc=5.19615242271;
// Explicit bilinear lookup also works without OES_texture_float_linear.
float lookup(float x,float y){
 ivec2 at=ivec2(floor(vec2(x,y)));
 vec2 f=fract(vec2(x,y));
 int y1=min(at.y+1,1025);
 return mix(mix(texelFetch(paths,at,0).r,texelFetch(paths,at+ivec2(1,0),0).r,f.x),
 mix(texelFetch(paths,ivec2(at.x,y1),0).r,texelFetch(paths,ivec2(at.x+1,y1),0).r,f.x),f.y);
}
vec3 sky(vec2 q){
 float gas=dust(q*vec2(2.,3.));
 float clouds=dust(q*vec2(3.2,6.)+1.6*gas);
 return vec3(.009,.013,.024)+mix(vec3(.17,.13,.12),vec3(.12,.17,.27),smoothstep(-2.,1.,q.x))*pow(clouds,3.)*1.12+
 vec3(.94,.89,.82)*(stars(q,8.)+stars(q,20.)*.54+stars(q,47.)*.26);
}
// Incoming light as measured by a radially falling observer, released from rest at infinity.
// Invert aberration, then find the angular offset from infinity to the camera.
vec3 trace(vec2 screen){
 float u0=invRadius;
 float ca=inversesqrt(1.+dot(screen,screen)),E=1.-sqrt(2.*u0)*ca;
 vec2 p=screen*ca/(u0*E);
 float b=max(.00001,length(p)),a=tilt;
 vec2 dir=p/b;
 float bu=b*u0;
 float offset=0.;
 for(int i=0;i<8;i++){
   float z=(float(i)+.5)/8.;
   offset+=inversesqrt(1.-bu*bu*z*z*(1.-2.*u0*z));
 }
 offset*=bu*.125;
 float q=b/bc-1.;
 float x=clamp((1.+sign(q)*sqrt(abs(q)))*409.6,0.,2047.99);
 float end=lookup(x,1025.);
 // Plane of ray contains the observer and screen direction.
 // Solve the zero of the component normal to the equatorial disc.
 float first=atan(sin(a),-cos(a)*dir.y);
 vec3 sum=vec3(0.); float trans=1.;
 for(int j=0;j<5;j++){
  float phi=offset+first+float(j)*PI;
  if(phi>=abs(end))break;
  float u=lookup(x,phi*(1024./(5.*PI)));
  if(u<1./31.||u>1./6.)continue;
  float r=1./u;
  vec2 hit=vec2(dir.x*sin(phi-offset),cos(a)*cos(phi-offset)-sin(a)*dir.y*sin(phi-offset));
  float omega=u*sqrt(u);
  float g=sqrt(1.-3.*u)/((1.-omega*p.x*cos(a))*E);
  // Differential rotation, vanishing stress at the inner edge. Procedural emissivity.
  float phase=atan(hit.y,hit.x)-time*omega*3.5;
  vec2 e=vec2(cos(phase),sin(phase));
  float l=log(r);
  float gas=dust(e*3.1+vec2(l*14.,l*5.));
  float stripes=noise(vec2(93.*l+2.7*gas,e.y*4.+e.x*2.));
  float knots=noise(e*15.+l*45.);
  float matter=.05+1.1*pow(gas,3.)+.67*stripes*stripes+.37*knots*knots;
  float flux=pow(6.*u,3.)*(1.-sqrt(6.*u))/.05665;
  float I=flux*g*g*g*g*matter;
  // False colour and photographic compression applied after the frequency shift.
  vec3 tone=mix(vec3(1.,.153,.038),vec3(1.,.50,.245),smoothstep(.63,.99,g));
  tone=mix(tone,vec3(.79,.87,1.),smoothstep(.99,1.52,g));
  vec3 rgb=1.-exp(-tone*I*4.85);
  float opacity=disc*(1.-smoothstep(18.,31.,r));
  sum+=trans*opacity*pow(rgb,vec3(.77));
  trans*=1.-opacity;
  if(trans<.001)return sum;
 }
 if(end<=0.||b<bc)return sum+trans*vec3(.001,.002,.006);
 vec3 d=vec3(dir*sin(end-offset),cos(end-offset));
 // Project the deflected outgoing direction on a procedural celestial sphere.
 return sum+trans*sky(6.*d.xy+vec2(2.7,1.6)*d.z);
}
