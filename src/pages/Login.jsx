import React from 'react';
import { SequenceProvider } from '../components/CinematicLogin/SequenceManager';
import BinaryRain from '../components/CinematicLogin/BinaryRain';
import { LoginFormOverlay } from '../components/CinematicLogin/LoginFormOverlay';
import { CinematicAudio } from '../components/CinematicLogin/CinematicAudio';

export default function Login() {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-background selection:bg-primary/30">
      <SequenceProvider>
        {/* Audio Manager Layer */}
        <CinematicAudio />

        {/* Binary Rain Background layer */}
        <BinaryRain />
        
        {/* UI Overlay layer */}
        <LoginFormOverlay />
      </SequenceProvider>
    </div>
  );
}
