import React, { useEffect, useRef } from 'react';
import { useSequence } from './SequenceManager';

export const CinematicAudio = () => {
  const { phase } = useSequence();
  const audioCtxRef = useRef(null);

  // Nodes
  const ambientOscRef = useRef(null);
  const ambientGainRef = useRef(null);
  
  const chargeOscRef = useRef(null);
  const chargeGainRef = useRef(null);

  useEffect(() => {
    // Initialize Web Audio API on first user interaction
    const initAudio = () => {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();

        // Setup Ambient Drone
        ambientOscRef.current = audioCtxRef.current.createOscillator();
        ambientGainRef.current = audioCtxRef.current.createGain();
        ambientOscRef.current.type = 'sine';
        ambientOscRef.current.frequency.setValueAtTime(45, audioCtxRef.current.currentTime);
        ambientGainRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);

        ambientOscRef.current.connect(ambientGainRef.current);
        ambientGainRef.current.connect(audioCtxRef.current.destination);
        ambientOscRef.current.start();

        // Setup Charge/Projection
        chargeOscRef.current = audioCtxRef.current.createOscillator();
        chargeGainRef.current = audioCtxRef.current.createGain();
        chargeOscRef.current.type = 'sawtooth';
        chargeGainRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);

        const filter = audioCtxRef.current.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, audioCtxRef.current.currentTime);

        chargeOscRef.current.connect(filter);
        filter.connect(chargeGainRef.current);
        chargeGainRef.current.connect(audioCtxRef.current.destination);
        chargeOscRef.current.start();
      }
    };

    // Attempt auto-init
    initAudio();

    if (!audioCtxRef.current) return;

    const ctx = audioCtxRef.current;
    const t = ctx.currentTime;

    if (phase === 'ambient' || phase === 'animate') {
      // Fade in deep drone
      ambientGainRef.current.gain.setTargetAtTime(0.4, t, 1);
    }
    else if (phase === 'look_up') {
      // Capacitor whine begins
      chargeOscRef.current.frequency.setValueAtTime(100, t);
      chargeOscRef.current.frequency.exponentialRampToValueAtTime(800, t + 1); // Pitch up
      
      chargeGainRef.current.gain.setValueAtTime(0, t);
      chargeGainRef.current.gain.linearRampToValueAtTime(0.2, t + 1);
    }
    else if (phase === 'eye_activate') {
      // Full projection blast
      chargeOscRef.current.frequency.setValueAtTime(800, t);
      chargeOscRef.current.frequency.exponentialRampToValueAtTime(2000, t + 0.5);
      
      chargeGainRef.current.gain.setTargetAtTime(0.4, t, 0.1);

      // Deep rumble impact
      ambientGainRef.current.gain.setTargetAtTime(0.8, t, 0.1);
    }
    else if (phase === 'ui_assemble') {
      // Digital datastream glitches
      chargeOscRef.current.type = 'square';
      chargeOscRef.current.frequency.setValueAtTime(1500, t);
      chargeGainRef.current.gain.setValueAtTime(0.2, t);
      chargeGainRef.current.gain.exponentialRampToValueAtTime(0.01, t + 1);

      // Create noise burst for holographic scanlines
      const bufferSize = ctx.sampleRate * 0.5; // 0.5 seconds
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1; // White noise
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(2000, t);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.3, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(t);
    }
    else if (phase === 'idle') {
      // Settle ambient drone
      ambientGainRef.current.gain.setTargetAtTime(0.15, t, 2);
      chargeGainRef.current.gain.setTargetAtTime(0, t, 0.5);
    }

    return () => {};
  }, [phase]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  return null; 
};
