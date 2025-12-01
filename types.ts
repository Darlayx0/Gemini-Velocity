
import 'react';

export type ObstacleShape = 'box' | 'sphere' | 'cone' | 'cylinder' | 'tetrahedron' | 'icosahedron' | 'monolith' | 'spire';
export type UIStyle = 'modern' | 'retro' | 'elegant' | 'brutalist';
export type ObstacleBehavior = 'static' | 'pulse' | 'snare' | 'slide' | 'eruption' | 'wraith' | 'ghost' | 'magnet' | 'hover';

export enum GameState {
  MENU = 'MENU',
  LOADING = 'LOADING',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER'
}

export enum GameMode {
  SUDDEN_DEATH = 'SUDDEN_DEATH',
  ARMORED_CORE = 'ARMORED_CORE'
}

export interface ThemeConfig {
  name: string;
  skyColor: string;
  groundColor: string;
  obstacleColor: string;
  playerColor: string;
  fogColor: string;
  description: string;
  obstacleShape: ObstacleShape;
  uiStyle: UIStyle;
  uiFont: string;
  accentColor: string;
}

export interface LevelTheme {
  name: string;
  description: string;
  colors: {
    sky: string;
    ground: string;
    obstacle: string;
    player: string;
    fog: string;
    accent: string;
  };
  shape: ObstacleShape;
}

export interface LevelMechanics {
  initialSpeed: number;
  maxSpeed: number;
  spawnInterval: number; // Lower is denser.
  scoreMultiplier: number;
  behavior: ObstacleBehavior;
  fogDistance: number; 
  cameraHeight: number; 
  cameraFov: number;
}

export interface LevelPreset {
  id: string;
  theme: LevelTheme;
  mechanics: LevelMechanics;
}

// --- CONSTANTS ---
export const GAME_CONSTANTS = {
  LANE_WIDTH: 1.6, 
  LANE_COUNT: 5,
  SPAWN_DISTANCE: 160, 
  COLLISION_Z_THRESHOLD: 0.8,
  COLLISION_X_THRESHOLD: 0.6,
  INITIAL_SPEED: 30,
};

export const LEVELS: LevelPreset[] = [
  {
    id: 'lvl1',
    theme: {
      name: "VECTOR",
      description: "Zona Latihan. Langit cerah dengan visibilitas tinggi. Fokus pada penguasaan kontrol dasar perpindahan jalur.",
      colors: {
        sky: "#38bdf8", 
        ground: "#0284c7", 
        obstacle: "#ffffff", 
        player: "#0c4a6e", 
        fog: "#38bdf8",
        accent: "#bae6fd"
      },
      shape: 'box'
    },
    mechanics: { 
      initialSpeed: 30, 
      maxSpeed: 50,     
      spawnInterval: 22, 
      scoreMultiplier: 1, 
      behavior: 'static',
      fogDistance: 180, 
      cameraHeight: 10, 
      cameraFov: 55
    }
  },
  {
    id: 'lvl2',
    theme: {
      name: "BIO",
      description: "Hutan Digital. Objek bernafas membesar dan mengecil. Hati-hati, hitbox rintangan berubah seiring detak nadinya.",
      colors: {
        sky: "#022c22",
        ground: "#064e3b",
        obstacle: "#86efac", 
        player: "#10b981",
        fog: "#022c22",
        accent: "#34d399"
      },
      shape: 'sphere'
    },
    mechanics: { 
      initialSpeed: 32, 
      maxSpeed: 55, 
      spawnInterval: 20, 
      scoreMultiplier: 2, 
      behavior: 'pulse', 
      fogDistance: 150,
      cameraHeight: 8, 
      cameraFov: 60
    }
  },
  {
    id: 'lvl3',
    theme: {
      name: "NEON",
      description: "Jebakan Tempo. Rintangan bergerak maju-mundur secara mendadak (Snare). Jangan terkecoh oleh ilusi jarak.",
      colors: {
        sky: "#2e1065",
        ground: "#4c1d95",
        obstacle: "#f0abfc", 
        player: "#c084fc",
        fog: "#2e1065",
        accent: "#e879f9"
      },
      shape: 'cone'
    },
    mechanics: { 
      initialSpeed: 34,
      maxSpeed: 58, 
      spawnInterval: 22, 
      scoreMultiplier: 3, 
      behavior: 'snare',
      fogDistance: 120,
      cameraHeight: 6.5, 
      cameraFov: 65
    }
  },
  {
    id: 'lvl4',
    theme: {
      name: "OCEAN",
      description: "Arus Deras. Rintangan bergeser ke kiri dan kanan dengan kecepatan acak. Perhatikan pola gerakan sebelum melintas.",
      colors: {
        sky: "#082f49",
        ground: "#0c4a6e",
        obstacle: "#38bdf8",
        player: "#0ea5e9",
        fog: "#082f49",
        accent: "#7dd3fc"
      },
      shape: 'cylinder'
    },
    mechanics: { 
      initialSpeed: 36, 
      maxSpeed: 60, 
      spawnInterval: 25, 
      scoreMultiplier: 4, 
      behavior: 'slide',
      fogDistance: 100,
      cameraHeight: 5.5, 
      cameraFov: 68
    }
  },
  {
    id: 'lvl5',
    theme: {
      name: "MAGMA",
      description: "Permukaan Labil. Rintangan meletus dari bawah tanah. Jarak munculnya bervariasi, memaksa refleks instan.",
      colors: {
        sky: "#450a0a", 
        ground: "#2a0a0a", 
        obstacle: "#fb923c", 
        player: "#f87171",
        fog: "#450a0a",
        accent: "#ea580c"
      },
      shape: 'tetrahedron'
    },
    mechanics: { 
      initialSpeed: 42, 
      maxSpeed: 65,     
      spawnInterval: 18, 
      scoreMultiplier: 5, 
      behavior: 'eruption', 
      fogDistance: 90,
      cameraHeight: 4.5, 
      cameraFov: 70
    }
  },
  {
    id: 'lvl6',
    theme: {
      name: "TURBO",
      description: "Zona Supersonik. Kecepatan ekstrim sejak awal. Uji ketahanan murni tanpa trik aneh, hanya kecepatan murni.",
      colors: {
        sky: "#1a0b2e", 
        ground: "#2e1065", 
        obstacle: "#facc15", 
        player: "#06b6d4", 
        fog: "#1a0b2e",
        accent: "#facc15"
      },
      shape: 'icosahedron'
    },
    mechanics: { 
      initialSpeed: 90, 
      maxSpeed: 140,    
      spawnInterval: 28, 
      scoreMultiplier: 8, 
      behavior: 'static', 
      fogDistance: 180, 
      cameraHeight: 3.5, 
      cameraFov: 82
    }
  },
  {
    id: 'lvl7',
    theme: {
      name: "ABYSS",
      description: "Menara Kegelapan. Rintangan memiliki ukuran acak dari kecil hingga raksasa. Perspektif rendah menyulitkan pandangan.",
      colors: {
        sky: "#0f0f10", 
        ground: "#000000", 
        obstacle: "#7f1d1d", 
        player: "#dc2626", 
        fog: "#0f0f10", 
        accent: "#991b1b"
      },
      shape: 'spire' 
    },
    mechanics: { 
      initialSpeed: 42, 
      maxSpeed: 68, 
      spawnInterval: 22, 
      scoreMultiplier: 10, 
      behavior: 'hover',
      fogDistance: 65, 
      cameraHeight: 2.2, 
      cameraFov: 82
    }
  },
  {
    id: 'lvl8',
    theme: {
      name: "VOID",
      description: "Anomali Visual. Rintangan berkedip dan memiliki transparansi acak. Fokus mata diuji membedakan ilusi dan objek nyata.",
      colors: {
        sky: "#000000",
        ground: "#050505", 
        obstacle: "#FFFFFF", 
        player: "#ffffff",
        fog: "#000000",
        accent: "#ffffff"
      },
      shape: 'monolith'
    },
    mechanics: { 
      initialSpeed: 45, 
      maxSpeed: 70, 
      spawnInterval: 18, 
      scoreMultiplier: 15, 
      behavior: 'ghost', 
      fogDistance: 45, 
      cameraHeight: 1.6, 
      cameraFov: 85
    }
  }
];

// Fix for IntrinsicElements errors (div, span, button, mesh, etc.)
declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}
