import {width,height} from './artwork.js'
// Positions and radii in the original painting, measured from the top left.
// Analytic material masks avoid extra full-frame map downloads.
export const lightingGLSL = `
uniform vec2 gaze;
uniform float lamp;
float pool(vec2 p,vec2 center,vec2 radius){
  vec2 q=(p-center)/radius;
  return exp(-dot(q,q));
}
// Keep distant lights fixed to the town, even when the camera moves.
float seedAt(vec2 cell){
  vec3 q=fract(cell.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec3 outsideLight(vec2 p,vec3 paint,vec3 color){
  float night=(1.-smoothstep(.02,.36,daylight))*(1.-.65*sky.z);
  float heightFade=smoothstep(86.,315.,p.y);
  // Separate sky and clouds from the trees, woodwork and rooftops.
  float clearSky=smoothstep(.015,.21,paint.b-paint.r)*smoothstep(.15,.61,paint.b);
  float cloud=smoothstep(.37,.86,min(paint.b,paint.g))*smoothstep(-.08,.03,paint.b-paint.r);
  float air=max(clearSky,cloud)*(1.-smoothstep(284.,322.,p.y));
  vec3 twilight=mix(vec3(.014,.028,.11),vec3(.32,.22,.38),heightFade);
  float dawn=sky.z*(1.-smoothstep(-.5,.5,sky.w));
  twilight=mix(twilight,mix(vec3(.09,.23,.46),vec3(.61,.73,.84),heightFade),dawn);
  vec3 midnight=mix(vec3(.004,.012,.048),vec3(.036,.081,.165),heightFade);
  vec3 skyColor=mix(midnight,twilight,sky.z)+cloud*vec3(.035,.042,.064);
  skyColor=mix(skyColor,paint,daylight);
  skyColor=mix(skyColor,vec3(.96,.66,.36),.34*sky.x*heightFade);
  vec3 afterglow=mix(vec3(.26,.13,.29),vec3(1.,.41,.10),heightFade);
  skyColor=mix(skyColor,afterglow+cloud*vec3(.35,.24,.14),sky.y);
  if(night>0.){
    vec2 cell=floor(p/17.);
    float n=seedAt(cell);
    vec2 star=mod(p,17.)-3.-11.*vec2(n,seedAt(cell.yx));
    float shine=(.67+.23*sin(seconds*1.8+64.*n))*smoothstep(.64,.95,n);
    float moon=length(p-vec2(891.,217.));
    skyColor+=night*vec3(.79,.88,1.)*(shine*exp(-dot(star,star)*1.9)*(1.-cloud)
      +.92*(1.-smoothstep(12.,13.,moon))+.21*exp(-moon*moon/1350.));
    // Slow fireflies along the ivy at the sill.
    if(p.y>425. && p.y<533.){
      float i=floor((p.x-656.)/57.);
      float phase=i*17.4;
      vec2 bug=vec2(684.+57.*i+13.*sin(.57*seconds+phase),
                    477.+28.*sin(phase+.39*seconds));
      float d=dot(p-bug,p-bug);
      color+=night*vec3(1.,.79,.21)*pow(.5+.5*sin(phase+1.4*seconds),3.)
             *(exp(-d*.68)+.1*exp(-d*.028));
    }
  }
  return mix(color,skyColor,air);
}
vec3 illuminate(vec2 uv,vec3 paint){
  vec2 p=vec2(uv.x,1.-uv.y)*vec2(${width}.,${height}.);
  float dusk=1.-daylight;
  float windowLight=band(455.,1190.,125.,p.x)*band(24.,595.,65.,p.y);
  float table=band(622.,800.,42.,p.y)*band(128.,1385.,112.,p.x);
  float luma=dot(paint,vec3(.26,.65,.09));
  // Suppress baked sun flecks on varnish and fabric as daylight recedes.
  vec3 base=mix(paint,vec3(luma),.63);
  vec3 cool=mix(vec3(.108,.16,.29),vec3(.105,.19,.36),windowLight);
  vec3 ambient=base*cool/(1.+1.75*luma)+base*sky.z*vec3(.08,.12,.24);
  vec3 color=mix(ambient,paint,daylight);
  float west=pool(p,vec2(1030.,535.),vec2(608.,368.));
  float east=pool(p,vec2(563.,526.),vec2(595.,394.));
  color*=1.+sky.x*vec3(.31*east,.045,-.23)+sky.y*vec3(.44+.53*west,-.23,-.55);
  color+=sky.x*east*vec3(.066,.032,.008)*sqrt(luma);
  color+=sky.y*west*vec3(.14,.039,.006)*sqrt(luma);
  if(p.x>656. && p.x<998. && p.y>160. && p.y<541.){
    color=outsideLight(p,paint,color);
  }else if(p.y<141. && p.y>48. && p.x>595. && p.x<1090.){
    color=mix(color,outsideLight(p,paint,color),smoothstep(.03,.22,paint.b-paint.r));
  }
  vec3 gold=vec3(1.,.54,.145);
  float shade=pool(p,vec2(361.,509.),vec2(70.,25.));
  float bulb=pool(p,vec2(358.,536.),vec2(58.,5.));
  float halo=pool(p,vec2(353.,555.),vec2(154.,110.));
  float spill=pool(p,vec2(399.,693.),vec2(245.,78.))*table;
  color+=lamp*(gold*(1.7*bulb+.115*halo+.058*spill)+
    paint*(vec3(.58,1.55,.42)*shade+gold*(.93*spill+.51*halo)));
  // Brushed brass has a narrow reflection. Varnish is broader and paper matte.
  if(p.y>465. && p.y<838.){
    float brass=pool(p,vec2(320.,610.),vec2(21.,94.))
               +pool(p,vec2(323.,673.),vec2(53.,19.))
               +pool(p,vec2(589.,675.),vec2(42.,29.))
               +pool(p,vec2(962.,637.),vec2(28.,43.));
    float paper=pool(p,vec2(442.,708.),vec2(116.,49.))
               +pool(p,vec2(1050.,709.),vec2(150.,49.));
    float wood=table*(1.-min(1.,paper*1.6));
    float rough=clamp(.68-.48*brass+.26*paper,.19,.96);
    vec2 slope=vec2(dFdx(paint.r),dFdy(paint.r));
    vec3 normal=normalize(vec3(-slope*1.8,1.));
    vec3 light=normalize(vec3(gaze.x,.46+.72*gaze.y,1.));
    float sheen=pow(max(0.,dot(normal,normalize(light+vec3(0.,0.,1.)))),mix(96.,6.,rough));
    float glint=sin(.043*p.x+.021*p.y+gaze.x*3.-gaze.y);
    color+=gold*(.22*brass+.048*wood)*(.12+paint.r)*(.5+.5*glint)*sheen
            *(.18+.82*max(daylight,lamp));
  }
  return color;
}
`

// Each mote has its own phase and depth. It brightens crossing the window
// light and fades before the camera reaches it on the way to the desk.
export const moteVertex = `
uniform float seconds, daylight, lamp;
varying float intensity;
void main(){
  vec3 p=position;
  float phase=position.x*71.+position.z*33.;
  p.x+=.083*sin(.41*seconds+phase)+.032*sin(.91*seconds+phase);
  p.y+=.145*sin(seconds*.32+phase*2.);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float beam=exp(-1.8*pow(abs(p.x+.55*p.y+.4),2.));
  float glow=exp(-2.*length(p.xy-vec2(-1.6,-.27)));
  intensity=(.035+daylight*(.09+.55*beam)+lamp*glow)
    *(.72+.28*sin(phase+seconds))*smoothstep(.45,1.55,-eye.z);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((5.+2.*sin(phase))*projectionMatrix[1][1]/max(.7,-eye.z),1.,9.);
}`
export const moteFragment = `
varying float intensity;
void main(){
  float r=length(gl_PointCoord-.5);
  gl_FragColor=vec4(1.,.87,.56,intensity*(1.-smoothstep(.05,.5,r)));
}`
