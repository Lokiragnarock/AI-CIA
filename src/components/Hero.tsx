import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = (canvas.width = canvas.offsetWidth);
    let h = (canvas.height = canvas.offsetHeight);

    const particles: any[] = [];
    const num = 60;
    const colors = ['#00FF88', '#00AAFF', '#AA55FF', '#FFD700'];

    for (let i = 0; i < num; i++) {
      particles.push({
        x: Math.random() * 2000,
        y: Math.random() * 1200,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        r: Math.random() * 2 + 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    let animationFrameId: number;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.6;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 150) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = p.color;
            ctx.globalAlpha = (1 - d / 150) * 0.15;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    const handleResize = () => {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <section id="hero" className="relative min-h-screen flex flex-col items-center justify-center text-center overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-40" />
      <div className="relative z-10 flex flex-col items-center">
        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="font-display font-black text-[clamp(48px,10vw,96px)] tracking-[16px] text-hive-text mb-5"
        >
          H<span className="text-hive-green">I</span>VE
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }}
          className="font-sans text-[clamp(18px,3vw,28px)] text-hive-text-dim tracking-[2px] mb-12"
        >
          Four drones. One swarm. Zero blind spots.
        </motion.p>
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, ease: "easeOut", delay: 0.6 }}
          className="flex gap-12 justify-center flex-wrap"
        >
          <div className="text-center">
            <span className="font-display text-3xl font-bold text-hive-green block">4</span>
            <span className="text-[11px] tracking-[2px] uppercase text-hive-text-dim mt-1 block">Drone Classes</span>
          </div>
          <div className="text-center">
            <span className="font-display text-3xl font-bold text-hive-green block">5</span>
            <span className="text-[11px] tracking-[2px] uppercase text-hive-text-dim mt-1 block">Terrain Modes</span>
          </div>
          <div className="text-center">
            <span className="font-display text-3xl font-bold text-hive-green block">∞</span>
            <span className="text-[11px] tracking-[2px] uppercase text-hive-text-dim mt-1 block">Adaptive Formations</span>
          </div>
        </motion.div>
      </div>
      <motion.div 
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-10 text-hive-text-dim text-xs tracking-[3px] uppercase"
      >
        ↓ Scroll to explore
      </motion.div>
    </section>
  );
}
