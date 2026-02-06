
// Simple Web Audio API helper
class AudioEngine {
  ctx: AudioContext | null = null;
  gainNode: GainNode | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.gainNode = this.ctx.createGain();
      this.gainNode.connect(this.ctx.destination);
      this.gainNode.gain.value = 0.05; // Keep it quiet
    }
  }

  playTone(value: number, max: number) {
    if (!this.ctx || !this.gainNode) return;
    
    const oscillator = this.ctx.createOscillator();
    oscillator.type = 'sine';
    
    // Map value to frequency (e.g., 200Hz to 800Hz)
    const minFreq = 120;
    const maxFreq = 1200;
    const frequency = minFreq + (value / max) * (maxFreq - minFreq);
    
    oscillator.frequency.setValueAtTime(frequency, this.ctx.currentTime);
    oscillator.connect(this.gainNode);
    oscillator.start();
    oscillator.stop(this.ctx.currentTime + 0.1);
  }
  
  resume() {
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume();
    }
  }
}

export const audioEngine = new AudioEngine();
