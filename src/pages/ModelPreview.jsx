import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Html, useProgress, useAnimations, Bounds, useBounds } from '@react-three/drei';
import { useLoader } from '@react-three/fiber';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader';
import * as THREE from 'three';

// Error Boundary for catching and logging model load errors
class ModelErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("=== FBX LOADING ERROR ===");
    console.error(error);
    console.error(errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Html center>
          <div className="bg-red-900/90 border border-red-500 text-white p-6 rounded-lg max-w-lg shadow-2xl backdrop-blur-md">
            <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
              <span className="text-red-400">⚠️</span> Error Loading FBX
            </h2>
            <p className="text-sm font-mono mt-2 break-words text-red-200">
              {this.state.error?.message || "Unknown Error"}
            </p>
            <p className="text-xs mt-4 text-gray-400">Check the browser console for full stack trace.</p>
          </div>
        </Html>
      );
    }
    return this.props.children;
  }
}

const Loader = () => {
  const { progress, active, errors } = useProgress();
  
  if (errors.length > 0) {
    console.error("useProgress reported errors:", errors);
  }

  return (
    <Html center>
      <div className="text-white text-xl font-bold bg-black/50 px-6 py-3 rounded-xl backdrop-blur-md shadow-lg flex flex-col items-center gap-2">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <div>{progress.toFixed(2)}% loaded</div>
      </div>
    </Html>
  );
};

const FitModel = () => {
  const bounds = useBounds();
  useEffect(() => {
    // Timeout ensures the model is fully parsed before computing bounds
    const timeout = setTimeout(() => {
      bounds.refresh().clip().fit();
    }, 100);
    return () => clearTimeout(timeout);
  }, [bounds]);
  return null;
};

const SingleFBXModel = ({ url, scale }) => {
  // We use useLoader manually to have more control over the FBXLoader
  const fbx = useLoader(FBXLoader, url);
  const group = useRef();
  
  // Extract and manage animations from the FBX
  const { actions, names } = useAnimations(fbx.animations, group);

  useEffect(() => {
    if (fbx) {
      let meshCount = 0;
      let hasBones = false;
      fbx.traverse((child) => {
        if (child.isMesh) {
          meshCount++;
          child.castShadow = true;
          child.receiveShadow = true;
          
          // Temporarily replace material with MeshNormalMaterial
          child.material = new THREE.MeshNormalMaterial();
          
          // Render a wireframe version of the mesh
          const wireframeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, wireframe: true, transparent: true, opacity: 0.5 });
          const wireframeMesh = new THREE.Mesh(child.geometry, wireframeMaterial);
          child.add(wireframeMesh);
        }
        if (child.isSkinnedMesh || child.isBone) {
          hasBones = true;
        }
      });
      
      console.log(`[FBX Preview] Model loaded successfully: ${url}`);
      console.log(`[FBX Preview] Total Meshes found: ${meshCount}`);
      console.log(`[FBX Preview] Animations found: ${fbx.animations.length}`, names);
      
      // 1. Log Original Position and Scale
      console.log("[FBX Preview] Original Position:", fbx.position.clone());
      console.log("[FBX Preview] Original Scale:", fbx.scale.clone());

      // 2. Compute Bounding Box
      // Reset position first to get accurate local bounds
      fbx.position.set(0, 0, 0);
      const box = new THREE.Box3().setFromObject(fbx);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);

      console.log("[FBX Preview] Bounding Box Size:", size);
      console.log("[FBX Preview] Bounding Box Center:", center);

      // 3. Center the model using its bounding box and move to [0,0,0]
      fbx.position.x = -center.x;
      fbx.position.y = -center.y;
      fbx.position.z = -center.z;
      
      // 4. Create and attach BoxHelper and SkeletonHelper directly to the group 
      const boxHelper = new THREE.BoxHelper(fbx, 0xff0000); // Red box
      group.current.add(boxHelper);

      let skeletonHelper = null;
      if (hasBones) {
        skeletonHelper = new THREE.SkeletonHelper(fbx);
        group.current.add(skeletonHelper);
      }

      // Disable all animation playback temporarily
      /*
      if (names.length > 0) {
        const firstAnim = names[0];
        console.log(`[FBX Preview] Playing animation: ${firstAnim}`);
        const action = actions[firstAnim];
        action.reset().fadeIn(0.5).play();
      } else {
        console.warn(`[FBX Preview] No animations found in the FBX file.`);
      }
      */

      return () => {
        if (boxHelper) {
          group.current?.remove(boxHelper);
          boxHelper.dispose();
        }
        if (skeletonHelper) {
          group.current?.remove(skeletonHelper);
          skeletonHelper.dispose();
        }
      };
    }
  }, [fbx, actions, names, url]);

  return (
    <group ref={group} scale={scale}>
      <primitive object={fbx} />
      {/* Bright yellow sphere at the model center */}
      <mesh>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshBasicMaterial color="yellow" depthTest={false} />
      </mesh>
    </group>
  );
};

const ModelPreview = () => {
  const [scale, setScale] = useState(0.01);
  const modelUrl = "/models/Standing%202H%20Magic%20Attack%2004.fbx"; // URL encoded spaces

  return (
    <div className="w-full h-screen bg-neutral-900 relative">
      {/* UI Overlay */}
      <div className="absolute top-4 left-4 z-10 text-white pointer-events-auto bg-black/60 p-4 rounded-xl backdrop-blur-md border border-neutral-700">
        <h1 className="text-2xl font-bold mb-1 text-blue-400">FBX Inspector</h1>
        <p className="text-gray-300 text-sm mb-4">Loading: {decodeURIComponent(modelUrl).replace('/models/', '')}</p>
        
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Model Scale Test</label>
          <div className="flex gap-2">
            {[1, 0.1, 0.01].map(s => (
              <button 
                key={s}
                onClick={() => setScale(s)}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  scale === s 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' 
                    : 'bg-neutral-800 text-gray-400 hover:bg-neutral-700'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        <p className="text-gray-400 text-xs mt-4 max-w-[250px]">
          Camera automatically computes bounding box and centers the view. Check Developer Console (F12) for mesh & animation logs.
        </p>
      </div>

      <Canvas shadows camera={{ position: [0, 2, 5], fov: 50 }}>
        {/* Set scene background to #202020 */}
        <color attach="background" args={['#202020']} />
        
        {/* Basic Lighting: Bright white directional light and ambient light intensity 3 */}
        <ambientLight intensity={3} />
        <directionalLight 
          position={[5, 10, 5]} 
          intensity={3} 
          color="#ffffff"
          castShadow 
          shadow-mapSize={[2048, 2048]}
        />
        <spotLight position={[-5, 5, 5]} intensity={1} color="#ffffff" />
        
        {/* Helpers */}
        <gridHelper args={[20, 20, 0x444444, 0x222222]} />
        <axesHelper args={[5]} />

        <ModelErrorBoundary>
          <Suspense fallback={<Loader />}>
            <Bounds fit clip observe margin={1.2}>
              <FitModel />
              <SingleFBXModel url={modelUrl} scale={scale} />
            </Bounds>
          </Suspense>
        </ModelErrorBoundary>

        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
};

export default ModelPreview;
