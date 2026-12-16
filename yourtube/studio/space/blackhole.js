/* A ray-traced black hole. Each pixel's light ray is bent by gravity on its
   way past the hole (units: the event horizon's radius is 1), and picks up
   colour where it crosses the glowing disk of gas, or the starry sky if it
   escapes. Rays that fall inside the horizon stay black. */
export function makeBlackHole(THREE, camera) {
  const uniforms = {
    camPos: { value: new THREE.Vector3(0, 2, 30) },
    camRot: { value: new THREE.Matrix3() },
    tanHalf: { value: Math.tan(20 * Math.PI / 180) },
    aspect: { value: 9 / 16 },
    time: { value: 0 },
    diskIn: { value: 3.0 },
    diskOut: { value: 15.0 },
    diskGain: { value: 0.85 },
    skyRot: { value: new THREE.Matrix3() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
precision highp float;
uniform vec3 camPos; uniform mat3 camRot, skyRot; uniform float tanHalf, aspect, time, diskIn, diskOut, diskGain;
varying vec2 vUv;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.07; a *= 0.5; } return s; }

vec3 starLayer(vec3 d, float scale, float thresh) {
  vec3 p = d * scale;
  vec3 c = floor(p);
  float h = hash(c);
  if (h < thresh) return vec3(0.0);
  vec3 o = vec3(hash(c + 1.7), hash(c + 3.1), hash(c + 5.3)) * 0.7 + 0.15;
  float dist = length(fract(p) - o);
  float b = pow((h - thresh) / (1.0 - thresh), 2.5) * 3.0;
  vec3 tint = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.85, 0.7), hash(c + 9.0));
  return tint * b * smoothstep(0.16, 0.0, dist);
}
vec3 sky(vec3 d) {
  d = skyRot * d;
  vec3 col = starLayer(d, 140.0, 0.975) + starLayer(d, 300.0, 0.985) * 0.8;
  float band = exp(-pow(d.y / 0.16, 2.0));
  float n = fbm(d * 6.0);
  float dust = smoothstep(0.55, 0.72, fbm(d * 11.0 + 4.0)) * exp(-pow(d.y / 0.06, 2.0));
  col += vec3(0.55, 0.5, 0.45) * band * (0.25 + 0.75 * n) * 0.16 * (1.0 - dust * 0.8);
  return col;
}

vec4 disk(vec3 hit, vec3 rd) {
  float r = length(hit.xz);
  float inner = smoothstep(diskIn, diskIn * 1.18, r);
  float outer = 1.0 - smoothstep(diskOut * 0.55, diskOut, r);
  if (inner * outer <= 0.0) return vec4(0.0);
  float phi = atan(hit.z, hit.x);
  float omega = 1.2 / pow(r, 1.5);
  float a = phi + time * omega;
  vec3 q = vec3(cos(a) * 3.0, sin(a) * 3.0, log(r) * 7.0);
  float n = fbm(q + vec3(0.0, 0.0, time * 0.05));
  float streak = fbm(vec3(cos(a) * 9.0, sin(a) * 9.0, log(r) * 26.0));
  float temp = pow(diskIn / r, 0.9);
  vec3 hot = vec3(1.0, 0.86, 0.62), warm = vec3(1.0, 0.48, 0.12), cool = vec3(0.5, 0.12, 0.03);
  vec3 c = mix(cool, mix(warm, hot, smoothstep(0.55, 1.0, temp)), smoothstep(0.15, 0.6, temp));
  // Gas moving toward us looks brighter (relativistic beaming).
  vec3 v = normalize(vec3(-hit.z, 0.0, hit.x)) * sqrt(0.5 / r);
  float beam = pow(clamp(1.0 + dot(v, -rd) * 1.6, 0.25, 3.0), 3.0);
  float dens = (0.45 + 0.75 * n) * (0.7 + 0.5 * streak);
  float I = temp * temp * dens * inner * outer * beam * diskGain;
  float alpha = clamp(dens * inner * outer * (0.55 + temp), 0.0, 1.0);
  return vec4(c * I * 1.35, alpha);
}

void main() {
  vec2 sc = vUv * 2.0 - 1.0;
  vec3 rd = normalize(camRot * vec3(sc.x * tanHalf * aspect, sc.y * tanHalf, -1.0));
  vec3 pos = camPos;
  vec3 vel = rd;
  float h2 = dot(cross(pos, vel), cross(pos, vel));
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  bool fell = false;
  float far = max(length(camPos) * 1.3, 40.0);
  for (int i = 0; i < 260; i++) {
    float r = length(pos);
    if (r < 1.0) { fell = true; break; }
    if (r > far && dot(pos, vel) > 0.0) break;
    float dt = clamp(0.09 * (r - 0.85), 0.025, 2.5);
    vec3 prev = pos;
    vel += -1.5 * h2 * pos / pow(r, 5.0) * dt;
    pos += vel * dt;
    if (prev.y * pos.y < 0.0) {
      float f = prev.y / (prev.y - pos.y);
      vec4 d = disk(mix(prev, pos, f), normalize(vel));
      col += (1.0 - alpha) * d.rgb * d.a;
      alpha += (1.0 - alpha) * d.a;
      if (alpha > 0.995) break;
    }
  }
  if (!fell) col += (1.0 - alpha) * sky(normalize(vel));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    scene,
    camera: ortho,
    uniforms,
    update(t) {
      camera.updateMatrixWorld();
      uniforms.camPos.value.copy(camera.position);
      uniforms.camRot.value.setFromMatrix4(camera.matrixWorld);
      uniforms.tanHalf.value = Math.tan(camera.fov * Math.PI / 360);
      uniforms.aspect.value = camera.aspect;
      uniforms.time.value = t;
    },
  };
}
