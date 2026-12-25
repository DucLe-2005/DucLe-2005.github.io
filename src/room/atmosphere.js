import {width,height} from './artwork.js'

// One gust passes through the room. The lighter twigs follow the cloth
// at slightly different phases, using the same clock in both camera views.
export function breezeAt(t,side){
  return .52+.34*Math.sin(t*1.34+side*.86)+.13*Math.sin(t*2.08+side*2)
}

// Evaluate the sky and light in artwork space so they stay registered while
// the camera moves. All sampling uses the original sRGB texture.
export const atmosphereGLSL = `
uniform sampler2D town;
uniform vec2 valleyShift;
uniform bool townReady;
uniform float seconds;
uniform float daylight;
uniform vec4 sky; // morning, sunset, blue hour, projected shadow slope
uniform float motion;
uniform vec2 gust;
float fade(float a,float b,float p){return smoothstep(a,b,p);}
float band(float a,float b,float feather,float p){
  return fade(a,a+feather,p)*(1.-fade(b-feather,b,p));
}
float swift(vec2 p,float phase){
  float wing=abs(p.x);
  float rise=1.8+.9*sin(5.*seconds+phase);
  float arc=rise*wing*(2.-wing);
  return (1.-smoothstep(.25,1.,abs(p.y+arc)))*(1.-smoothstep(.2,1.,wing));
}
vec3 atmosphere(vec2 uv,vec3 original){
  vec2 p=vec2(uv.x,1.-uv.y)*vec2(${width}.,${height}.);
  float t=seconds;
  vec3 color=original;
  vec2 du=dFdx(uv),dv=dFdy(uv);
  // Displacements in source pixels. Anchor the outer twigs to their
  // branch joints and let the tips travel over the clear blue sky.
  if(motion>0. && p.x>476. && p.x<1138. && p.y>48. && p.y<542.){
    vec2 offset=vec2(0.);
    if(p.x>657. && p.x<997. && p.y>160. && p.y<360.){
      float canopy=310.-54.*fade(733.,777.,p.x)-72.*fade(824.,874.,p.x);
      float root=fade(657.,684.,p.x)*fade(160.,181.,p.y);
      float flex=fade(0.,142.,length(p-vec2(674.,161.)));
      float tip=fade(746.,813.,p.x);
      float wind=mix(gust.x,gust.y,tip*.56);
      float flutter=sin(3.22*t-.054*p.x+.036*p.y);
      vec2 bend=vec2(5.6*wind+.69*flutter,
                     -2.25*wind+.82*sin(t*2.64+.049*p.x));
      float branch=root*flex*(1.-fade(853.,878.,p.x))*
                   (1.-fade(canopy-2.,canopy+11.,p.y));
      offset+=branch*bend;
      // Taper cloud movement around the leaves and the town.
      float ridge=358.-18.*band(721.,868.,57.,p.x)-58.*band(914.,992.,28.,p.x);
      float driftMask=band(657.,997.,54.,p.x)*fade(canopy,canopy+14.,p.y)
               *(1.-fade(ridge-18.,ridge,p.y));
      float drift=20.*sin(.153*t)+4.5*sin(.29*t);
      float lift=2.4*sin(t*.39+p.x*.023)+1.2*sin(t*.59+p.y*.05);
      vec2 delta=vec2(-drift*(.76+.24*fade(149.,336.,p.y)),lift);
      offset+=delta*driftMask;
    }else if(p.y<141.){
      // Small leaves seen beyond the transom. Leave each wooden bar fixed.
      float panes=band(605.,655.,8.,p.x)+band(680.,744.,8.,p.x)
                 +band(758.,816.,8.,p.x)+band(850.,912.,8.,p.x)
                 +band(922.,991.,8.,p.x)+band(1014.,1081.,8.,p.x);
      float top=band(48.,92.,8.,p.y);
      float hanging=band(100.,138.,7.,p.y)*band(680.,744.,8.,p.x);
      float wind=mix(gust.x,gust.y,fade(655.,1015.,p.x));
      offset=(panes*top+hanging)*vec2(2.15*wind,.8*sin(t*2.58-.057*p.x));
    }else if(p.y>486.){
      float sill=band(658.,839.,14.,p.x)*band(495.,541.,11.,p.y);
      offset=sill*vec2(2.3*gust.x+.58*sin(t*3.1+p.x*.081),.82*gust.y);
    }else{
      float left=band(532.,568.,7.,p.x)*fade(268.,285.,p.y)*
        (band(280.,340.,9.,p.y)+band(352.,431.,9.,p.y)+band(446.,481.,9.,p.y));
      float right=band(1083.,1115.,7.,p.x)*band(165.,243.,9.,p.y);
      offset=(left+right)*vec2(1.6*mix(gust.x,gust.y,right),.7*sin(t*2.8+p.y*.06));
    }
    vec2 src=p+offset;
    color=textureGrad(map,vec2(src.x/${width}.,1.-src.y/${height}.),du,dv).rgb;
  }
  // Petals overlap the lamp, lace and window mullions. Vary their light
  // without moving any of those pixels or resampling the window behind them.
  if(motion>0. && p.y<714. && (p.x<590. || p.x>1300.)){
    float pink=fade(.09,.32,original.r-original.g)*fade(.005,.08,original.b-original.g);
    float flowers=band(396.,586.,12.,p.x)*band(475.,596.,10.,p.y)*pink;
    float shelf=band(56.,152.,32.,p.x)*band(60.,714.,80.,p.y)*fade(98.,652.,p.y);
    float pianoVine=band(1320.,1415.,32.,p.x)*band(268.,477.,31.,p.y)*fade(270.,431.,p.y);
    float green=fade(.012,.09,original.g-original.b)*fade(-.15,.015,original.g-original.r);
    float wind=mix(gust.x,gust.y,fade(510.,1380.,p.x));
    float wave=sin(t*1.4-p.y*.032+p.x*.022+wind);
    color*=1.+.09*(flowers+(shelf+pianoVine)*green)*wave*daylight;
  }
  // Project the valley into the clear opening in artwork coordinates.
  // Retain the painted branches and sill ivy in front of the distant roofs.
  float opening=band(656.,998.,1.4,p.x)*band(160.,541.,1.4,p.y);
  if(townReady && opening>0.){
    vec2 scale=vec2(1586./678.,992./381.);
    vec2 st=vec2(.563,.5)+(uv-vec2(827./1586.,1.-350.5/992.))*scale;
    st-=valleyShift/vec2(678.,381.);
    vec3 valley=textureGrad(town,st,du*scale,dv*scale).rgb;
    float canopy=(1.-fade(854.,871.,p.x))*(1.-fade(291.,315.,p.y));
    float trailing=fade(482.,505.,p.y)*(1.-fade(813.,843.,p.x));
    float foliage=max(canopy,trailing);
    float green=fade(.015,.11,color.g-color.b)*fade(-.14,-.02,color.g-color.r);
    float ivy=foliage*green;
    vec2 flock=p-vec2(valleyShift.x,-valleyShift.y)-vec2(610.+mod(t*13.,450.),242.+13.*sin(t*.6));
    float birds=swift(flock/vec2(6.,1.),0.)
               +swift((flock-vec2(19.,-9.))/vec2(4.,.8),2.)
               +swift((flock-vec2(33.,5.))/vec2(5.,.9),4.);
    valley=mix(valley,vec3(.018,.034,.055),birds*motion*daylight);
    color=mix(color,valley,opening*(1.-ivy));
  }
  // Moving leaf shadows break up the warm shafts crossing the desk and floor.
  float sun=daylight*motion;
  if(p.y>385. && sun>0.){
    float desk=band(640.,795.,27.,p.y)*band(115.,1370.,106.,p.x);
    float floorLight=fade(868.,934.,p.y);
    float keys=band(400.,680.,85.,p.y)*fade(1210.,1380.,p.x);
    float surfaces=max(max(desk,floorLight),keys);
    float angle=p.x+.62*700.+sky.w*(p.y-700.)+29.*sin(t*.31);
    float leaves=sin(.047*angle+.9*sin(.85*t+p.y*.045))
                +.62*sin(.092*angle-.07*p.y+.78*t)+.42*sin(p.y*.15+.6*t);
    float shafts=.5+.5*sin(angle*.012+.53*sin(t*.43));
    float spots=fade(-.48,.91,leaves);
    float exposure=surfaces*sun*(.12+.88*fade(.035,.56,color.r));
    color*=1.+exposure*(.24*spots+.19*shafts-.27);
    color+=vec3(.086,.044,.012)*sun*surfaces*spots*shafts;
  }
  return color;
}
`
