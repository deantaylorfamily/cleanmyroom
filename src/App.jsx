import { useState, useRef, useEffect, useCallback } from "react";

// ── Constants ──────────────────────────────────────────────────────────────
const ZONES = [
  { id: "desk",   label: "Desk Zone",   emoji: "🖥️", xp: 50, color: "#FF6B6B", quest: "Tame the Desk Beast!" },
  { id: "floor",  label: "Floor Zone",  emoji: "👟", xp: 75, color: "#4ECDC4", quest: "Conquer the Floor Jungle!" },
  { id: "bed",    label: "Bed Zone",    emoji: "🛏️", xp: 40, color: "#FFE66D", quest: "Make the Fortress!" },
  { id: "closet", label: "Closet Zone", emoji: "👕", xp: 60, color: "#A8E6CF", quest: "Defeat the Closet Monster!" },
];

const RANKS = [
  { threshold: 0,   label: "Rookie Cleaner",      emoji: "🌱", color: "#A8E6CF" },
  { threshold: 50,  label: "Tidy Warrior",         emoji: "⚔️",  color: "#4ECDC4" },
  { threshold: 125, label: "Order Knight",         emoji: "🛡️", color: "#FFE66D" },
  { threshold: 200, label: "Clean Champion",       emoji: "👑", color: "#FF6B6B" },
  { threshold: 225, label: "LEGENDARY NEAT FREAK", emoji: "🏆", color: "#FF6B6B" },
];

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;

// ── Chiptune Music Engine ──────────────────────────────────────────────────
// Donkey Kong Country inspired melody using Web Audio API
function useChiptune() {
  const ctxRef    = useRef(null);
  const nodesRef  = useRef([]);
  const playingRef = useRef(false);
  const schedRef  = useRef(null);

  // Notes: frequency in Hz
  const NOTE = {
    C4:261.63, D4:293.66, E4:329.63, F4:349.23, G4:392.00,
    A4:440.00, B4:493.88, C5:523.25, D5:587.33, E5:659.25,
    F5:698.46, G5:783.99, A5:880.00,
    C3:130.81, G3:196.00, A3:220.00, E3:164.81,
    REST:0,
  };

  // Fun bouncy melody loop (DK-inspired)
  const MELODY = [
    [NOTE.C5,0.15],[NOTE.E5,0.15],[NOTE.G5,0.15],[NOTE.E5,0.15],
    [NOTE.C5,0.15],[NOTE.G4,0.15],[NOTE.A4,0.15],[NOTE.REST,0.15],
    [NOTE.D5,0.15],[NOTE.F5,0.15],[NOTE.A5,0.15],[NOTE.F5,0.15],
    [NOTE.D5,0.15],[NOTE.A4,0.15],[NOTE.B4,0.15],[NOTE.REST,0.15],
    [NOTE.E5,0.15],[NOTE.G5,0.15],[NOTE.C5,0.15],[NOTE.G4,0.15],
    [NOTE.A4,0.15],[NOTE.C5,0.15],[NOTE.E5,0.15],[NOTE.REST,0.15],
    [NOTE.G4,0.15],[NOTE.B4,0.15],[NOTE.D5,0.15],[NOTE.B4,0.15],
    [NOTE.G4,0.15],[NOTE.E4,0.15],[NOTE.F4,0.15],[NOTE.REST,0.3],
  ];

  const BASS = [
    [NOTE.C3,0.3],[NOTE.G3,0.3],[NOTE.C3,0.3],[NOTE.G3,0.3],
    [NOTE.A3,0.3],[NOTE.E3,0.3],[NOTE.A3,0.3],[NOTE.E3,0.3],
    [NOTE.C3,0.3],[NOTE.G3,0.3],[NOTE.E3,0.3],[NOTE.G3,0.3],
    [NOTE.G3,0.3],[NOTE.D4,0.3],[NOTE.G3,0.3],[NOTE.REST,0.6],
  ];

  const playNote = (ctx, freq, startTime, duration, type = "square", volume = 0.08) => {
    if (freq === 0) return;
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type      = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.setValueAtTime(volume, startTime + duration * 0.7);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);
    osc.start(startTime);
    osc.stop(startTime + duration);
  };

  const scheduleLoop = useCallback((ctx, startTime) => {
    let t = startTime;
    MELODY.forEach(([freq, dur]) => {
      playNote(ctx, freq, t, dur, "square", 0.07);
      t += dur;
    });
    let bt = startTime;
    BASS.forEach(([freq, dur]) => {
      playNote(ctx, freq, bt, dur, "triangle", 0.05);
      bt += dur;
    });
    return t; // total loop duration
  }, []);

  const start = useCallback(() => {
    if (playingRef.current) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctxRef.current = ctx;
    playingRef.current = true;

    let nextStart = ctx.currentTime;
    const loop = () => {
      if (!playingRef.current) return;
      const loopEnd = scheduleLoop(ctx, nextStart);
      nextStart = loopEnd;
      // schedule next loop slightly early
      schedRef.current = setTimeout(loop, (loopEnd - ctx.currentTime - 0.5) * 1000);
    };
    loop();
  }, [scheduleLoop]);

  const stop = useCallback(() => {
    playingRef.current = false;
    clearTimeout(schedRef.current);
    if (ctxRef.current) {
      ctxRef.current.close();
      ctxRef.current = null;
    }
  }, []);

  const playCelebration = useCallback(() => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    // Victory fanfare
    const fanfare = [
      [523.25, 0, 0.12], [659.25, 0.12, 0.12], [783.99, 0.24, 0.12],
      [1046.5, 0.36, 0.3], [783.99, 0.66, 0.1], [1046.5, 0.76, 0.4],
    ];
    fanfare.forEach(([freq, delay, dur]) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      gain.gain.setValueAtTime(0, ctx.currentTime + delay);
      gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + delay + 0.02);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + delay + dur);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + dur + 0.05);
    });
    setTimeout(() => ctx.close(), 1500);
  }, []);

  return { start, stop, playCelebration };
}

// ── Helpers ────────────────────────────────────────────────────────────────
function getRank(xp) {
  return [...RANKS].reverse().find((r) => xp >= r.threshold) || RANKS[0];
}
function toBase64(dataUrl) { return dataUrl.split(",")[1]; }
function toMime(dataUrl)   { return dataUrl.split(";")[0].split(":")[1]; }

// ── AI Analysis ────────────────────────────────────────────────────────────
async function analyzeRoom(beforeDataUrl, afterDataUrl) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 400,
      messages: [{
        role: "user",
        content: [
          { type: "text", text: `You are the AI judge for a kids room-cleaning game. Compare the BEFORE and AFTER photos of a room zone.
Respond ONLY with valid JSON - no markdown, no explanation, just the JSON object:
{
  "score": <0-100 how clean the AFTER photo is>,
  "improvement": <0-100 how much better vs before>,
  "messLevel": "<messy|moderate|clean>",
  "feedback": "<one fun encouraging sentence max 12 words>",
  "spotCount": <estimated items put away>
}` },
          { type: "image", source: { type: "base64", media_type: toMime(beforeDataUrl), data: toBase64(beforeDataUrl) } },
          { type: "text", text: "BEFORE photo ↑" },
          { type: "image", source: { type: "base64", media_type: toMime(afterDataUrl),  data: toBase64(afterDataUrl)  } },
          { type: "text", text: "AFTER photo ↑" },
        ],
      }],
    }),
  });
  const data = await res.json();
  const text = data.content?.find((b) => b.type === "text")?.text || "{}";
  return JSON.parse(text.replace(/```json|```/g, "").trim());
}

// ── Epic Confetti ──────────────────────────────────────────────────────────
function Confetti({ active }) {
  const canvasRef = useRef(null);
  const animRef   = useRef(null);
  const particlesRef = useRef([]);

  useEffect(() => {
    if (!active) {
      cancelAnimationFrame(animRef.current);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#FF6B6B","#4ECDC4","#FFE66D","#A8E6CF","#FF8B94",
                    "#784BA0","#2BC0B4","#FF9F43","#EE5A24","#0652DD","#fff"];
    const shapes = ["circle","rect","star","triangle"];

    // Burst from center + sides
    particlesRef.current = Array.from({ length: 180 }, (_, i) => {
      const burst = i < 60; // first 60 burst from center
      return {
        x: burst ? canvas.width / 2 : Math.random() * canvas.width,
        y: burst ? canvas.height / 2 : -20,
        vx: burst ? (Math.random() - 0.5) * 18 : (Math.random() - 0.5) * 4,
        vy: burst ? (Math.random() - 0.5) * 18 : Math.random() * 6 + 2,
        size: 6 + Math.random() * 12,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.3,
        gravity: 0.25,
        opacity: 1,
        delay: burst ? 0 : Math.random() * 60,
        tick: 0,
      };
    });

    const drawStar = (ctx, x, y, r) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const fn = i === 0 ? "moveTo" : "lineTo";
        ctx[fn](x + r * Math.cos(angle), y + r * Math.sin(angle));
      }
      ctx.closePath();
    };

    const drawTriangle = (ctx, x, y, r) => {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y + r);
      ctx.lineTo(x - r, y + r);
      ctx.closePath();
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;

      particlesRef.current.forEach((p) => {
        p.tick++;
        if (p.tick < p.delay) return;
        alive++;
        p.vy   += p.gravity;
        p.vx   *= 0.99;
        p.x    += p.vx;
        p.y    += p.vy;
        p.rotation += p.rotSpeed;
        if (p.y > canvas.height + 20) p.opacity = 0;
        else p.opacity = Math.max(0, p.opacity - 0.004);

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle   = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "rect") {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else if (p.shape === "star") {
          drawStar(ctx, 0, 0, p.size / 2);
          ctx.fill();
        } else {
          drawTriangle(ctx, 0, 0, p.size / 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (alive > 0) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed", inset: 0, pointerEvents: "none",
        zIndex: 9999, width: "100%", height: "100%",
      }}
    />
  );
}

// ── Virtual Room ───────────────────────────────────────────────────────────
function VirtualRoom({ cleanliness }) {
  const messy = cleanliness < 35;
  const clean = cleanliness >= 65;
  const numItems = messy ? 7 : clean ? 0 : 3;
  const floorItems = ["👟","📚","🎮","👕","🧦","🍕","🧸"];

  return (
    <div style={{
      width: "100%", height: 200, borderRadius: 20, position: "relative",
      overflow: "hidden", transition: "all 1.5s ease",
      background: clean
        ? "linear-gradient(180deg,#e8f5e9 0%,#c8e6c9 55%,#a5d6a7 100%)"
        : messy
        ? "linear-gradient(180deg,#fce4ec 0%,#f8bbd0 55%,#f48fb1 100%)"
        : "linear-gradient(180deg,#fff8e1 0%,#ffecb3 55%,#ffe082 100%)",
      border: `3px solid ${clean ? "#66bb6a" : messy ? "#ef5350" : "#ffa726"}`,
    }}>
      <div style={{
        position:"absolute", top:12, right:18, width:56, height:46,
        background: clean ? "linear-gradient(135deg,#bbdefb,#90caf9)" : "linear-gradient(135deg,#b0bec5,#90a4ae)",
        borderRadius:8, border:"3px solid #78909c",
        display:"flex", alignItems:"center", justifyContent:"center", fontSize:22,
        transition:"all 1s ease",
      }}>{clean ? "☀️" : messy ? "🌧️" : "⛅"}</div>
      <div style={{
        position:"absolute", bottom:38, left:14, width:88, height:52,
        background: clean ? "#ef9a9a" : "#ffcdd2",
        borderRadius:10, border:"3px solid #e57373",
        display:"flex", alignItems:"center", justifyContent:"center", fontSize:26,
        transition:"all 1s ease",
      }}>{clean ? "🛏️" : "😴"}</div>
      <div style={{
        position:"absolute", bottom:38, right:14, width:78, height:52,
        background: clean ? "#a5d6a7" : "#c8e6c9",
        borderRadius:10, border:"3px solid #81c784",
        display:"flex", alignItems:"center", justifyContent:"center", fontSize:22,
        transition:"all 1s ease",
      }}>{clean ? "💻" : "📚"}</div>
      {Array.from({ length: numItems }).map((_, i) => (
        <div key={i} style={{
          position:"absolute",
          bottom: 8 + Math.floor(i / 4) * 20,
          left: 16 + (i % 4) * 58,
          fontSize: 20,
          opacity: cleanliness > 55 ? 0 : 1,
          transition: "opacity 1s ease",
          animation: `cmr-wobble ${1 + i * 0.2}s infinite alternate`,
        }}>{floorItems[i]}</div>
      ))}
      <div style={{
        position:"absolute", bottom:0, left:0, right:0, height:34,
        background: clean
          ? "linear-gradient(90deg,#a5d6a7,#81c784)"
          : messy
          ? "linear-gradient(90deg,#ef9a9a,#e57373)"
          : "linear-gradient(90deg,#ffe082,#ffd54f)",
        borderTop: `2px solid ${clean ? "#66bb6a" : messy ? "#e53935" : "#ffa000"}`,
        transition:"all 1.5s ease",
      }} />
      <div style={{
        position:"absolute", top:10, left:12,
        background:"rgba(0,0,0,0.6)", borderRadius:20, padding:"4px 12px",
        fontFamily:"'Fredoka One',cursive", fontSize:14, color:"#fff",
        backdropFilter:"blur(6px)",
      }}>
        {cleanliness === 0 ? "📸 Take a photo!" :
         messy  ? `😱 ${cleanliness}% tidy` :
         clean  ? `✨ ${cleanliness}% clean!` :
                  `🧹 ${cleanliness}% done`}
      </div>
    </div>
  );
}

// ── XP Bar ─────────────────────────────────────────────────────────────────
function XPBar({ xp }) {
  const rank = getRank(xp);
  const next = RANKS.find((r) => r.threshold > xp);
  const pct  = next ? Math.min(100, ((xp - rank.threshold) / (next.threshold - rank.threshold)) * 100) : 100;
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"#888", marginBottom:4 }}>
        <span>{rank.emoji} {rank.label}</span>
        {next && <span>Next: {next.emoji} {next.label}</span>}
      </div>
      <div style={{ height:8, background:"#2a2a3a", borderRadius:99, overflow:"hidden" }}>
        <div style={{
          height:"100%", width:`${pct}%`,
          background:"linear-gradient(90deg,#FF6B6B,#FFE66D)",
          borderRadius:99, transition:"width 1s cubic-bezier(.34,1.56,.64,1)",
        }} />
      </div>
    </div>
  );
}

// ── Camera Button ──────────────────────────────────────────────────────────
function CameraBtn({ label, color, onCapture, preview }) {
  const ref = useRef();
  const onChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onCapture(ev.target.result);
    reader.readAsDataURL(file);
  };
  return (
    <div onClick={() => ref.current.click()} style={{
      flex:1, border:`2px dashed ${preview ? color : "#333"}`,
      borderRadius:14, padding:"14px 8px", textAlign:"center",
      background: preview ? `${color}18` : "#111827",
      cursor:"pointer", transition:"all 0.3s",
    }}>
      {preview
        ? <img src={preview} style={{ width:70, height:70, objectFit:"cover", borderRadius:10, border:`2px solid ${color}` }} />
        : <div style={{ fontSize:32 }}>📷</div>
      }
      <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:13, color: preview ? color : "#666", marginTop:4 }}>
        {preview ? "✅ Got it!" : label}
      </div>
      <input ref={ref} type="file" accept="image/*" capture="environment" style={{ display:"none" }} onChange={onChange} />
    </div>
  );
}

// ── Result Popup ───────────────────────────────────────────────────────────
function ResultPopup({ result, zone, before, after, onNext }) {
  const scoreColor = result.score >= 70 ? "#4ECDC4" : result.score >= 40 ? "#FFE66D" : "#FF6B6B";
  const isWin = result.score >= 50;
  return (
    <div style={{
      position:"fixed", inset:0, background:"rgba(0,0,0,0.85)",
      display:"flex", alignItems:"center", justifyContent:"center",
      zIndex:500, padding:16,
      animation: isWin ? "cmr-shake 0.5s ease" : "none",
    }}>
      <div style={{
        background:"linear-gradient(135deg,#1a1a2e,#16213e)",
        border:`3px solid ${scoreColor}`,
        borderRadius:28, padding:"28px 24px", width:"100%", maxWidth:380,
        boxShadow:`0 0 60px ${scoreColor}55, 0 0 120px ${scoreColor}22`,
        animation:"cmr-popIn 0.5s cubic-bezier(.34,1.56,.64,1)",
      }}>
        <div style={{ textAlign:"center", marginBottom:20 }}>
          {isWin && (
            <div style={{ fontSize:48, animation:"cmr-bounce 0.5s infinite alternate", marginBottom:4 }}>
              🎉
            </div>
          )}
          <div style={{
            fontFamily:"'Fredoka One',cursive", fontSize:72, color:scoreColor, lineHeight:1,
            textShadow:`0 0 30px ${scoreColor}88`,
            animation: isWin ? "cmr-glow 1s infinite" : "none",
          }}>{result.score}%</div>
          <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:"#fff", margin:"8px 0 4px" }}>
            {result.score >= 70 ? "SQUEAKY CLEAN! 🏆" : result.score >= 40 ? "GETTING THERE! 💪" : "NEEDS MORE LOVE 🧹"}
          </div>
          <div style={{ color:"#aaa", fontSize:14, fontStyle:"italic" }}>"{result.feedback}"</div>
        </div>

        <div style={{ display:"flex", gap:10, marginBottom:18 }}>
          {[
            { label:"Cleanliness", value:`${result.score}%`,       color:"#4ECDC4" },
            { label:"Improved",    value:`+${result.improvement}%`, color:"#FFE66D" },
            { label:"XP Earned",   value:`+${result.improvement}`,  color:"#FF6B6B" },
          ].map((s) => (
            <div key={s.label} style={{
              flex:1, background:"#0d0d1a", borderRadius:14, padding:"12px 6px",
              textAlign:"center", border:"1px solid #2a2a3a",
            }}>
              <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:18, color:s.color }}>{s.value}</div>
              <div style={{ fontSize:10, color:"#555", marginTop:2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:"flex", gap:10, marginBottom:20, alignItems:"center" }}>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:10, color:"#555", textAlign:"center", marginBottom:4 }}>BEFORE</div>
            <img src={before} style={{ width:"100%", height:90, objectFit:"cover", borderRadius:10, border:"2px solid #333" }} />
          </div>
          <div style={{ fontSize:20, color:"#444" }}>→</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:10, color:scoreColor, textAlign:"center", marginBottom:4 }}>AFTER</div>
            <img src={after} style={{ width:"100%", height:90, objectFit:"cover", borderRadius:10, border:`2px solid ${scoreColor}` }} />
          </div>
        </div>

        <button onClick={onNext} style={{
          width:"100%", background:`linear-gradient(135deg,${scoreColor},${scoreColor}aa)`,
          border:"none", borderRadius:14, padding:16,
          fontFamily:"'Fredoka One',cursive", fontSize:18, color:"#fff", cursor:"pointer",
          boxShadow:`0 6px 24px ${scoreColor}55`,
          animation: isWin ? "cmr-bounce 1s infinite" : "none",
        }}>🚀 Clean Another Zone!</button>
      </div>
    </div>
  );
}

// ── Music Toggle Button ────────────────────────────────────────────────────
function MusicBtn({ playing, onToggle }) {
  return (
    <button onClick={onToggle} style={{
      background: playing ? "linear-gradient(135deg,#4ECDC4,#2BC0B4)" : "#1a1a2e",
      border: playing ? "none" : "1px solid #333",
      borderRadius: 12, padding: "6px 12px",
      fontFamily: "'Fredoka One',cursive", fontSize: 13,
      color: playing ? "#fff" : "#555",
      cursor: "pointer", transition: "all 0.3s",
      display: "flex", alignItems: "center", gap: 4,
    }}>
      {playing ? "🎵 Music ON" : "🔇 Music OFF"}
    </button>
  );
}

// ── Main App ───────────────────────────────────────────────────────────────
export default function App() {
  const [activeZone,   setActiveZone]   = useState(ZONES[0]);
  const [phase,        setPhase]        = useState("idle");
  const [beforePhoto,  setBeforePhoto]  = useState(null);
  const [afterPhoto,   setAfterPhoto]   = useState(null);
  const [result,       setResult]       = useState(null);
  const [cleanliness,  setCleanliness]  = useState(0);
  const [xp,           setXp]           = useState(0);
  const [streak,       setStreak]       = useState(3);
  const [confetti,     setConfetti]     = useState(false);
  const [doneZones,    setDoneZones]    = useState([]);
  const [error,        setError]        = useState(null);
  const [musicOn,      setMusicOn]      = useState(false);
  const [shaking,      setShaking]      = useState(false);

  const { start: startMusic, stop: stopMusic, playCelebration } = useChiptune();
  const rank = getRank(xp);

  const toggleMusic = () => {
    if (musicOn) { stopMusic(); setMusicOn(false); }
    else         { startMusic(); setMusicOn(true); }
  };

  const resetZone = () => {
    setPhase("idle"); setBeforePhoto(null); setAfterPhoto(null);
    setResult(null); setError(null);
  };

  const selectZone = (z) => { setActiveZone(z); resetZone(); };

  const doAnalyze = async () => {
    if (!beforePhoto || !afterPhoto) return;
    setPhase("analyzing"); setError(null);
    try {
      const r = await analyzeRoom(beforePhoto, afterPhoto);
      setResult(r);
      setCleanliness(r.score || 75);
      setXp((x) => x + (r.improvement || 50));
      if (!doneZones.includes(activeZone.id)) setDoneZones((d) => [...d, activeZone.id]);
      setPhase("result");
      if ((r.score || 0) >= 50) {
        playCelebration();
        setConfetti(true);
        setShaking(true);
        setTimeout(() => setShaking(false), 600);
        setTimeout(() => setConfetti(false), 5000);
      }
    } catch (e) {
      setError("Couldn't reach AI. Check your API key.");
      setPhase("after");
    }
  };

  const allDone = doneZones.length === ZONES.length;

  return (
    <div style={{
      minHeight:"100dvh",
      background:"linear-gradient(160deg,#0d0d1a 0%,#1a1a2e 50%,#0d0d1a 100%)",
      fontFamily:"'Nunito',sans-serif", color:"#fff", paddingBottom:40,
      animation: shaking ? "cmr-shake 0.5s ease" : "none",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;800&display=swap" rel="stylesheet" />

      <style>{`
        @keyframes cmr-shimmer { 0%{background-position:0% 50%} 100%{background-position:200% 50%} }
        @keyframes cmr-glow    { 0%,100%{text-shadow:0 0 20px #FFE66D88} 50%{text-shadow:0 0 50px #FFE66Dff,0 0 80px #FF6B6B88} }
        @keyframes cmr-spin    { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes cmr-popIn   { from{transform:scale(0.6);opacity:0} to{transform:scale(1);opacity:1} }
        @keyframes cmr-pulse   { 0%,100%{opacity:1} 50%{opacity:0.5} }
        @keyframes cmr-wobble  { from{transform:rotate(-8deg)translateY(0)} to{transform:rotate(8deg)translateY(-4px)} }
        @keyframes cmr-bounce  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        @keyframes cmr-shake   {
          0%,100%{transform:translateX(0)}
          10%,50%,90%{transform:translateX(-6px)}
          30%,70%{transform:translateX(6px)}
        }
        @keyframes cmr-star    {
          0%{transform:scale(0) rotate(0deg);opacity:1}
          100%{transform:scale(2) rotate(180deg);opacity:0}
        }
        * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
        body { margin:0; overscroll-behavior:none; }
      `}</style>

      <Confetti active={confetti} />

      {phase === "result" && result && (
        <ResultPopup
          result={result} zone={activeZone}
          before={beforePhoto} after={afterPhoto}
          onNext={() => { resetZone(); }}
        />
      )}

      {/* ── Header ── */}
      <div style={{
        padding:"20px 18px 14px", position:"sticky", top:0, zIndex:100,
        backdropFilter:"blur(12px)", background:"rgba(13,13,26,0.85)",
        borderBottom:"1px solid #1e1e3a",
      }}>
        <div style={{ maxWidth:480, margin:"0 auto" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div>
              <div style={{
                fontFamily:"'Fredoka One',cursive", fontSize:24,
                background:"linear-gradient(90deg,#FF6B6B,#FFE66D,#4ECDC4)",
                WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
                backgroundSize:"200%", animation:"cmr-shimmer 3s linear infinite",
              }}>CleanMyRoom.ai</div>
              <div style={{ fontSize:11, color:"#444", marginTop:1 }}>AI-powered room quests ✨</div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:10, color:"#555" }}>🔥 Streak</div>
                <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:26, color:"#FF6B6B", lineHeight:1 }}>{streak}</div>
              </div>
              <MusicBtn playing={musicOn} onToggle={toggleMusic} />
            </div>
          </div>

          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:15, color:rank.color, animation:"cmr-glow 2s infinite" }}>
              {rank.emoji} {rank.label}
            </div>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:"#FFE66D" }}>{xp} XP</div>
          </div>
          <XPBar xp={xp} />
        </div>
      </div>

      <div style={{ maxWidth:480, margin:"0 auto", padding:"16px 16px 0" }}>

        {/* Zone tabs */}
        <div style={{ display:"flex", gap:8, marginBottom:16, overflowX:"auto", paddingBottom:4 }}>
          {ZONES.map((z) => {
            const done   = doneZones.includes(z.id);
            const active = activeZone.id === z.id;
            return (
              <button key={z.id} onClick={() => selectZone(z)} style={{
                whiteSpace:"nowrap", flexShrink:0,
                background: active ? `linear-gradient(135deg,${z.color},${z.color}bb)` : done ? "#1a2a1a" : "#1a1a2e",
                border: active ? "none" : done ? `1px solid ${z.color}55` : "1px solid #2a2a3a",
                borderRadius:20, padding:"7px 14px",
                color: active ? "#fff" : done ? z.color : "#888",
                fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:13,
                cursor:"pointer", transition:"all 0.2s",
              }}>
                {done ? "✅ " : ""}{z.emoji} {z.label}
              </button>
            );
          })}
        </div>

        {/* Virtual room */}
        <div style={{ marginBottom:16 }}>
          <div style={{ fontSize:11, color:"#444", letterSpacing:1, marginBottom:8 }}>YOUR VIRTUAL ROOM</div>
          <VirtualRoom cleanliness={cleanliness} />
        </div>

        {/* Progress dots */}
        <div style={{ display:"flex", gap:6, marginBottom:20 }}>
          {ZONES.map((z) => (
            <div key={z.id} style={{
              flex:1, height:5, borderRadius:99,
              background: doneZones.includes(z.id) ? z.color : "#2a2a3a",
              transition:"background 0.5s ease",
            }} />
          ))}
        </div>

        {/* ── ALL DONE ── */}
        {allDone && (
          <div style={{
            textAlign:"center", padding:"36px 20px",
            background:"linear-gradient(135deg,#FFE66D22,#FF6B6B22)",
            border:"2px solid #FFE66D", borderRadius:24,
          }}>
            <div style={{ fontSize:72, marginBottom:12, animation:"cmr-bounce 1s infinite" }}>🏆</div>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:32, color:"#FFE66D", animation:"cmr-glow 2s infinite" }}>
              ROOM CLEARED!
            </div>
            <div style={{ fontSize:16, color:"#aaa", marginTop:8 }}>You earned {xp} XP today!</div>
            <div style={{ marginTop:12, fontFamily:"'Fredoka One',cursive", fontSize:20, color:"#FF6B6B" }}>
              🔥 {streak + 1} day streak!
            </div>
            <button onClick={() => { setDoneZones([]); setCleanliness(0); }} style={{
              marginTop:24, background:"linear-gradient(135deg,#FF6B6B,#FF8B94)",
              border:"none", borderRadius:14, padding:"14px 32px",
              fontFamily:"'Fredoka One',cursive", fontSize:18, color:"#fff", cursor:"pointer",
            }}>🔄 New Day, New Quest!</button>
          </div>
        )}

        {/* ── IDLE ── */}
        {!allDone && phase === "idle" && (
          <div style={{ textAlign:"center", paddingBottom:20 }}>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:activeZone.color, marginBottom:8 }}>
              {activeZone.quest}
            </div>
            <div style={{ color:"#666", fontSize:14, marginBottom:24 }}>
              Snap a before photo, clean it, prove it!
            </div>
            <button onClick={() => setPhase("before")} style={{
              background:`linear-gradient(135deg,${activeZone.color},${activeZone.color}bb)`,
              border:"none", borderRadius:16, padding:"16px 40px",
              fontFamily:"'Fredoka One',cursive", fontSize:20,
              color:"#fff", cursor:"pointer",
              boxShadow:`0 6px 30px ${activeZone.color}55`,
              animation:"cmr-bounce 2s infinite",
            }}>🚀 Start Quest!</button>
          </div>
        )}

        {/* ── BEFORE ── */}
        {!allDone && phase === "before" && (
          <div>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:18, color:"#FFE66D", marginBottom:6 }}>
              Step 1 — Show me the mess 📸
            </div>
            <div style={{ color:"#666", fontSize:13, marginBottom:14 }}>
              Take a photo of the {activeZone.label.toLowerCase()} right now.
            </div>
            <CameraBtn label="📸 Before photo" color="#FF6B6B" onCapture={setBeforePhoto} preview={beforePhoto} />
            {beforePhoto && (
              <button onClick={() => setPhase("cleaning")} style={{
                width:"100%", marginTop:14,
                background:"linear-gradient(135deg,#4ECDC4,#44a8a0)",
                border:"none", borderRadius:14, padding:16,
                fontFamily:"'Fredoka One',cursive", fontSize:18,
                color:"#fff", cursor:"pointer", boxShadow:"0 6px 24px #4ECDC455",
              }}>Got it! Now go clean! 🧹</button>
            )}
          </div>
        )}

        {/* ── CLEANING ── */}
        {!allDone && phase === "cleaning" && (
          <div style={{ textAlign:"center", padding:"8px 0 20px" }}>
            <div style={{ fontSize:64, animation:"cmr-spin 4s linear infinite" }}>🧹</div>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:26, color:"#4ECDC4", margin:"12px 0 8px" }}>
              GO CLEAN IT!
            </div>
            <div style={{ color:"#777", fontSize:14, marginBottom:24 }}>
              Put things away, make it tidy, then come back!
            </div>
            {beforePhoto && (
              <div style={{ marginBottom:20 }}>
                <div style={{ fontSize:11, color:"#444", marginBottom:6 }}>Before:</div>
                <img src={beforePhoto} style={{ width:110, height:75, objectFit:"cover", borderRadius:10, border:"2px solid #333" }} />
              </div>
            )}
            <button onClick={() => setPhase("after")} style={{
              background:"linear-gradient(135deg,#FFE66D,#ffcc02)",
              border:"none", borderRadius:14, padding:"16px 32px",
              fontFamily:"'Fredoka One',cursive", fontSize:18,
              color:"#1a1a2e", cursor:"pointer", boxShadow:"0 6px 24px #FFE66D55",
            }}>✅ I cleaned it! Prove it →</button>
          </div>
        )}

        {/* ── AFTER ── */}
        {!allDone && phase === "after" && (
          <div>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:18, color:"#4ECDC4", marginBottom:6 }}>
              Step 3 — Prove it's clean ✨
            </div>
            <div style={{ color:"#666", fontSize:13, marginBottom:14 }}>
              Take an after photo — the AI will score you!
            </div>
            <div style={{ display:"flex", gap:12, marginBottom:14, alignItems:"center" }}>
              <div style={{ flex:1, textAlign:"center" }}>
                <div style={{ fontSize:10, color:"#555", marginBottom:5 }}>BEFORE</div>
                {beforePhoto && <img src={beforePhoto} style={{ width:"100%", height:90, objectFit:"cover", borderRadius:10, border:"2px solid #333" }} />}
              </div>
              <div style={{ color:"#333", fontSize:22 }}>→</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:10, color:"#4ECDC4", marginBottom:5, textAlign:"center" }}>AFTER</div>
                <CameraBtn label="📸 After photo" color="#4ECDC4" onCapture={setAfterPhoto} preview={afterPhoto} />
              </div>
            </div>
            {error && <div style={{ color:"#FF6B6B", fontSize:13, textAlign:"center", marginBottom:10 }}>{error}</div>}
            {afterPhoto && (
              <button onClick={doAnalyze} style={{
                width:"100%",
                background:"linear-gradient(135deg,#A8E6CF,#4ECDC4)",
                border:"none", borderRadius:14, padding:16,
                fontFamily:"'Fredoka One',cursive", fontSize:18,
                color:"#1a1a2e", cursor:"pointer", boxShadow:"0 6px 24px #4ECDC455",
              }}>🤖 Let the AI judge!</button>
            )}
          </div>
        )}

        {/* ── ANALYZING ── */}
        {!allDone && phase === "analyzing" && (
          <div style={{ textAlign:"center", padding:"24px 0" }}>
            <div style={{ fontSize:56, animation:"cmr-pulse 1s infinite" }}>🤖</div>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:"#4ECDC4", margin:"16px 0 8px" }}>
              AI is judging...
            </div>
            <div style={{ color:"#666", fontSize:14 }}>Comparing before and after...</div>
            <div style={{ display:"flex", justifyContent:"center", gap:8, marginTop:16 }}>
              {[0,1,2].map((i) => (
                <div key={i} style={{
                  width:10, height:10, borderRadius:"50%", background:"#4ECDC4",
                  animation:`cmr-pulse 1s ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
