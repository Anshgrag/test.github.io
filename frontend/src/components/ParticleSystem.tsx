import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../stores/useStore';

const PARTICLE_COUNT = 15000;

const vertexShader = `
  uniform float uTime;
  uniform vec3 uForceCenter;
  uniform float uForceStrength;
  uniform int uGestureType; // 0=none, 1=open, 2=fist, 3=pinch
  uniform vec3 uForceCenter2;
  uniform float uForceStrength2;
  uniform int uGestureType2; // Same as above for right hand

  attribute vec3 velocity;
  attribute float size;
  attribute float life;

  varying float vLife;

  // Simple curl noise helper
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
    const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy) );
    vec3 x0 = v - i + dot(i, C.xxx) ;
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min( g.xyz, l.zxy );
    vec3 i2 = max( g.xyz, l.zxy );
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute( permute( permute(
               i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
             + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
             + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
    float n_ = 0.142857142857;
    vec3  ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_ );
    vec4 x = x_ *ns.x + ns.yyyy;
    vec4 y = y_ *ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4( x.xy, y.xy );
    vec4 b1 = vec4( x.zw, y.zw );
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
    vec3 p0 = vec3(a0.xy,h.x);
    vec3 p1 = vec3(a0.zw,h.y);
    vec3 p2 = vec3(a1.xy,h.z);
    vec3 p3 = vec3(a1.zw,h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
  }

  void main() {
    vLife = life;
    vec3 pos = position;

    // Orbital movement
    float radius = length(pos.xz);
    float angle = atan(pos.z, pos.x) + uTime * 0.1 * (1.0/radius);
    vec3 orbitPos = vec3(cos(angle) * radius, pos.y, sin(angle) * radius);

    // Noise
    float noise = snoise(orbitPos * 0.5 + uTime * 0.2);
    orbitPos += normalize(orbitPos) * noise * 0.5;

    // Forces
    vec3 dirToCenter = uForceCenter - orbitPos;
    float distToCenter = length(dirToCenter);

    if (distToCenter < 15.0 && uGestureType > 0) {
      if (uGestureType == 1) { // Open: Expand
        orbitPos -= normalize(dirToCenter) * (15.0 - distToCenter) * uForceStrength * 0.2;
      } else if (uGestureType == 2) { // Fist: Compress
        orbitPos += normalize(dirToCenter) * (15.0 - distToCenter) * uForceStrength * 0.3;
      } else if (uGestureType == 3) { // Pinch: Vortex
        vec3 tangent = cross(normalize(dirToCenter), vec3(0.0, 1.0, 0.0));
        orbitPos += tangent * (15.0 - distToCenter) * uForceStrength * 0.5;
        orbitPos += normalize(dirToCenter) * uForceStrength * 0.1;
      }
    }

    // Hand 2 Logic
    vec3 dirToCenter2 = uForceCenter2 - orbitPos;
    float distToCenter2 = length(dirToCenter2);

    if (distToCenter2 < 15.0 && uGestureType2 > 0) {
      if (uGestureType2 == 1) { // Open: Expand
        orbitPos -= normalize(dirToCenter2) * (15.0 - distToCenter2) * uForceStrength2 * 0.2;
      } else if (uGestureType2 == 2) { // Fist: Compress
        orbitPos += normalize(dirToCenter2) * (15.0 - distToCenter2) * uForceStrength2 * 0.3;
      } else if (uGestureType2 == 3) { // Pinch: Vortex
        vec3 tangent = cross(normalize(dirToCenter2), vec3(0.0, 1.0, 0.0));
        orbitPos += tangent * (15.0 - distToCenter2) * uForceStrength2 * 0.5;
        orbitPos += normalize(dirToCenter2) * uForceStrength2 * 0.1;
      }
    }

    // Shockwave interaction (if both hands are pinching close to each other)
    if (uGestureType == 3 && uGestureType2 == 3 && distance(uForceCenter, uForceCenter2) < 10.0) {
      vec3 midPoint = (uForceCenter + uForceCenter2) * 0.5;
      float distToMid = distance(orbitPos, midPoint);
      if (distToMid < 25.0) {
         orbitPos -= normalize(orbitPos - midPoint) * (25.0 - distToMid) * 0.4;
      }
    }

    vec4 mvPosition = modelViewMatrix * vec4(orbitPos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = size * (30.0 / -mvPosition.z);
  }
`;

const fragmentShader = `
  varying float vLife;

  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;

    // Soft glow
    float alpha = 1.0 - (d * 2.0);
    alpha = pow(alpha, 1.5);

    vec3 color = mix(vec3(0.0, 1.0, 0.8), vec3(0.6, 0.0, 1.0), vLife);
    gl_FragColor = vec4(color, alpha * 0.6);
  }
`;

export const ParticleSystem = () => {
  const meshRef = useRef<THREE.Points>(null);
  const leftHand = useStore(state => state.leftHand);
  const rightHand = useStore(state => state.rightHand);
  const mode = useStore(state => state.mode);

  const particles = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const lives = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const radius = 5 + Math.random() * 45;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 5 * (1 - radius/50);

      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * radius;

      velocities[i * 3] = 0;
      velocities[i * 3 + 1] = 0;
      velocities[i * 3 + 2] = 0;

      sizes[i] = Math.random() * 2.0 + 0.5;
      lives[i] = Math.random();
    }

    return { positions, velocities, sizes, lives };
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uForceCenter: { value: new THREE.Vector3(0, 0, 0) },
    uForceStrength: { value: 0 },
    uGestureType: { value: 0 }, // 0: none, 1: open, 2: fist, 3: pinch
    uForceCenter2: { value: new THREE.Vector3(0, 0, 0) },
    uForceStrength2: { value: 0 },
    uGestureType2: { value: 0 }
  }), []);

  useFrame((state) => {
    if (!meshRef.current) return;

    const material = meshRef.current.material as THREE.ShaderMaterial;
    material.uniforms.uTime.value = state.clock.elapsedTime;

    // Very basic mapping of left hand to 3D space
    if (leftHand) {
      // Map 0-1 from screen to rough 3D coordinates.
      const x = (leftHand.x - 0.5) * 40;
      const y = (leftHand.y - 0.5) * -30;
      const z = (leftHand.z) * -20;

      material.uniforms.uForceCenter.value.set(x, y, z);

      let type = 0;
      let strength = 0;

      if (leftHand.isPinching) {
        type = 3;
        strength = 1.0;
      } else if (leftHand.gestureType === 'open') {
        type = 1;
        strength = leftHand.openness;
      } else if (leftHand.gestureType === 'fist') {
        type = 2;
        strength = leftHand.fistStrength;
      }

      material.uniforms.uGestureType.value = type;
      material.uniforms.uForceStrength.value = THREE.MathUtils.lerp(material.uniforms.uForceStrength.value, strength, 0.1);
    } else {
      material.uniforms.uGestureType.value = 0;
      material.uniforms.uForceStrength.value = THREE.MathUtils.lerp(material.uniforms.uForceStrength.value, 0, 0.1);
    }

    if (rightHand) {
      const x = (rightHand.x - 0.5) * 40;
      const y = (rightHand.y - 0.5) * -30;
      const z = (rightHand.z) * -20;

      material.uniforms.uForceCenter2.value.set(x, y, z);

      let type = 0;
      let strength = 0;

      if (rightHand.isPinching) {
        type = 3;
        strength = 1.0;
      } else if (rightHand.gestureType === 'open') {
        type = 1;
        strength = rightHand.openness;
      } else if (rightHand.gestureType === 'fist') {
        type = 2;
        strength = rightHand.fistStrength;
      }

      material.uniforms.uGestureType2.value = type;
      material.uniforms.uForceStrength2.value = THREE.MathUtils.lerp(material.uniforms.uForceStrength2.value, strength, 0.1);
    } else {
      material.uniforms.uGestureType2.value = 0;
      material.uniforms.uForceStrength2.value = THREE.MathUtils.lerp(material.uniforms.uForceStrength2.value, 0, 0.1);
    }

    if (mode === 'exhibition' && !leftHand && !rightHand) {
      // Idle mode slight interactions
      material.uniforms.uForceCenter.value.set(
        Math.cos(state.clock.elapsedTime * 0.5) * 20,
        Math.sin(state.clock.elapsedTime * 0.3) * 5,
        Math.sin(state.clock.elapsedTime * 0.5) * 20
      );
      material.uniforms.uGestureType.value = 1; // gentle push
      material.uniforms.uForceStrength.value = Math.sin(state.clock.elapsedTime) * 0.2 + 0.2;
    }
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[particles.positions, 3]} />
        <bufferAttribute attach="attributes-velocity" args={[particles.velocities, 3]} />
        <bufferAttribute attach="attributes-size" args={[particles.sizes, 1]} />
        <bufferAttribute attach="attributes-life" args={[particles.lives, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};
