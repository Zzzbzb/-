
import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ShapeType, InteractionState } from '../types';
import { generateParticles } from '../constants';

interface ParticleSceneProps {
  activeShape: ShapeType;
  color: string;
  interaction: InteractionState;
}

// Custom Shader for delicate, glowing particles
const ParticleShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color() },
    uPixelRatio: { value: typeof window !== 'undefined' ? window.devicePixelRatio : 2.0 }
  },
  vertexShader: `
    uniform float uTime;
    uniform float uPixelRatio;
    attribute float size;
    varying vec3 vPosition;
    varying float vDistance;

    void main() {
      vPosition = position;
      // Calculate distance from center for gradient
      vDistance = length(position);
      
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      
      // Size attenuation based on depth
      gl_PointSize = 40.0 * (1.0 / -mvPosition.z) * uPixelRatio;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    varying float vDistance;

    void main() {
      // Circular soft particle
      vec2 center = gl_PointCoord - vec2(0.5);
      float dist = length(center);
      if (dist > 0.5) discard;

      // Soft glow edge
      float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
      
      // Gradient: White center, Colored edges (Volumetric look)
      // Mix based on distance from object center (vDistance)
      // Closer to 0 (center of heart/flower) = Whiter
      float whiteMix = smoothstep(5.0, 0.0, vDistance); 
      vec3 finalColor = mix(uColor, vec3(1.0, 1.0, 1.0), whiteMix * 0.8);

      gl_FragColor = vec4(finalColor, alpha * 0.8); 
    }
  `
};

const Particles: React.FC<ParticleSceneProps> = ({ activeShape, color, interaction }) => {
  const meshRef = useRef<THREE.Points>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  
  // Memoize geometry generation
  const positions = useMemo(() => generateParticles(activeShape), [activeShape]);
  const originalPositions = useMemo(() => positions.slice(), [positions]);

  // Pre-calculate normalized direction vectors for diffusion/explosion effect
  const directions = useMemo(() => {
    const dirs = new Float32Array(positions.length);
    for (let i = 0; i < positions.length / 3; i++) {
        const x = positions[i * 3];
        const y = positions[i * 3 + 1];
        const z = positions[i * 3 + 2];
        // simple normalization logic is done inside the frame loop for dynamic shapes,
        // but for static explosion based on origin we can prep randomness here
        dirs[i] = Math.random(); // Random speed factor per particle
    }
    return dirs;
  }, [positions]);

  // Initial random offsets for "breathing" life
  const randomOffsets = useMemo(() => {
    const offsets = new Float32Array(positions.length / 3);
    for(let i=0; i<offsets.length; i++) offsets[i] = Math.random() * Math.PI * 2;
    return offsets;
  }, [positions]);

  useFrame((state) => {
    if (!meshRef.current) return;
    
    const time = state.clock.getElapsedTime();
    const positionsAttribute = meshRef.current.geometry.attributes.position;
    
    const targetScale = interaction.scale;
    const chaos = interaction.dispersion;

    for (let i = 0; i < positions.length / 3; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      const ox = originalPositions[ix];
      const oy = originalPositions[iy];
      const oz = originalPositions[iz];

      const cx = positionsAttribute.array[ix];
      const cy = positionsAttribute.array[iy];
      const cz = positionsAttribute.array[iz];

      // Breathing animation (always active)
      const breathing = Math.sin(time * 2 + randomOffsets[i]) * 0.05;
      
      // 1. Apply Scale
      let tx = ox * targetScale;
      let ty = oy * targetScale;
      let tz = oz * targetScale;

      // Add breathing to target
      tx += tx * breathing;
      ty += ty * breathing;
      tz += tz * breathing;

      // 2. Apply Dispersion (Diffusion + Shaking)
      // When shaking head, particles should fly OUTWARD (Diffusion) and VIBRATE (Shake)
      if (chaos > 0.01) {
        // Calculate outward direction from center (0,0,0)
        // Avoid divide by zero
        const dist = Math.sqrt(ox*ox + oy*oy + oz*oz) || 0.001;
        const nx = ox / dist;
        const ny = oy / dist;
        const nz = oz / dist;

        // Diffusion: Push out based on original position normal
        const explosionFactor = chaos * 6.0; // Explosion magnitude
        tx += nx * explosionFactor;
        ty += ny * explosionFactor;
        tz += nz * explosionFactor;

        // Shaking/Vibration: Random noise jitter
        const jitter = chaos * 0.5;
        tx += (Math.random() - 0.5) * jitter;
        ty += (Math.random() - 0.5) * jitter;
        tz += (Math.random() - 0.5) * jitter;
      }

      // 3. Smooth Lerp
      // Use a faster lerp when chaos is high for snappy shaking
      const lerpFactor = chaos > 0.1 ? 0.2 : 0.1; 
      positionsAttribute.array[ix] = cx + (tx - cx) * lerpFactor;
      positionsAttribute.array[iy] = cy + (ty - cy) * lerpFactor;
      positionsAttribute.array[iz] = cz + (tz - cz) * lerpFactor;
    }

    positionsAttribute.needsUpdate = true;
    
    // Update Shader Uniforms
    if (shaderRef.current) {
        shaderRef.current.uniforms.uTime.value = time;
        shaderRef.current.uniforms.uColor.value.set(color);
    }

    // Gentle rotation
    meshRef.current.rotation.y = Math.sin(time * 0.1) * 0.2;
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        args={[ParticleShaderMaterial]}
        transparent={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

export const ParticleScene: React.FC<ParticleSceneProps> = (props) => {
  return (
    <Canvas 
      camera={{ position: [0, 0, 12], fov: 60 }} 
      className="w-full h-full"
      gl={{ antialias: true, alpha: false }}
    >
      <color attach="background" args={['#000510']} /> 
      <fog attach="fog" args={['#000510', 10, 40]} />
      <Particles {...props} />
      <OrbitControls enableZoom={true} enablePan={false} maxDistance={20} minDistance={2} />
    </Canvas>
  );
};
