// Aspas líquidas: duas marcas de citação em 3D, feitas de gotas que se juntam. Desenhadas no próprio navegador, sem biblioteca.
(function () {
  "use strict";
  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `precision highp float;
uniform vec2 uTela; uniform vec4 uB[28]; uniform vec4 uCerca[2]; uniform float uK, uTempo; uniform vec3 uCor, uFundo2, uLuz2; uniform vec2 uLuz;
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h*h*h*k/6.; }
float grupoA(vec3 p){ float d = 1e3; for(int i=0;i<14;i++) d = smin(d, length(p - uB[i].xyz) - uB[i].w, uK); return d; }
float grupoB(vec3 p){ float d = 1e3; for(int i=14;i<28;i++) d = smin(d, length(p - uB[i].xyz) - uB[i].w, uK); return d; }
float lado;
float mapa(vec3 p){ return lado < .5 ? grupoA(p) : grupoB(p); }
vec3 normal(vec3 p, float e){ vec2 k = vec2(1., -1.); return normalize(k.xyy*mapa(p + k.xyy*e) + k.yyx*mapa(p + k.yyx*e) + k.yxy*mapa(p + k.yxy*e) + k.xxx*mapa(p + k.xxx*e)); }
// Estúdio de luz: uma janela grande em cima, uma faixa ao lado e o chão claro.
vec3 estudio(vec3 r){
  float x = r.x + .28 - uLuz.x*.5, y = r.y + uLuz.y*.25;
  float janela = smoothstep(.46, .74, y)*smoothstep(.60, .30, abs(x));
  float faixa = smoothstep(.62, .86, r.x - uLuz.x*.15)*smoothstep(.70, .10, abs(r.y - .02));
  float rodape = smoothstep(-.35, -.95, r.y);
  return mix(uFundo2, vec3(1.), smoothstep(-.2, .8, r.y)*.6) + vec3(1.35)*janela + uLuz2*.95*faixa + uLuz2*.35*rodape;
}
void main(){
  vec2 q = (gl_FragCoord.xy*2. - uTela)/uTela.y;
  vec3 ro = vec3(0., 0., 7.), rd = normalize(vec3(q, 0.) - ro);
  vec4 soma = vec4(0.); float pix = 2./uTela.y;
  for(int g=0; g<2; g++){
    vec4 c = g == 0 ? uCerca[0] : uCerca[1];
    vec3 oc = ro - c.xyz; float b = dot(oc, rd), h = b*b - dot(oc, oc) + c.w*c.w;
    if(h < 0.) continue;
    lado = float(g); h = sqrt(h); float t = max(-b - h, 0.), fim = -b + h, perto = 1e3, tp = t; bool bateu = false;
    for(int i=0;i<56;i++){ float d = mapa(ro + rd*t); if(d < perto){ perto = d; tp = t; } if(d < pix*.35){ bateu = true; break; } t += d*.92; if(t > fim) break; }
    float a = bateu ? 1. : smoothstep(pix*1.6, pix*.35, perto);
    if(a <= 0.) continue;
    vec3 p = ro + rd*(bateu ? t : tp), n = normal(p, .004), v = -rd, r = reflect(rd, n);
    float ndv = max(dot(n, v), 0.), fr = .045 + .955*pow(1. - ndv, 5.);
    vec3 l = normalize(vec3(-.45 + uLuz.x*.8, .85 + uLuz.y*.5, .75));
    float dif = max(dot(n, l)*.5 + .5, 0.); dif *= dif;
    float oc1 = clamp(mapa(p + n*uK*1.1)/(uK*1.1), 0., 1.), fino = clamp(1. + mapa(p - n*uK*1.8)/(uK*1.8), 0., 1.);
    vec3 sombra = uCor*uCor*vec3(.78, .30, .55) + uLuz2*vec3(.10, .0, .06), claro = uCor + vec3(.0, .16, .03);
    vec3 cor = mix(sombra, claro, smoothstep(.05, .85, dif)*mix(.55, 1., oc1));
    cor += uLuz2*fino*.22 + uLuz2*vec3(1., .75, .8)*pow(1. - ndv, 2.2)*.42*(.4 + .6*dif);
    vec3 e = estudio(r); float brilho = max(max(e.r, e.g), e.b) - 1.;
    cor = mix(cor, min(e, vec3(1.)), fr*.55); cor = mix(cor, vec3(1., .985, .97), clamp(max(e.g - 1., 0.)*(.62 + fr), 0., .95));
    cor = min(cor, vec3(1.));
    soma += vec4(cor, 1.)*a*(1. - soma.a);
  }
  gl_FragColor = soma;
}`;
  // Uma vírgula de aspas: cabeça redonda e cauda que afina e se curva. x, y, z, raio.
  const N = 7, VIRGULA = Array.from({ length: N }, (_, i) => {
    const u = i / (N - 1), v = 1 - u, bez = (a, b, c, d) => v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
    return [bez(.03, -.30, -.26, .13), bez(-.24, -.06, .36, .47), u * .16, .038 + .235 * Math.pow(v, 1.15)];
  });
  const suave = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  class Aspas {
    constructor(tela, o = {}) {
      this.c = tela; this.o = o; this.q = o.qualidade || 1; this.lento = 0; this.onda = 0; this.yaw = 0; this.pitch = 0;
      const gl = this.gl = tela.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
      if (!gl) return;
      const pr = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); return; } gl.attachShader(pr, x); }
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return; }
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      this.u = {}; for (const n of ["uTela", "uB", "uCerca", "uK", "uTempo", "uCor", "uFundo2", "uLuz2", "uLuz"]) this.u[n] = gl.getUniformLocation(pr, n);
      gl.uniform3fv(this.u.uCor, o.cor || [1, .29, .07]); gl.uniform3fv(this.u.uFundo2, o.fundo || [.93, .90, .95]); gl.uniform3fv(this.u.uLuz2, o.luz || [1, .42, .55]);
      this.b = new Float32Array(N * 16); this.cerca = new Float32Array(8); this.ok = true; this.medir();
      tela.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.ok = false; });
    }
    medir() {
      if (!this.gl) return;
      this.W = this.c.clientWidth || 1; this.H = this.c.clientHeight || 1;
      const d = Math.min(devicePixelRatio || 1, 1.75) * this.q; this.c.width = Math.max(2, Math.round(this.W * d)); this.c.height = Math.max(2, Math.round(this.H * d));
      this.gl.viewport(0, 0, this.c.width, this.c.height); this.gl.uniform2f(this.u.uTela, this.c.width, this.c.height);
    }
    // e: { esq:[x,y], dir:[x,y], alt (altura em px), forma 0..1, mouse:[-1..1,-1..1], abre (espalha as gotas) }
    quadro(t, e) {
      if (!this.ok) return;
      const dt = Math.min(60, t - (this.t0 ?? t)); this.t0 = t;
      if (dt > 26) { if (++this.lento > 24 && this.q > .45) { this.q *= .8; this.lento = 0; this.medir(); } } else if (this.lento) this.lento -= .5;
      const k = 1 - Math.exp(-dt / 160), s = t / 1000, u = 2 / this.H, asp = this.W / this.H, esc = e.alt * u / 1.06;
      this.yaw += ((e.mouse[0] || 0) * .75 - this.yaw) * k; this.pitch += ((e.mouse[1] || 0) * .5 - this.pitch) * k; this.onda *= Math.exp(-dt / 420);
      const { b, cerca } = this;
      for (let g = 0; g < 2; g++) {
        const c = g ? e.dir : e.esq, cx = c[0] * u - asp, cy = 1 - c[1] * u, sinal = g ? -1 : 1;
        const yaw = this.yaw + Math.sin(s * .7 + g * 2) * .13, pit = this.pitch + Math.sin(s * .9 + g) * .08, cy1 = Math.cos(yaw), sy1 = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
        const flutua = Math.sin(s * 1.1 + g * 1.7) * .025 * esc;
        let mx = 0, my = 0, mz = 0;
        for (let i = 0; i < N * 2; i++) {
          const v = VIRGULA[i % N], n = g * N * 2 + i, par = (i < N ? -.39 : .39);
          const o1 = Math.sin(s * 2.3 + n * 1.9) * (.008 + this.onda * .06), o2 = Math.cos(s * 2 + n * 2.7) * (.008 + this.onda * .06);
          let x = v[0] * sinal + par + o1, y = v[1] * sinal + o2, z = v[2] + Math.sin(s * 1.6 + n) * this.onda * .08, r = v[3] * (1 + Math.sin(s * 3 + n * 1.3) * (.012 + this.onda * .08));
          [x, z] = [x * cy1 + z * sy1, z * cy1 - x * sy1]; [y, z] = [y * cp + z * sp, z * cp - y * sp];
          const f = suave(e.forma * 1.7 - ((n * 11) % 28) / 28 * .7), longe = 1 - f;
          const ang = n * 2.4 + s * .25, raio = (1.0 + ((n * 5) % 7) / 7 * 1.5) * longe;
          x = x * esc * f + (x * esc + Math.cos(ang) * raio * (e.abre || 1)) * longe; y = y * esc * f + (y * esc + Math.sin(ang * 1.3) * raio * .62 * (e.abre || 1)) * longe; z = z * esc;
          r = (r + (.05 + ((n * 13) % 9) / 9 * .13 - r) * longe) * esc;
          b[n * 4] = cx + x; b[n * 4 + 1] = cy + y + flutua; b[n * 4 + 2] = z; b[n * 4 + 3] = r; mx += b[n * 4]; my += b[n * 4 + 1]; mz += z;
        }
        mx /= N * 2; my /= N * 2; mz /= N * 2; let R = 0;
        for (let n = g * N * 2; n < (g + 1) * N * 2; n++) R = Math.max(R, Math.hypot(b[n * 4] - mx, b[n * 4 + 1] - my, b[n * 4 + 2] - mz) + b[n * 4 + 3]);
        cerca.set([mx, my, mz, R * 1.04 + .01], g * 4);
      }
      const gl = this.gl;
      gl.uniform4fv(this.u.uB, b); gl.uniform4fv(this.u.uCerca, cerca); gl.uniform1f(this.u.uK, .15 * esc); gl.uniform2f(this.u.uLuz, e.mouse[0] || 0, -(e.mouse[1] || 0));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    soltar() { this.ok = false; this.gl?.getExtension("WEBGL_lose_context")?.loseContext(); }
  }
  window.Aspas = Aspas;
})();
