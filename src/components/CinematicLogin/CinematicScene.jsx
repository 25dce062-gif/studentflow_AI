import React, { useRef, Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { PerspectiveCamera, Sparkles, MeshReflectorMaterial, ContactShadows, useAnimations } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader';
import { useSequence } from './SequenceManager';

const MODEL_URL = "/models/Sword%20And%20Shield%20Power%20Up.fbx";
useLoader.preload(FBXLoader, MODEL_URL);

// Character placed dead center, very low so head-to-toe is visible
const CHAR_POS = new THREE.Vector3(0, -2.8, 0);

const EyeGlowSystem = ({ characterGroup }) => {
  const { phase } = useSequence();
  const leftEyeRef = useRef();
  const rightEyeRef = useRef();
  const leftBeamMatRef = useRef();
  const rightBeamMatRef = useRef();
  
  const [headBone, setHeadBone] = useState(null);

  const isProjecting = phase === 'eye_activate' || phase === 'ui_assemble' || phase === 'idle';
  const isBuildup = phase === 'look_up';

  useEffect(() => {
    if (characterGroup.current) {
      characterGroup.current.traverse((child) => {
        if (child.isBone && child.name.toLowerCase().includes('head')) {
          setHeadBone(child);
        }
      });
    }
  }, [characterGroup]);

  useFrame((state, delta) => {
    let targetGlow = 0;
    let targetBeam = 0;
    
    if (isBuildup) {
      targetGlow = 0.5 + Math.random() * 0.2;
    } else if (phase === 'eye_activate') {
      targetGlow = 2.0; 
      targetBeam = 0.4; // Flash the projection beam
    } else if (phase === 'ui_assemble') {
      targetGlow = 1.0; 
      targetBeam = 0.15; // Hold stable projection
    } else if (phase === 'idle') {
      targetGlow = 0.8;
      targetBeam = 0.05; // Thin maintaining thread
    }

    const headPos = new THREE.Vector3(CHAR_POS.x, CHAR_POS.y + 1.8, CHAR_POS.z);
    if (headBone) {
      headBone.getWorldPosition(headPos);
    }

    // Precise eyeball locations
    const leftEyePos = headPos.clone().add(new THREE.Vector3(-0.06, 0.06, 0.12));
    const rightEyePos = headPos.clone().add(new THREE.Vector3(0.06, 0.06, 0.12));

    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.position.copy(leftEyePos);
      rightEyeRef.current.position.copy(rightEyePos);
      
      leftEyeRef.current.intensity = THREE.MathUtils.lerp(leftEyeRef.current.intensity, targetGlow, delta * 8);
      rightEyeRef.current.intensity = leftEyeRef.current.intensity;
    }

    if (leftBeamMatRef.current && rightBeamMatRef.current) {
      leftBeamMatRef.current.opacity = THREE.MathUtils.lerp(leftBeamMatRef.current.opacity, targetBeam, delta * 5);
      rightBeamMatRef.current.opacity = leftBeamMatRef.current.opacity;
    }
  });

  const beamHeight = 4.0;

  return (
    <group>
      {/* Strict tiny distance (0.15) ensures ONLY the eye sockets glow, NO forehead/hair glow */}
      <pointLight ref={leftEyeRef} color="#22d3ee" distance={0.15} intensity={0} decay={2} />
      <pointLight ref={rightEyeRef} color="#22d3ee" distance={0.15} intensity={0} decay={2} />
      
      {/* Tiny micro-particles exactly at the eyes when building up */}
      {isBuildup && (
        <Sparkles position={[CHAR_POS.x, CHAR_POS.y + 1.8, CHAR_POS.z]} count={10} scale={0.4} size={1} speed={2} opacity={0.6} color="#cffafe" />
      )}

      {/* Physical holographic cone projection from left eye */}
      <group position={[CHAR_POS.x - 0.06, CHAR_POS.y + 1.8 + beamHeight/2, CHAR_POS.z + 0.12]}>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.5, beamHeight, 32, 1, true]} />
          <meshBasicMaterial ref={leftBeamMatRef} color="#06b6d4" transparent opacity={0} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {isProjecting && <Sparkles count={15} scale={[1.0, beamHeight, 1.0]} size={1.5} speed={2} opacity={0.5} color="#cffafe" noise={0} />}
      </group>

      {/* Physical holographic cone projection from right eye */}
      <group position={[CHAR_POS.x + 0.06, CHAR_POS.y + 1.8 + beamHeight/2, CHAR_POS.z + 0.12]}>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.5, beamHeight, 32, 1, true]} />
          <meshBasicMaterial ref={rightBeamMatRef} color="#06b6d4" transparent opacity={0} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {isProjecting && <Sparkles count={15} scale={[1.0, beamHeight, 1.0]} size={1.5} speed={2} opacity={0.5} color="#cffafe" noise={0} />}
      </group>
    </group>
  );
};

const CinematicCharacter = ({ groupRef }) => {
  const { phase } = useSequence();
  const fbx = useLoader(FBXLoader, MODEL_URL);
  const { actions, names } = useAnimations(fbx.animations, groupRef);
  
  const [hasPlayed, setHasPlayed] = useState(false);

  useMemo(() => {
    if (fbx) {
      fbx.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true; 
          child.material = new THREE.MeshStandardMaterial({
            color: new THREE.Color("#64748b"), // Lighter base color for extremely clear visibility
            roughness: 0.3, // Crisper highlights
            metalness: 0.4, 
          });
        }
      });
    }
  }, [fbx]);

  useEffect(() => {
    if (names.length > 0) {
      const action = actions[names[0]];
      if (action) {
        action.setLoop(THREE.LoopOnce);
        action.clampWhenFinished = true; // Freezes exactly on the final pose looking up
        
        if (phase === 'ambient') {
           action.reset();
           action.time = 0;
           action.play();
           action.paused = true;
           setHasPlayed(false);
        } else if ((phase === 'animate' || phase === 'look_up' || phase === 'eye_activate') && !hasPlayed) {
           action.paused = false;
           action.setEffectiveTimeScale(1.0); 
           setHasPlayed(true);
        } else if (phase === 'idle' && hasPlayed) {
           action.paused = true; // Stay frozen
        }
      }
    }
  }, [actions, names, phase, hasPlayed]);
  
  return (
    <group ref={groupRef} position={CHAR_POS} rotation={[0, 0, 0]}>
      {/* Increased scale by 40% (0.009 -> 0.013) */}
      <primitive object={fbx} scale={0.013} />
    </group>
  );
};

const AtmosphericDepth = () => {
  return (
    <group>
      <mesh position={[0, -2, -15]} receiveShadow>
        <planeGeometry args={[100, 50]} />
        <meshBasicMaterial color="#010204" fog={true} />
      </mesh>
    </group>
  );
};

const CinematicCameraRig = () => {
  const { phase } = useSequence();
  const cameraRef = useRef();
  
  useFrame((state, delta) => {
    if (!cameraRef.current) return;
    
    const time = state.clock.elapsedTime;
    let targetX = 0;
    let targetY = 0.5; 
    let targetZ = 8.5; 
    let lookX = 0;
    let lookY = -0.2;
    let lookZ = 0;

    // Smooth cinematic parallax
    if (phase === 'ambient' || phase === 'animate') {
      targetX = Math.sin(time * 0.05) * 0.1;
      targetY = 0.5 + Math.cos(time * 0.03) * 0.05;
    } 
    // Tiny cinematic push-in
    else if (phase === 'look_up') {
      targetZ = 8.0 - (time * 0.05); 
      targetY = 0.5;
      lookY = 0.0;
    }
    else if (phase === 'eye_activate' || phase === 'ui_assemble' || phase === 'idle') {
      targetZ = 7.5;
      targetY = 0.8; 
      lookY = 0.8; // Look up towards UI
    }

    cameraRef.current.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), delta * 1.5);
    
    const targetLook = new THREE.Vector3(lookX, lookY, lookZ);
    if (!cameraRef.current.userData.currentLook) {
      cameraRef.current.userData.currentLook = new THREE.Vector3(lookX, lookY, lookZ);
    }
    cameraRef.current.userData.currentLook.lerp(targetLook, delta * 2.0);
    cameraRef.current.lookAt(cameraRef.current.userData.currentLook);
  });
  
  return <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 0.5, 8.5]} fov={40} />; 
};

const DramaticLighting = () => {
  const { phase } = useSequence();
  const rimRef = useRef();
  
  useFrame((state, delta) => {
    let targetRim = phase === 'ambient' ? 1.5 : 4.0; 
    if (rimRef.current) rimRef.current.intensity = THREE.MathUtils.lerp(rimRef.current.intensity, targetRim, delta * 2);
  });

  return (
    <>
      <ambientLight intensity={0.3} color="#0f172a" />
      
      {/* Soft facial ambient light perfectly targeting the character's front/face */}
      <pointLight 
        position={[0, -0.5, 3]} 
        intensity={1.0} 
        color="#3b82f6" 
        distance={8}
        decay={2}
      />
      
      {/* High-contrast Cyan Rim Light */}
      <spotLight 
        ref={rimRef}
        position={[-3, 6, -5]} 
        angle={0.8} 
        penumbra={0.2} 
        intensity={3.0} 
        color="#06b6d4" 
        castShadow
        shadow-mapSize={[2048, 2048]} 
        shadow-bias={-0.0001}
      />
    </>
  );
};

export const CinematicScene = () => {
  const characterGroup = useRef();

  return (
    <div className="absolute inset-0 z-0 bg-[#010204] overflow-hidden">
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}>
        <CinematicCameraRig />
        <DramaticLighting />
        
        {/* Fog pushed way back to avoid blurring the character */}
        <fog attach="fog" args={['#010204', 8, 25]} />
        <color attach="background" args={['#010204']} />
        
        <Suspense fallback={null}>
          <AtmosphericDepth />
          <CinematicCharacter groupRef={characterGroup} />
          <EyeGlowSystem characterGroup={characterGroup} />
        </Suspense>

        {/* Minimal atmospheric dust */}
        <Sparkles count={20} scale={10} size={1} position={[0, 0, 1]} speed={0.05} opacity={0.1} color="#94a3b8" />
        
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, CHAR_POS.y, 0]} receiveShadow>
          <planeGeometry args={[50, 50]} />
          <MeshReflectorMaterial
            blur={[10, 10]}
            resolution={512} 
            mixBlur={1}
            mixStrength={5}
            roughness={0.9}
            depthScale={0}
            color="#010204" 
            metalness={0.3}
          />
        </mesh>
        
        <ContactShadows position={[CHAR_POS.x, CHAR_POS.y + 0.01, CHAR_POS.z]} resolution={512} scale={10} blur={3} opacity={0.9} far={2} color="#000000" />

        <EffectComposer disableNormalPass multisampling={0}>
          <Bloom luminanceThreshold={0.5} luminanceSmoothing={0.9} intensity={0.9} mipmapBlur />
          <Vignette eskil={false} offset={0.5} darkness={0.8} />
          <Noise opacity={0.01} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};
