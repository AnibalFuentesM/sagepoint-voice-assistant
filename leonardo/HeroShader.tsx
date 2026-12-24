import { useEffect, useRef } from 'react';

/**
 * Decorative WebGL backdrop: a slow mint/blue aurora over a perspective grid with data pulses
 * running toward the horizon. Raw WebGL (no library) so it adds ~3 KB.
 *
 * Cost control: renders at reduced resolution, pauses when off screen or in a background tab,
 * and draws a single still frame under prefers-reduced-motion. If WebGL is missing, the canvas
 * stays transparent and the CSS gradient behind it shows instead.
 */
const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform float v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/r;vec2 q=(gl_FragCoord.xy-.5*r)/r.y;
  float T=t*.05;
  vec2 w=vec2(fbm(q*1.6+vec2(T,-T)),fbm(q*1.6+vec2(-T*.8,T*1.3)+4.));
  float a=fbm(q*1.2+w*1.7+vec2(0.,T*2.));
  float band=smoothstep(.35,.95,a)*smoothstep(-.55,.25,q.y+.15*sin(q.x*2.+t*.15));
  vec3 mint=vec3(.39,.90,.75),arc=vec3(.20,.82,1.),vio=vec3(.55,.49,1.);
  vec3 col=mix(mint,arc,smoothstep(-.6,.6,q.x+w.x-.5));
  col=mix(col,vio,smoothstep(.55,.95,w.y)*.55);
  vec3 c=col*band*1.0;
  float hz=-.18;
  if(q.y<hz){
    float d=hz-q.y;float z=.32/d;float x=q.x*z;
    vec2 g=vec2(x*2.6,z*2.6+t*1.1);
    vec2 gl=abs(fract(g)-.5);
    float line=max(smoothstep(.45,.5,gl.x),smoothstep(.44,.5,gl.y));
    float fade=smoothstep(0.,.45,d)*smoothstep(7.,1.2,z);
    float lane=floor(g.x);float sp=h(vec2(lane,3.))*1.5+.6;
    float pul=fract(z*.16-t*.22*sp+h(vec2(lane,7.)));
    float pulse=smoothstep(.04,0.,abs(gl.x-.5))*smoothstep(.0,.02,pul)*smoothstep(.12,.0,pul)*step(.55,h(vec2(lane,11.)));
    c+=mint*line*fade*.6+mix(mint,arc,h(vec2(lane,5.)))*pulse*fade*2.4;
  }
  c+=mint*.14*exp(-abs(q.y-hz)*22.)*smoothstep(1.1,0.,abs(q.x));
  float vg=smoothstep(1.25,.2,length(q*vec2(.85,1.1)));
  float hole=1.-.4*exp(-dot(q*vec2(.9,1.6),q*vec2(.9,1.6))*2.2);
  c*=vg*hole*v;
  gl_FragColor=vec4(c+vec3(.006,.012,.011),1.);
}`;

export default function HeroShader({ className = '', intensity = 1 }: { className?: string; intensity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, 'r');
    const uT = gl.getUniformLocation(prog, 't');
    const uV = gl.getUniformLocation(prog, 'v');

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Half resolution on big screens is invisible behind a blur-soft aurora and halves the cost.
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * (window.innerWidth > 1100 ? 0.5 : 0.6);
    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    let raf = 0;
    let visible = true;
    const start = performance.now() - 12000;
    const draw = (now: number) => {
      resize();
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, (now - start) / 1000);
      gl.uniform1f(uV, intensity);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      draw(now);
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf && visible && !document.hidden && !reduce) raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(canvas);
    const onVis = () => kick();
    document.addEventListener('visibilitychange', onVis);
    const onResize = () => reduce && draw(start + 20000);
    window.addEventListener('resize', onResize, { passive: true });

    if (reduce) draw(start + 20000);
    else kick();
    canvas.dataset.ready = '1';

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', onResize);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [intensity]);

  return <canvas ref={ref} className={`hero-shader ${className}`} aria-hidden="true" />;
}
