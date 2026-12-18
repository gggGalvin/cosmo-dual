precision highp float;
uniform vec2 u_size;
uniform vec2 u_pointer;
uniform float u_sidebar;
uniform float u_time;
uniform float u_page;
uniform float u_dawn;
uniform vec2 u_splash;
uniform sampler2D u_relief;
uniform sampler2D u_sky;
uniform sampler2D u_code;
uniform vec2 u_texel;

float hash(vec2 p) {
  vec3 v = fract(vec3(p.xyx) * .1031);
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}

float square(float x) { return x*x; }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
             mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}

float cloud(vec2 p) {
  return .54*noise(p) + .29*noise(p*2.17+5.3) + .12*noise(p*4.5-7.2) + .05*noise(p*9.5);
}

#ifdef RELIEF
vec2 craters(vec2 p, float period, float density) {
  vec2 cell = floor(p);
  vec2 relief = vec2(0);
  for (int j = -1; j <= 1; ++j) {
    for (int i = -1; i <= 1; ++i) {
      vec2 neighbor = cell + vec2(float(i),float(j));
      vec2 key = vec2(mod(neighbor.x, period),neighbor.y);
      if (hash(key+7.19) > density) continue;
      float size = hash(key+2.19);
      float radius = mix(.13,.48,size*size);
      vec2 offset = vec2(hash(key+12.7),hash(key+23.47))*.68+.16;
      vec2 delta = (p-neighbor-offset)/radius;
      float d = length(delta*vec2(mix(.91,1.13,hash(key+9.2)),1));
      if (d > 1.73) continue;
      float age = hash(key+18.23);
      float bearing = length(delta) > 1e-5 ? atan(delta.y, delta.x) : 0.0;
      float seed = size*6.2831853;
      float shape = sin(bearing*3.0+seed)*.019 + sin(bearing*7.0-seed*2.0)*.010;
      d *= 1.0+shape;
      float width = mix(8.4,14.7,age);
      float pit = -(1.0-smoothstep(.30,.99,d))*mix(.36,.59,age);
      float slumped = .78+.22*sin(bearing*4.0+seed);
      float wall = exp(-square((d-.73)*8.0))*.052;
      float rim = exp(-square((d-1.0)*width))*mix(.15,.30,age)*slumped;
      float apron = exp(-square((d-1.19)*4.8))*.059;
      float rays = smoothstep(1.0,1.1,d)*(1.0-smoothstep(1.13,1.65,d));
      float broken = .5+.5*sin(bearing*9.0+seed);
      relief.x += (pit+wall+rim+apron)*radius;
      relief.y += (rim*.91+rays*broken*.085+pit*.16)*radius;
    }
  }
  return relief;
}

void main() {
  vec2 uv = gl_FragCoord.xy/u_size;
  vec2 p = uv*vec2(2,1);
  float fields = cloud(p*38.0);
  float crust = cloud(p*112.0);
  vec2 distortion = vec2(noise(p*89.0+4.3),noise(p*97.0-7.1))-.5;
  float grain = noise(p*340.0);
  vec2 basins = craters(p*7.0+distortion*.024,14.0,.48);
  vec2 impact = craters(p*19.0+distortion*.045,38.0,.86);
  vec2 pits = craters(p*54.0+distortion*.059+vec2(0,33),108.0,.76);
  vec2 terrain = basins*1.0 + impact*1.12 + pits*.43;
  float height = .47+fields*.16+crust*.077+terrain.x+grain*.013;
  float rock = .19+fields*.32+cloud(p*8.0)*.20+crust*.18+terrain.x*.30+grain*.048;
  float scaled = clamp(height,0.0,1.0)*255.0;
  gl_FragColor = vec4(floor(scaled)/255.0,fract(scaled),rock,clamp(.32+terrain.y*3.2,0.0,1.0));
}
#else
const float PI = 3.14159265359;
const float TAU = 6.28318530718;

vec2 rotate(vec2 p, float a) {
  float s = sin(a), c = cos(a);
  return mat2(c,s,-s,c)*p;
}

#ifdef SKY
uniform float u_galaxy_light;

vec3 spiral(vec2 p, vec3 tint) {
  float tilt = mix(mix(.51,.63,u_page),.27,u_splash.x);
  vec2 q = rotate(p,tilt)/mix(vec2(.153,.062),vec2(.282,.047),u_splash.x);
  float r = length(q);
  if (r > 2.95) return vec3(0);
  float theta = (r > 1e-5 ? atan(q.y,q.x) : 0.0) + u_time*.010;
  float n = cloud(q*7.7);
  float ridge = theta-2.58*log(r+.085);
  float arm = .5+.5*cos(2.0*ridge+n*.63);
  float offArm = .5+.5*cos(2.0*ridge+1.45+n*.47);
  float filaments = .43 + .57*noise(vec2(r*64.0,theta*15.0));
  float body = (pow(max(0.0,arm),5.0)+pow(max(0.0,offArm),13.0)*.22)*exp(-r*2.02)*(.18+n*.94)*filaments;
  float dust = exp(-r*1.95)*n*n*.082;
  float bulge = exp(-r*r*44.0)*.73+exp(-r*r*9.7)*.20;
  float gutter = 1.0-smoothstep(2.3,2.92,r);
  vec3 core = mix(vec3(.89,.81,.80),vec3(.97,.83,.78),u_splash.x);
  vec3 glow = tint*(body*1.18 + dust) + core*bulge;
  return glow*gutter*u_galaxy_light;
}

vec3 dawnSpiral(vec3 sky, vec2 p) {
  float tilt = mix(mix(.51,.63,u_page),.27,u_splash.x);
  vec2 q = rotate(p,tilt)/mix(vec2(.153,.062),vec2(.282,.047),u_splash.x);
  float r = length(q);
  if (r > 2.95) return sky;
  float theta = (r > 1e-5 ? atan(q.y,q.x) : 0.0) + u_time*.010;
  float n = cloud(q*7.7);
  float ridge = theta-2.58*log(r+.085);
  float arm = .5+.5*cos(2.0*ridge+n*.63);
  float offArm = .5+.5*cos(2.0*ridge+1.45+n*.47);
  float filaments = .40 + .60*noise(vec2(r*64.0,theta*15.0));
  float body = (pow(max(0.0,arm),3.4)+pow(max(0.0,offArm),9.5)*.28)*exp(-r*1.78)*(.24+n*.92)*filaments;
  float dust = exp(-r*1.68)*n*n*.14;
  float haloRing = exp(-square((r-.42)*3.1))*.30;
  float bulge = exp(-r*r*40.0)*.86+exp(-r*r*10.5)*.28;
  float gutter = 1.0-smoothstep(2.3,2.92,r);
  vec3 armColor = mix(vec3(.36,.33,.76),vec3(.42,.60,.92),clamp(r*.52,0.0,1.0));
  float armMask = clamp((body*1.28 + dust*1.55 + haloRing)*gutter*u_galaxy_light,0.0,0.82);
  sky = mix(sky,armColor,armMask*.72);
  sky = mix(sky,vec3(.95,.94,1.0),clamp(exp(-r*r*6.2)*gutter*.44,0.0,0.48));
  vec3 core = mix(vec3(1.0,.992,.976),vec3(1.0,.972,.936),u_splash.x);
  sky = mix(sky,core,clamp(bulge*gutter*u_galaxy_light*1.18,0.0,0.96));
  return sky;
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, u_size.y-gl_FragCoord.y)/u_size;
  vec2 aspect = vec2(u_size.x/u_size.y,1);
  vec2 parallax = u_pointer/vec2(210,170);
  vec2 galaxy = mix(vec2(u_sidebar+mix(.117,.083,u_page),mix(.138,.115,u_page)),
    vec2(.29,.42)+u_splash.y*vec2(.05,.24),u_splash.x);
  vec2 g = (uv-galaxy)*aspect + parallax*.33;
  float arc = uv.x - (u_sidebar+.055+.078*cos(uv.y*4.8));
  float arc2 = uv.x - (.83+.15*sin(uv.y*2.3+.18));
  float left = exp(-arc*arc*131.0)*(.40+.60*sin(uv.y*4.3+.68)*sin(uv.y*4.3+.68));
  float right = exp(-arc2*arc2*70.0)*smoothstep(.12,.91,uv.y);
  float fog = cloud((uv+parallax*.35)*vec2(10.5,6.2)+4.7);
  float threads = pow(max(0.0,fog-.27)*1.36,2.75);
  float mottling = .87+.13*sin(u_time*.095+uv.y*7.5+uv.x*3.0);
  float field = (left*.66+right*.34)*threads*mottling;
  if (u_dawn > .5) {
    vec3 lavender = vec3(.806,.776,.968);
    vec3 auroraBlue = vec3(.756,.856,.982);
    vec3 blush = vec3(.946,.852,.936);
    vec3 mistWhite = vec3(.964,.964,.994);
    vec3 sky = mix(lavender,auroraBlue,smoothstep(.02,.96,uv.x*.82+uv.y*.18));
    float centerMist = exp(-square((uv.x-.51)*2.42)-square((uv.y-.44)*2.50));
    sky = mix(sky,mistWhite,centerMist*.48);
    float stardust = exp(-square((uv.x-.20)*2.25)-square((uv.y-.66)*2.40))*.78
      + exp(-square((uv.x-.70)*2.45)-square((uv.y-.24)*2.65))*.62;
    sky = mix(sky,blush,clamp(stardust,0.0,0.84));
    vec3 nebulaRibbon = mix(vec3(.715,.686,.954),vec3(.686,.826,.986),smoothstep(.16,.84,uv.x));
    sky = mix(sky,nebulaRibbon,clamp(field*mix(.66,.78,u_page),0.0,0.62));
    sky = mix(sky,vec3(.992,.990,1.0),smoothstep(.48,.88,fog)*mottling*.20);
    if (u_page > .001) {
      vec2 stream = (uv+parallax*.23)*vec2(15.4,8.2);
      float twist = noise(stream*.64);
      float wisps = cloud(stream*1.46+vec2(twist*3.4,fog*2.6));
      float drift = smoothstep(.33,.79,wisps)*(.24+.76*threads);
      float nearLeft = exp(-square((arc+.012)*12.3)) * smoothstep(.08,.27,uv.y);
      float nearRight = exp(-square((arc2+.09)*11.0)) * smoothstep(.16,.79,uv.y);
      vec3 chatMist = mix(vec3(.742,.714,.956),vec3(.698,.842,.984),smoothstep(.35,.80,uv.x));
      sky = mix(sky,chatMist,clamp(u_page*mottling*drift*(nearLeft*.50+nearRight*.46),0.0,0.52));
    }
    sky = dawnSpiral(sky,g);
    gl_FragColor = vec4(sky,1);
    return;
  }
  vec3 dusk = mix(vec3(.061,.062,.080),vec3(.041,.062,.09),u_page);
  vec3 tint = mix(vec3(.62,.59,.76),vec3(.59,.78,.91),u_page);
  vec3 silver = mix(vec3(.68,.65,.80),vec3(.57,.80,.93),u_page);
  float centerFade = 1.0 - .34*exp(-square((uv.x-.58)*5.6)-square((uv.y-.44)*2.7));
  vec3 sky = dusk*(.84+.25*noise(uv*3.1+4.2))*centerFade;
  sky += mix(silver,tint,.47)*field*mix(.43,.66,u_page);
  if (u_page > .001) {
    vec2 stream = (uv+parallax*.23)*vec2(15.4,8.2);
    float twist = noise(stream*.64);
    float wisps = cloud(stream*1.46+vec2(twist*3.4,fog*2.6));
    float drift = smoothstep(.33,.79,wisps)*(.24+.76*threads);
    float nearLeft = exp(-square((arc+.012)*12.3)) * smoothstep(.08,.27,uv.y);
    float nearRight = exp(-square((arc2+.09)*11.0)) * smoothstep(.16,.79,uv.y);
    sky += u_page*mottling*drift*(vec3(.34,.31,.60)*nearLeft*.47+vec3(.26,.51,.65)*nearRight*.42);
  }
  sky += spiral(g,mix(vec3(.51,.47,.69),vec3(.46,.47,.78),u_page));
  gl_FragColor = vec4(sky,1);
}
#else
vec2 earthUV(vec3 n, float turn) {
  float lon = length(n.xz) > 1e-5 ? atan(n.x,n.z) : 0.0;
  return vec2(lon/TAU+.5+turn, asin(clamp(n.y,-.99999,.99999))/PI+.5);
}

vec3 keyLight(float phase) {
  float shift = TAU*u_time/94.0+phase;
  return normalize(vec3(-.53+.37*cos(shift),.70+.14*sin(shift),-.13+.45*cos(shift-.81)));
}

float heightAt(vec2 uv) {
  return dot(texture2D(u_relief,uv).rg,vec2(1.0,1.0/255.0));
}

vec3 sphere(vec3 sky, vec2 q, float radius, float turn, float phase, float banded, float horizon, vec3 tint) {
  vec2 d = vec2(q.x,-q.y)/radius;
  float r = length(d);
  if (r > 1.062) return sky;
  vec3 light = keyLight(phase);
  if (phase > 2.0) light = normalize(vec3(-light.x*.88,light.y*.54,light.z));
  vec3 rimNormal = vec3(d/max(r,.001),0);
  float rimLight = pow(max(0.0,dot(rimNormal,light)*.72+.29),1.35);
  float breathing = 1.0+.11*sin(u_time*TAU/(16.2+phase)+phase*3.0);
  float dist = r-1.0;
  float edgePixels = dist*u_size.y*radius;
  float outside = max(0.0,dist);
  if (u_dawn > .5) {
    if (horizon > .5) {
      vec3 champagne = vec3(.988,.878,.665);
      vec3 warmGold = vec3(.996,.925,.760);
      float goldBand = exp(-outside*390.0)*(.72+.28*rimLight)*breathing;
      float warmHalo = exp(-outside*155.0)*(.52+.36*rimLight)*breathing;
      float auroraBand = exp(-outside*78.0)*(.42+.34*rimLight)*breathing;
      sky = mix(sky,tint,clamp(auroraBand*.46,0.0,0.44));
      sky = mix(sky,warmGold,clamp(warmHalo*.64,0.0,0.60));
      sky = mix(sky,champagne,clamp(goldBand*.86,0.0,0.82));
      sky = mix(sky,vec3(1.0,.996,.976),clamp(exp(-outside*880.0)*(.76+.24*rimLight)*breathing,0.0,0.94));
      if (u_splash.x > .0) {
        sky = mix(sky,vec3(1.0,.96,.88),clamp(u_splash.x*exp(-outside*240.0)*.48,0.0,0.52));
      }
    } else {
      float halo = banded > .5
        ? (exp(-outside*62.0)*.62+exp(-outside*18.0)*.26)*(.62+.38*rimLight)*breathing
        : (exp(-outside*96.0)*.40+exp(-outside*28.0)*.16)*rimLight*breathing;
      sky = mix(sky,vec3(1.0,.996,1.0),clamp(halo,0.0,banded>.5 ? 0.84 : 0.56));
    }
  } else {
    sky += tint*(exp(-outside*(horizon>.5?610.0:125.0))*.27+
                exp(-outside*(horizon>.5?185.0:37.0))*.108)*rimLight*breathing;
    if (horizon > .5) {
      sky += tint*exp(-outside*89.0)*rimLight*breathing*u_page*.045;
      if (u_splash.x > .0) {
        sky += vec3(.55,.66,1.0)*u_splash.x*rimLight*breathing *
          (exp(-outside*780.0)*.46+exp(-outside*260.0)*.21+exp(-outside*96.0)*.075);
      }
    }
  }
  float coverage = 1.0-smoothstep(-.72,.72,edgePixels);
  if (coverage < .001) return sky;

  vec3 n = vec3(d, sqrt(max(0.0,1.0-dot(d,d))));
  float spin = turn*TAU;
  vec2 polar = rotate(vec2(n.x,n.z),spin);
  vec2 uv = horizon>.5 ? vec2(.49,.51)+polar*vec2(.72,.91) : earthUV(n,turn);
  vec4 surface = texture2D(u_relief,uv);
  vec2 sampleStep = u_texel*1.05;
  float hx = (heightAt(uv+vec2(sampleStep.x,0))-heightAt(uv-vec2(sampleStep.x,0)))/(2.0*sampleStep.x);
  float hy = (heightAt(uv+vec2(0,sampleStep.y))-heightAt(uv-vec2(0,sampleStep.y)))/(2.0*sampleStep.y);
  vec2 gradient = vec2(hx,hy)/(1.0+abs(vec2(hx,hy))/72.0);
  vec3 slope;
  if (horizon > .5) {
    float c = cos(spin), s = sin(spin);
    slope = vec3(c,0,-s)*(gradient.x*.72)+vec3(s,0,c)*(gradient.y*.91);
    slope -= n*dot(slope,n);
  } else {
    vec3 east = normalize(vec3(n.z,0,-n.x)+vec3(.00001,0,0));
    vec3 north = normalize(cross(n,east));
    slope = east*(gradient.x/(TAU*max(.25,length(n.xz))))+north*(gradient.y/PI);
  }
  vec3 bump = normalize(n-slope*mix(.061,.027,horizon));
  float incidence = dot(bump,light);
  float direct = smoothstep(-.13,.87,incidence);
  float basin = clamp((surface.r+surface.g/255.0-.57)*3.5,-.50,.50);
  float lip = clamp((surface.a-.32)*2.5,-.27,.38);
  float falloff = horizon>.5 ? exp(-max(0.0,-dist)*17.5) : .96;
  float reliefLight = clamp(dot(bump-n,light),-.45,.52);
  if (u_dawn > .5) {
    if (horizon > .5) {
      vec3 champagne = vec3(.988,.878,.665);
      float depth = clamp(-dist*21.0,0.0,1.0);
      vec3 pearlCrest = vec3(.948,.942,.988);
      vec3 pearlMid = mix(vec3(.768,.772,.936),vec3(.708,.768,.936),smoothstep(-.45,.45,n.x));
      vec3 pearlDeep = mix(vec3(.682,.692,.892),vec3(.636,.712,.898),smoothstep(-.45,.45,n.x));
      vec3 land = mix(pearlCrest,pearlMid,smoothstep(0.0,.52,depth));
      land = mix(land,pearlDeep,smoothstep(.40,1.0,depth));
      float textureDelta = clamp(basin*.20+reliefLight*.26+lip*.12,-.24,.28);
      land += vec3(.034,.032,.048)*textureDelta*(.24+.54*falloff);
      land = mix(land,vec3(.640,.660,.868),(1.0-direct)*depth*.24);
      float innerAtmo = exp(-max(0.0,-dist)*175.0);
      land = mix(land,mix(champagne,tint,.34),innerAtmo*(.56+.32*rimLight));
      float width = mix(.00060,.00145,u_splash.x);
      float thinRim = exp(-abs(dist)/max(width,.75/(u_size.y*radius)));
      land = mix(land,mix(champagne,vec3(1.0,.996,.978),.66),clamp(thinRim*(.84+.16*rimLight)*breathing,0.0,0.99));
      return mix(sky,land,coverage);
    }
    vec3 shadowTone = mix(vec3(.62,.64,.84),tint*.82,.32);
    vec3 midTone = mix(vec3(.80,.79,.95),vec3(.76,.85,.97),clamp(surface.b*.68+basin*.22,0.0,1.0));
    if (banded > .5) {
      float bands = .5+.5*sin(n.y*46.0 + surface.b*3.0+.7*sin(n.y*9.0));
      midTone = mix(midTone,vec3(.93,.92,.99),bands*.32);
    }
    float lit = clamp(direct*.78+reliefLight*.20+lip*max(0.0,incidence+.22)*.18,0.0,1.0);
    vec3 land = mix(shadowTone,midTone,smoothstep(0.0,.56,lit));
    land = mix(land,vec3(.992,.988,1.0),smoothstep(.42,1.0,lit)*.86);
    float fresnel = pow(max(0.0,1.0-n.z),3.4)*rimLight;
    land = mix(land,vec3(1.0,.992,1.0),clamp(fresnel*.62,0.0,0.72));
    float thinRim = exp(-abs(dist)/max(banded>.5 ? .0085 : .0065,.7/(u_size.y*radius)));
    land = mix(land,vec3(1.0,.996,1.0),clamp(thinRim*(banded>.5 ? (.72+.28*rimLight) : (.46+.42*rimLight))*breathing,0.0,banded>.5 ? 0.96 : 0.88));
    return mix(sky,land,coverage);
  }
  vec3 rock = mix(vec3(.033,.037,.054),tint*.65,clamp(surface.b+basin*.19,0.0,1.0));
  if (banded > .5) {
    float bands = .5+.5*sin(n.y*46.0 + surface.b*3.0+.7*sin(n.y*9.0));
    rock = mix(rock, tint*surface.b*.86, bands*.20);
  }
  float illumination = max(.035, direct*.76+reliefLight*.30+lip*max(0.0,incidence+.26)*.53);
  vec3 land = rock*(.067 + illumination*falloff*breathing);
  land += tint * (max(0.0, lip)*.15 + pow(max(0.0,1.0-n.z),5.0)*rimLight*.19)*falloff*direct;
  float width = horizon>.5 ? mix(.00064,.00145,u_splash.x) : .0062;
  float thinRim = exp(-abs(dist)/max(width,.65/(u_size.y*radius)));
  land += mix(tint,vec3(.85,.91,1),.62)*thinRim*rimLight*breathing*1.04;
  return mix(sky,land,coverage);
}

float ringTilt() {
  return .31+sin(u_time*.016)*.019;
}

vec4 ring(vec2 p, float radius, vec3 tint) {
  vec2 q = rotate(p,ringTilt())/radius;
  const float flatten = 5.43;
  q.y *= flatten;
  float r = length(q);
  if (r < 1.16 || r > 3.16) return vec4(0);
  // Integrate narrow stripes over the projected pixel footprint on the tilted ring.
  float footprint = length(vec2(q.x,q.y*flatten))/(r*u_size.y*radius);
  vec3 damp = exp(-square(footprint)*vec3(240.0,1150.0,4300.0));
  float stripes = .51 + dot(damp,vec3(.17,.12,.054) *
    sin(r*vec3(44.0,94.0,181.0)+vec3(0,.8,2.1)));
  float gap = mix(.18,1.0,smoothstep(.018,.054+footprint,abs(r-1.93)));
  float outer = 1.0-smoothstep(2.98-footprint,3.13+footprint,r);
  float density = (1.0-smoothstep(1.87,2.77,r))*.65
    + exp(-square((r-2.53)*11.0))*.21 + exp(-square((r-2.91)*20.0))*.21;
  float theta = atan(q.y,q.x);
  float light = .64+.25*cos(theta+TAU*u_time/94.0+.55);
  float material = .91+.09*sin(theta*5.0-u_time*.021);
  float alpha = smoothstep(1.17-footprint,1.32+footprint,r)*outer*stripes*gap*density*material;
  if (u_dawn > .5) {
    float ridge = smoothstep(.24,.82,stripes)*gap;
    float sheen = clamp((light-.34)*1.32,0.0,1.0);
    float ringBloom = smoothstep(1.12,1.38,r)*(1.0-smoothstep(2.72,3.16,r))*exp(-square((r-1.88)*.88))*.24;
    vec3 iceTint = mix(vec3(.82,.91,1.0),vec3(.96,.97,1.0),sheen);
    vec3 ringColor = mix(iceTint,vec3(1.0,.998,1.0),clamp(ridge*.78 + sheen*.34,0.0,1.0));
    float ringAlpha = clamp(alpha*1.52 + ringBloom*(.65+.35*sheen),0.0,0.94);
    return vec4(ringColor,ringAlpha);
  }
  return vec4(tint*light,alpha);
}

void main() {
  vec2 sampleUV = gl_FragCoord.xy/u_size;
  vec2 uv = vec2(sampleUV.x,1.0-sampleUV.y);
  vec2 aspect = vec2(u_size.x/u_size.y,1);
  vec2 parallax = u_pointer/vec2(210,170);
  vec3 sky = texture2D(u_sky,sampleUV).rgb;
  vec3 tint = u_dawn > .5
    ? mix(vec3(.66,.63,.93),vec3(.60,.79,.96),u_page)
    : mix(vec3(.62,.59,.76),vec3(.59,.78,.91),u_page);
  vec3 silver = u_dawn > .5
    ? mix(vec3(.74,.73,.95),vec3(.68,.84,.97),u_page)
    : mix(vec3(.68,.65,.80),vec3(.57,.80,.93),u_page);
  vec2 ringCenter = mix(vec2(.973,mix(.162,.152,u_page)),
    vec2(.965,.08)+u_splash.y*vec2(.028,.25),u_splash.x);
  vec2 saturn = (uv-ringCenter)*aspect+parallax*.52;
  float satR = mix(mix(.080,.091,u_page),min(.217,.24*aspect.x),u_splash.x);
  vec4 band = ring(saturn,satR,mix(tint,silver,.54));
  band.a *= 1.0 + .42*u_splash.x;
  vec4 code = texture2D(u_code,uv) * (1.0 - smoothstep(.02,.15,band.a));
  sky = sky * (1.0 - code.a) + code.rgb;
  // Keep the satellite track just outside the rings, in the same projected plane.
  vec2 orbitSize = vec2(satR*3.45,satR*3.45/5.43);
  vec2 orbital = rotate(saturn,ringTilt())/orbitSize;
  float orbitLength = max(length(orbital),.001);
  float orbitDistance = abs(orbitLength-1.0)/length(orbital/(orbitSize*orbitLength));
  float orbitAngle = length(orbital) > 1e-5 ? atan(orbital.y,orbital.x) : 0.0;
  float orbitLight = .15+.10*cos(orbitAngle+.7);
  float pixel = 1.0/u_size.y;
  if (u_dawn > .5) {
    float trackGlow = .64+.36*cos(orbitAngle+.7);
    float coreTrack = exp(-square(orbitDistance/(pixel*1.15)));
    float haloTrack = exp(-square(orbitDistance/(pixel*5.4)));
    sky = mix(sky,vec3(.84,.93,1.0),clamp(haloTrack*trackGlow*.52,0.0,0.58));
    sky = mix(sky,vec3(1.0,1.0,1.0),clamp(coreTrack*trackGlow*.96,0.0,0.96));
  } else {
    sky += silver*orbitLight*(exp(-square(orbitDistance/(pixel*.58)))+
      exp(-square(orbitDistance/(pixel*2.8)))*.13);
  }
  vec2 plane = rotate(saturn,ringTilt());
  if (plane.y < 0.0) sky = mix(sky,band.rgb,band.a);
  sky = sphere(sky,saturn,satR,u_time/278.0+.26,.34,1.0,0.0,tint);
  if (plane.y >= 0.0) sky = mix(sky,band.rgb,band.a);
  vec2 moonCenter = vec2(mix(u_sidebar-.029,u_sidebar*.375,u_page)-.19*u_splash.x,mix(.681,.714,u_page));
  vec2 moon = (uv-moonCenter)*aspect+parallax*.58;
  sky = sphere(sky,moon,.069,-u_time/301.0+.56,2.1,0.0,0.0,silver);
  // The planet sits at the window edge, so motion stays on the visible left-hand arc.
  float moonAngle = 2.55+.32*sin(u_time*TAU/225.0);
  vec2 satellite = rotate(orbitSize*vec2(cos(moonAngle),sin(moonAngle)),-ringTilt());
  vec2 minor = saturn-satellite;
  if (u_dawn > .5) {
    float satDist = length(minor);
    float satGlow = exp(-square(satDist/.032))*.52 + exp(-square(satDist/.016))*.78;
    sky = mix(sky,vec3(1.0,1.0,1.0),clamp(satGlow,0.0,0.92));
  }
  sky = sphere(sky,minor,.016,u_time/233.0+.11,.39,0.0,0.0,silver*.96);
  float horizonY = mix(mix(.784,.731,u_page),.752+.17*u_splash.y,u_splash.x);
  vec2 horizon = (uv-vec2(mix(.548,.552,u_page),1.885+horizonY))*aspect+parallax*.42;
  vec3 rim = u_dawn > .5
    ? mix(vec3(.65,.62,.97),vec3(.56,.80,.98),smoothstep(.26,.84,uv.x))
    : mix(vec3(.74,.70,.87), mix(vec3(.65,.91,.97),vec3(.77,.65,.97),smoothstep(.43,.88,uv.x)),u_page);
  sky = sphere(sky,horizon,1.885,u_time/322.0+.08,.18,0.0,1.0,rim);
  sky += (hash(gl_FragCoord.xy)-.5)*.0038;
  gl_FragColor = vec4(sky,1);
}
#endif
#endif
