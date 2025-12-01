
import React, { useRef, useMemo, useState, useEffect, useLayoutEffect } from 'react';
import { useFrame, extend } from '@react-three/fiber';
import * as THREE from 'three';
import { ObstacleShape, GameState, GAME_CONSTANTS, ObstacleBehavior } from '../types';
import { WindShaderMaterial, FloorShaderMaterial } from './GameMaterials';

// Register custom shaders with React Three Fiber
extend({ WindShaderMaterial, FloorShaderMaterial });

// Define Types for custom elements to be used in JSX
const WindMat = 'windShaderMaterial' as any;
const FloorMat = 'floorShaderMaterial' as any;

interface PlayerProps {
  color: string;
  lane: number;
  gameState: GameState;
  isDamaged?: boolean;
}

interface ObstacleProps {
  id: number; 
  initialPosition: THREE.Vector3;
  color: string;
  shape: ObstacleShape;
  behavior?: ObstacleBehavior;
  scale?: number;
  baseOpacity?: number; 
  onRegister: (id: number, mesh: THREE.Mesh) => void;
}

interface FloorProps {
  color: string;
  accentColor: string;
  speed: number;
  gameState: GameState;
}

// --- VISUAL EFFECTS ---

const Explosion = ({ position, color }: { position: THREE.Vector3, color: string }) => {
  const count = 40;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  const particles = useMemo(() => {
    return new Array(count).fill(0).map(() => ({
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      ),
      position: new THREE.Vector3(0, 0, 0),
      scale: Math.random() * 0.4 + 0.1,
      rotation: new THREE.Vector3(Math.random(), Math.random(), Math.random())
    }));
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    particles.forEach((p, i) => {
      p.position.x += p.velocity.x * delta;
      p.position.y += p.velocity.y * delta;
      p.position.z += p.velocity.z * delta;
      p.velocity.y -= delta * 5;
      p.rotation.x += p.velocity.z * delta;
      p.scale = Math.max(0, p.scale - delta * 0.5);
      dummy.position.copy(p.position);
      dummy.rotation.set(p.rotation.x, p.rotation.y, p.rotation.z);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} position={position}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={color} />
    </instancedMesh>
  );
};

interface LaneDashParticlesProps {
  position: THREE.Vector3;
  color: string;
  direction: number;
}

const LaneDashParticles: React.FC<LaneDashParticlesProps> = ({ position, color, direction }) => {
   const count = 10;
   const meshRef = useRef<THREE.InstancedMesh>(null);
   const dummy = useMemo(() => new THREE.Object3D(), []);
   const particles = useMemo(() => {
     return new Array(count).fill(0).map((_, i) => ({
       x: (Math.random() - 0.5) * 0.5,
       y: (Math.random() - 0.5) * 0.5,
       z: (Math.random() - 0.5) * 0.5,
       speed: Math.random() * 2 + 2,
       life: 1.0,
       delay: i * 0.05
     }))
   }, []);

   useFrame((state, delta) => {
      if (!meshRef.current) return;
      particles.forEach((p, i) => {
         if (p.life > 0) {
             p.x += -direction * p.speed * delta;
             p.life -= delta * 3;
         }
         const scale = Math.max(0, p.life * 0.3);
         dummy.position.set(p.x, p.y, p.z);
         dummy.scale.setScalar(scale);
         dummy.updateMatrix();
         meshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      meshRef.current.instanceMatrix.needsUpdate = true;
   });

   return (
     <instancedMesh ref={meshRef} args={[undefined, undefined, count]} position={position}>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} />
     </instancedMesh>
   )
}

// --- COMPONENTS ---

export const Lights = ({ skyColor, groundColor }: { skyColor: string, groundColor: string }) => (
  <>
    {/* Global Ambiance */}
    <ambientLight intensity={0.2} />
    
    {/* Gradient Sky/Ground Light */}
    <hemisphereLight 
      args={[new THREE.Color(skyColor), new THREE.Color(groundColor), 0.5]} 
    />

    {/* Main Sun/Moon */}
    <directionalLight 
      position={[-15, 25, -10]} 
      intensity={1.5} 
      castShadow 
      shadow-bias={-0.0001}
      shadow-mapSize={[1024, 1024]} 
      shadow-camera-left={-20}
      shadow-camera-right={20}
      shadow-camera-top={20}
      shadow-camera-bottom={-20}
    />
  </>
);

export const SpeedParticles = ({ count = 400, color = "#ffffff", speed }: { count?: number, color?: string, speed: number }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      temp.push({
        x: (Math.random() - 0.5) * 80, 
        y: (Math.random() - 0.5) * 40, 
        z: Math.random() * -100 - 10,
        len: Math.random() * 20 + 10,
        speedOffset: Math.random() * 0.3 + 0.9
      });
    }
    return temp;
  }, [count]);

  useFrame((state, delta) => {
      if (!mesh.current) return;
      
      // Lock to world axis (no rotation), but follow camera position
      mesh.current.position.set(state.camera.position.x, state.camera.position.y, state.camera.position.z);
      mesh.current.rotation.set(0, 0, 0);

      const safeSpeed = isNaN(speed) ? GAME_CONSTANTS.INITIAL_SPEED : speed;
      const gameSpeedRatio = safeSpeed / GAME_CONSTANTS.INITIAL_SPEED;
      
      particles.forEach((particle, i) => {
          particle.z += (safeSpeed * particle.speedOffset + 40) * delta;
          
          if (particle.z > 10) { 
            particle.z = -150 - Math.random() * 50; 
            particle.x = (Math.random() - 0.5) * 80; 
            particle.y = (Math.random() - 0.5) * 40;
          }
          
          dummy.position.set(particle.x, particle.y, particle.z);
          // Rotate 90 deg so planes face inward/flat
          dummy.rotation.set(0, Math.PI / 2, 0); 
          dummy.scale.set(particle.len * (gameSpeedRatio * 0.5), 0.05, 1); 
          dummy.updateMatrix();
          mesh.current.setMatrixAt(i, dummy.matrix);
      });
      mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1]} />
      {/* Explicitly enable fog on the custom material instance */}
      <WindMat color={new THREE.Color(color)} opacity={0.3} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={true} />
    </instancedMesh>
  )
};

export const Player: React.FC<PlayerProps> = ({ color, lane, gameState, isDamaged }) => {
  const ref = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const currentX = useRef(0);
  const tiltRef = useRef(0);
  const prevLane = useRef(lane);
  
  const targetColor = useMemo(() => new THREE.Color(), []);
  const [dashEffect, setDashEffect] = useState<{id: number, dir: number} | null>(null);

  useEffect(() => {
      if (lane !== prevLane.current) {
          const dir = lane > prevLane.current ? 1 : -1;
          setDashEffect({ id: Date.now(), dir });
          prevLane.current = lane;
          const timer = setTimeout(() => {
            setDashEffect(null);
          }, 500);
          return () => clearTimeout(timer);
      }
  }, [lane]);

  useFrame((state, delta) => {
    if (!ref.current || !materialRef.current) return;

    // --- Color / Damage Logic ---
    if (isDamaged) {
        const flash = Math.sin(state.clock.elapsedTime * 30);
        if (flash > 0) {
            targetColor.set('#ff0000');
            materialRef.current.opacity = 0.5;
            materialRef.current.transparent = true;
        } else {
            targetColor.set(color);
            materialRef.current.opacity = 0.5;
            materialRef.current.transparent = true;
        }
    } else {
        targetColor.set(color);
        materialRef.current.opacity = 1.0;
        materialRef.current.transparent = false;
    }

    materialRef.current.color.lerp(targetColor, delta * 15);
    materialRef.current.emissive.lerp(targetColor, delta * 15);

    // --- Physics / Movement ---
    const targetX = lane;
    const lerpFactor = Math.min(delta * 18, 1); 
    currentX.current = THREE.MathUtils.lerp(currentX.current, targetX, lerpFactor);
    ref.current.position.x = currentX.current;
    
    // Tilt calculation
    const targetTilt = (currentX.current - targetX) * -1.5;
    tiltRef.current = THREE.MathUtils.lerp(tiltRef.current, targetTilt, delta * 10);

    // --- Idle / Game Loop Animation ---
    if (gameState === GameState.PLAYING) {
        // Bobbing
        ref.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 25) * 0.05; 
        
        // Banking/Rolling
        if (meshRef.current) {
            meshRef.current.rotation.z = tiltRef.current; 
            meshRef.current.rotation.x -= delta * 25; // Forward tumble
        }
        ref.current.visible = true;
    } else if (gameState === GameState.MENU) {
        ref.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
        
        if (meshRef.current) {
            meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
            meshRef.current.rotation.y += delta * 0.5;
            meshRef.current.rotation.z = Math.cos(state.clock.elapsedTime * 0.5) * 0.05;
        }
        ref.current.visible = true;
    } else if (gameState === GameState.GAME_OVER) {
       ref.current.visible = false;
    }
  });

  return (
    <group ref={ref}>
        {/* PLAYER MESH */}
        <mesh ref={meshRef} position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.5, 0.5, 0.5]} />
            <meshStandardMaterial 
            ref={materialRef}
            color={color} 
            emissive={color} 
            emissiveIntensity={1.5} 
            roughness={0.2} 
            metalness={0.8}
            />
        </mesh>

        {/* HEADLIGHT (New Dynamic Lighting) */}
        {gameState === GameState.PLAYING && (
            <spotLight
                position={[0, 0.5, 0.5]}
                target-position={[0, 0, -20]}
                angle={0.6}
                penumbra={0.5}
                intensity={5.0}
                distance={40}
                color={color}
                castShadow
            />
        )}
        
        {/* Glow Light */}
        <pointLight position={[0, 0.5, 0]} intensity={2} distance={4} color={color} />
        
        {gameState === GameState.GAME_OVER && (
            <Explosion position={new THREE.Vector3(0, 0, 0)} color={color} />
        )}

        {dashEffect && (
            <LaneDashParticles 
                key={dashEffect.id} 
                position={new THREE.Vector3(0, 0.5, 0)} 
                color={color} 
                direction={dashEffect.dir} 
            />
        )}
    </group>
  );
};

export const Obstacle: React.FC<ObstacleProps> = React.memo(({ id, initialPosition, color, shape, behavior, baseOpacity, onRegister }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const randomRotationAxis = useRef(new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize());
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const targetColor = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    if (meshRef.current) {
        meshRef.current.position.copy(initialPosition);
        onRegister(id, meshRef.current);
    }
  }, [id, onRegister, initialPosition]);

  useFrame((state, delta) => {
    if (!meshRef.current || !materialRef.current) return;
    
    targetColor.set(color);
    materialRef.current.color.lerp(targetColor, delta * 2);
    materialRef.current.emissive.lerp(targetColor, delta * 2);

    switch(shape) {
        case 'tetrahedron': 
            meshRef.current.rotation.x += delta * 4;
            meshRef.current.rotation.y += delta * 4;
            break;
        case 'icosahedron': 
            meshRef.current.rotateOnAxis(randomRotationAxis.current, delta * 5); 
            break;
        case 'cone': 
        case 'spire':
            meshRef.current.rotation.y += delta * 1.5;
            break;
        default: break;
    }

    if (behavior === 'ghost') {
        const base = baseOpacity || 0.5;
        const flicker = 0.5 + Math.sin(state.clock.elapsedTime * 15 + id) * 0.5;
        materialRef.current.opacity = base * (0.6 + 0.4 * flicker);
    }
  });

  const getGeometry = () => {
    switch (shape) {
      case 'sphere': return <sphereGeometry args={[0.5, 32, 32]} />;
      case 'cone': return <coneGeometry args={[0.6, 1.4, 32]} />;
      case 'cylinder': return <cylinderGeometry args={[0.5, 0.5, 1.4, 32]} />;
      case 'tetrahedron': return <tetrahedronGeometry args={[0.7]} />; 
      case 'icosahedron': return <icosahedronGeometry args={[0.6]} />; 
      case 'monolith': return <boxGeometry args={[1.6, 7.0, 1.6]} />; 
      case 'spire': return <coneGeometry args={[0.2, 5.0, 8]} />; 
      case 'box': default: return <boxGeometry args={[1.0, 1.0, 1.0]} />;
    }
  };

  const getMaterialProps = () => {
      const props: any = { emissiveIntensity: 1.0, roughness: 0.1, metalness: 0.8 }; 
      if (shape === 'monolith') { props.emissiveIntensity = 0.8; props.roughness = 0.0; props.metalness = 0.1; }
      if (shape === 'spire') { props.emissiveIntensity = 0.5; props.roughness = 0.5; props.metalness = 0.5; }
      if (shape === 'icosahedron') { props.emissiveIntensity = 2.0; props.opacity = 0.9; props.transparent = true; }
      if (shape === 'box') { props.opacity = 0.9; props.transparent = true; }
      if (behavior === 'ghost') { props.transparent = true; props.emissiveIntensity = 0.9; }
      if (behavior === 'wraith') { props.transparent = true; props.opacity = 0.8; }
      return props;
  };

  return (
      <mesh ref={meshRef} castShadow receiveShadow>
          {getGeometry()}
          <meshStandardMaterial ref={materialRef} color={color} {...getMaterialProps()} />
      </mesh>
  );
});

export const Floor: React.FC<FloorProps> = ({ color, accentColor, speed, gameState }) => {
  const materialRef = useRef<any>(null);
  const offset = useRef(0);

  useFrame((state, delta) => {
    if (!materialRef.current) return;
    
    let currentSpeed = speed;
    if (gameState === GameState.MENU) currentSpeed = 15;
    if (gameState === GameState.GAME_OVER || gameState === GameState.PAUSED) currentSpeed = 0;

    // Use -= to move texture towards camera (forward motion)
    offset.current -= currentSpeed * delta;
    
    if (materialRef.current.uniforms) {
        materialRef.current.uniforms.offset.value = offset.current;
        materialRef.current.uniforms.color.value.lerp(new THREE.Color(color), delta * 2);
        materialRef.current.uniforms.accentColor.value.lerp(new THREE.Color(accentColor), delta * 2);
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]} receiveShadow>
      <planeGeometry args={[100, 400]} />
      {/* Explicitly enable fog on the custom material instance */}
      <FloorMat ref={materialRef} color={new THREE.Color(color)} accentColor={new THREE.Color(accentColor)} fog={true} />
    </mesh>
  );
};

export const TunnelBoundaries = () => {
    return (
        <group>
            {/* Dashed lines to delineate the play area from the "void" */}
            {/* Left Boundary */}
            <mesh position={[-6, 0, -20]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.2, 400]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.1} />
            </mesh>
            
            {/* Right Boundary */}
            <mesh position={[6, 0, -20]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.2, 400]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.1} />
            </mesh>

            {/* Subtle outer grids */}
            <gridHelper args={[400, 40, 0x333333, 0x050505]} rotation={[0, 0, Math.PI / 2]} position={[-25, 0, -50]} />
            <gridHelper args={[400, 40, 0x333333, 0x050505]} rotation={[0, 0, Math.PI / 2]} position={[25, 0, -50]} />
        </group>
    );
};
