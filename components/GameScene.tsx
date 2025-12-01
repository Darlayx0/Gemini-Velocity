
import React, { useRef, useMemo, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Environment } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, ChromaticAberration, Noise, ToneMapping } from '@react-three/postprocessing';
import * as THREE from 'three';
import { LevelPreset, GameState, GameMode } from '../types';
import { useGameMechanics } from '../hooks/useGameMechanics';
import { Player, Obstacle, Floor, SpeedParticles, Lights, TunnelBoundaries } from './GameElements';

interface GameSceneProps {
  level: LevelPreset;
  gameState: GameState;
  gameMode: GameMode;
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number) => void;
  onHealthUpdate: (hp: number) => void;
  onDamage: () => void; // New prop
  gameId: number; 
  speedRef?: React.MutableRefObject<number>; // New prop for speedometer
}

// Component to smoothly transition environment colors
const LevelTransition = ({ level, gameState }: { level: LevelPreset, gameState: GameState }) => {
    const targetSky = useMemo(() => new THREE.Color(), []);
    const targetFog = useMemo(() => new THREE.Color(), []);
    
    useFrame((state, delta) => {
        const lerpSpeed = delta * 2.0; 

        targetSky.set(level.theme.colors.sky);
        targetFog.set(level.theme.colors.fog);

        if (state.scene.background instanceof THREE.Color) {
            state.scene.background.lerp(targetSky, lerpSpeed);
        }

        if (state.scene.fog && state.scene.fog instanceof THREE.Fog) {
            state.scene.fog.color.lerp(targetFog, lerpSpeed);
            state.scene.fog.far = THREE.MathUtils.lerp(state.scene.fog.far, level.mechanics.fogDistance, lerpSpeed);
        }

        if (gameState === GameState.MENU) {
            const time = state.clock.getElapsedTime();
            const baseHeight = level.mechanics.cameraHeight;
            const driftX = Math.sin(time * 0.2) * 2;
            const driftY = baseHeight + Math.cos(time * 0.3) * 0.5;
            const baseZ = 7;
            const fovCorrection = Math.max(0, (75 - level.mechanics.cameraFov) * 0.25);
            const targetZ = baseZ + fovCorrection;

            state.camera.position.lerp(new THREE.Vector3(driftX, driftY, targetZ), delta * 1.5);
            const lookY = THREE.MathUtils.mapLinear(baseHeight, 1.6, 10, 1, -2);
            state.camera.lookAt(0, lookY, -30);
        }
    });
    return null;
}

const GameWorld = ({ level, gameState, gameMode, onGameOver, onScoreUpdate, onHealthUpdate, onDamage, gameId, speedRef }: GameSceneProps) => {
  const obstacleRefs = useRef<Map<number, THREE.Mesh>>(new Map());

  const { playerLane, obstacles, currentSpeed, isDamaged } = useGameMechanics(
      gameState, level, gameMode, onGameOver, onScoreUpdate, onHealthUpdate, onDamage, obstacleRefs, gameId, speedRef
  );

  const registerObstacle = useCallback((id: number, mesh: THREE.Mesh) => {
      obstacleRefs.current.set(id, mesh);
  }, []);

  return (
    <>
      <LevelTransition level={level} gameState={gameState} />
      <fog attach="fog" args={[level.theme.colors.fog, 10, level.mechanics.fogDistance]} /> 
      
      {/* Updated Lights with Sky/Ground colors */}
      <Lights skyColor={level.theme.colors.sky} groundColor={level.theme.colors.ground} />
      
      <Environment preset="city" blur={0.6} />
      
      <Player 
        color={level.theme.colors.player} 
        lane={playerLane} 
        gameState={gameState}
        isDamaged={isDamaged} 
      />
      
      {obstacles.map(obs => (
        <Obstacle 
          key={obs.id} 
          id={obs.id}
          initialPosition={new THREE.Vector3(obs.x, obs.y || 0, obs.z)} 
          color={level.theme.colors.obstacle}
          shape={level.theme.shape}
          behavior={level.mechanics.behavior}
          scale={obs.scale} 
          baseOpacity={obs.baseOpacity} 
          onRegister={registerObstacle}
        />
      ))}
      
      <Floor 
        color={level.theme.colors.ground} 
        accentColor={level.theme.colors.accent}
        speed={currentSpeed} 
        gameState={gameState} 
      />

      <TunnelBoundaries />
      
      <SpeedParticles 
        speed={currentSpeed} 
        color={level.theme.colors.sky === "#000000" ? "#ffffff" : level.theme.colors.obstacle} 
      />
      
      {level.mechanics.fogDistance > 100 && (
         <Stars radius={150} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      )}

      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.7} 
            mipmapBlur 
            intensity={0.8} 
            radius={0.5}
        />
        <ToneMapping exposure={1.0} />
        <ChromaticAberration offset={[0.002, 0.002]} radialModulation={false} modulationOffset={0} />
        <Vignette eskil={false} offset={0.1} darkness={0.6} />
        <Noise opacity={0.05} />
      </EffectComposer>
    </>
  );
};

const GameScene: React.FC<GameSceneProps> = (props) => {
  return (
    <div className="w-full h-full">
      <Canvas shadows camera={{ position: [0, props.level.mechanics.cameraHeight, 7], fov: props.level.mechanics.cameraFov }}>
        <color attach="background" args={[props.level.theme.colors.sky]} />
        <GameWorld {...props} />
      </Canvas>
    </div>
  );
};

export default GameScene;
