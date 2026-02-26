import { useState, useEffect, useRef, useCallback } from "react";

// ─── CIRCUIT DATA ─────────────────────────────────────────────────────────────
const CIRCUITS = {
  scout: {
    label: 'SCOUT',
    color: '#00FF88',
    tagline: 'The eyes of the swarm. This chip flies ahead and scans everything.',
    topic: 'hive/telemetry/scout',
    components: [
      { id:'esp32',  label:'ESP32-WROOM', x:242, y:192, w:154, h:110, pins:{top:8,bottom:8,left:5,right:5}, color:'#1E3A2A', textColor:'#00FF88', pkg:'qfp',  desc:'The brain. Runs the scanning loop 60 times per second.' },
      { id:'lidar',  label:'VL53L0X',    x:49,  y:159, w:121, h:88,  pins:{top:4,bottom:4,left:3,right:3}, color:'#122A1A', textColor:'#00FF88', pkg:'qfp',  desc:'Time-of-flight LiDAR. Fires a laser pulse and times the bounce back.' },
      { id:'oled',   label:'SSD1306',    x:445, y:140, w:126, h:93,  pins:{top:0,bottom:6,left:0,right:0}, color:'#0E1A14', textColor:'#7A9AAA', pkg:'sop',  desc:'Shows bearing, battery %, and alerts like CONTACT.' },
      { id:'seg',    label:'TM1637',     x:445, y:283, w:115, h:77,  pins:{top:0,bottom:4,left:0,right:0}, color:'#0E1A14', textColor:'#FFAA00', pkg:'sop',  desc:'4-digit display. Shows live distance in mm.' },
      { id:'buzzer', label:'Buzzer',     x:258, y:357, w:99,  h:71,  pins:{top:0,bottom:2,left:0,right:0}, color:'#2A1010', textColor:'#FF3B3B', pkg:'can',  desc:'Fires when an object enters the alert threshold (< 500mm).' },
    ],
    wires: [
      { from:'esp32', to:'lidar',  color:'#00FF8866' },
      { from:'esp32', to:'oled',   color:'#7A9AAA66' },
      { from:'esp32', to:'seg',    color:'#FFAA0066' },
      { from:'esp32', to:'buzzer', color:'#FF3B3B66' },
    ],
    annotations: [
      { target:'lidar',  text:'Fires 60 laser pulses per second. Distance = (speed of light × round-trip time) ÷ 2.' },
      { target:'esp32',  text:'When distance < 500mm → triggers CONTACT state. Buzzer fires. OLED shows alert.' },
      { target:'seg',    text:'Flickers between readings. Shows e.g. 0142 (142mm away).' },
      { target:'oled',   text:'Displays scanning animation between readings, snaps to CONTACT banner on detection.' },
    ],
    statusNarrator: (d) => {
      if (d.status === 'CONTACT') return `Object detected ${d.distance_mm}mm away — buzzer active, CONTACT alert on display.`;
      if (d.distance_mm < 800) return `Scanning... object at ${d.distance_mm}mm. Approaching alert threshold.`;
      return `Clear terrain. LiDAR reading ${d.distance_mm}mm. Scanning at 60Hz.`;
    },
    generateData: (t) => {
      const base = 1200 + Math.sin(t/40)*600 + Math.sin(t/13)*200;
      const noise = (Math.random()-0.5)*80;
      const dist = Math.max(80, Math.round(base+noise));
      return { drone_id:'scout-01', distance_mm:dist, status: dist<500?'CONTACT':'SCANNING', timestamp:Date.now() };
    },
  },

  relay: {
    label: 'RELAY',
    color: '#00AAFF',
    tagline: 'Doesn\'t scan. Listens, and keeps everyone talking.',
    topic: 'hive/telemetry/relay',
    components: [
      { id:'esp32', label:'ESP32-WROOM',  x:231, y:192, w:154, h:110, pins:{top:8,bottom:8,left:5,right:5}, color:'#1A2A3A', textColor:'#00AAFF', pkg:'qfp', desc:'Monitors signal strength from neighbors and repositions if RSSI drops.' },
      { id:'lora',  label:'LoRa SX1276', x:44,  y:162, w:126, h:88,  pins:{top:5,bottom:5,left:4,right:4}, color:'#0E1828', textColor:'#00AAFF', pkg:'qfp', desc:'Long-range radio. 400m comms radius. The reason this drone exists.' },
      { id:'oled',  label:'SSD1306',     x:434, y:140, w:126, h:93,  pins:{top:0,bottom:6,left:0,right:0}, color:'#0E1A1A', textColor:'#7A9AAA', pkg:'sop', desc:'Shows which nodes it\'s bridging and current hop count.' },
      { id:'seg',   label:'TM1637',      x:434, y:283, w:115, h:77,  pins:{top:0,bottom:4,left:0,right:0}, color:'#0E1A1A', textColor:'#FFAA00', pkg:'sop', desc:'Shows RSSI value in dBm, e.g. -067.' },
      { id:'enc',   label:'Rotary Enc.', x:247, y:357, w:104, h:71,  pins:{top:0,bottom:3,left:0,right:0}, color:'#1A1A0A', textColor:'#FFAA00', pkg:'can', desc:'Simulates operator adjusting relay position or channel.' },
      { id:'leds',  label:'LED × 3',    x:52,  y:294, w:99,  h:60,  pins:{top:0,bottom:3,left:0,right:0}, color:'#0E0E0E', textColor:'#E8EEF2', pkg:'sop', desc:'Green = uplink active. Blue = downlink active. Red = link lost.' },
    ],
    wires: [
      { from:'esp32', to:'lora', color:'#00AAFF66' },
      { from:'esp32', to:'oled', color:'#7A9AAA66' },
      { from:'esp32', to:'seg',  color:'#FFAA0066' },
      { from:'esp32', to:'enc',  color:'#FFAA0044' },
      { from:'esp32', to:'leds', color:'#ffffff44' },
    ],
    annotations: [
      { target:'lora',  text:'Measures RSSI from each neighbor. If RSSI < -90 dBm → SIGNAL WEAK state.' },
      { target:'esp32', text:'In SIGNAL WEAK state, drone autonomously repositions toward the weakest node.' },
      { target:'leds',  text:'At a glance: green uplink, blue downlink, red = total link failure.' },
      { target:'oled',  text:'Shows "BRIDGING: SCOUT-3 → EDGE-1" so you always know what it\'s connecting.' },
    ],
    statusNarrator: (d) => {
      const b = d.bridging || ['—', '—'];
      if (d.link_status==='LOST') return `Signal lost. RSSI ${d.rssi_dbm} dBm — below threshold. Repositioning.`;
      if (d.rssi_dbm < -80) return `Weak signal at ${d.rssi_dbm} dBm. Bridging ${b[0]} → ${b[1]}. Holding.`;
      return `Nominal. RSSI ${d.rssi_dbm} dBm. Bridging ${b[0]} → ${b[1]}.`;
    },
    generateData: (t) => {
      const rssi = -60 + Math.round(Math.sin(t/50)*25 + Math.sin(t/17)*8);
      return { drone_id:'relay-01', rssi_dbm:rssi, bridging:['SCOUT-03','EDGE-01'], link_status: rssi < -88 ? 'LOST' : 'ACTIVE' };
    },
  },

  edge: {
    label: 'EDGE NODE',
    color: '#AA55FF',
    tagline: 'This drone thinks. Turns raw sensor noise into intelligence.',
    topic: 'hive/telemetry/edge',
    components: [
      { id:'esp32', label:'ESP32-WROOM', x:236, y:187, w:154, h:110, pins:{top:8,bottom:8,left:5,right:5}, color:'#22103A', textColor:'#AA55FF', pkg:'qfp', desc:'Runs inference on incoming Scout data. Classifies terrain, flags anomalies.' },
      { id:'sd',    label:'SD Card',    x:46,  y:162, w:121, h:88,  pins:{top:4,bottom:4,left:3,right:0}, color:'#0E0E1A', textColor:'#7A9AAA', pkg:'qfp', desc:'Buffers incoming data packets. Simulates the processing queue backing up.' },
      { id:'oled',  label:'SSD1306',    x:440, y:137, w:126, h:93,  pins:{top:0,bottom:6,left:0,right:0}, color:'#0E0E1A', textColor:'#7A9AAA', pkg:'sop', desc:'Shows inference results: ANOMALY / Confidence: 87%.' },
      { id:'seg',   label:'TM1637',     x:440, y:280, w:115, h:77,  pins:{top:0,bottom:4,left:0,right:0}, color:'#0E0E1A', textColor:'#FFAA00', pkg:'sop', desc:'Shows queue depth — how many packets are waiting to be processed.' },
      { id:'led',   label:'LED',        x:258, y:354, w:99,  h:66,  pins:{top:0,bottom:2,left:0,right:0}, color:'#1A0A1A', textColor:'#AA55FF', pkg:'can', desc:'Rapid blink = actively running inference. Solid = idle.' },
    ],
    wires: [
      { from:'esp32', to:'sd',   color:'#7A9AAA66' },
      { from:'esp32', to:'oled', color:'#AA55FF66' },
      { from:'esp32', to:'seg',  color:'#FFAA0066' },
      { from:'esp32', to:'led',  color:'#AA55FF44' },
    ],
    annotations: [
      { target:'sd',   text:'Each write = one incoming Scout packet. Queue depth rises faster than inference can clear it during bursts.' },
      { target:'esp32',text:'Each inference cycle takes ~15ms. After processing: label + confidence score emitted to HQ.' },
      { target:'seg',  text:'Watch the queue rise and fall in real time. Over 50 → QUEUE FULL, packets drop.' },
      { target:'led',  text:'Flickers at inference rate. Faster flicker = heavier load.' },
    ],
    statusNarrator: (d) => {
      if (d.queue_depth > 50) return `Queue overloaded (${d.queue_depth} items). Dropping packets. Inference at capacity.`;
      if (d.last_inference?.label === 'ANOMALY') return `Anomaly flagged. Confidence: ${Math.round(d.last_inference.confidence*100)}%. Alert sent to HQ. Queue: ${d.queue_depth}`;
      return `Processing queue at ${d.queue_depth}. Last result: ${d.last_inference?.label||'CLEAR'}. ${d.packets_processed} packets total.`;
    },
    generateData: (t) => {
      const q = Math.max(0,Math.round(20+Math.sin(t/35)*18+Math.random()*8));
      const isAnomaly = Math.sin(t/80) > 0.6;
      return { drone_id:'edge-01', queue_depth:q, last_inference:{ label:isAnomaly?'ANOMALY':'CLEAR', confidence:isAnomaly?(0.7+Math.random()*0.25):(0.3+Math.random()*0.2) }, packets_processed: 1000+t*2 };
    },
  },

  anchor: {
    label: 'ANCHOR',
    color: '#FFD700',
    tagline: 'Doesn\'t move. Doesn\'t rest. Watches everything, always.',
    topic: 'hive/telemetry/anchor',
    components: [
      { id:'esp32',  label:'ESP32-WROOM', x:236, y:187, w:154, h:110, pins:{top:8,bottom:8,left:5,right:5}, color:'#2A2000', textColor:'#FFD700', pkg:'qfp', desc:'Fixed loop. Each rotation logs contacts and broadcasts GPS calibration.' },
      { id:'servo',  label:'SG90 Servo', x:46,  y:162, w:121, h:88,  pins:{top:3,bottom:3,left:2,right:2}, color:'#1A1200', textColor:'#FFD700', pkg:'can', desc:'Physically rotates the sensor head. ~6 RPM = one full sweep every 10 seconds.' },
      { id:'oled',   label:'SSD1306',    x:440, y:137, w:126, h:93,  pins:{top:0,bottom:6,left:0,right:0}, color:'#0E0E0A', textColor:'#7A9AAA', pkg:'sop', desc:'ASCII sector map updating as the sweep completes each quadrant.' },
      { id:'seg',    label:'TM1637',     x:440, y:280, w:115, h:77,  pins:{top:0,bottom:4,left:0,right:0}, color:'#0E0E0A', textColor:'#FFAA00', pkg:'sop', desc:'Total contacts detected this session. Increments on each new contact.' },
      { id:'buzzer', label:'Buzzer',     x:255, y:354, w:104, h:68,  pins:{top:0,bottom:2,left:0,right:0}, color:'#2A1200', textColor:'#FF3B3B', pkg:'can', desc:'Single beep per new contact. Silence = clear sector.' },
    ],
    wires: [
      { from:'esp32', to:'servo',  color:'#FFD70066' },
      { from:'esp32', to:'oled',   color:'#7A9AAA66' },
      { from:'esp32', to:'seg',    color:'#FFAA0066' },
      { from:'esp32', to:'buzzer', color:'#FF3B3B44' },
    ],
    annotations: [
      { target:'servo',  text:'The physical rotation is the tell. When you see it spin, you\'re watching a drone sweep a 500m radius.' },
      { target:'oled',   text:'ASCII sector diagram — N/S/E/W quadrants fill in as sweep completes each one.' },
      { target:'seg',    text:'Session contact counter. 4 contacts = 4 things moved through the perimeter.' },
      { target:'buzzer', text:'Beep on new contact only. Lets an operator monitor by sound alone.' },
    ],
    statusNarrator: (d) => {
      if (d.last_contact) return `NEW CONTACT — Sector ${d.last_contact.sector}, range ${d.last_contact.range_m}m. ${d.contacts_total} total this session.`;
      return `Sweeping at ${d.sweep_angle}°. ${d.contacts_total} contacts logged. GPS calibration broadcast every 30s.`;
    },
    generateData: (t) => {
      const angle = (t*2.2)%360;
      const newContact = Math.random() < 0.02;
      const sectors = ['A1','B2','C3','D4','A3','B4'];
      return { drone_id:'anchor-01', sweep_angle:Math.round(angle), contacts_total:Math.floor(t/150), last_contact: newContact?{ sector:sectors[Math.floor(Math.random()*sectors.length)], range_m:Math.floor(Math.random()*450+30) }:null };
    },
  },
};

// ─── CIRCUIT CANVAS ───────────────────────────────────────────────────────────
function CircuitCanvas({ circuit, data, activeComp, setActiveComp }: any) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tRef = useRef(0);
  const rafRef = useRef<number>(null);
  const dprRef = useRef(1);
  // Logical size (CSS pixels)
  const LW = 616, LH = 473;

  const cfg = CIRCUITS[circuit as keyof typeof CIRCUITS];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    dprRef.current = dpr;
    // Set backing store at full resolution
    canvas.width  = LW * dpr;
    canvas.height = LH * dpr;
    canvas.style.width  = LW + 'px';
    canvas.style.height = LH + 'px';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const W = LW, H = LH;

    const drawLoop = () => {
      rafRef.current = requestAnimationFrame(drawLoop);
      tRef.current++;
      const t = tRef.current;
      ctx.clearRect(0,0,W,H);

      // PCB background
      ctx.fillStyle = '#0A1A0F';
      ctx.fillRect(0,0,W,H);

      // PCB grid traces
      ctx.strokeStyle='rgba(0,80,30,0.15)';
      ctx.lineWidth=0.5;
      for (let x=0;x<W;x+=20){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
      for (let y=0;y<H;y+=20){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }

      // Via dots
      ctx.fillStyle='rgba(0,100,40,0.2)';
      for (let x=20;x<W;x+=40) for (let y=20;y<H;y+=40) {
        ctx.beginPath(); ctx.arc(x,y,2,0,Math.PI*2); ctx.fill();
      }

      // Wires with animated data flow
      cfg.wires.forEach((wire,wi) => {
        const a = cfg.components.find(c=>c.id===wire.from);
        const b = cfg.components.find(c=>c.id===wire.to);
        if(!a||!b) return;
        const ax=a.x+a.w/2, ay=a.y+a.h/2;
        const bx=b.x+b.w/2, by=b.y+b.h/2;

        // Trace line
        ctx.beginPath();
        ctx.moveTo(ax,ay);
        const mx = (ax+bx)/2;
        ctx.lineTo(mx,ay); ctx.lineTo(mx,by); ctx.lineTo(bx,by);
        ctx.strokeStyle=wire.color;
        ctx.lineWidth=2; ctx.setLineDash([4,4]);
        ctx.lineDashOffset=-(t*1.5+wi*10)%8;
        ctx.stroke();
        ctx.setLineDash([]);

        // Packet dot
        const frac=((t*0.8+wi*20)%80)/80;
        const pts=[{x:ax,y:ay},{x:mx,y:ay},{x:mx,y:by},{x:bx,y:by}];
        const segCount=pts.length-1;
        const totalFrac=frac*segCount;
        const seg=Math.min(Math.floor(totalFrac),segCount-1);
        const segFrac=totalFrac-seg;
        const px=pts[seg].x+(pts[seg+1].x-pts[seg].x)*segFrac;
        const py=pts[seg].y+(pts[seg+1].y-pts[seg].y)*segFrac;
        ctx.beginPath(); ctx.arc(px,py,3,0,Math.PI*2);
        ctx.fillStyle=wire.color.replace('66','CC'); ctx.fill();
      });

      // roundRect helper
      const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
        ctx.beginPath();
        ctx.moveTo(x+r, y);
        ctx.lineTo(x+w-r, y); ctx.arcTo(x+w,y,x+w,y+r,r);
        ctx.lineTo(x+w, y+h-r); ctx.arcTo(x+w,y+h,x+w-r,y+h,r);
        ctx.lineTo(x+r, y+h); ctx.arcTo(x,y+h,x,y+h-r,r);
        ctx.lineTo(x, y+r); ctx.arcTo(x,y,x+r,y,r);
        ctx.closePath();
      };

      // Components — clean crisp IC rendering
      cfg.components.forEach(comp => {
        const isActive = activeComp === comp.id;
        const { x, y, w, h, pins = {} as any, pkg = 'qfp' } = comp;
        const cx = x + w / 2, cy = y + h / 2;

        ctx.save();

        // ── Pins ─────────────────────────────────────────────────────
        const PIN_LEN = 9, PIN_W = 3.5;
        const drawPins = (side: string, count: number) => {
          if (!count) return;
          for (let i = 0; i < count; i++) {
            const frac = (i + 1) / (count + 1);
            let px=0, py=0, pw=0, ph=0;
            if (side==='top')    { px=x+frac*w-PIN_W/2; py=y-PIN_LEN; pw=PIN_W; ph=PIN_LEN; }
            if (side==='bottom') { px=x+frac*w-PIN_W/2; py=y+h;       pw=PIN_W; ph=PIN_LEN; }
            if (side==='left')   { px=x-PIN_LEN; py=y+frac*h-PIN_W/2; pw=PIN_LEN; ph=PIN_W; }
            if (side==='right')  { px=x+w;       py=y+frac*h-PIN_W/2; pw=PIN_LEN; ph=PIN_W; }
            // PCB copper pad
            ctx.fillStyle = '#5A4010CC';
            ctx.fillRect(px-0.5, py-0.5, pw+1, ph+1);
            // Solder / tin plating
            const g = ctx.createLinearGradient(px,py,px+pw,py+ph);
            g.addColorStop(0,   '#C8A050');
            g.addColorStop(0.45,'#E8C870');
            g.addColorStop(1,   '#886020');
            ctx.fillStyle = g;
            ctx.fillRect(px+0.5, py+0.5, pw-1, ph-1);
            // Highlight edge
            ctx.fillStyle='rgba(255,230,150,0.28)';
            if (side==='top'||side==='bottom') ctx.fillRect(px+1,py+0.5,pw-2,1.5);
            else ctx.fillRect(px+0.5,py+1,1.5,ph-2);
            if (isActive) {
              ctx.fillStyle=cfg.color+'28'; ctx.fillRect(px,py,pw,ph);
            }
          }
        };
        drawPins('top',pins.top||0); drawPins('bottom',pins.bottom||0);
        drawPins('left',pins.left||0); drawPins('right',pins.right||0);

        // ── Shadow ───────────────────────────────────────────────────
        ctx.fillStyle='rgba(0,0,0,0.5)';
        roundRect(ctx, x+3, y+3, w, h, 3); ctx.fill();

        // ── Body ─────────────────────────────────────────────────────
        ctx.fillStyle = comp.color;
        roundRect(ctx, x, y, w, h, 3); ctx.fill();
        // Top bevel
        const bv = ctx.createLinearGradient(x,y,x,y+20);
        bv.addColorStop(0,'rgba(255,255,255,0.08)'); bv.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=bv; roundRect(ctx,x,y,w,h,3); ctx.fill();

        // ── Silk outline ──────────────────────────────────────────────
        ctx.strokeStyle = isActive ? cfg.color : comp.textColor+'38';
        ctx.lineWidth   = isActive ? 1.5 : 0.75;
        roundRect(ctx, x, y, w, h, 3); ctx.stroke();
        // Inner silk rect
        ctx.strokeStyle=comp.textColor+'10'; ctx.lineWidth=0.5;
        roundRect(ctx,x+5,y+5,w-10,h-10,2); ctx.stroke();

        // ── Crosshatch texture (QFP) ──────────────────────────────────
        if (pkg==='qfp') {
          ctx.strokeStyle=comp.textColor+'06'; ctx.lineWidth=0.5;
          for (let tx=x+12;tx<x+w-4;tx+=7){
            ctx.beginPath(); ctx.moveTo(tx,y+6); ctx.lineTo(tx,y+h-6); ctx.stroke();
          }
        }

        // ── Pin 1 marker ──────────────────────────────────────────────
        ctx.beginPath(); ctx.arc(x+9,y+9,2,0,Math.PI*2);
        ctx.fillStyle=comp.textColor+'55'; ctx.fill();

        // ── Labels ───────────────────────────────────────────────────
        ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillStyle=comp.textColor;
        ctx.font=`600 ${w>100?12:10.5}px 'IBM Plex Mono',monospace`;
        ctx.fillText(comp.label, cx, cy-(h>70?13:5));
        ctx.font=`400 8px 'IBM Plex Mono',monospace`;
        ctx.fillStyle=comp.textColor+'48';
        const sub: any ={esp32:'ESPRESSIF · SoC',lidar:'ST · ToF · 940nm',lora:'SEMTECH · SX1276',
          oled:'128×64 · I²C',seg:'CLK · DIO',sd:'SPI · FAT32',servo:'PWM · 50Hz',
          buzzer:'passive · 3.3V',enc:'A · B · SW',leds:'G · B · R',led:'λ 525nm'};
        if (sub[comp.id]) ctx.fillText(sub[comp.id], cx, cy+(h>70?2:5));

        // ── OLED screen ───────────────────────────────────────────────
        if (comp.id==='oled' && data) {
          const sx=x+9,sy=y+27,sw=w-18,sh=h-38;
          ctx.fillStyle='#050F08'; roundRect(ctx,sx,sy,sw,sh,2); ctx.fill();
          ctx.strokeStyle='#00FF2215'; ctx.lineWidth=0.5; roundRect(ctx,sx,sy,sw,sh,2); ctx.stroke();

          let lines: string[]=[];
          if(circuit==='scout')  lines=[data.status||'SCANNING',`${data.distance_mm||'---'} mm`,'60Hz LiDAR'];
          if(circuit==='relay')  lines=[data.link_status||'ACTIVE',`RSSI ${data.rssi_dbm||'--'}`,'BRIDGING'];
          if(circuit==='edge')   lines=[data.last_inference?.label||'PROCESS',`CONF ${data.last_inference?Math.round(data.last_inference.confidence*100):'--'}%`,`Q:${data.queue_depth||0}`];
          if(circuit==='anchor') lines=[`${data.sweep_angle||0}°`,data.last_contact?`HIT ${data.last_contact.sector}`:'SWEEP',`${data.contacts_total||0} CTX`];

          const lh=sh/(lines.length+0.5);
          lines.forEach((line,i)=>{
            ctx.font=`${i===0?'bold ':''} 8.5px 'IBM Plex Mono',monospace`;
            ctx.fillStyle=i===0?(circuit==='scout'&&data.status==='CONTACT'?'#FF5555':'#AAFFCC'):'#4A8A6A';
            ctx.textAlign='left'; ctx.fillText(line,sx+4,sy+lh*(i+0.85));
          });
          // Cursor blink
          if(Math.sin(t/15)>0){ctx.fillStyle='#00FF8866';ctx.fillRect(sx+4,sy+sh-5,4,2);}
          ctx.textAlign='center';
        }

        // ── 7-seg ────────────────────────────────────────────────────
        if (comp.id==='seg' && data) {
          const sx=x+10,sy=y+21,sw=w-20,sh=h-32;
          ctx.fillStyle='#070500'; roundRect(ctx,sx,sy,sw,sh,2); ctx.fill();
          ctx.strokeStyle='#FFAA0015'; ctx.lineWidth=0.5; roundRect(ctx,sx,sy,sw,sh,2); ctx.stroke();
          let val='----';
          if(circuit==='scout')  val=String(data.distance_mm||0).padStart(4,'0');
          if(circuit==='relay')  val=String(Math.abs(data.rssi_dbm||0)).padStart(4,'0');
          if(circuit==='edge')   val=String(data.queue_depth||0).padStart(4,'0');
          if(circuit==='anchor') val=String(data.contacts_total||0).padStart(4,'0');
          ctx.textAlign='center'; ctx.textBaseline='middle';
          ctx.font=`bold 20px 'IBM Plex Mono',monospace`;
          ctx.fillStyle='#FFAA0012'; ctx.fillText('8888',sx+sw/2,sy+sh/2);
          ctx.fillStyle='#FFCC44';   ctx.fillText(val,  sx+sw/2,sy+sh/2);
        }

        // ── Servo arm ────────────────────────────────────────────────
        if(comp.id==='servo'&&circuit==='anchor'&&data){
          const ang=((data.sweep_angle||0)-90)*Math.PI/180;
          const r=Math.min(w,h)/2-14;
          ctx.save();
          ctx.strokeStyle=cfg.color+'1A'; ctx.lineWidth=7; ctx.lineCap='round';
          ctx.beginPath(); ctx.arc(cx,cy,r,ang-0.65,ang); ctx.stroke();
          ctx.strokeStyle=cfg.color+'BB'; ctx.lineWidth=1.5;
          ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(ang)*r,cy+Math.sin(ang)*r); ctx.stroke();
          ctx.beginPath(); ctx.arc(cx,cy,3.5,0,Math.PI*2); ctx.fillStyle=cfg.color; ctx.fill();
          ctx.strokeStyle=cfg.color+'25'; ctx.lineWidth=0.75;
          ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.stroke();
          ctx.restore();
        }

        // ── LiDAR pulses ──────────────────────────────────────────────
        if(comp.id==='lidar'&&circuit==='scout'){
          for(let ring=0;ring<3;ring++){
            const ph=((t+ring*12)%36)/36;
            ctx.strokeStyle=`rgba(0,255,136,${0.4*(1-ph)})`;
            ctx.lineWidth=0.75;
            ctx.beginPath(); ctx.arc(cx,cy,5+ph*Math.min(w,h)*0.36,0,Math.PI*2); ctx.stroke();
          }
        }

        // ── Inference LED ─────────────────────────────────────────────
        if(comp.id==='led'&&circuit==='edge'&&data){
          const on=data.queue_depth>0&&t%(data.queue_depth>30?3:6)<3;
          const gr=ctx.createRadialGradient(cx,cy,0,cx,cy,18);
          gr.addColorStop(0,on?cfg.color+'AA':'#12061A'); gr.addColorStop(1,'transparent');
          ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(cx,cy,18,0,Math.PI*2); ctx.fill();
          ctx.strokeStyle=cfg.color+'28'; ctx.lineWidth=0.5;
          ctx.beginPath(); ctx.arc(cx,cy,18,0,Math.PI*2); ctx.stroke();
        }

        // ── LED × 3 bar ───────────────────────────────────────────────
        if(comp.id==='leds'&&circuit==='relay'&&data){
          const lost=data.link_status==='LOST';
          [{c:lost?'#081008':'#00DD44',l:'UP'},{c:lost?'#080810':'#00AAFF',l:'DWN'},{c:lost?'#FF3B3B':'#100808',l:'ERR'}]
            .forEach(({c,l},i)=>{
              const lx=x+16+i*(w-20)/3, ly=cy-4;
              const gr=ctx.createRadialGradient(lx,ly,0,lx,ly,8);
              gr.addColorStop(0,c); gr.addColorStop(1,'transparent');
              ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(lx,ly,8,0,Math.PI*2); ctx.fill();
              ctx.beginPath(); ctx.arc(lx,ly,4,0,Math.PI*2); ctx.fillStyle=c; ctx.fill();
              ctx.font='7px IBM Plex Mono'; ctx.fillStyle='#7A9AAA55';
              ctx.textAlign='center'; ctx.textBaseline='middle';
              ctx.fillText(l,lx,ly+11);
            });
        }

        // ── ESP32 status LED ──────────────────────────────────────────
        if(comp.id==='esp32'){
          const on=Math.sin(t/5)>0;
          const gr=ctx.createRadialGradient(x+w-11,y+10,0,x+w-11,y+10,4.5);
          gr.addColorStop(0,on?cfg.color:'#080F08'); gr.addColorStop(1,'transparent');
          ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(x+w-11,y+10,4.5,0,Math.PI*2); ctx.fill();
          ctx.strokeStyle=cfg.color+'40'; ctx.lineWidth=0.5;
          ctx.beginPath(); ctx.arc(x+w-11,y+10,4,0,Math.PI*2); ctx.stroke();
        }

        // ── Selection brackets ────────────────────────────────────────
        if (isActive) {
          const pad=7, bk=11;
          ctx.strokeStyle=cfg.color; ctx.lineWidth=1.5; ctx.setLineDash([]);
          [[x-pad,y-pad,1,1],[x+w+pad,y-pad,-1,1],[x-pad,y+h+pad,1,-1],[x+w+pad,y+h+pad,-1,-1]]
            .forEach(([bx,by,sx2,sy2])=>{
              ctx.beginPath();
              ctx.moveTo(bx+sx2*bk,by); ctx.lineTo(bx,by); ctx.lineTo(bx,by+sy2*bk);
              ctx.stroke();
            });
          ctx.fillStyle=cfg.color+'07'; roundRect(ctx,x,y,w,h,3); ctx.fill();
        }

        ctx.restore();
      });

      // Status: contact flash overlay for scout
      if (circuit==='scout' && data?.status==='CONTACT') {
        ctx.fillStyle=`rgba(255,59,59,${0.06*Math.abs(Math.sin(t/5))})`;
        ctx.fillRect(0,0,W,H);
        ctx.fillStyle='#FF3B3B';
        ctx.font='bold 14px IBM Plex Mono';
        ctx.textAlign='center';
        ctx.fillText('⚠ CONTACT DETECTED',W/2,20);
      }
    };

    drawLoop();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [circuit, data, activeComp]);

  const handleClick = (e: any) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = cfg.components.find(c => mx>=c.x && mx<=c.x+c.w && my>=c.y && my<=c.y+c.h);
    setActiveComp(hit ? hit.id : null);
  };

  return (
    <canvas ref={canvasRef}
      style={{ display:'block', cursor:'pointer' }}
      onClick={handleClick}
    />
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function Hardware() {
  const [activeCircuit, setActiveCircuit] = useState('scout');
  const [activeComp, setActiveComp] = useState<string | null>(null);
  const [data, setData] = useState<any>({});
  const [history, setHistory] = useState<any[]>([]);
  const tRef = useRef(0);

  // Simulate sensor data
  useEffect(() => {
    const interval = setInterval(() => {
      tRef.current++;
      const t = tRef.current;
      const cfg = CIRCUITS[activeCircuit as keyof typeof CIRCUITS];
      const d = cfg.generateData(t);
      setData(d);

      // JSON feed
      const json = JSON.stringify(d, null, 0);
      setHistory(h => [{t:Date.now(), json, topic:cfg.topic}, ...h].slice(0,12));
    }, 200);
    return () => clearInterval(interval);
  }, [activeCircuit]);

  const cfg = CIRCUITS[activeCircuit as keyof typeof CIRCUITS];
  const activeCompData = cfg.components.find(c=>c.id===activeComp);
  const annotationData = cfg.annotations.find(a=>a.target===activeComp);

  const statusText = cfg.statusNarrator(data);

  return (
    <section id="hardware" className="py-20 bg-[#080C0F] border-y border-[#0D2229]">
      <div className="max-w-7xl mx-auto px-10">
        <style>{`
          .circuit-tab { background:transparent; border:none; padding:10px 18px; cursor:pointer; font-family:'IBM Plex Mono',monospace; font-size:13px; letter-spacing:1.5px; border-bottom:2px solid transparent; transition:all 0.15s; color:#7A9AAA; outline:none; }
          .circuit-tab.active { border-bottom-color:var(--col); color:var(--col); }
          .circuit-tab:hover:not(.active) { color:#E8EEF2; }
          @keyframes blink { 0%,100%{opacity:1}50%{opacity:0.2} }
          @keyframes slideIn { from{transform:translateY(-4px);opacity:0}to{transform:none;opacity:1} }
        `}</style>

        {/* Header */}
        <div style={{ borderBottom:'1px solid #0D2229', padding:'12px 24px', display:'flex', alignItems:'center', gap:16, borderTop:'1px solid #0D2229', borderLeft:'1px solid #0D2229', borderRight:'1px solid #0D2229' }}>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:16, color:'#00FF88', letterSpacing:4, fontWeight:700 }}>HIVE</div>
          <div style={{ color:'#7A9AAA', fontSize:12, letterSpacing:2 }}>ACT 2 — INSIDE THE HARDWARE</div>
          <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:6,height:6,borderRadius:'50%',background:'#00FF88',animation:'blink 1.4s infinite' }}/>
            <span style={{ color:'#00FF88', fontSize:12 }}>SIMULATION LIVE</span>
          </div>
        </div>

        {/* Tab bar */}
        <div style={{ borderBottom:'1px solid #0D2229', display:'flex', paddingLeft:16, borderLeft:'1px solid #0D2229', borderRight:'1px solid #0D2229' }}>
          {Object.entries(CIRCUITS).map(([key,c])=>(
            <button key={key} className={`circuit-tab ${activeCircuit===key?'active':''}`}
              style={{ '--col':c.color } as any}
              onClick={()=>{ setActiveCircuit(key); setActiveComp(null); setHistory([]); tRef.current=0; }}>
              {c.label}
            </button>
          ))}
          <div style={{ marginLeft:'auto', padding:'0 16px', display:'flex', alignItems:'center' }}>
            <span style={{ color:'#7A9AAA', fontSize:11 }}>Click any chip for details</span>
          </div>
        </div>

        {/* Main 2-col layout */}
        <div style={{ display:'flex', overflow:'hidden', borderLeft:'1px solid #0D2229', borderRight:'1px solid #0D2229', borderBottom:'1px solid #0D2229' }}>

          {/* LEFT: Explainer panel */}
          <div style={{ width:300, borderRight:'1px solid #0D2229', display:'flex', flexDirection:'column', flexShrink:0, overflow:'hidden' }}>

            {/* Tagline */}
            <div style={{ padding:'16px 20px', borderBottom:'1px solid #0D2229' }}>
              <div style={{ fontFamily:'Rajdhani,sans-serif', fontSize:22, color:cfg.color, letterSpacing:2, marginBottom:6 }}>
                {cfg.label}
              </div>
              <div style={{ fontSize:14, color:'#E8EEF2', lineHeight:1.6 }}>
                {cfg.tagline}
              </div>
            </div>

            {/* Status narrator */}
            <div style={{ padding:'12px 20px', borderBottom:'1px solid #0D2229', background:'#0D222916' }}>
              <div style={{ fontSize:11, color:'#7A9AAA', letterSpacing:2, marginBottom:6 }}>WHAT'S HAPPENING RIGHT NOW</div>
              <div style={{ fontSize:13, color:cfg.color, lineHeight:1.7, minHeight:48, transition:'all 0.3s' }}>
                {statusText}
              </div>
            </div>

            {/* Active component callout */}
            <div style={{ padding:'12px 20px', borderBottom:'1px solid #0D2229', minHeight:100 }}>
              <div style={{ fontSize:11, color:'#7A9AAA', letterSpacing:2, marginBottom:8 }}>COMPONENT DETAIL</div>
              {activeCompData ? (
                <div style={{ animation:'slideIn 0.2s ease' }}>
                  <div style={{ fontFamily:'Rajdhani,sans-serif', fontSize:16, color:activeCompData.textColor, letterSpacing:1, marginBottom:6 }}>
                    {activeCompData.label}
                  </div>
                  <div style={{ fontSize:13, color:'#E8EEF2', lineHeight:1.7, marginBottom:8 }}>
                    {activeCompData.desc}
                  </div>
                  {annotationData && (
                    <div style={{ borderLeft:`2px solid ${cfg.color}44`, paddingLeft:10, fontSize:12, color:'#7A9AAA', lineHeight:1.6 }}>
                      {annotationData.text}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ fontSize:12, color:'#7A9AAA44', fontStyle:'italic' }}>
                  Click a component on the circuit diagram →
                </div>
              )}
            </div>

            {/* Component inventory */}
            <div style={{ padding:'12px 20px', flex:1, overflowY:'auto' }}>
              <div style={{ fontSize:11, color:'#7A9AAA', letterSpacing:2, marginBottom:10 }}>COMPONENTS IN THIS CIRCUIT</div>
              {cfg.components.map(comp=>(
                <div key={comp.id}
                  style={{ display:'flex', gap:10, alignItems:'flex-start', marginBottom:10, cursor:'pointer', padding:'6px 8px', borderRadius:2,
                    background:activeComp===comp.id?comp.color+'11':'transparent',
                    border:`1px solid ${activeComp===comp.id?comp.color+'44':'transparent'}` }}
                  onClick={()=>setActiveComp(activeComp===comp.id?null:comp.id)}>
                  <div style={{ width:8,height:8,background:comp.textColor+'44',border:`1px solid ${comp.textColor}`,flexShrink:0,marginTop:3 }}/>
                  <div>
                    <div style={{ fontSize:12, color:comp.textColor, fontWeight:500, marginBottom:2 }}>{comp.label}</div>
                    <div style={{ fontSize:11, color:'#7A9AAA', lineHeight:1.5 }}>{comp.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CENTER: Circuit canvas */}
          <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', position:'relative' }}>
            <div style={{ flex:1, overflow:'hidden', position:'relative', display:'flex', justifyContent:'center', alignItems:'center' }}>
              <CircuitCanvas circuit={activeCircuit} data={data} activeComp={activeComp} setActiveComp={setActiveComp} />

              {/* MQTT topic label overlay */}
              <div style={{ position:'absolute', bottom:12, left:12, fontSize:11, color:'#7A9AAA', background:'#080C0F99', padding:'4px 8px', border:'1px solid #0D2229' }}>
                MQTT → <span style={{ color:cfg.color }}>{cfg.topic}</span>
              </div>
            </div>

            {/* Live data feed */}
            <div style={{ borderTop:'1px solid #0D2229', height:160, overflowY:'auto', background:'#080C0F' }}>
              <div style={{ padding:'6px 12px', borderBottom:'1px solid #0D222944', fontSize:11, color:'#7A9AAA', letterSpacing:2, display:'flex', justifyContent:'space-between' }}>
                <span>LIVE SERIAL OUTPUT</span>
                <span style={{ color:cfg.color }}>200ms interval</span>
              </div>
              {history.map((h,i)=>(
                <div key={h.t} style={{ padding:'3px 12px', display:'flex', gap:12, borderBottom:'1px solid #0D222922',
                  opacity:Math.max(0.2,1-i*0.12), animation:i===0?'slideIn 0.2s ease':'' }}>
                  <span style={{ color:'#7A9AAA', fontSize:10, whiteSpace:'nowrap', flexShrink:0 }}>
                    {new Date(h.t).toISOString().split('T')[1].split('.')[0]}
                  </span>
                  <span style={{ color:cfg.color, fontSize:11, fontWeight:i===0?500:400, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {h.json}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Live metrics panel */}
          <div style={{ width:240, borderLeft:'1px solid #0D2229', display:'flex', flexDirection:'column', flexShrink:0 }}>
            <div style={{ padding:'10px 14px', borderBottom:'1px solid #0D2229' }}>
              <div style={{ fontSize:11, color:'#7A9AAA', letterSpacing:2 }}>LIVE METRICS</div>
            </div>

            {/* Metric cards */}
            <div style={{ padding:'12px', display:'flex', flexDirection:'column', gap:10, flex:1, overflowY:'auto' }}>
              {activeCircuit === 'scout' && <>
                <MetricCard label="DISTANCE" value={`${data.distance_mm} mm`} color={data.distance_mm<500?'#FF3B3B':data.distance_mm<800?'#FFAA00':'#00FF88'} />
                <MetricCard label="STATUS" value={data.status||'—'} color={data.status==='CONTACT'?'#FF3B3B':'#00FF88'} />
                <MetricCard label="SAMPLE RATE" value="60 Hz" color="#7A9AAA" />
                <MiniChart label="DISTANCE OVER TIME" color="#00FF88" value={data.distance_mm} min={0} max={2000} />
              </>}
              {activeCircuit === 'relay' && <>
                <MetricCard label="RSSI" value={`${data.rssi_dbm} dBm`} color={data.rssi_dbm<-85?'#FF3B3B':data.rssi_dbm<-75?'#FFAA00':'#00AAFF'} />
                <MetricCard label="LINK" value={data.link_status||'—'} color={data.link_status==='ACTIVE'?'#00AAFF':'#FF3B3B'} />
                <MetricCard label="BRIDGING" value={(data.bridging||[]).join(' → ')} color="#7A9AAA" small />
                <MetricCard label="COMMS RADIUS" value="400 m" color="#7A9AAA" />
                <MiniChart label="RSSI OVER TIME" color="#00AAFF" value={-data.rssi_dbm} min={40} max={100} />
              </>}
              {activeCircuit === 'edge' && <>
                <MetricCard label="QUEUE DEPTH" value={`${data.queue_depth} packets`} color={data.queue_depth>45?'#FF3B3B':data.queue_depth>25?'#FFAA00':'#AA55FF'} />
                <MetricCard label="LAST LABEL" value={data.last_inference?.label||'—'} color={data.last_inference?.label==='ANOMALY'?'#FF3B3B':'#AA55FF'} />
                <MetricCard label="CONFIDENCE" value={data.last_inference?`${Math.round(data.last_inference.confidence*100)}%`:'—'} color="#AA55FF" />
                <MetricCard label="TOTAL PROCESSED" value={data.packets_processed} color="#7A9AAA" />
                <MiniChart label="QUEUE DEPTH" color="#AA55FF" value={data.queue_depth} min={0} max={60} />
              </>}
              {activeCircuit === 'anchor' && <>
                <MetricCard label="SWEEP ANGLE" value={`${data.sweep_angle}°`} color="#FFD700" />
                <MetricCard label="CONTACTS" value={data.contacts_total||0} color="#FFD700" />
                <MetricCard label="LAST CONTACT" value={data.last_contact ? `${data.last_contact.sector} @${data.last_contact.range_m}m` : 'NONE'} color={data.last_contact?'#FF3B3B':'#7A9AAA'} small />
                <MetricCard label="UPTIME" value="8+ hours" color="#7A9AAA" />
                <SweepDial angle={data.sweep_angle||0} color="#FFD700" />
              </>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────
function MetricCard({ label, value, color, small }: any) {
  return (
    <div style={{ border:'1px solid #0D2229', padding:'8px 10px', background:'#080C0F' }}>
      <div style={{ fontSize:10, color:'#7A9AAA', letterSpacing:2, marginBottom:4 }}>{label}</div>
      <div style={{ fontSize:small?12:20, color, fontFamily:'Orbitron,sans-serif', fontWeight:700, letterSpacing:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{value}</div>
    </div>
  );
}

function MiniChart({ label, color, value, min, max }: any) {
  const histRef = useRef<number[]>([]);
  const numericValue = typeof value === 'number' ? value : 0;
  
  // Only update history if the value has changed or we need a new point
  // For simplicity in this simulation, we'll just keep the current logic but ensure numeric safety
  histRef.current = [...histRef.current, numericValue].slice(-30);
  const hist = histRef.current;
  const W2=200, H2=40;
  
  const lastVal = hist[hist.length - 1];
  const cyVal = H2 - (((lastVal - min) / (max - min || 1)) * H2);
  const safeCy = isNaN(cyVal) ? 0 : cyVal;

  return (
    <div style={{ border:'1px solid #0D2229', padding:'8px 10px', background:'#080C0F' }}>
      <div style={{ fontSize:10, color:'#7A9AAA', letterSpacing:2, marginBottom:6 }}>{label}</div>
      <svg width="100%" height={H2} viewBox={`0 0 ${W2} ${H2}`} style={{ display:'block' }}>
        <polyline
          points={hist.map((v,i)=>`${(i/(hist.length-1||1))*W2},${H2-(((v-min)/(max-min||1))*H2)}`).join(' ')}
          fill="none" stroke={color+'88'} strokeWidth={1.5}
        />
        {hist.length > 1 && !isNaN(safeCy) && <circle cx={(W2)} cy={safeCy} r={3} fill={color}/>}
        <line x1={0} y1={H2} x2={W2} y2={H2} stroke="#0D2229" strokeWidth={1}/>
      </svg>
    </div>
  );
}

function SweepDial({ angle, color }: any) {
  const safeAngle = typeof angle === 'number' ? angle : 0;
  const rad = (safeAngle - 90) * Math.PI / 180;
  const cx=100,cy=50,r=35;
  return (
    <div style={{ border:'1px solid #0D2229', padding:'8px 10px', background:'#080C0F' }}>
      <div style={{ fontSize:10, color:'#7A9AAA', letterSpacing:2, marginBottom:6 }}>SWEEP POSITION</div>
      <svg width="100%" height="80" viewBox="0 0 200 80" style={{ display:'block' }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#0D2229" strokeWidth={1}/>
        <circle cx={cx} cy={cy} r={r*0.6} fill="none" stroke="#0D222966" strokeWidth={1}/>
        {[0,90,180,270].map(a=>{
          const ar=(a-90)*Math.PI/180;
          return <text key={a} x={cx+r*1.25*Math.cos(ar)} y={cy+r*1.25*Math.sin(ar)+3} textAnchor="middle" fontSize={8} fill="#7A9AAA">
            {['N','E','S','W'][a/90]}
          </text>;
        })}
        {/* Sweep line */}
        <line x1={cx} y1={cy} x2={cx+r*Math.cos(rad)} y2={cy+r*Math.sin(rad)} stroke={color} strokeWidth={2}/>
        <circle cx={cx+r*Math.cos(rad)} cy={cy+r*Math.sin(rad)} r={3} fill={color}/>
        {/* Sweep arc trace */}
        <path d={`M ${cx} ${cy} L ${cx+r*Math.cos(rad-0.5)} ${cy+r*Math.sin(rad-0.5)} A ${r} ${r} 0 0 1 ${cx+r*Math.cos(rad)} ${cy+r*Math.sin(rad)} Z`}
          fill={color+'22'}/>
        <circle cx={cx} cy={cy} r={4} fill={color}/>
        <text x={cx+55} y={50} fontSize={11} fill={color} fontFamily="IBM Plex Mono">{safeAngle}°</text>
      </svg>
    </div>
  );
}

// expose circuit key for external control
const circuits = CIRCUITS;
export { circuits };
