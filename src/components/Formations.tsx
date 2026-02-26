import { motion } from 'motion/react';

export default function Formations() {
  const formations = [
    { icon: 'M', name: 'Mountain Pass', type: 'Vertical Column', desc: 'Anchors deploy to ridgelines. Elevation handles LiDAR coverage gaps between peaks.' },
    { icon: 'R', name: 'River Delta', type: 'Parallel Flanking', desc: 'Formation splits to cover both banks. Relays bridge signal across water.' },
    { icon: 'F', name: 'Dense Forest', type: 'Tight Cluster', desc: 'Trees block signal. Keep tight mesh with Edge Node central for processing.' },
    { icon: 'D', name: 'Desert Flats', type: 'Wide Spread', desc: 'Open terrain means max coverage per drone. Long sight lines, wide formation.' },
    { icon: 'U', name: 'Urban Grid', type: 'Grid-Lock', desc: 'Follow street grid. Anchors on rooftops. Scouts navigate street canyons.' },
  ];

  return (
    <section id="formations" className="pt-20 pb-32">
      <div className="max-w-7xl mx-auto px-10">
        <div className="font-mono text-[11px] tracking-[4px] uppercase text-hive-text-dim mb-2">Terrain Adaptation</div>
        <h2 className="font-sans font-bold text-[clamp(28px,5vw,42px)] text-hive-text leading-tight mb-4">Different ground. Different formation.</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-12">
          {formations.map((f, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-hive-panel border border-hive-panel-border rounded p-5 text-center"
            >
              <div className="text-[28px] mb-3">{f.icon}</div>
              <h5 className="font-sans text-base font-bold mb-1">{f.name}</h5>
              <div className="text-[11px] text-hive-green tracking-[1px] mb-2">{f.type}</div>
              <p className="text-xs text-hive-text-dim leading-[1.6]">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
