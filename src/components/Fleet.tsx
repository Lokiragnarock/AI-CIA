import { motion } from 'motion/react';

const drones = [
  {
    id: 'scout',
    name: 'SCOUT',
    role: 'The eyes of the swarm',
    desc: 'Flies ahead of the formation into unsurveyed territory. Fires LiDAR pulses to map terrain and detect obstacles. Fast, lightweight, expendable. Sends everything it sees to the nearest Edge Node for processing.',
    stats: { range: '400m', speed: '18m/s', comms: '120m', battery: '22min' },
    color: 'text-hive-green',
    borderColor: 'border-hive-green-dim',
    svg: (
      <svg className="relative z-10 w-20 h-20" viewBox="0 0 80 80" fill="none">
        <polygon points="40,10 65,60 40,50 15,60" stroke="#00FF88" strokeWidth="2" fill="#00FF8811"/>
        <circle cx="40" cy="35" r="4" fill="#00FF88" opacity="0.8"/>
        <line x1="40" y1="10" x2="40" y2="4" stroke="#00FF88" strokeWidth="1" opacity="0.5"/>
      </svg>
    )
  },
  {
    id: 'relay',
    name: 'RELAY',
    role: 'The messenger — keeps the network alive',
    desc: "Doesn't do recon. Purely a communications node. Positions itself between Scouts and Edge Nodes to maintain signal chain. If a Scout moves out of range, the Relay drifts toward it. If a Relay goes down, neighbors reroute around the gap.",
    stats: { range: '800m', speed: '8m/s', comms: '400m', battery: '55min' },
    color: 'text-hive-blue',
    borderColor: 'border-hive-blue-dim',
    svg: (
      <svg className="relative z-10 w-20 h-20" viewBox="0 0 80 80" fill="none">
        <rect x="20" y="20" width="40" height="40" rx="2" transform="rotate(45 40 40)" stroke="#00AAFF" strokeWidth="2" fill="#00AAFF11"/>
        <circle cx="40" cy="40" r="6" stroke="#00AAFF" strokeWidth="1.5" fill="none"/>
        <circle cx="40" cy="40" r="14" stroke="#00AAFF" strokeWidth="0.5" fill="none" opacity="0.4"/>
        <circle cx="40" cy="40" r="22" stroke="#00AAFF" strokeWidth="0.5" fill="none" opacity="0.2"/>
      </svg>
    )
  },
  {
    id: 'edge',
    name: 'EDGE NODE',
    role: 'The thinker — on-device intelligence',
    desc: 'Receives raw data from Scout drones and runs lightweight ML inference on-device: terrain classification, anomaly detection, object recognition. Compresses processed intel before sending to HQ. Acts as team captain for a sub-swarm of 3-5 Scouts.',
    stats: { range: '600m', speed: '6m/s', comms: '300m', battery: '40min' },
    color: 'text-hive-purple',
    borderColor: 'border-[#AA55FF22]',
    svg: (
      <svg className="relative z-10 w-20 h-20" viewBox="0 0 80 80" fill="none">
        <polygon points="40,8 72,28 72,52 40,72 8,52 8,28" stroke="#AA55FF" strokeWidth="2" fill="#AA55FF11"/>
        <polygon points="40,20 58,32 58,48 40,60 22,48 22,32" stroke="#AA55FF" strokeWidth="1" fill="none" opacity="0.4"/>
        <circle cx="40" cy="40" r="5" fill="#AA55FF" opacity="0.6"/>
      </svg>
    )
  },
  {
    id: 'anchor',
    name: 'ANCHOR',
    role: 'The watchtower — persistent high-ground sensor',
    desc: 'Deployed to elevated positions at mission start and holds position indefinitely. Acts as a persistent reference point for GPS calibration. Monitors a wide radius continuously, covering strategic chokepoints. Has its own direct HQ uplink.',
    stats: { range: 'N/A', speed: '0m/s', comms: '500m', battery: '8hr+' },
    color: 'text-hive-gold',
    borderColor: 'border-[#FFD70022]',
    svg: (
      <svg className="relative z-10 w-20 h-20" viewBox="0 0 80 80" fill="none">
        <rect x="16" y="16" width="48" height="48" stroke="#FFD700" strokeWidth="2" fill="#FFD70011"/>
        <rect x="28" y="28" width="24" height="24" stroke="#FFD700" strokeWidth="1" fill="none" opacity="0.4"/>
        <circle cx="40" cy="40" r="4" fill="#FFD700" opacity="0.7"/>
        <line x1="40" y1="16" x2="40" y2="8" stroke="#FFD700" strokeWidth="1.5"/>
        <line x1="40" y1="64" x2="40" y2="72" stroke="#FFD700" strokeWidth="1.5"/>
        <line x1="16" y1="40" x2="8" y2="40" stroke="#FFD700" strokeWidth="1.5"/>
        <line x1="64" y1="40" x2="72" y2="40" stroke="#FFD700" strokeWidth="1.5"/>
      </svg>
    )
  }
];

export default function Fleet() {
  return (
    <section id="fleet" className="py-32">
      <div className="max-w-7xl mx-auto px-10">
        <div className="font-mono text-[11px] tracking-[4px] uppercase text-hive-text-dim mb-2">Act 1 — Meet the Fleet</div>
        <h2 className="font-sans font-bold text-[clamp(28px,5vw,42px)] text-hive-text leading-tight mb-4">Not every drone does the same job</h2>
        <p className="text-hive-text-dim text-sm max-w-[560px] leading-relaxed">HIVE uses a heterogeneous swarm. Four specialized classes, each with a distinct role, working together as one system.</p>
        
        <div className="flex flex-col gap-24 mt-16">
          {drones.map((d, i) => (
            <motion.div 
              key={d.id}
              initial={{ opacity: 0, x: -60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className={`grid grid-cols-1 md:grid-cols-[200px_1fr] gap-12 items-start ${i % 2 !== 0 ? 'md:rtl' : ''}`}
            >
              <div className={`w-[140px] h-[140px] md:w-[200px] md:h-[200px] flex items-center justify-center relative ${i % 2 !== 0 ? 'ltr' : ''}`}>
                <div className={`absolute inset-0 border ${d.borderColor} rounded-lg bg-hive-panel`} />
                {d.svg}
              </div>
              <div className={i % 2 !== 0 ? 'ltr' : ''}>
                <h3 className={`font-display text-[28px] font-bold mb-1 ${d.color}`}>{d.name}</h3>
                <div className="font-sans text-base text-hive-text-dim mb-4 tracking-[1px]">{d.role}</div>
                <p className="text-sm text-hive-text-dim leading-[1.8] mb-6 max-w-[520px]">{d.desc}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(d.stats).map(([key, val]) => (
                    <div key={key} className="bg-hive-panel border border-hive-panel-border rounded p-3 text-center">
                      <span className={`font-display text-lg font-normal block mb-1 ${d.color}`}>{val}</span>
                      <span className="text-[10px] tracking-[2px] uppercase text-hive-text-dim">{key}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
