export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#080C0F]/85 backdrop-blur-md border-b border-hive-grid px-10 h-14 flex items-center justify-between transition-transform duration-300">
      <a href="#" className="font-display font-black text-lg tracking-[6px] text-hive-green no-underline flex items-baseline">
        HIVE <span className="text-hive-text-dim font-normal text-[11px] tracking-[2px] ml-3">SWARM DEFENSE</span>
      </a>
      <div className="hidden md:flex gap-8">
        {['Fleet', 'Hardware', 'Deploy', 'Logic'].map((item) => (
          <a
            key={item}
            href={`#${item.toLowerCase()}`}
            className="font-mono text-xs tracking-[2px] uppercase text-hive-text-dim no-underline transition-colors duration-200 hover:text-hive-green"
          >
            {item}
          </a>
        ))}
      </div>
    </nav>
  );
}
