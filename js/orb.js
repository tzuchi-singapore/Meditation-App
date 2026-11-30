/* Breathing orb: a softly lit 3D sphere drawn in a WebGL fragment shader.
   Inside: slowly turning 3D noise (cyan with gold veins); outside: a breathing halo and drifting motes.
   API: Orb.init(canvas) -> bool, Orb.to(scale0to1, seconds), Orb.hold(on), Orb.start(), Orb.stop() */
(function(){
  const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS=`precision highp float;
uniform vec2 uRes;uniform float uT;uniform float uS;uniform float uHold;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
mat3 rY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);
  float R=.17+.15*uS;                       // radius follows the breath
  float r=length(uv);
  float glowW=.10+.06*uS+.03*uHold*(.5+.5*sin(uT*2.4));
  float aura=exp(-pow(max(r-R,0.)/glowW,1.15)*2.2);
  vec3 col=(vec3(.33,.66,.90)*.55+vec3(.95,.78,.48)*.12)*aura*.75;
  float a=aura*.75;
  // drifting motes
  for(int i=0;i<18;i++){
    float fi=float(i);
    vec2 o=vec2(h31(vec3(fi,1.,2.)),h31(vec3(fi,7.,3.)))*2.-1.;
    float sp=.02+.03*h31(vec3(fi,4.,9.));
    vec2 q=o*vec2(.48,.48)+vec2(sin(uT*sp*6.+fi)*.05,mod(uT*sp+h31(vec3(fi,2.,5.)),1.)*.9-.45);
    float d=length(uv-q);
    float tw=.55+.45*sin(uT*1.7+fi*2.3);
    float m=exp(-d*d/.00006)*tw*(.4+.6*smoothstep(.62,.15,length(q)));
    col+=vec3(1.,.9,.72)*m*.9; a=max(a,m*.9);
  }
  if(r<R+.004){
    vec2 p=uv/R; float z=sqrt(max(0.,1.-dot(p,p))); vec3 n=normalize(vec3(p,z));
    vec3 q=rY(uT*.12)*rX(.35+sin(uT*.07)*.2)*n;
    float f=fbm(q*1.8+vec3(0.,uT*.05,0.));
    float g=fbm(q*3.6-vec3(uT*.04));
    vec3 deep=vec3(.03,.16,.30), mid=vec3(.20,.55,.80), hi=vec3(.70,.92,1.);
    vec3 base=mix(deep,mid,smoothstep(.25,.65,f));
    base=mix(base,hi,smoothstep(.55,.85,f)*.7);
    base=mix(base,vec3(1.,.84,.55),smoothstep(.62,.80,g)*.55);   // gold veins
    vec3 L=normalize(vec3(-.45,.55,.75));
    float dif=clamp(dot(n,L),0.,1.);
    float fres=pow(1.-z,2.2);
    float spec=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),28.);
    vec3 orb=base*(.42+.7*dif)+fres*vec3(.55,.85,1.)*.85+spec*.55;
    orb+=vec3(.9,.75,.45)*.08*uHold*(.5+.5*sin(uT*2.4));
    float e=smoothstep(R+.004,R-.004,r);
    col=mix(col,orb,e); a=mix(a,1.,e);
  }
  gl_FragColor=vec4(col,clamp(a,0.,1.));
}`;
  let gl,prog,cv,U={},raf=0,t0=0,running=false;
  let s=.3,sFrom=.3,sTo=.3,tA=0,tDur=1,hold=0,holdTo=0;
  function sh(type,src){const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o}
  function size(){const dpr=Math.min(window.devicePixelRatio||1,1.75),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(w&&h&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}}
  const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)));
  function frame(now){
    if(!running)return; raf=requestAnimationFrame(frame);
    const t=(now-t0)/1000; size();
    const k=tDur>0?(t-tA)/tDur:1; s=sFrom+(sTo-sFrom)*ease(k);
    hold+=(holdTo-hold)*.05;
    gl.uniform2f(U.res,cv.width,cv.height);gl.uniform1f(U.t,t);gl.uniform1f(U.s,s);gl.uniform1f(U.h,hold);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  window.Orb={
    ok:false,
    init(canvas){
      try{
        cv=canvas; gl=cv.getContext('webgl',{premultipliedAlpha:false,alpha:true,antialias:true})||cv.getContext('experimental-webgl');
        if(!gl)return false;
        prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
        if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return false;
        gl.useProgram(prog);
        const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
        const loc=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        U={res:gl.getUniformLocation(prog,'uRes'),t:gl.getUniformLocation(prog,'uT'),s:gl.getUniformLocation(prog,'uS'),h:gl.getUniformLocation(prog,'uHold')};
        cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false;this.stop();document.body.classList.add('no-gl')});
        t0=performance.now(); this.ok=true; return true;
      }catch(e){console.warn('Orb',e);return false}
    },
    to(target,secs){const now=(performance.now()-t0)/1000; sFrom=s; sTo=target; tA=now; tDur=Math.max(.05,secs)},
    hold(on){holdTo=on?1:0},
    freeze(){const now=(performance.now()-t0)/1000; sFrom=s; sTo=s; tA=now; tDur=.05},
    start(){if(!this.ok||running)return; running=true; raf=requestAnimationFrame(frame)},
    stop(){running=false; cancelAnimationFrame(raf)}
  };
})();
