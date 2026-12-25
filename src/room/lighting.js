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
vec3 illuminate(vec2 uv,vec3 paint){
  vec2 p=vec2(uv.x,1.-uv.y)*vec2(${width}.,${height}.);
  float dusk=1.-daylight;
  float windowLight=band(455.,1190.,125.,p.x)*band(24.,595.,65.,p.y);
  float horizon=pool(p,vec2(824.,378.),vec2(235.,100.));
  float table=band(622.,800.,42.,p.y)*band(128.,1385.,112.,p.x);
  // Cool skylight reaches the back wall. The last peach light stays low.
  vec3 evening=paint*mix(vec3(.15,.205,.34),vec3(.115,.205,.52),windowLight);
  evening+=horizon*vec3(.64,.18,.022)*paint.r;
  vec3 color=mix(paint,evening,dusk);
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
