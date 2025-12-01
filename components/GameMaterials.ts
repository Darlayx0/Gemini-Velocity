
import * as THREE from 'three';
import { shaderMaterial } from '@react-three/drei';

// 1. Realistic Wind Streak Shader (Fade tips, glow center, Fog support)
export const WindShaderMaterial = shaderMaterial(
  { color: new THREE.Color(1, 1, 1), opacity: 0.5, fogColor: new THREE.Color(0,0,0), fogNear: 0, fogFar: 100 },
  // Vertex Shader
  `
    varying vec2 vUv;
    #include <fog_pars_vertex>
    
    void main() {
      vUv = uv;
      vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }
  `,
  // Fragment Shader
  `
    uniform vec3 color;
    uniform float opacity;
    varying vec2 vUv;
    #include <fog_pars_fragment>

    void main() {
      // Create a streak effect: opaque in center (x=0.5), transparent at ends (x=0, x=1)
      float alpha = pow(4.0 * vUv.x * (1.0 - vUv.x), 4.0); // Sharper falloff
      
      // Vertical fade (edges of the line)
      float shape = smoothstep(0.0, 0.4, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
      
      vec4 diffuseColor = vec4(color, opacity * alpha * shape);
      
      // Standard fog application
      gl_FragColor = diffuseColor;
      #include <fog_fragment>
    }
  `
);

// 2. Cyber-Grid Floor Shader (Flat but with holographic depth)
export const FloorShaderMaterial = shaderMaterial(
  { 
    color: new THREE.Color(0.1, 0.1, 0.1), 
    accentColor: new THREE.Color(0.0, 1.0, 1.0), // New Accent Prop
    offset: 0, 
    fogColor: new THREE.Color(0,0,0), 
    fogNear: 0, 
    fogFar: 100
  },
  // Vertex Shader
  `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    uniform float offset;
    #include <fog_pars_vertex>

    void main() {
      vUv = uv;
      
      // Calculate world position
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPosition.xyz;

      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }
  `,
  // Fragment Shader
  `
    uniform float offset;
    uniform vec3 color;
    uniform vec3 accentColor;
    varying vec2 vUv;
    varying vec3 vWorldPos;
    #include <fog_pars_fragment>

    // Pseudo-Random Noise
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }

    float noise(vec2 st) {
        vec2 i = floor(st);
        vec2 f = fract(st);
        float a = random(i);
        float b = random(i + vec2(1.0, 0.0));
        float c = random(i + vec2(0.0, 1.0));
        float d = random(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
    }

    void main() {
        // Coordinate mapping setup
        float zPos = vWorldPos.z + offset;
        float xPos = vWorldPos.x;
        
        // 1. Base Dark Asphalt/Metal
        vec3 finalColor = color;

        // 2. Speed Noise (Subtle streaks)
        float n = noise(vec2(xPos * 0.1, zPos * 0.5)); 
        finalColor += vec3(n * 0.05);

        // 3. Holographic Grid System
        float gridSizeX = 4.0; // Width of lanes
        float gridSizeZ = 10.0; // Distance markers
        
        // Lane Lines (X-axis)
        float lineX = step(0.96, fract((xPos + gridSizeX/2.0) / gridSizeX));
        
        // Depth Lines (Z-axis - Moving)
        float lineZ = step(0.98, fract(zPos / gridSizeZ));

        // Combine Grid
        vec3 gridGlow = accentColor * (lineX * 0.3 + lineZ * 0.2);
        
        // Fade grid at edges to blend with tunnel walls
        float centerMask = 1.0 - smoothstep(2.0, 15.0, abs(xPos));
        gridGlow *= centerMask;

        finalColor += gridGlow;

        // 4. Fresnel / Horizon Fade
        // Fade out texture towards horizon to blend with fog perfectly
        float horizonFade = smoothstep(1.0, 0.0, vUv.y); 
        
        // Side Vignette to focus on center lane
        float vignette = smoothstep(0.6, 0.0, abs(vUv.x - 0.5));
        
        gl_FragColor = vec4(finalColor, horizonFade * vignette);
        
        #include <fog_fragment>
    }
  `
);
