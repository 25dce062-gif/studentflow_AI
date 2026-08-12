import { useEffect, useRef } from 'react';

/**
 * AnimatedBackground
 * Full-viewport animated canvas with floating particles + CSS gradient orbs.
 * GPU-accelerated, 60 FPS, no layout shift.
 */
export default function AnimatedBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let raf = null;
    let particles = [];
    let W = 0;
    let H = 0;

    const COLORS = [
      'rgba(139, 92, 246,',   // purple-500
      'rgba(109, 40, 217,',   // violet-700
      'rgba(99, 102, 241,',   // indigo-500
      'rgba(167, 139, 250,',  // purple-300
      'rgba(196, 181, 253,',  // purple-200
    ];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    };

    const initParticles = () => {
      const count = Math.min(120, Math.floor((W * H) / 12000));
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.5 + 0.4,
        alpha: Math.random() * 0.5 + 0.15,
        alphaDir: Math.random() > 0.5 ? 1 : -1,
        alphaSpeed: Math.random() * 0.003 + 0.001,
        color: COLORS[i % COLORS.length],
      }));
    };

    const render = () => {
      ctx.clearRect(0, 0, W, H);

      particles.forEach(p => {
        // Drift
        p.x += p.vx;
        p.y += p.vy;
        // Wrap
        if (p.x < -4) p.x = W + 4;
        if (p.x > W + 4) p.x = -4;
        if (p.y < -4) p.y = H + 4;
        if (p.y > H + 4) p.y = -4;
        // Pulse alpha
        p.alpha += p.alphaDir * p.alphaSpeed;
        if (p.alpha >= 0.7 || p.alpha <= 0.08) p.alphaDir *= -1;

        // Draw particle with glow
        ctx.shadowBlur = 6;
        ctx.shadowColor = p.color + '0.8)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + p.alpha.toFixed(2) + ')';
        ctx.fill();
      });

      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(render);
    };

    resize();
    window.addEventListener('resize', resize);
    render();

    return () => {
      window.removeEventListener('resize', resize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#09090f]">
      {/* Canvas particle layer */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{ willChange: 'transform' }}
      />

      {/* CSS animated gradient orbs */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 700,
          height: 700,
          top: '-15%',
          left: '-10%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, rgba(109,40,217,0.08) 50%, transparent 70%)',
          filter: 'blur(40px)',
          animation: 'orb1 18s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 600,
          height: 600,
          bottom: '-10%',
          right: '-8%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.16) 0%, rgba(139,92,246,0.06) 50%, transparent 70%)',
          filter: 'blur(50px)',
          animation: 'orb2 22s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 450,
          height: 450,
          top: '35%',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'radial-gradient(circle, rgba(167,139,250,0.12) 0%, rgba(139,92,246,0.04) 55%, transparent 70%)',
          filter: 'blur(60px)',
          animation: 'orb3 28s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 300,
          height: 300,
          top: '60%',
          left: '15%',
          background: 'radial-gradient(circle, rgba(196,181,253,0.10) 0%, transparent 65%)',
          filter: 'blur(45px)',
          animation: 'orb4 20s ease-in-out infinite alternate-reverse',
        }}
      />

      {/* Global keyframes injected via style tag */}
      <style>{`
        @keyframes orb1 {
          0%   { transform: translate(0px, 0px) scale(1); }
          33%  { transform: translate(60px, 40px) scale(1.08); }
          66%  { transform: translate(-30px, 70px) scale(0.95); }
          100% { transform: translate(40px, -50px) scale(1.05); }
        }
        @keyframes orb2 {
          0%   { transform: translate(0px, 0px) scale(1); }
          40%  { transform: translate(-70px, -40px) scale(1.1); }
          70%  { transform: translate(40px, -60px) scale(0.92); }
          100% { transform: translate(-30px, 50px) scale(1.04); }
        }
        @keyframes orb3 {
          0%   { transform: translateX(-50%) translateY(0px) scale(1); }
          50%  { transform: translateX(-50%) translateY(-35px) scale(1.06); }
          100% { transform: translateX(-50%) translateY(20px) scale(0.96); }
        }
        @keyframes orb4 {
          0%   { transform: translate(0px, 0px); opacity: 0.6; }
          50%  { transform: translate(30px, -40px); opacity: 1; }
          100% { transform: translate(-20px, 30px); opacity: 0.7; }
        }
      `}</style>
    </div>
  );
}
