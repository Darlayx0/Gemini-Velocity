
class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  
  // Engine Sounds
  private engineOsc: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  // Wind System
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windBuffer: AudioBuffer | null = null;

  // Ambiance System
  private ambianceOsc: OscillatorNode | null = null;
  private ambianceGain: GainNode | null = null;

  private isMuted: boolean = false;
  private isInitialized: boolean = false;

  constructor() {
    // Lazy initialization handled in init()
  }

  init() {
    if (this.isInitialized) return;
    
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.4; // Master volume
      this.masterGain.connect(this.ctx.destination);

      // Create Wind Noise Buffer (2 seconds of white noise)
      const bufferSize = this.ctx.sampleRate * 2;
      this.windBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = this.windBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1; 
      }

      this.isInitialized = true;
    } catch (e) {
      console.error("Web Audio API not supported", e);
    }
  }

  resume() {
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.4, this.ctx.currentTime, 0.2);
    }
    return this.isMuted;
  }

  // --- AMBIANCE (Deep Space Drone) ---
  
  startAmbiance() {
    if (!this.ctx || this.ambianceOsc) return;

    this.ambianceOsc = this.ctx.createOscillator();
    this.ambianceOsc.type = 'sine';
    this.ambianceOsc.frequency.value = 50; // Deep hum (50Hz)

    this.ambianceGain = this.ctx.createGain();
    this.ambianceGain.gain.value = 0.0; // Start silent
    this.ambianceGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.15, this.ctx.currentTime, 2); // Slow fade in

    this.ambianceOsc.connect(this.ambianceGain);
    this.ambianceGain.connect(this.masterGain!);
    this.ambianceOsc.start();
  }

  stopAmbiance() {
    if (this.ambianceOsc && this.ctx) {
        this.ambianceGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
        setTimeout(() => {
            this.ambianceOsc?.stop();
            this.ambianceOsc = null;
            this.ambianceGain = null;
        }, 600);
    }
  }

  // --- DYNAMIC WIND SYSTEM ---

  startWind() {
      if (!this.ctx || this.windSource || !this.windBuffer) return;
      
      this.windSource = this.ctx.createBufferSource();
      this.windSource.buffer = this.windBuffer;
      this.windSource.loop = true;
      
      // LowPass Filter to control "muffle" effect
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'lowpass';
      this.windFilter.frequency.value = 200; // Start muffled
      
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;
      
      this.windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain!);
      this.windSource.start();
  }

  updateWind(speed: number) {
      if (!this.windFilter || !this.windGain || !this.ctx) return;
      
      // Normalize speed (30 to 130+)
      // 0.0 = Min Speed, 1.0 = Max Speed
      // Increased divisor to 120 to spread the intensity curve more
      const normalizedSpeed = Math.max(0, Math.min(1, (speed - 30) / 120));
      
      // Frequency: 200Hz -> 1200Hz (Lowered max freq significantly to reduce harshness)
      const targetFreq = 200 + (normalizedSpeed * 1000);
      
      // Volume: 0.02 -> 0.22 (Capped max volume to prevent being too noisy)
      const targetGain = this.isMuted ? 0 : (0.02 + (normalizedSpeed * 0.20));
      
      this.windFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
      this.windGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.1);
  }
  
  stopWind() {
     if (this.windSource && this.ctx) {
         this.windGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
         setTimeout(() => {
             this.windSource?.stop();
             this.windSource = null;
             this.windGain = null;
             this.windFilter = null;
         }, 250);
     }
  }

  // --- Sound Effects ---

  playUISelect() {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(2000, t + 0.05); 
    
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08); 
    
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start();
    osc.stop(t + 0.1);
  }

  playMove() {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle'; 
    
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.linearRampToValueAtTime(600, t + 0.1);

    filter.type = 'highpass';
    filter.frequency.setValueAtTime(100, t);
    filter.frequency.linearRampToValueAtTime(1000, t + 0.1);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);
    osc.start();
    osc.stop(t + 0.2);
  }

  playCrash() {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;

    // Layer 1: Sub-bass Impact
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(100, t);
    osc.frequency.exponentialRampToValueAtTime(20, t + 0.5); 
    
    oscGain.gain.setValueAtTime(0.8, t);
    oscGain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
    
    osc.connect(oscGain);
    oscGain.connect(this.masterGain!);
    osc.start();
    osc.stop(t + 0.6);

    // Layer 2: Filtered Noise
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5; 
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(1000, t); 
    noiseFilter.frequency.exponentialRampToValueAtTime(100, t + 0.3);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.5, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain!);
    noise.start();
  }

  // --- Engine Drone ---

  startEngine() {
    if (!this.ctx || this.engineOsc) return;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = this.isMuted ? 0 : 0.0;
    this.engineGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.06, this.ctx.currentTime, 1);

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'triangle';

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 250;

    this.engineOsc.connect(filter);
    this.engineOsc2.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain!);
    
    this.engineOsc.start();
    this.engineOsc2.start();
  }

  updateEnginePitch(speed: number) {
    if (!this.engineOsc || !this.engineOsc2 || !this.ctx) return;
    
    const baseFreq = 60 + (speed * 0.8);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, this.ctx.currentTime, 0.2);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq + 3, this.ctx.currentTime, 0.2);
  }

  stopEngine() {
    if (this.engineOsc && this.ctx) {
      const t = this.ctx.currentTime;
      this.engineGain?.gain.setTargetAtTime(0, t, 0.1);
      
      setTimeout(() => {
          this.engineOsc?.stop();
          this.engineOsc?.disconnect();
          this.engineOsc2?.stop();
          this.engineOsc2?.disconnect();
          this.engineOsc = null;
          this.engineOsc2 = null;
      }, 150);
    }
  }
}

export const audioManager = new AudioService();
