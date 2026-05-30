/**
 * EridianSynth - Web Audio API Sound Synthesizer for Rocky.
 * Synthesizes acoustic whistles, resonant chords, and warning sirens representing Eridian speech patterns.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    // Standard AudioContext initialization (deferred until user interaction due to browser policies)
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Procedurally generates Eridian audio signals corresponding to the emotion tag.
 */
export function playEmotionTone(emotion: string, volume: number = 0.3) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const time = ctx.currentTime;
    
    // Master gain node for overall volume control
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume, time);
    masterGain.connect(ctx.destination);

    const tag = emotion.trim().toLowerCase();

    if (tag.includes("happy-trill")) {
      // High-pitched rapid arpeggio (C5 -> E5 -> G5 -> C6)
      const freqs = [523.25, 659.25, 783.99, 1046.50];
      const noteDuration = 0.08;
      
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time + idx * noteDuration);
        
        gain.gain.setValueAtTime(0, time + idx * noteDuration);
        gain.gain.linearRampToValueAtTime(0.4, time + idx * noteDuration + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, time + (idx + 1.2) * noteDuration);
        
        osc.connect(gain);
        gain.connect(masterGain);
        
        osc.start(time + idx * noteDuration);
        osc.stop(time + (idx + 2) * noteDuration);
      });

    } else if (tag.includes("excited-shriek")) {
      // Rapid upward pitch slide (whistle-like)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(600, time);
      osc.frequency.exponentialRampToValueAtTime(1400, time + 0.3);

      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.5, time + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.35);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(time);
      osc.stop(time + 0.4);

    } else if (tag.includes("confused-chord")) {
      // Detuned, slightly jarring dual-tone chord
      const freqs = [320, 329.6]; // Jarring semi-tone clash
      freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time);
        
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.3, time + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.6);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(time);
        osc.stop(time + 0.7);
      });

    } else if (tag.includes("sad-low")) {
      // Low, sliding down frequency
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(180, time);
      osc.frequency.linearRampToValueAtTime(110, time + 0.55);

      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.4, time + 0.1);
      gain.gain.linearRampToValueAtTime(0.01, time + 0.55);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(time);
      osc.stop(time + 0.6);

    } else if (tag.includes("thinking-hum")) {
      // Warm double sine wave hum, pulsing gently
      const baseFreqs = [120, 240];
      baseFreqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time);

        // Add low frequency vibrato/amplitude pulsing to simulate breathing
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.25 - (idx * 0.1), time + 0.1);
        gain.gain.linearRampToValueAtTime(0.05, time + 0.5);
        gain.gain.linearRampToValueAtTime(0.2, time + 0.9);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 1.2);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(time);
        osc.stop(time + 1.3);
      });

    } else if (tag.includes("curious-ping")) {
      // Single bright sonar ping
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(950, time);
      
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.6, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.4);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(time);
      osc.stop(time + 0.45);

    } else if (tag.includes("danger-alarm")) {
      // Alternate frequencies (siren warble) twice
      const duration = 0.15;
      const notes = [440, 523.25, 440, 523.25];
      
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sawtooth"; // Gives a sharper buzz representing danger
        osc.frequency.setValueAtTime(freq, time + idx * duration);

        gain.gain.setValueAtTime(0, time + idx * duration);
        gain.gain.linearRampToValueAtTime(0.25, time + idx * duration + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, time + (idx + 1) * duration - 0.01);

        // Low-pass filter to soften the sharp sawtooth wave
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1000, time);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);

        osc.start(time + idx * duration);
        osc.stop(time + (idx + 1) * duration);
      });

    } else if (tag.includes("love-chord")) {
      // Warm, lush minor/major chord (F4 -> A4 -> C5)
      const freqs = [349.23, 440.00, 523.25];
      freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time);
        
        // Add subtle pitch vibration
        const vibrato = ctx.createOscillator();
        const vibratoGain = ctx.createGain();
        vibrato.frequency.value = 5.5; // 5.5 Hz vibrato
        vibratoGain.gain.value = 1.8; // 1.8 Hz deviation
        
        vibrato.connect(vibratoGain);
        vibratoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.25, time + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 1.2);

        osc.connect(gain);
        gain.connect(masterGain);

        vibrato.start(time);
        osc.start(time);
        vibrato.stop(time + 1.3);
        osc.stop(time + 1.3);
      });
    }

  } catch (error) {
    console.error("Failed to play synthesized Eridian sound:", error);
  }
}
