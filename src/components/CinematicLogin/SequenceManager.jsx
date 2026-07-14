import React, { createContext, useContext, useState, useEffect } from 'react';

const SequenceContext = createContext();

export const useSequence = () => useContext(SequenceContext);

export const SequenceProvider = ({ children }) => {
  // Cinematic Sequence phases (5s total cinematic): 
  // 0s-1s: 'ambient' - Dark cinematic ambience
  // 1s-2s: 'animate' - Character animation begins
  // 2s-3s: 'look_up' - Character reaches climax/looks up
  // 3s-4s: 'eye_activate' - Eyes glow, projection beam shoots out
  // 4s-5s: 'ui_assemble' - Holographic UI constructs itself
  // 5s+: 'idle' - Stable floating projection
  const [phase, setPhase] = useState('ambient');
  const [skip, setSkip] = useState(false);

  useEffect(() => {
    if (skip) {
      setPhase('idle');
      return;
    }

    let timer1, timer2, timer3, timer4, timer5;

    if (phase === 'ambient') {
      timer1 = setTimeout(() => setPhase('animate'), 1000); // 0-1s
    } else if (phase === 'animate') {
      timer2 = setTimeout(() => setPhase('look_up'), 1000); // 1-2s
    } else if (phase === 'look_up') {
      timer3 = setTimeout(() => setPhase('eye_activate'), 1000); // 2-3s
    } else if (phase === 'eye_activate') {
      timer4 = setTimeout(() => setPhase('ui_assemble'), 1000); // 3-4s
    } else if (phase === 'ui_assemble') {
      timer5 = setTimeout(() => setPhase('idle'), 1000); // 4-5s
    }

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
    };
  }, [phase, skip]);

  return (
    <SequenceContext.Provider value={{ phase, setPhase, skip, setSkip }}>
      {children}
    </SequenceContext.Provider>
  );
};
