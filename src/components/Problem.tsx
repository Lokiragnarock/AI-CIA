import { motion } from 'motion/react';

export default function Problem() {
  const problems = [
    { num: '01', title: 'Coverage Gaps', desc: "Human patrol teams can't cover all terrain continuously. Gaps in coverage are exploitation points that adversaries actively seek out.", color: 'bg-hive-red' },
    { num: '02', title: 'Communication Lag', desc: "Field teams relay information through multiple hops before it reaches command. By the time HQ knows, the moment has passed.", color: 'bg-hive-amber' },
    { num: '03', title: 'Scaling Cost', desc: "Deploying more human personnel is expensive, dangerous, and logistically complex. You can't just double your headcount overnight.", color: 'bg-hive-amber' },
  ];

  return (
    <section id="problem" className="py-32">
      <div className="max-w-7xl mx-auto px-10">
        <div className="font-mono text-[11px] tracking-[4px] uppercase text-hive-text-dim mb-2">The Problem</div>
        <h2 className="font-sans font-bold text-[clamp(28px,5vw,42px)] text-hive-text leading-tight mb-4">Why borders have blind spots</h2>
        <p className="text-hive-text-dim text-sm max-w-[560px] leading-relaxed">Modern perimeter defense faces three challenges that human teams alone can't solve.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
          {problems.map((p, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="bg-hive-panel border border-hive-panel-border rounded relative overflow-hidden p-8"
            >
              <div className={`absolute top-0 left-0 right-0 h-[2px] ${p.color}`} />
              <div className="font-display text-5xl font-bold text-hive-grid mb-4">{p.num}</div>
              <h3 className="font-sans text-[22px] font-bold mb-3">{p.title}</h3>
              <p className="text-sm text-hive-text-dim leading-relaxed">{p.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
