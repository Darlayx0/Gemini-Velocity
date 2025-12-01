
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GameState, GAME_CONSTANTS, LevelPreset, GameMode } from '../types';
import { audioManager } from '../services/audioService';

export interface ObstacleData {
  id: number;
  // Physics data (maintained in ref only usually, but needed here for initial spawn)
  z: number;
  x: number;
  y: number; 
  initialX: number; 
  slideDirection?: number; 
  slideSpeed?: number; // New: Variable slide speed
  scale?: number; 
  baseOpacity?: number; // New: Variable opacity for ghost
  hasHit?: boolean; // New: Track if this specific obstacle has damaged the player
}

export const useGameMechanics = (
  gameState: GameState,
  currentLevel: LevelPreset,
  gameMode: GameMode,
  onGameOver: (score: number) => void,
  onScoreUpdate: (score: number) => void,
  onHealthUpdate: (hp: number) => void, 
  onDamage: () => void, // New callback for UI flash
  obstacleRefs: React.MutableRefObject<Map<number, THREE.Mesh>>,
  gameId: number,
  speedRef?: React.MutableRefObject<number> // Optional ref to sync speed to UI
) => {
  const [playerLane, setPlayerLane] = useState(0);
  const [isDamaged, setIsDamaged] = useState(false); // Visual feedback
  
  // This state is ONLY for mounting/unmounting React Components.
  // Movement is handled by modifying the refs directly.
  const [visualObstacles, setVisualObstacles] = useState<ObstacleData[]>([]);
  
  // The master list of obstacle physics data.
  // We do not render from this. We sync this to obstacleRefs.
  const physicsObstaclesRef = useRef<ObstacleData[]>([]);

  const stateRef = useRef({
    score: 0,
    speed: currentLevel.mechanics.initialSpeed,
    currentSpawnInterval: currentLevel.mechanics.spawnInterval,
    distanceSinceLastSpawn: 0,
    lane: 0,
    gameOver: false,
    isResetting: false,
    totalDistance: 0,
    // Health System
    health: 100,
    regenTimer: 0,
  });

  // Sync Lane State
  useEffect(() => { stateRef.current.lane = playerLane; }, [playerLane]);

  // Audio Engine & Wind
  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      audioManager.startEngine();
      audioManager.startWind();
    } else {
      audioManager.stopEngine();
      audioManager.stopWind();
    }
    return () => {
        audioManager.stopEngine();
        audioManager.stopWind();
    }
  }, [gameState]);

  // HARD RESET EFFECT based on Game ID change
  useEffect(() => {
    if (gameId > 0) {
        setVisualObstacles([]);
        physicsObstaclesRef.current = [];
        obstacleRefs.current.clear();
        setPlayerLane(0);
        setIsDamaged(false);
        onHealthUpdate(100);
        
        stateRef.current = { 
            score: 0, 
            speed: currentLevel.mechanics.initialSpeed, 
            currentSpawnInterval: currentLevel.mechanics.spawnInterval,
            distanceSinceLastSpawn: 0, 
            lane: 0, 
            gameOver: false,
            isResetting: true, 
            totalDistance: 0,
            health: 100,
            regenTimer: 0,
        };
        
        setTimeout(() => { stateRef.current.isResetting = false; }, 50);
    }
  }, [gameId, currentLevel]);

  // Input Handling
  useEffect(() => {
    const handleInput = (direction: 'left' | 'right') => {
      if (gameState !== GameState.PLAYING || stateRef.current.gameOver) return;
      
      const maxLaneIndex = Math.floor(GAME_CONSTANTS.LANE_COUNT / 2);
      const maxPos = maxLaneIndex * GAME_CONSTANTS.LANE_WIDTH;
      const currentLane = stateRef.current.lane;
      
      let nextLane = currentLane;
      if (direction === 'left') {
          nextLane = Math.max(currentLane - GAME_CONSTANTS.LANE_WIDTH, -maxPos);
      } else {
          nextLane = Math.min(currentLane + GAME_CONSTANTS.LANE_WIDTH, maxPos);
      }
      
      if (Math.abs(nextLane - currentLane) > 0.1) {
          stateRef.current.lane = nextLane;
          setPlayerLane(nextLane);
          audioManager.playMove();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') handleInput('left');
      if (e.key === 'ArrowRight' || e.key === 'd') handleInput('right');
    };
    
    const handleTouchStart = (e: TouchEvent) => {
        const touchX = e.touches[0].clientX;
        if (touchX < window.innerWidth / 2) handleInput('left');
        else handleInput('right');
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart);
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('touchstart', handleTouchStart);
    };
  }, [gameState]);

  // Main Physics Loop (Runs 60-120fps)
  useFrame((state, delta) => {
    if (gameState === GameState.PAUSED) return;

    // Reset Camera if not playing
    if (gameState !== GameState.PLAYING || stateRef.current.isResetting) {
        if (gameState !== GameState.MENU) {
          if (stateRef.current.isResetting) {
             state.camera.position.set(0, currentLevel.mechanics.cameraHeight, 7);
             state.camera.rotation.set(0, 0, 0);
             return;
          }
          state.camera.position.lerp(new THREE.Vector3(0, 3, 7), delta * 2);
          state.camera.lookAt(0, 0, 0);
        }
        return;
    }
    
    const s = stateRef.current;
    
    // Sync speed to external ref for UI (Speedometer)
    if (speedRef) {
        speedRef.current = s.speed;
    }
    
    // --- HEALTH REGENERATION LOGIC (ARMORED CORE) ---
    if (gameMode === GameMode.ARMORED_CORE && s.health > 0 && s.health < 100) {
        let regenInterval = 2.0; 
        if (s.health < 20) regenInterval = 0.5; 
        else if (s.health < 50) regenInterval = 1.0; 
        
        s.regenTimer += delta;
        if (s.regenTimer > regenInterval) {
            s.health = Math.min(100, s.health + 1);
            s.regenTimer = 0;
            onHealthUpdate(s.health);
        }
    }
    
    // Reset visual damage indicator
    if (isDamaged) {
        if (Math.random() > 0.9) setIsDamaged(false); 
    }
    
    // --- CAMERA LOGIC ---
    const targetCamX = s.lane * 0.7; 
    const targetCamY = currentLevel.mechanics.cameraHeight;
    const baseZ = 7;
    const fovCorrection = Math.max(0, (75 - currentLevel.mechanics.cameraFov) * 0.25);
    const targetCamZ = baseZ + fovCorrection;

    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetCamX, delta * 4.5);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetCamY, delta * 2);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetCamZ, delta * 2);

    const lookAtY = THREE.MathUtils.mapLinear(targetCamY, 1.6, 10, 2, -10);
    state.camera.lookAt(0, lookAtY, -30);
    const isLowCamera = targetCamY < 4;
    const tiltStrength = isLowCamera ? 0.01 : 0.05; 
    const targetTilt = -state.camera.position.x * tiltStrength;
    state.camera.rotation.z = THREE.MathUtils.lerp(state.camera.rotation.z, targetTilt, delta * 3);

    // --- DIFFICULTY BALANCING ---
    const difficultyTime = s.score; 
    s.speed = currentLevel.mechanics.initialSpeed + (difficultyTime * 0.5); 
    const difficultyFactor = Math.min(difficultyTime / 300, 1.0);
    s.currentSpawnInterval = THREE.MathUtils.lerp(
        currentLevel.mechanics.spawnInterval, 
        14, 
        difficultyFactor
    );

    audioManager.updateEnginePitch(s.speed);
    audioManager.updateWind(s.speed);

    // --- PHYSICS UPDATE ---
    const moveDistance = s.speed * delta;
    s.totalDistance += moveDistance;

    const behavior = currentLevel.mechanics.behavior;
    const shape = currentLevel.theme.shape;

    const idsToRemove: number[] = [];
    let collided = false;

    // Loop through PHYSICS obstacles
    for (let i = 0; i < physicsObstaclesRef.current.length; i++) {
        const obs = physicsObstaclesRef.current[i];
        
        let zChange = moveDistance;
        if (behavior === 'snare') {
           if (obs.z > -50 && obs.z < -20) zChange = moveDistance * 0.4;
           else if (obs.z >= -20) zChange = moveDistance * 1.8;
        }
        obs.z += zChange;

        if (behavior === 'eruption') {
            if (obs.z > -50 && obs.y < 0) {
                obs.y += delta * 35; 
                if (obs.y > 0) obs.y = 0;
            }
        }

        if (behavior === 'slide') {
           const speedMult = obs.slideSpeed || 2.0;
           const slideSpeed = speedMult * delta;
           const dir = obs.slideDirection || 1;
           obs.x += slideSpeed * dir;
           if (obs.x > 5 || obs.x < -5) {
               obs.slideDirection = -dir;
               obs.x += (slideSpeed * -dir * 2);
           }
        }

        if (behavior === 'pulse') {
             obs.scale = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.15; 
        }

        let visualY = obs.y;
        if (behavior === 'hover') {
             visualY += Math.sin(state.clock.elapsedTime * 1.5 + obs.x) * 0.3;
        }

        let visualOffset = 0.5;
        if (shape === 'cone' || shape === 'cylinder') visualOffset = 0.7;
        if (shape === 'monolith') visualOffset = 3.5; 
        if (shape === 'spire') visualOffset = 2.5; 
        if (shape === 'icosahedron') visualOffset = 0.8;

        const mesh = obstacleRefs.current.get(obs.id);
        if (mesh) {
            mesh.position.set(obs.x, visualY + visualOffset, obs.z);
            if (obs.scale) mesh.scale.setScalar(obs.scale);
        }

        if (obs.z > -GAME_CONSTANTS.COLLISION_Z_THRESHOLD && obs.z < 1.2) {
             const distX = Math.abs(obs.x - s.lane);
             let threshold = GAME_CONSTANTS.COLLISION_X_THRESHOLD;
             if (behavior === 'pulse' && obs.scale && obs.scale > 1.2) threshold = 0.8;
             if (shape === 'spire' && obs.scale && obs.scale > 1.5) threshold = 0.8;

             const isUnderground = obs.y < -0.5;

             if (!isUnderground && distX < threshold && !obs.hasHit) {
                obs.hasHit = true; 
                collided = true;
             }
        }

        if (obs.z > 10) {
            idsToRemove.push(obs.id);
        }
    }

    if (collided && !s.gameOver) {
        audioManager.playCrash();
        onDamage(); // Trigger UI Flash

        if (gameMode === GameMode.SUDDEN_DEATH) {
            s.gameOver = true;
            onGameOver(s.score); 
            return;
        } else {
            s.health -= 10;
            setIsDamaged(true); 
            onHealthUpdate(s.health);
            
            if (s.health <= 0) {
                s.gameOver = true;
                onGameOver(s.score);
                return;
            }
        }
    }

    if (idsToRemove.length > 0) {
        physicsObstaclesRef.current = physicsObstaclesRef.current.filter(o => !idsToRemove.includes(o.id));
        idsToRemove.forEach(id => obstacleRefs.current.delete(id));
        setVisualObstacles(prev => prev.filter(o => !idsToRemove.includes(o.id)));
    }

    s.distanceSinceLastSpawn += moveDistance;
    if (s.distanceSinceLastSpawn >= s.currentSpawnInterval) {
       s.distanceSinceLastSpawn = 0;
       
       const lanes = [];
       const maxIndex = Math.floor(GAME_CONSTANTS.LANE_COUNT / 2);
       for (let i = -maxIndex; i <= maxIndex; i++) lanes.push(i * GAME_CONSTANTS.LANE_WIDTH);
       
       const targetLane = lanes[Math.floor(Math.random() * lanes.length)];
       const startY = behavior === 'eruption' ? -5 : 0;
       
       const createObstacle = (lane: number, isExtra: boolean = false): ObstacleData => {
            let zPos = -GAME_CONSTANTS.SPAWN_DISTANCE;
            if (behavior === 'eruption') {
                zPos += Math.random() * 50; 
            }

            let sSpeed = 2.0;
            if (behavior === 'slide') {
                sSpeed = 1.0 + Math.random() * 4.0;
            }

            let scaleVal = 1.0;
            if (shape === 'spire' && behavior === 'hover') {
                scaleVal = 0.8 + Math.random() * 1.7;
            }

            let bOpacity = 0.8;
            if (behavior === 'ghost') {
                bOpacity = 0.2 + Math.random() * 0.7;
            }

            return {
                id: Date.now() + Math.random() + (isExtra ? 100 : 0),
                z: zPos,
                x: lane,
                y: startY,
                initialX: lane,
                slideDirection: Math.random() > 0.5 ? 1 : -1,
                slideSpeed: sSpeed,
                scale: scaleVal,
                baseOpacity: bOpacity,
                hasHit: false 
            };
       };

       const newItems: ObstacleData[] = [];
       newItems.push(createObstacle(targetLane));

       if (Math.random() < 0.5) {
           const remainingLanes = lanes.filter(l => Math.abs(l - targetLane) > 0.1);
           const secondLane = remainingLanes[Math.floor(Math.random() * remainingLanes.length)];
           newItems.push(createObstacle(secondLane, true));
       }

       physicsObstaclesRef.current.push(...newItems);
       setVisualObstacles(prev => [...prev, ...newItems]);
    }

    s.score += delta;
    onScoreUpdate(s.score);
  });

  return {
    playerLane,
    obstacles: visualObstacles, 
    currentSpeed: stateRef.current.speed,
    isDamaged
  };
};
