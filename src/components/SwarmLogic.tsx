import { motion } from 'motion/react';

export default function SwarmLogic() {
  const layers = [
    { num: 'LAYER 01', title: 'Separation', desc: 'Every drone keeps minimum distance from its neighbors. No collisions, ever. This is the highest-priority rule — it overrides everything else.' },
    { num: 'LAYER 02', title: 'Alignment', desc: 'Drones in the same cluster move in coordinated directions. If your neighbors turn right, you turn right. This keeps formations coherent.' },
    { num: 'LAYER 03', title: 'Cohesion', desc: 'Drones are pulled toward the center of their assigned cluster. This prevents the swarm from scattering and keeps groups tight enough for communication.' },
  ];

  return (
    <section id="swarm-logic" className="py-32">
      <div className="max-w-7xl mx-auto px-10">
        <div className="font-mono text-[11px] tracking-[4px] uppercase text-hive-text-dim mb-2">How the Swarm Thinks</div>
        <h2 className="font-sans font-bold text-[clamp(28px,5vw,42px)] text-hive-text leading-tight mb-4">No central command. Just local rules.</h2>
        <p className="text-hive-text-dim text-sm max-w-[560px] leading-relaxed">Each drone runs its own decision loop. Collective behavior emerges from three simple layers — a modified Boids algorithm adapted for different drone roles.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          {layers.map((l, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="bg-hive-panel border border-hive-panel-border rounded p-7"
            >
              <div className="font-display text-xs text-hive-green mb-3">{l.num}</div>
              <h4 className="font-sans text-xl font-bold mb-2.5">{l.title}</h4>
              <p className="text-[13px] text-hive-text-dim leading-[1.7]">{l.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
