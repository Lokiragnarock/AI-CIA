import React, { useEffect, useRef, useState, useCallback } from 'react';

type DroneType = 'scout' | 'relay' | 'edge' | 'anchor';
type TerrainType = 'mountain' | 'river' | 'forest' | 'desert' | 'city';

interface Drone {
  type: DroneType;
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  dead: boolean;
}

interface FeedEntry {
  id: number;
  time: string;
  drone: { type: string; id: string };
  msg: string;
  isAlert?: boolean;
}

const DRONE_COLORS = { scout: '#00FF88', relay: '#00AAFF', edge: '#AA55FF', anchor: '#FFD700' };
const DRONE_COMMS = { scout: 60, relay: 200, edge: 150, anchor: 250 };
const DRONE_SPEED = { scout: 2.5, relay: 1.0, edge: 0.8, anchor: 0 };
const GRID_SIZE = 20;

function noise(x: number, y: number) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

export default function Sandbox() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [terrain, setTerrain] = useState<TerrainType>('mountain');
  const [selectedClass, setSelectedClass] = useState<DroneType>('scout');
  const [speed, setSpeed] = useState(2);
  const [showRanges, setShowRanges] = useState(false);
  const [deployed, setDeployed] = useState(false);
  const [paused, setPaused] = useState(false);
  
  const [counts, setCounts] = useState({ scout: 0, relay: 0, edge: 0, anchor: 0 });
  const [coveragePct, setCoveragePct] = useState(0);
  const [feed, setFeed] = useState<FeedEntry[]>([]);
  
  const dronesRef = useRef<Drone[]>([]);
  const terrainDataRef = useRef<number[]>([]);
  const coverageGridRef = useRef<number[]>([]);
  const gridDimsRef = useRef({ cols: 0, rows: 0, w: 0, h: 0 });
  const lastFeedTimeRef = useRef(0);
  const feedIdRef = useRef(0);

  const addFeedEntry = useCallback((drone: { type: string; id: string }, msg: string, isAlert = false) => {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setFeed(prev => {
      const newFeed = [{ id: feedIdRef.current++, time, drone, msg, isAlert }, ...prev];
      return newFeed.slice(0, 50);
    });
  }, []);

  const generateTerrain = useCallback((t: TerrainType, w: number, h: number) => {
    const cols = Math.ceil(w / GRID_SIZE);
    const rows = Math.ceil(h / GRID_SIZE);
    gridDimsRef.current = { cols, rows, w, h };
    
    const data = [];
    const scale = { mountain: 0.02, river: 0.015, forest: 0.03, desert: 0.008, city: 0.05 }[t];
    const seed = { mountain: 42, river: 137, forest: 88, desert: 7, city: 256 }[t];
    
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        data.push(noise(x * scale + seed, y * scale + seed));
      }
    }
    terrainDataRef.current = data;
    coverageGridRef.current = Array(cols * rows).fill(0);
  }, []);

  useEffect(() => {
    if (gridDimsRef.current.w > 0) {
      generateTerrain(terrain, gridDimsRef.current.w, gridDimsRef.current.h);
      dronesRef.current.forEach(d => d.dead = false);
      addFeedEntry({ type: 'edge', id: 'HQ' }, `Terrain switched to ${terrain.toUpperCase()}. Grid reset.`);
    }
  }, [terrain, generateTerrain, addFeedEntry]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      const wrap = canvas.parentElement;
      if (!wrap) return;
      canvas.width = wrap.offsetWidth;
      canvas.height = wrap.offsetHeight;
      generateTerrain(terrain, canvas.width, canvas.height);
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);

    let animationFrameId: number;

    const drawTerrain = () => {
      const { cols, rows, w, h } = gridDimsRef.current;
      const data = terrainDataRef.current;
      
      const terrainColors = {
        mountain: (v: number) => v > 0.7 ? '#1a2a20' : v > 0.4 ? '#0f1f18' : '#0a1612',
        river: (v: number) => v > 0.6 ? '#0a1825' : v > 0.35 ? '#0d1f2a' : '#081218',
        forest: (v: number) => v > 0.5 ? '#0f2218' : v > 0.25 ? '#0a1a12' : '#08140f',
        desert: (v: number) => v > 0.6 ? '#1f1a0a' : v > 0.3 ? '#18140a' : '#120f08',
        city: (v: number) => v > 0.65 ? '#151820' : v > 0.35 ? '#0f1218' : '#0a0e14'
      };
      const colorFn = terrainColors[terrain];

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          ctx.fillStyle = colorFn(data[y * cols + x]);
          ctx.fillRect(x * GRID_SIZE, y * GRID_SIZE, GRID_SIZE, GRID_SIZE);
        }
      }

      ctx.strokeStyle = '#0D222915';
      ctx.lineWidth = 0.5;
      for (let x = 0; x <= cols; x++) {
        ctx.beginPath(); ctx.moveTo(x * GRID_SIZE, 0); ctx.lineTo(x * GRID_SIZE, h); ctx.stroke();
      }
      for (let y = 0; y <= rows; y++) {
        ctx.beginPath(); ctx.moveTo(0, y * GRID_SIZE); ctx.lineTo(w, y * GRID_SIZE); ctx.stroke();
      }

      if (terrain === 'river') {
        ctx.strokeStyle = '#00AAFF15';
        ctx.lineWidth = 30;
        ctx.beginPath();
        ctx.moveTo(w * 0.3, 0);
        ctx.bezierCurveTo(w * 0.4, h * 0.3, w * 0.2, h * 0.6, w * 0.5, h);
        ctx.stroke();
      }

      if (terrain === 'city') {
        ctx.fillStyle = '#1a2030';
        ctx.strokeStyle = '#2a3545';
        ctx.lineWidth = 0.5;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            if (data[y * cols + x] > 0.65) {
              ctx.fillRect(x * GRID_SIZE + 2, y * GRID_SIZE + 2, GRID_SIZE - 4, GRID_SIZE - 4);
              ctx.strokeRect(x * GRID_SIZE + 2, y * GRID_SIZE + 2, GRID_SIZE - 4, GRID_SIZE - 4);
            }
          }
        }
      }

      const covGrid = coverageGridRef.current;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (covGrid[y * cols + x] > 0) {
            ctx.fillStyle = 'rgba(0,255,136,0.05)';
            ctx.fillRect(x * GRID_SIZE, y * GRID_SIZE, GRID_SIZE, GRID_SIZE);
          }
        }
      }
    };

    const drawDrone = (d: Drone) => {
      const color = DRONE_COLORS[d.type];
      const s = 8;

      if (showRanges) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, DRONE_COMMS[d.type], 0, Math.PI * 2);
        ctx.strokeStyle = color + '20';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = color + '05';
        ctx.fill();
      }

      if (d.type === 'scout' && deployed) {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.angle || 0);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 50, -0.3, 0.3);
        ctx.closePath();
        ctx.fillStyle = color + '10';
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.fillStyle = d.dead ? '#333' : color;
      ctx.strokeStyle = d.dead ? '#555' : color;
      ctx.lineWidth = 1.5;

      if (d.type === 'scout') {
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s, s);
        ctx.lineTo(0, s * 0.6);
        ctx.lineTo(-s, s);
        ctx.closePath();
        ctx.fill();
      } else if (d.type === 'relay') {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4);
        ctx.rotate(-Math.PI / 4);
      } else if (d.type === 'edge') {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = Math.PI / 3 * i - Math.PI / 2;
          const method = i === 0 ? 'moveTo' : 'lineTo';
          ctx[method](Math.cos(a) * s, Math.sin(a) * s);
        }
        ctx.closePath();
        ctx.fill();
      } else if (d.type === 'anchor') {
        ctx.fillRect(-s, -s, s * 2, s * 2);
        if (!d.dead) {
          ctx.beginPath();
          const sweep = (Date.now() / 1000) % (Math.PI * 2);
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, DRONE_COMMS[d.type] * 0.3, sweep, sweep + 0.5);
          ctx.closePath();
          ctx.fillStyle = color + '15';
          ctx.fill();
        }
      }

      ctx.restore();

      ctx.font = '9px "IBM Plex Mono"';
      ctx.fillStyle = d.dead ? '#555' : '#7A9AAA';
      ctx.textAlign = 'center';
      ctx.fillText(d.id, d.x, d.y - 14);

      if (d.dead) {
        ctx.font = '10px "IBM Plex Mono"';
        ctx.fillStyle = '#FF3B3B';
        ctx.fillText('OFFLINE', d.x, d.y + 22);
      }
    };

    const drawCommsLines = () => {
      const drones = dronesRef.current;
      for (let i = 0; i < drones.length; i++) {
        if (drones[i].dead) continue;
        for (let j = i + 1; j < drones.length; j++) {
          if (drones[j].dead) continue;
          const dx = drones[i].x - drones[j].x;
          const dy = drones[i].y - drones[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxR = Math.min(DRONE_COMMS[drones[i].type], DRONE_COMMS[drones[j].type]);
          if (dist < maxR) {
            const alpha = (1 - dist / maxR) * 0.3;
            ctx.beginPath();
            ctx.moveTo(drones[i].x, drones[i].y);
            ctx.lineTo(drones[j].x, drones[j].y);
            ctx.strokeStyle = DRONE_COLORS[drones[i].type];
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;

            const t = ((Date.now() / 1000) % 1);
            const px = drones[i].x + (drones[j].x - drones[i].x) * t;
            const py = drones[i].y + (drones[j].y - drones[i].y) * t;
            ctx.beginPath();
            ctx.arc(px, py, 2, 0, Math.PI * 2);
            ctx.fillStyle = DRONE_COLORS[drones[i].type];
            ctx.globalAlpha = alpha * 2;
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }
    };

    const updateDrones = () => {
      if (!deployed || paused) return;

      const speeds = [0.25, 0.5, 1, 1.5, 2, 3, 4, 6];
      const dt = speeds[speed - 1] || 1;
      const drones = dronesRef.current;
      const { cols, rows, w, h } = gridDimsRef.current;
      const covGrid = coverageGridRef.current;

      drones.forEach(d => {
        if (d.dead || d.type === 'anchor') return;

        let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0;
        let sCount = 0, aCount = 0, cCount = 0;

        drones.forEach(other => {
          if (other === d || other.dead) return;
          const dx = d.x - other.x;
          const dy = d.y - other.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 40 && dist > 0) {
            sx += dx / dist; sy += dy / dist; sCount++;
          }
          if (dist < DRONE_COMMS[d.type] && other.type === d.type) {
            ax += other.vx || 0; ay += other.vy || 0; aCount++;
          }
          if (dist < DRONE_COMMS[d.type]) {
            cx += other.x; cy += other.y; cCount++;
          }
        });

        let fx = 0, fy = 0;
        if (sCount > 0) { fx += sx / sCount * 2; fy += sy / sCount * 2; }
        if (aCount > 0) { fx += (ax / aCount) * 0.5; fy += (ay / aCount) * 0.5; }
        if (cCount > 0) { fx += (cx / cCount - d.x) * 0.005; fy += (cy / cCount - d.y) * 0.005; }

        if (d.type === 'scout') {
          let bestDx = 0, bestDy = 0, bestDist = Infinity;
          const gx = Math.floor(d.x / GRID_SIZE);
          const gy = Math.floor(d.y / GRID_SIZE);
          for (let dy2 = -5; dy2 <= 5; dy2++) {
            for (let dx2 = -5; dx2 <= 5; dx2++) {
              const nx = gx + dx2, ny = gy + dy2;
              if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
                if (covGrid[ny * cols + nx] === 0) {
                  const dd = Math.sqrt(dx2 * dx2 + dy2 * dy2);
                  if (dd < bestDist) { bestDist = dd; bestDx = dx2; bestDy = dy2; }
                }
              }
            }
          }
          if (bestDist < Infinity) {
            fx += bestDx * 0.3; fy += bestDy * 0.3;
          } else {
            fx += (Math.random() - 0.5) * 2; fy += (Math.random() - 0.5) * 2;
          }
        } else if (d.type === 'relay') {
          let scoutCx = 0, scoutCy = 0, sn = 0, edgeCx = 0, edgeCy = 0, en = 0;
          drones.forEach(o => {
            if (o.dead) return;
            if (o.type === 'scout') { scoutCx += o.x; scoutCy += o.y; sn++; }
            if (o.type === 'edge') { edgeCx += o.x; edgeCy += o.y; en++; }
          });
          if (sn > 0 && en > 0) {
            const midX = (scoutCx / sn + edgeCx / en) / 2;
            const midY = (scoutCy / sn + edgeCy / en) / 2;
            fx += (midX - d.x) * 0.01;
            fy += (midY - d.y) * 0.01;
          }
        } else if (d.type === 'edge') {
          let scx = 0, scy = 0, sn = 0;
          drones.forEach(o => {
            if (o.dead || o.type !== 'scout') return;
            const dd = Math.sqrt((o.x - d.x) ** 2 + (o.y - d.y) ** 2);
            if (dd < DRONE_COMMS[d.type]) { scx += o.x; scy += o.y; sn++; }
          });
          if (sn > 0) {
            fx += (scx / sn - d.x) * 0.008;
            fy += (scy / sn - d.y) * 0.008;
          }
        }

        const speedVal = DRONE_SPEED[d.type] * dt;
        const mag = Math.sqrt(fx * fx + fy * fy) || 1;
        d.vx = (fx / mag) * speedVal;
        d.vy = (fy / mag) * speedVal;
        d.x += d.vx;
        d.y += d.vy;
        d.angle = Math.atan2(d.vy, d.vx) + Math.PI / 2;

        d.x = Math.max(10, Math.min(w - 10, d.x));
        d.y = Math.max(10, Math.min(h - 10, d.y));

        if (d.type === 'scout' || d.type === 'anchor') {
          const gx = Math.floor(d.x / GRID_SIZE);
          const gy = Math.floor(d.y / GRID_SIZE);
          const range = d.type === 'anchor' ? 6 : 3;
          for (let dy2 = -range; dy2 <= range; dy2++) {
            for (let dx2 = -range; dx2 <= range; dx2++) {
              const nx = gx + dx2, ny = gy + dy2;
              if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
                covGrid[ny * cols + nx] = 1;
              }
            }
          }
        }
      });

      const covered = covGrid.filter(c => c > 0).length;
      const total = covGrid.length;
      if (total > 0) {
        setCoveragePct(Math.round(covered / total * 100));
      }
    };

    const generateFeedMessage = () => {
      const drones = dronesRef.current;
      if (drones.length === 0 || !deployed) return;
      const now = Date.now();
      const speeds = [0.25, 0.5, 1, 1.5, 2, 3, 4, 6];
      const dt = speeds[speed - 1] || 1;
      if (now - lastFeedTimeRef.current < 1500 / dt) return;
      lastFeedTimeRef.current = now;

      const alive = drones.filter(d => !d.dead);
      if (alive.length === 0) return;
      const d = alive[Math.floor(Math.random() * alive.length)];

      const messages = {
        scout: [
          `LiDAR contact, bearing ${Math.round(Math.random() * 360)}°, range ${Math.round(Math.random() * 200 + 20)}m`,
          `Sector scanned. Moving to next frontier cell.`,
          `Terrain elevation change detected — adjusting altitude.`,
          `Signal weak — requesting Relay repositioning.`
        ],
        relay: [
          `Link established with ${alive.filter(a => a.type === 'scout').length} Scouts.`,
          `RSSI: -${Math.round(Math.random() * 40 + 50)}dBm. Signal nominal.`,
          `Repositioning to optimize mesh coverage.`,
          `Data throughput: ${Math.round(Math.random() * 200 + 100)} packets/sec.`
        ],
        edge: [
          `Anomaly detected in sector ${String.fromCharCode(65 + Math.floor(Math.random() * 6))}${Math.floor(Math.random() * 8) + 1}. Confidence: ${Math.round(Math.random() * 20 + 75)}%`,
          `Processing queue: ${Math.round(Math.random() * 30 + 5)} packets. Inference latency: ${Math.round(Math.random() * 10 + 8)}ms.`,
          `Terrain classified: ${['rocky', 'flat', 'vegetation', 'water', 'urban'][Math.floor(Math.random() * 5)]}. Forwarding to HQ.`,
          `Reassigning Scout patrol zones for optimal coverage.`
        ],
        anchor: [
          `Wide sweep complete. ${Math.round(Math.random() * 20 + 5)} contacts logged.`,
          `Holding position. All sectors clear.`,
          `GPS calibration broadcast sent to swarm.`,
          `Persistent coverage: ${Math.round(Math.random() * 30 + 60)}% of assigned zone.`
        ]
      };

      const msg = messages[d.type][Math.floor(Math.random() * messages[d.type].length)];
      addFeedEntry(d, msg);
    };

    const simLoop = () => {
      const { w, h } = gridDimsRef.current;
      ctx.clearRect(0, 0, w, h);
      drawTerrain();
      updateDrones();
      drawCommsLines();
      dronesRef.current.forEach(drawDrone);
      generateFeedMessage();
      animationFrameId = requestAnimationFrame(simLoop);
    };

    simLoop();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [terrain, deployed, paused, speed, showRanges, generateTerrain, addFeedEntry]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dronesRef.current.length >= 20) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    
    const typeCount = dronesRef.current.filter(d => d.type === selectedClass).length + 1;
    const id = selectedClass.toUpperCase() + '-' + typeCount;
    
    dronesRef.current.push({
      type: selectedClass,
      id,
      x, y,
      vx: 0, vy: 0,
      angle: 0,
      dead: false
    });
    
    setCounts(prev => ({ ...prev, [selectedClass]: prev[selectedClass] + 1 }));
    
    if (deployed) {
      addFeedEntry({ type: selectedClass, id }, 'Deployed to field.');
    }
  };

  const handleDeploy = () => {
    if (dronesRef.current.length === 0) return;
    setDeployed(true);
    setPaused(false);
    addFeedEntry({ type: 'edge', id: 'HQ' }, '⚡ SWARM DEPLOYED. All units active.');
  };

  const handleKillRelay = () => {
    const drones = dronesRef.current;
    const relays = drones.filter(d => d.type === 'relay' && !d.dead);
    if (relays.length === 0) {
      const alive = drones.filter(d => !d.dead);
      if (alive.length === 0) return;
      const victim = alive[Math.floor(Math.random() * alive.length)];
      victim.dead = true;
      addFeedEntry(victim, '⚠ UNIT OFFLINE — Link lost!', true);
      addFeedEntry({ type: 'edge', id: 'HQ' }, '🔴 LINK DEGRADED in affected zone. Rerouting...', true);
    } else {
      const victim = relays[Math.floor(Math.random() * relays.length)];
      victim.dead = true;
      addFeedEntry(victim, '⚠ RELAY OFFLINE — Signal lost!', true);
      addFeedEntry({ type: 'edge', id: 'HQ' }, '🔴 MESH REROUTING — Neighboring relays compensating...', true);
    }
    
    setCounts({
      scout: drones.filter(d => d.type === 'scout' && !d.dead).length,
      relay: drones.filter(d => d.type === 'relay' && !d.dead).length,
      edge: drones.filter(d => d.type === 'edge' && !d.dead).length,
      anchor: drones.filter(d => d.type === 'anchor' && !d.dead).length,
    });
  };

  return (
    <section id="sandbox" className="pt-20">
      <div className="max-w-7xl mx-auto px-10">
        <div className="font-mono text-[11px] tracking-[4px] uppercase text-hive-text-dim mb-2">Act 3 — Deploy the Swarm</div>
        <h2 className="font-sans font-bold text-[clamp(28px,5vw,42px)] text-hive-text leading-tight mb-4">Your command center</h2>
        <p className="text-hive-text-dim text-sm max-w-[560px] leading-relaxed">Place drones on the map, hit deploy, and watch them self-organize. Kill a relay to test resilience. Switch terrains. This is the real thing.</p>
        
        <div className="mt-10 border border-hive-panel-border rounded-lg overflow-hidden bg-hive-panel">
          <div className="flex items-center justify-between p-3 px-5 border-b border-hive-panel-border flex-wrap gap-3">
            <div className="flex gap-1">
              {(['mountain', 'river', 'forest', 'desert', 'city'] as TerrainType[]).map(t => (
                <button
                  key={t}
                  onClick={() => setTerrain(t)}
                  className={`font-mono text-[11px] tracking-[1px] px-3.5 py-1.5 bg-transparent border rounded-[3px] transition-all duration-200 ${
                    terrain === t ? 'border-hive-green text-hive-green bg-hive-green-dim' : 'border-hive-panel-border text-hive-text-dim hover:border-hive-text-dim'
                  }`}
                >
                  {t === 'mountain' && 'Mountain'}
                  {t === 'river' && 'River'}
                  {t === 'forest' && 'Forest'}
                  {t === 'desert' && 'Desert'}
                  {t === 'city' && 'City'}
                </button>
              ))}
            </div>
            <div className="flex gap-2 items-center">
              <div className="flex items-center gap-2 text-[11px] text-hive-text-dim mr-2">
                <span>Speed</span>
                <input 
                  type="range" 
                  min="1" max="8" 
                  value={speed} 
                  onChange={(e) => setSpeed(parseInt(e.target.value))}
                  className="w-20 h-[3px] bg-hive-panel-border rounded-sm appearance-none accent-hive-green"
                />
                <span>{speed}x</span>
              </div>
              <button 
                onClick={() => setShowRanges(!showRanges)}
                className={`font-mono text-[11px] px-3.5 py-1.5 border rounded-[3px] transition-all duration-200 ${
                  showRanges ? 'bg-hive-green-dim border-hive-green text-hive-green' : 'bg-hive-panel border-hive-panel-border text-hive-text-dim hover:border-hive-text-dim hover:text-hive-text'
                }`}
              >
                Ranges
              </button>
              <button 
                onClick={handleDeploy}
                className={`font-mono text-[11px] px-3.5 py-1.5 border rounded-[3px] transition-all duration-200 ${
                  deployed && !paused ? 'bg-hive-green-dim border-hive-green text-hive-green' : 'bg-hive-panel border-hive-green text-hive-green hover:bg-hive-green-dim'
                }`}
              >
                ▶ Deploy
              </button>
              <button 
                onClick={() => setPaused(!paused)}
                className={`font-mono text-[11px] px-3.5 py-1.5 border rounded-[3px] transition-all duration-200 ${
                  paused ? 'bg-hive-panel border-hive-panel-border text-hive-text' : 'bg-hive-panel border-hive-panel-border text-hive-text-dim hover:border-hive-text-dim hover:text-hive-text'
                }`}
              >
                {paused ? '▶ Resume' : '⏸ Pause'}
              </button>
              <button 
                onClick={handleKillRelay}
                className="font-mono text-[11px] px-3.5 py-1.5 bg-hive-panel border border-hive-red text-hive-red rounded-[3px] transition-all duration-200 hover:bg-[#FF3B3B22]"
              >
                Kill Relay
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr_280px] min-h-[600px]">
            <div className="border-b lg:border-b-0 lg:border-r border-hive-panel-border p-4 flex flex-row lg:flex-col gap-3 flex-wrap">
              <h4 className="w-full text-[11px] tracking-[2px] uppercase text-hive-text-dim mb-1">Place Drones</h4>
              {(['scout', 'relay', 'edge', 'anchor'] as DroneType[]).map(type => (
                <button
                  key={type}
                  onClick={() => setSelectedClass(type)}
                  className={`flex items-center gap-3 p-3 bg-hive-bg border rounded transition-all duration-200 text-hive-text font-mono text-xs ${
                    selectedClass === type 
                      ? `border-2 ${type === 'scout' ? 'border-hive-green' : type === 'relay' ? 'border-hive-blue' : type === 'edge' ? 'border-hive-purple' : 'border-hive-gold'}` 
                      : 'border-hive-panel-border hover:border-hive-text-dim'
                  }`}
                >
                  <div className="w-7 h-7 flex items-center justify-center">
                    {type === 'scout' && <svg width="20" height="20" viewBox="0 0 20 20"><polygon points="10,2 17,16 10,13 3,16" fill="#00FF88"/></svg>}
                    {type === 'relay' && <svg width="20" height="20" viewBox="0 0 20 20"><rect x="4" y="4" width="12" height="12" transform="rotate(45 10 10)" fill="#00AAFF"/></svg>}
                    {type === 'edge' && <svg width="20" height="20" viewBox="0 0 20 20"><polygon points="10,2 18,7 18,13 10,18 2,13 2,7" fill="#AA55FF"/></svg>}
                    {type === 'anchor' && <svg width="20" height="20" viewBox="0 0 20 20"><rect x="4" y="4" width="12" height="12" fill="#FFD700"/></svg>}
                  </div>
                  <span className={`font-medium ${type === 'scout' ? 'text-hive-green' : type === 'relay' ? 'text-hive-blue' : type === 'edge' ? 'text-hive-purple' : 'text-hive-gold'}`}>
                    {type === 'scout' ? 'Scout' : type === 'relay' ? 'Relay' : type === 'edge' ? 'Edge Node' : 'Anchor'}
                  </span>
                  <span className="ml-auto text-[11px] text-hive-text-dim">{counts[type]}</span>
                </button>
              ))}
              <div className="mt-auto text-[11px] text-hive-text-dim leading-[1.5] w-full pt-4">
                Click a class above, then click on the map to place. Max 20 drones.
              </div>
            </div>
            
            <div className="relative bg-hive-bg overflow-hidden min-h-[450px]">
              <canvas 
                ref={canvasRef} 
                onClick={handleCanvasClick}
                className="block w-full h-full cursor-crosshair" 
              />
            </div>
            
            <div className="border-t lg:border-t-0 lg:border-l border-hive-panel-border flex flex-col h-[300px] lg:h-auto">
              <div className="p-3 px-4 border-b border-hive-panel-border text-[11px] tracking-[2px] uppercase text-hive-text-dim flex justify-between items-center">
                <span>HQ Intel Feed</span>
                <div className="w-1.5 h-1.5 rounded-full bg-hive-green animate-pulse" />
              </div>
              <div className="p-3 px-4 border-b border-hive-panel-border">
                <div className="text-[10px] tracking-[2px] uppercase text-hive-text-dim">Area Coverage</div>
                <div className="h-1 bg-hive-panel-border rounded-sm mt-1.5 overflow-hidden">
                  <div className="h-full bg-hive-green rounded-sm transition-all duration-300" style={{ width: `${coveragePct}%` }} />
                </div>
                <div className="font-display text-base text-hive-green mt-1">{coveragePct}%</div>
              </div>
              <div className="flex-1 overflow-y-auto py-2 text-xs flex flex-col">
                {feed.map(entry => (
                  <div key={entry.id} className="px-4 py-1.5 border-b border-[#0A1318] leading-[1.5] animate-[feedIn_0.3s_ease-out]">
                    <span className="text-hive-text-dim text-[10px]">{entry.time}</span>{' '}
                    <span className={
                      entry.drone.type === 'scout' ? 'text-hive-green' : 
                      entry.drone.type === 'relay' ? 'text-hive-blue' : 
                      entry.drone.type === 'edge' ? 'text-hive-purple' : 
                      entry.drone.type === 'anchor' ? 'text-hive-gold' : 'text-hive-text'
                    }>[{entry.drone.id}]</span>{' '}
                    <span className={entry.isAlert ? 'text-hive-red font-medium' : ''}>{entry.msg}</span>
                  </div>
                ))}
                <style>{`@keyframes feedIn { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }`}</style>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
