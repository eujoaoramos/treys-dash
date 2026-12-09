"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Peça 3D iridescente do login (inspirada em pedras opala): uma esfera
 * deformada por ruído que "respira" devagar, com reflexos que mudam de cor
 * conforme o ângulo — azul, lilás, rosa e pêssego.
 *
 * Cuidados de desempenho:
 * - three.js é carregado só aqui, depois do formulário (import dinâmico);
 * - menos polígonos e resolução limitada no celular;
 * - pausa quando a aba não está visível ou o elemento sai da tela;
 * - com "reduzir movimento" ativado, desenha um quadro só, parado;
 * - se o aparelho não tiver WebGL, mostra uma versão em CSS.
 */
export function OpalOrb({ className = "" }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = window.matchMedia("(max-width: 767px)").matches;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        setFallback(true);
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
      renderer.setClearColor(0x000000, 0);
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 0, 4.2);

      const geometry = new THREE.IcosahedronGeometry(1, small ? 40 : 72);
      const uniforms = {
        uTime: { value: 0 },
        uAmp: { value: 0.085 },
      };
      const material = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
      });
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const resize = () => {
        const w = mount.clientWidth || 1;
        const h = mount.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(mount);

      // inclinação: segue o mouse no computador e o giroscópio no celular
      const target = { x: 0, y: 0 };
      const onPointer = (e: PointerEvent) => {
        target.x = (e.clientY / window.innerHeight - 0.5) * 0.5;
        target.y = (e.clientX / window.innerWidth - 0.5) * 0.7;
      };
      const onTilt = (e: DeviceOrientationEvent) => {
        if (e.beta == null || e.gamma == null) return;
        target.x = Math.max(-0.4, Math.min(0.4, (e.beta - 45) / 90));
        target.y = Math.max(-0.5, Math.min(0.5, e.gamma / 60));
      };
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("deviceorientation", onTilt, { passive: true });

      let raf = 0;
      let visible = true;
      const clock = new THREE.Clock();
      const frame = () => {
        const t = clock.getElapsedTime();
        uniforms.uTime.value = t;
        mesh.rotation.y += (target.y + t * 0.12 - mesh.rotation.y) * 0.04;
        mesh.rotation.x += (target.x - mesh.rotation.x) * 0.04;
        mesh.position.y = Math.sin(t * 0.8) * 0.05;
        renderer.render(scene, camera);
        if (visible && !reduceMotion) raf = requestAnimationFrame(frame);
      };

      const start = () => {
        cancelAnimationFrame(raf);
        if (reduceMotion) {
          uniforms.uTime.value = 2.5;
          renderer.render(scene, camera);
        } else {
          raf = requestAnimationFrame(frame);
        }
      };
      const onVisibility = () => {
        visible = document.visibilityState === "visible";
        if (visible) start();
        else cancelAnimationFrame(raf);
      };
      document.addEventListener("visibilitychange", onVisibility);
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && document.visibilityState === "visible";
        if (visible) start();
        else cancelAnimationFrame(raf);
      });
      io.observe(mount);
      start();
      mount.dataset.ready = "true";

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("deviceorientation", onTilt);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      {/* brilho atrás da peça */}
      <div className="pointer-events-none absolute inset-[18%] rounded-full bg-[radial-gradient(circle,rgba(167,139,250,0.35),rgba(125,211,252,0.12)_45%,transparent_70%)] blur-2xl" />
      {fallback ? (
        <div className="absolute inset-[22%] animate-[orb-float_6s_ease-in-out_infinite] brand-mark" />
      ) : (
        <div
          ref={mountRef}
          className="absolute inset-0 opacity-0 transition-opacity duration-1000 data-[ready=true]:opacity-100"
        />
      )}
    </div>
  );
}

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const VERTEX = /* glsl */ `
uniform float uTime;
uniform float uAmp;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
varying vec3 vPos;
${NOISE}
float field(vec3 p){
  return snoise(p*0.8 + vec3(0.0, uTime*0.15, uTime*0.1))*0.8
       + snoise(p*1.6 - vec3(uTime*0.08))*0.2;
}
void main(){
  vec3 p = position;
  float n = field(p);
  vec3 displaced = p + normal * n * uAmp;
  // normal aproximada pela diferença do campo em dois vizinhos
  vec3 t1 = normalize(cross(normal, vec3(0.0,1.0,0.0) + 0.001));
  vec3 t2 = normalize(cross(normal, t1));
  float e = 0.02;
  vec3 a = (p + t1*e); a += normal * field(a) * uAmp;
  vec3 b = (p + t2*e); b += normal * field(b) * uAmp;
  vec3 nrm = normalize(cross(a - displaced, b - displaced));
  if (dot(nrm, normal) < 0.0) nrm = -nrm;
  vec4 world = modelMatrix * vec4(displaced, 1.0);
  vNormal = normalize(mat3(modelMatrix) * nrm);
  vView = normalize(cameraPosition - world.xyz);
  vNoise = n;
  vPos = p;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
varying vec3 vPos;
${NOISE}
// paleta tipo "filme fino" (bolha de sabão / opala)
vec3 iris(float t){
  return 0.5 + 0.5*cos(6.28318*(vec3(1.0,1.0,1.0)*t + vec3(0.0,0.33,0.67)));
}
void main(){
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 2.2);

  // corpo leitoso, azul-gelo, como a opala
  vec3 milk = mix(vec3(0.36,0.55,0.72), vec3(0.78,0.88,0.97), ndv);

  // "fogo" da opala: manchas de cor que aparecem e somem com o ângulo
  float flake = snoise(vec3(vPos.x*1.6, vPos.y*3.0, vPos.z*1.6) + vec3(uTime*0.05));
  float fireMask = smoothstep(-0.35, 0.75, flake) * (0.5 + 0.5*fres);
  vec3 fire = iris(ndv*0.9 + vPos.y*0.35 + vPos.x*0.15 + uTime*0.02);
  vec3 base = mix(milk, fire, fireMask*0.7);

  // luz principal de cima (o "holofote") + brilho especular
  vec3 L = normalize(vec3(-0.3, 1.0, 0.6));
  vec3 H = normalize(L + v);
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(n, H), 0.0, 1.0), 140.0);
  float rim = smoothstep(0.55, 1.0, fres);

  vec3 col = base*(0.45 + 0.55*diff) + vec3(1.0)*spec*0.6 + iris(fres*0.8 + 0.1)*rim*0.55;
  col = mix(col, col*0.55, 1.0 - smoothstep(-0.6, 0.2, dot(n, L))); // sombra embaixo
  float alpha = 0.97 - rim*0.15;
  gl_FragColor = vec4(col, alpha);
}`;
