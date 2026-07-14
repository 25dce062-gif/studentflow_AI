import React, { useEffect, useRef } from 'react';

export default function BinaryRain() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Make canvas full screen
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Characters (0 and 1)
    const characters = '01';
    
    // Font settings
    const fontSize = 16;
    const columns = Math.ceil(canvas.width / fontSize);
    
    // Array of drops - one per column
    // Store y coordinate of the drop in that column
    const drops = [];
    for (let x = 0; x < columns; x++) {
      drops[x] = Math.random() * -100; // start slightly off screen or random heights
    }

    // Drawing the characters
    const draw = () => {
      // Translucent black background to create trail effect
      ctx.fillStyle = 'rgba(4, 9, 20, 0.08)'; // Matches background color roughly but transparent
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.font = `${fontSize}px monospace`;
      
      for (let i = 0; i < drops.length; i++) {
        // Random character
        const text = characters.charAt(Math.floor(Math.random() * characters.length));
        
        // Make the leading character white, the rest cyan
        if (Math.random() > 0.95) {
            ctx.fillStyle = '#ffffff';
        } else {
            ctx.fillStyle = '#06b6d4'; // Cyan 500
        }
        
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);
        
        // Sending the drop back to the top randomly after it has crossed the screen
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        
        // Increment Y coordinate
        drops[i]++;
      }
    };

    // Loop
    const interval = setInterval(draw, 40); // roughly 25fps for the rain effect

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 z-0 pointer-events-none opacity-80"
    />
  );
}
