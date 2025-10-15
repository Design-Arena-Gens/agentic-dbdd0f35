import * as THREE from "three";

export function createWaterMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uColorDeep: { value: new THREE.Color(0x204060) },
    uColorShallow: { value: new THREE.Color(0x3fb0ff) },
    uFoamColor: { value: new THREE.Color(0xffffff) },
    uSunDir: { value: new THREE.Vector3(0.5, 1.0, 0.2).normalize() },
  };

  const vertexShader = `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = uv;
      vec3 pos = position;
      float wave = sin((position.x + uTime * 4.0) * 0.05) * 0.6 + cos((position.y + uTime * 2.5) * 0.07) * 0.4;
      pos.z += 0.0; // unused
      pos.y += wave;
      vec4 worldPos = modelMatrix * vec4(pos, 1.0);
      vWorldPos = worldPos.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `;

  const fragmentShader = `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    uniform float uTime;
    uniform vec3 uColorDeep;
    uniform vec3 uColorShallow;
    uniform vec3 uFoamColor;
    uniform vec3 uSunDir;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(in vec2 p){
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), u.x),
                 mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), u.x), u.y);
    }

    void main() {
      float depth = clamp((vWorldPos.y - 0.5) * 0.5 + 0.5, 0.0, 1.0);
      vec3 base = mix(uColorDeep, uColorShallow, depth);
      float n = noise(vUv * 40.0 + uTime * 0.15);
      float foam = smoothstep(0.65, 0.95, n);
      vec3 color = mix(base, uFoamColor, foam * 0.2);
      // cheap specular
      vec3 N = normalize(vec3(0.0, 1.0, 0.0));
      vec3 V = normalize(cameraPosition - vWorldPos);
      vec3 L = normalize(uSunDir);
      vec3 H = normalize(V + L);
      float spec = pow(max(dot(N, H), 0.0), 64.0) * 0.3;
      color += spec;
      gl_FragColor = vec4(color, 0.9);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
  });
  material.extensions.derivatives = true as any;
  return material;
}
