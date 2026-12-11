/* ===========================================================
   MIRROR — game.js
   World 2: Inversion — asymmetric top/bottom gameplay.
   =========================================================== */

(() => {
  'use strict';

  // ---------------------------------------------------------
  // CONSTANTS
  // ---------------------------------------------------------
  const GRAVITY        = 2200;   // px/s^2
  const MOVE_SPEED     = 260;    // px/s target horizontal speed
  const MOVE_ACCEL     = 3000;   // px/s^2 while input held
  const MOVE_FRICTION  = 2400;   // px/s^2 while no input
  const JUMP_VELOCITY  = -680;   // px/s impulse
  const MAX_FALL_SPEED = 1400;
  const COYOTE_TIME    = 0.09;   // grace period after leaving a ledge
  const JUMP_BUFFER    = 0.12;   // grace period for early jump press
  const PLAYER_W       = 24;
  const PLAYER_H       = 28;
  const PIT_MARGIN     = 140;    // how far below world before "fell"

  const COLOR_TOP    = '#ff4d94'; 
  const COLOR_BOTTOM = '#3fd9ff'; 
  const COLOR_AMBER  = '#ffcf5c';
  const COLOR_DANGER = '#ff3b3b';
  const COLOR_LINE   = '#1e2530';
  const COLOR_LINEHI = '#2a3444';

  // ---------------------------------------------------------
  // LEVEL DATA
  // ---------------------------------------------------------
  const door = (x, surfaceY) => ({ x, y: surfaceY - 60, w: 34, h: 60 });
  const spike = (x, surfaceY, w) => ({ x, y: surfaceY - 22, w, h: 22 });

  const LEVELS = [
    {
      id: '2-1', name: 'Dual Paths', targetTime: 5,
      worldW: 800, worldH: 400,
      p1: { 
        spawn: { x: 40, y: 320 },
        platforms: [[0, 350, 800, 50]],
        spikes: [spike(300, 350, 80)],
        exit: door(720, 350),
      },
      p2: { 
        spawn: { x: 40, y: 320 },
        platforms: [[0, 350, 800, 50]],
        spikes: [spike(500, 350, 80)],
        exit: door(720, 350),
      }
    },
    {
      id: '2-2', name: 'The Staircase', targetTime: 7,
      worldW: 900, worldH: 400,
      p1: {
        spawn: { x: 40, y: 320 },
        platforms: [
          [0, 350, 200, 50], 
          [200, 280, 200, 120], 
          [400, 210, 150, 190], 
          [550, 350, 350, 50]
        ],
        spikes: [],
        exit: door(820, 350),
      },
      p2: {
        spawn: { x: 40, y: 320 },
        platforms: [[0, 350, 900, 50]],
        spikes: [
          spike(200, 350, 60), 
          spike(400, 350, 60), 
          spike(600, 350, 80)
        ],
        exit: door(820, 350),
      }
    },
    {
      id: '2-3', name: 'Flip Arena', targetTime: 9,
      worldW: 1000, worldH: 400,
      p1: {
        spawn: { x: 40, y: 320 },
        platforms: [
          [0, 350, 300, 50], 
          [400, 350, 250, 50], 
          [750, 350, 250, 50]
        ],
        spikes: [],
        exit: door(920, 350),
      },
      p2: {
        spawn: { x: 40, y: 320 },
        platforms: [
          [0, 350, 1000, 50], 
          [650, 270, 100, 80]
        ], 
        spikes: [
          spike(300, 350, 100)
        ],
        exit: door(920, 350),
      }
    },
    {
      id: '2-4', name: 'Cognitive Split', targetTime: 12,
      worldW: 1100, worldH: 400,
      p1: {
        spawn: { x: 40, y: 320 },
        platforms: [
          [0, 350, 1100, 50], 
          [300, 0, 450, 290] 
        ], 
        spikes: [],
        exit: door(1000, 350),
      },
      p2: {
        spawn: { x: 40, y: 320 },
        platforms: [
          [0, 350, 300, 50], 
          [380, 270, 80, 20], 
          [500, 190, 80, 20], 
          [620, 270, 80, 20], 
          [750, 350, 350, 50]
        ],
        spikes: [], 
        exit: door(1000, 350),
      }
    },
    {
      id: '2-5', name: 'Multi-Dimension', targetTime: 15,
      worldW: 1400, worldH: 400,
      p1: {
        spawn: { x: 40, y: 320 },
        platforms: [
          [0, 350, 300, 50], 
          [300, 280, 200, 120], 
          [500, 210, 150, 190], 
          [650, 350, 150, 50],  
          [800, 350, 600, 50],  
          [800, 0, 450, 290]    
        ],
        spikes: [],
        exit: door(1300, 350),
      },
      p2: {
        spawn: { x: 40, y: 320 },
        platforms: [
          [0, 350, 800, 50], 
          [870, 270, 60, 20],  
          [990, 190, 60, 20],  
          [1110, 270, 60, 20], 
          [1200, 350, 200, 50] 
        ],
        spikes: [
          spike(300, 350, 60), 
          spike(500, 350, 60), 
          spike(680, 350, 60)  
        ],
        exit: door(1300, 350),
      }
    },
    {
      id: '2-6', name: 'The Gauntlet', targetTime: 14,
      worldW: 1600, worldH: 400,
      p1: {
        spawn: { x: 40, y: 320 }, platforms: [[0, 350, 1600, 50]],
        spikes: [spike(300, 350, 60), spike(700, 350, 60), spike(1100, 350, 60)], exit: door(1500, 350),
      },
      p2: {
        spawn: { x: 40, y: 320 }, platforms: [[0, 350, 1600, 50]],
        spikes: [spike(500, 350, 60), spike(900, 350, 60), spike(1300, 350, 60)], exit: door(1500, 350),
      }
    },

    {
      id: '2-7', name: 'Prism Steps', targetTime: 13,
      worldW: 1050, worldH: 400,
      p1: { spawn: { x: 40, y: 320 }, platforms: [[0,350,180,50],[250,290,170,110],[490,230,170,170],[730,290,120,110],[900,350,150,50]], spikes: [spike(180,350,70),spike(420,350,70),spike(660,350,70)], exit: door(970,350) },
      p2: { spawn: { x: 40, y: 320 }, platforms: [[0,350,300,50],[300,280,170,120],[470,350,220,50],[690,280,150,120],[840,350,210,50]], spikes: [spike(220,350,55),spike(520,350,55),spike(900,350,50)], exit: door(970,350) }
    },
    {
      id: '2-8', name: 'The False Floor', targetTime: 14,
      worldW: 1120, worldH: 400,
      p1: { spawn: { x: 40, y: 320 }, platforms: [[0,350,250,50],[250,350,130,50],[430,350,220,50],[720,350,170,50],[960,350,160,50],[430,250,150,20]], spikes: [spike(365,350,60),spike(665,350,55),spike(900,350,55)], exit: door(1040,350) },
      p2: { spawn: { x: 40, y: 320 }, platforms: [[0,350,180,50],[180,280,160,120],[340,350,240,50],[580,280,160,120],[740,350,380,50]], spikes: [spike(490,350,55),spike(820,350,55)], exit: door(1040,350) }
    },
    {
      id: '2-9', name: 'Pendulum Hall', targetTime: 15,
      worldW: 1200, worldH: 400,
      p1: { spawn: { x: 40, y: 320 }, platforms: [[0,350,260,50],[340,350,190,50],[610,350,190,50],[880,350,320,50],[340,250,100,20],[700,250,100,20]], spikes: [spike(265,350,70),spike(535,350,70),spike(805,350,70)], exit: door(1120,350) },
      p2: { spawn: { x: 40, y: 320 }, platforms: [[0,350,200,50],[200,280,170,120],[370,350,220,50],[590,280,170,120],[760,350,440,50]], spikes: [spike(465,350,55),spike(900,350,65)], exit: door(1120,350) }
    },
    {
      id: '2-10', name: 'Mirror Maze', targetTime: 17,
      worldW: 1320, worldH: 400,
      p1: { spawn: { x: 40, y: 320 }, platforms: [[0,350,210,50],[210,280,150,120],[360,210,150,190],[510,280,150,120],[660,350,220,50],[880,280,150,120],[1030,350,290,50]], spikes: [spike(720,350,65),spike(1160,350,55)], exit: door(1240,350) },
      p2: { spawn: { x: 40, y: 320 }, platforms: [[0,350,300,50],[300,280,150,120],[450,350,220,50],[670,280,150,120],[820,210,150,190],[970,280,150,120],[1120,350,200,50]], spikes: [spike(500,350,55),spike(1040,350,55)], exit: door(1240,350) }
    },
    {
      id: '2-11', name: 'The Last Reflection', targetTime: 19,
      worldW: 1450, worldH: 400,
      p1: { spawn: { x: 40, y: 320 }, platforms: [[0,350,260,50],[330,290,160,110],[560,230,160,170],[790,290,160,110],[1020,350,430,50]], spikes: [spike(265,350,60),spike(495,350,60),spike(725,350,60),spike(955,350,60)], exit: door(1370,350) },
      p2: { spawn: { x: 40, y: 320 }, platforms: [[0,350,190,50],[190,280,150,120],[340,350,260,50],[600,280,150,120],[750,350,250,50],[1000,280,150,120],[1150,350,300,50]], spikes: [spike(420,350,55),spike(830,350,55),spike(1210,350,55)], exit: door(1370,350) }
    },

  ];


  let dailyChallengeLoaded = false;
  let dailyChallengeMessage = 'Loading today’s challenge…';
  async function loadDailyChallenge() {
    if (dailyChallengeLoaded) return;
    try {
      const response = await fetch(`daily-challenge.json?date=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Daily challenge unavailable (${response.status})`);
      const payload = await response.json();
      const today = new Date().toISOString().slice(0, 10);
      const candidate = payload && payload.level;
      const validWorld = (w) => w && w.spawn && Array.isArray(w.platforms) && Array.isArray(w.spikes) && w.exit && Array.isArray(w.portals) && Array.isArray(w.movingHazards) && Array.isArray(w.laserGates);
      if (payload.date !== today || payload.generatorVersion < 3 || !candidate || candidate.id !== `DAILY-v3-${today}` || !validWorld(candidate.p1) || !validWorld(candidate.p2)) throw new Error('Today’s level is being generated. Please try again shortly.');
      candidate.isDaily = true; candidate.dailyDate = payload.date; LEVELS.push(candidate);
      dailyChallengeMessage = `TODAY · ${payload.date}`;
    } catch (error) { dailyChallengeMessage = error.message || 'Daily challenge could not be loaded.'; }
    dailyChallengeLoaded = true;
  }

  // ---------------------------------------------------------
  // DOM REFS
  // ---------------------------------------------------------
  const $ = (sel) => document.querySelector(sel);

  const screens = {
    title: $('#screen-title'),
    levels: $('#screen-levels'),
    game: $('#screen-game'),
  };
  const canvas = $('#game-canvas');
  const ctx = canvas.getContext('2d');

  const levelGrid = $('#level-grid');
  const hudLevelName = $('#hud-level-name');
  const hudTime = $('#hud-time');
  const hudDeaths = $('#hud-deaths');
  const deathFlash = $('#death-flash');

  const overlayPause = $('#overlay-pause');
  const overlayComplete = $('#overlay-complete');
  const overlayTutorial = $('#overlay-tutorial');
  const overlayProfile = $('#overlay-profile');
  const overlayLeaderboard = $('#overlay-leaderboard');
  
  const completeLevelName = $('#complete-level-name');
  const completeTime = $('#complete-time');
  const completeDeaths = $('#complete-deaths');
  const starsDisplay = $('#stars-display');

  const bgm1 = $('#bgm-1');
  const bgm2 = $('#bgm-2');
  const btnMusicToggle = $('#btn-music-toggle');
  const musicOptions = $('#music-options');
  const btnMusic1 = $('#btn-music-1');
  const btnMusic2 = $('#btn-music-2');
  const btnMusicOff = $('#btn-music-off');
  const usernameInput = $('#username-input');

  // ---------------------------------------------------------
  // LOCAL STORAGE & DATA
  // ---------------------------------------------------------
  let progress = {};
  let currentUsername = 'Player1';
  let deviceId = '';

  const PROG_KEY = 'mirror_progress_v4';
  const USER_KEY = 'mirror_username_v4';
  const DEVICE_KEY = 'mirror_device_id_v4'; 

  try {
    deviceId = localStorage.getItem(DEVICE_KEY);
    if (!deviceId) {
      deviceId = 'dev_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem(DEVICE_KEY, deviceId);
    }
    progress = JSON.parse(localStorage.getItem(PROG_KEY)) || {};
    currentUsername = localStorage.getItem(USER_KEY) || ('Guest' + Math.floor(Math.random()*1000));
  } catch (e) {
    deviceId = 'temp_dev_' + Math.random();
  }

  function isUnlocked(index) {
    if (index === 0) return true;
    if (LEVELS[index].isDaily) return true; // Daily challenge is always available
    
    // Find the previous normal level 
    let prevNormalIndex = index - 1;
    while(prevNormalIndex >= 0 && LEVELS[prevNormalIndex].isDaily) { prevNormalIndex--; }
    
    if (prevNormalIndex < 0) return true;
    return !!progress[LEVELS[prevNormalIndex].id];
  }

  // ---------------------------------------------------------
  // GLOBAL LEADERBOARD (LOOTLOCKER)
  // ---------------------------------------------------------
  
  const LL_GAME_KEY = "dev_52934b27f9aa4be8b0eae44887c7983e"; 
  const LL_LEADERBOARD_KEY = "mirror_verse"; 
  const LL_API_DOMAIN = "https://wejl41v4.api.lootlocker.io";
  
  let llSessionToken = null;
  let llPlayerId = null;

  async function ensureSession() {
    if (llSessionToken) return true;
    
    try {
      const res = await fetch(`${LL_API_DOMAIN}/game/v2/session/guest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game_key: LL_GAME_KEY,
          game_version: "1.0.0.0",
          player_identifier: deviceId
        })
      });
      const data = await res.json();
      if (data.session_token) {
        llSessionToken = data.session_token;
        llPlayerId = data.player_id;
        
        // Sync local username to LootLocker
        if (currentUsername !== 'Player1' && currentUsername !== '') {
          await updateLootLockerName(currentUsername);
        }
        return true;
      }
    } catch (e) {
      console.warn("LootLocker auth failed", e);
    }
    return false;
  }

  async function updateLootLockerName(name) {
    if (!llSessionToken) return;
    try {
      await fetch(`${LL_API_DOMAIN}/game/player/name`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-session-token": llSessionToken
        },
        body: JSON.stringify({ name: name })
      });
    } catch(e) {
      console.warn("Failed to sync profile name", e);
    }
  }

  async function updateLeaderboard() {
    try {
      let totalStars = 0;
      let bestTime = Infinity;
      let bestLevel = "";

      for (const [lvlId, data] of Object.entries(progress)) {
        totalStars += data.stars;
        if (data.bestTime < bestTime) {
          bestTime = data.bestTime;
          bestLevel = lvlId;
        }
      }

      if (totalStars === 0) return;

      const ready = await ensureSession();
      if (!ready) return;

      // Pack custom data into LootLocker metadata
      const metadataString = `${bestTime.toFixed(1)}|${bestLevel}`; 
      
      await fetch(`${LL_API_DOMAIN}/game/leaderboards/${LL_LEADERBOARD_KEY}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': llSessionToken
        },
        body: JSON.stringify({
            score: totalStars,
            metadata: metadataString
        })
      });
      
    } catch(e) {
        console.warn("LootLocker sync failed", e);
    }
  }

  async function renderLeaderboard() {
    const list = $('#leaderboard-list');
    list.innerHTML = '<p style="color:var(--text-lo); text-align:center;">Fetching global scores...</p>';
    
    try {
      const ready = await ensureSession();
      if (!ready) throw new Error("No session");

      const response = await fetch(`${LL_API_DOMAIN}/game/leaderboards/${LL_LEADERBOARD_KEY}/list?count=50`, {
        headers: { 'x-session-token': llSessionToken }
      });
      const data = await response.json();
      
      let board = data.items || [];

      if(board.length === 0) {
        list.innerHTML = '<p style="color:var(--text-lo); text-align:center;">No global scores yet. Be the first!</p>';
        return;
      }

      list.innerHTML = board.map((entry) => {
        let displayName = entry.player && entry.player.name ? entry.player.name : "Guest";
        let displayTime = "0.0";
        let displayLevel = "?-?";
        
        // Unpack time and level from metadata
        if (entry.metadata) {
          const parts = entry.metadata.split('|');
          if (parts.length === 2) {
            displayTime = parts[0];
            displayLevel = parts[1];
          }
        }

        // Highlight player if it matches their specific LootLocker ID
        const isMe = (entry.player && entry.player.id === llPlayerId) ? 'color: var(--amber);' : 'color: var(--text-hi);';

        return `
        <div class="lb-row">
          <div style="display:flex; align-items:center; gap:12px;">
            <span style="color:var(--line-hi); font-weight:900;">#${entry.rank}</span>
            <span class="lb-name" style="${isMe}">${displayName}</span>
          </div>
          <div style="text-align:right;">
            <div class="lb-score">${entry.score} ★</div>
            <div class="lb-time">${displayTime}s <span class="lb-level">[${displayLevel}]</span></div>
          </div>
        </div>
        `;
      }).join('');
    } catch(e) {
      list.innerHTML = '<p style="color:var(--danger); text-align:center;">Leaderboard server unavailable.</p>';
    }
  }

  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove('active'));
    screens[name].classList.add('active');
  }

  // ---------------------------------------------------------
  // INPUT
  // ---------------------------------------------------------
  const input = { left: false, right: false, jumpQueued: 0 };

  function bindHold(el, onDown, onUp) {
    if (!el) return;
    const down = (e) => { e.preventDefault(); el.classList.add('active-touch'); onDown(); };
    const up = (e) => { e.preventDefault(); el.classList.remove('active-touch'); onUp(); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }

  bindHold($('#btn-left'), () => (input.left = true), () => (input.left = false));
  bindHold($('#btn-right'), () => (input.right = true), () => (input.right = false));
  bindHold($('#btn-jump'), () => (input.jumpQueued = JUMP_BUFFER), () => {});

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') input.jumpQueued = JUMP_BUFFER;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  });

  // ---------------------------------------------------------
  // GAME STATE
  // ---------------------------------------------------------
  let level = null;
  let levelIndex = 0;
  let players = []; 
  let running = false;
  let paused = false;
  let elapsed = 0;
  let deaths = 0;
  let rafId = null;
  let lastT = 0;

  function makePlayer(worldData) {
    return {
      x: worldData.spawn.x, y: worldData.spawn.y, vx: 0, vy: 0,
      onGround: false, coyote: 0, dead: false, finished: false, portalCooldown: 0, bounceCooldown: 0, world: worldData
    };
  }

  function loadLevel(index) {
    levelIndex = index;
    level = LEVELS[index];
    players = [makePlayer(level.p1), makePlayer(level.p2)];
    elapsed = 0;
    deaths = 0;
    input.left = false;
    input.right = false;
    input.jumpQueued = 0;
    hudLevelName.textContent = `${level.id} · ${level.name}`;
    overlayComplete.classList.remove('show');
    overlayPause.classList.remove('show');
    paused = false;
    running = true;
  }

  function startLevel(index) {
    loadLevel(index);
    showScreen('game');
    resizeCanvas();
    lastT = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function restartLevel() {
    loadLevel(levelIndex);
  }

  function killBoth() {
    deaths += 1;
    deathFlash.classList.remove('hit');
    void deathFlash.offsetWidth; 
    deathFlash.classList.add('hit');
    players = [makePlayer(level.p1), makePlayer(level.p2)];
  }

  // ---------------------------------------------------------
  // PHYSICS
  // ---------------------------------------------------------
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function playerRect(p) {
    return { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
  }

  function movingHazardRect(hazard, time) {
    const offset = Math.sin(time * hazard.speed + hazard.phase) * hazard.range;
    return { x: hazard.x + (hazard.axis === 'x' ? offset : 0), y: hazard.y + (hazard.axis === 'y' ? offset : 0), w: hazard.w, h: hazard.h };
  }

  function stepPlayer(p, dt) {
    if (p.dead || p.finished) return; 

    const dir = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    if (dir !== 0) {
      p.vx += dir * MOVE_ACCEL * dt;
      p.vx = Math.max(-MOVE_SPEED, Math.min(MOVE_SPEED, p.vx));
    } else if (p.vx !== 0) {
      const decel = MOVE_FRICTION * dt;
      if (Math.abs(p.vx) <= decel) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel;
    }

    p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL_SPEED);

    if (p.onGround) p.coyote = COYOTE_TIME;
    else p.coyote = Math.max(0, p.coyote - dt);

    if (input.jumpQueued > 0 && p.coyote > 0) {
      p.vy = JUMP_VELOCITY;
      p.onGround = false;
      p.coyote = 0;
    }

    p.x += p.vx * dt;
    resolveAxis(p, 'x');

    p.onGround = false;
    p.y += p.vy * dt;
    resolveAxis(p, 'y');

    p.bounceCooldown = Math.max(0, p.bounceCooldown - dt);
    let rect = playerRect(p);
    for (const pad of (p.world.bouncePads || [])) {
      if (p.bounceCooldown <= 0 && p.vy >= 0 && rectsOverlap(rect, pad)) {
        p.y = pad.y - PLAYER_H;
        p.vy = pad.boost || -820;
        p.onGround = false;
        p.bounceCooldown = 0.7;
        rect = playerRect(p);
        break;
      }
    }
    for (const s of p.world.spikes) {
      if (rectsOverlap(rect, { x: s.x + 3, y: s.y + 4, w: s.w - 6, h: s.h - 4 })) p.dead = true;
    }

    // Moving saws are real collision hazards, not decorative sprites.
    for (const saw of (p.world.movingHazards || [])) {
      const hazard = movingHazardRect(saw, elapsed);
      if (rectsOverlap(rect, hazard)) p.dead = true;
    }

    // Pulse lasers can be crossed safely during their off-cycle.
    for (const gate of (p.world.laserGates || [])) {
      const phase = ((elapsed + (gate.phase || 0)) % gate.period + gate.period) % gate.period;
      if (phase < gate.activeFor && rectsOverlap(rect, gate)) p.dead = true;
    }

    // Portals preserve horizontal momentum and give a short re-entry cooldown.
    p.portalCooldown = Math.max(0, p.portalCooldown - dt);
    if (p.portalCooldown <= 0) {
      for (const portal of (p.world.portals || [])) {
        if (rectsOverlap(rect, portal)) {
          p.x = portal.toX;
          p.y = portal.toY;
          p.vy = 0;
          p.onGround = false;
          p.portalCooldown = 0.55;
          rect = playerRect(p);
          break;
        }
      }
    }

    if (p.y > level.worldH + PIT_MARGIN) p.dead = true;
  }

  function resolveAxis(p, axis) {
    const rect = playerRect(p);
    for (const pl of p.world.platforms) {
      const plat = { x: pl[0], y: pl[1], w: pl[2], h: pl[3] };
      if (!rectsOverlap(rect, plat)) continue;

      if (axis === 'x') {
        if (p.vx > 0) p.x = plat.x - PLAYER_W;
        else if (p.vx < 0) p.x = plat.x + plat.w;
        p.vx = 0;
      } else {
        if (p.vy > 0) {
          p.y = plat.y - PLAYER_H;
          p.vy = 0;
          p.onGround = true;
        } else if (p.vy < 0) {
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }
      rect.x = p.x;
      rect.y = p.y;
    }
  }

  function reachedExit(p) {
    return rectsOverlap(playerRect(p), p.world.exit);
  }

  // ---------------------------------------------------------
  // MAIN LOOP
  // ---------------------------------------------------------
  function loop(t) {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    let dt = (t - lastT) / 1000;
    lastT = t;
    dt = Math.min(dt, 1 / 30); 

    if (!paused) {
      elapsed += dt;
      
      for (const p of players) {
        stepPlayer(p, dt);
        if (!p.finished && reachedExit(p)) {
          p.finished = true; 
        }
      }
      
      input.jumpQueued = Math.max(0, input.jumpQueued - dt);

      if (players.some((p) => p.dead)) {
        killBoth();
      } else if (players.every((p) => p.finished)) {
        completeLevel();
      }
    }

    render();
    hudTime.textContent = elapsed.toFixed(1);
    hudDeaths.textContent = String(deaths);
  }

  // ---------------------------------------------------------
  // RENDERING
  // ---------------------------------------------------------
  let dpr = 1;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
  }
  window.addEventListener('resize', resizeCanvas);

  function computeView(fullW, halfH) {
    const topPad = 40, bottomPad = 40, sidePad = 40;
    const availW = fullW - sidePad * 2;
    const availH = halfH - topPad - bottomPad;
    const scale = Math.min(availW / level.worldW, availH / level.worldH);
    const offX = sidePad + (availW - level.worldW * scale) / 2;
    const offY = topPad + (availH - level.worldH * scale) / 2;
    return { scale, offX, offY };
  }

  function drawWorld(originX, originY, w, h, player, accent, invert) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(originX, originY, w, h);
    ctx.clip();

    if (invert) {
      ctx.translate(originX + w / 2, originY + h / 2);
      ctx.scale(1, -1);
      ctx.translate(-(originX + w / 2), -(originY + h / 2));
    }

    const { scale, offX, offY } = computeView(w, h);
    ctx.translate(originX + offX, originY + offY);
    ctx.scale(scale, scale);

    ctx.strokeStyle = COLOR_LINE;
    ctx.lineWidth = 1 / scale;
    for (let gx = 0; gx <= level.worldW; gx += 80) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, level.worldH); ctx.stroke();
    }

    ctx.fillStyle = '#151b25';
    ctx.strokeStyle = COLOR_LINEHI;
    ctx.lineWidth = 2 / scale;
    for (const pl of player.world.platforms) {
      ctx.fillRect(pl[0], pl[1], pl[2], pl[3]);
      ctx.strokeRect(pl[0], pl[1], pl[2], pl[3]);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(pl[0], pl[1]);
      ctx.lineTo(pl[0] + pl[2], pl[1]);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = COLOR_LINEHI;
    }

    ctx.fillStyle = COLOR_DANGER;
    for (const s of player.world.spikes) {
      const count = Math.max(1, Math.round(s.w / 22));
      const tw = s.w / count;
      for (let i = 0; i < count; i++) {
        const bx = s.x + i * tw;
        ctx.beginPath();
        ctx.moveTo(bx, s.y + s.h);
        ctx.lineTo(bx + tw / 2, s.y);
        ctx.lineTo(bx + tw, s.y + s.h);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Spring pads launch the player upward when touched from above.
    for (const pad of (player.world.bouncePads || [])) {
      ctx.save(); ctx.fillStyle = '#59f0ad'; ctx.strokeStyle = '#d0ffea';
      ctx.shadowColor = '#59f0ad'; ctx.shadowBlur = 12 / scale;
      ctx.fillRect(pad.x, pad.y, pad.w, pad.h); ctx.strokeRect(pad.x, pad.y, pad.w, pad.h);
      ctx.beginPath(); ctx.moveTo(pad.x + 5, pad.y - 5); ctx.lineTo(pad.x + pad.w / 2, pad.y - 13); ctx.lineTo(pad.x + pad.w - 5, pad.y - 5); ctx.stroke(); ctx.restore();
    }

    // Portal entrances and exits glow in both realities.
    for (const portal of (player.world.portals || [])) {
      for (const px of [portal.x, portal.toX]) {
        ctx.save();
        ctx.strokeStyle = portal.color || accent;
        ctx.fillStyle = 'rgba(80,120,255,0.10)';
        ctx.lineWidth = 4 / scale;
        ctx.shadowColor = portal.color || accent;
        ctx.shadowBlur = 18 / scale;
        ctx.beginPath();
        ctx.ellipse(px + portal.w / 2, portal.y + portal.h / 2, portal.w * 0.48, portal.h * 0.48, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }

    // Oscillating saws move on their authored axis and damage on contact.
    for (const saw of (player.world.movingHazards || [])) {
      const hazard = movingHazardRect(saw, elapsed);
      const cx = hazard.x + hazard.w / 2, cy = hazard.y + hazard.h / 2;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(elapsed * 3.2 * (saw.direction || 1));
      ctx.fillStyle = '#d8e2f0'; ctx.strokeStyle = '#ff7a45'; ctx.lineWidth = 2 / scale;
      ctx.shadowColor = '#ff7a45'; ctx.shadowBlur = 10 / scale;
      ctx.beginPath();
      const radius = Math.min(hazard.w, hazard.h) * 0.48;
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; const r = i % 2 ? radius * 0.72 : radius; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }

    // Timed laser gates pulse; their collision window matches the animation.
    for (const gate of (player.world.laserGates || [])) {
      const phase = ((elapsed + (gate.phase || 0)) % gate.period + gate.period) % gate.period;
      const active = phase < gate.activeFor;
      ctx.save(); ctx.fillStyle = active ? '#ff365f' : '#31404f';
      ctx.shadowColor = active ? '#ff365f' : 'transparent'; ctx.shadowBlur = active ? 14 / scale : 0;
      ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
      ctx.strokeStyle = active ? '#ffd1dc' : '#536477'; ctx.lineWidth = 2 / scale;
      ctx.strokeRect(gate.x, gate.y, gate.w, gate.h); ctx.restore();
    }

    ctx.fillStyle = 'rgba(255,207,92,0.12)';
    ctx.strokeStyle = COLOR_AMBER;
    ctx.lineWidth = 2 / scale;
    ctx.fillRect(player.world.exit.x, player.world.exit.y, player.world.exit.w, player.world.exit.h);
    ctx.strokeRect(player.world.exit.x, player.world.exit.y, player.world.exit.w, player.world.exit.h);

    if (!player.dead && !player.finished) {
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
      const r = 6;
      const { x, y } = player;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + PLAYER_W, y, x + PLAYER_W, y + PLAYER_H, r);
      ctx.arcTo(x + PLAYER_W, y + PLAYER_H, x, y + PLAYER_H, r);
      ctx.arcTo(x, y + PLAYER_H, x, y, r);
      ctx.arcTo(x, y, x + PLAYER_W, y, r);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  function render() {
    const w = canvas.width, h = canvas.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cw = w / dpr, ch = h / dpr;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#0a0e14';
    ctx.fillRect(0, 0, cw, ch);

    const halfH = ch / 2;
    drawWorld(0, 0, cw, halfH, players[1], COLOR_TOP, true);
    drawWorld(0, halfH, cw, halfH, players[0], COLOR_BOTTOM, false);
  }

  // ---------------------------------------------------------
  // LEVEL COMPLETE
  // ---------------------------------------------------------
  function completeLevel() {
    running = false;
    const time = elapsed;
    let stars = 1;
    if (time <= level.targetTime) stars += 1;
    if (deaths === 0) stars += 1;

    const prev = progress[level.id];
    if (!prev || stars > prev.stars || (stars === prev.stars && time < prev.bestTime)) {
      progress[level.id] = {
        stars,
        bestTime: !prev || time < prev.bestTime ? time : prev.bestTime,
        deaths,
      };
      
      try {
        localStorage.setItem(PROG_KEY, JSON.stringify(progress));
        updateLeaderboard();
      } catch(e) {}
    }

    completeLevelName.textContent = level.id;
    completeTime.textContent = `${time.toFixed(1)}s`;
    completeDeaths.textContent = String(deaths);
    starsDisplay.querySelectorAll('.star').forEach((el, i) => {
      el.classList.toggle('lit', i < stars);
    });

    const nextBtn = $('#btn-next');
    nextBtn.style.display = levelIndex < LEVELS.length - 1 ? '' : 'none';

    overlayComplete.classList.add('show');
  }

  // ---------------------------------------------------------
  // LEVEL SELECT
  // ---------------------------------------------------------
  function renderLevelGrid() {
    levelGrid.innerHTML = '';
    
    // Standard Levels Section
    const normalLevels = LEVELS.filter(l => !l.isDaily);
    normalLevels.forEach((lvl) => {
      const globalIndex = LEVELS.indexOf(lvl);
      const unlocked = isUnlocked(globalIndex);
      const rec = progress[lvl.id];
      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? 'unlocked' : 'locked'}`;
      const starsHtml = [0, 1, 2].map((si) => `<span class="${rec && si < rec.stars ? 'lit' : ''}">★</span>`).join('');
      card.innerHTML = `
        <span class="num">${lvl.id}</span>
        <span class="name">${lvl.name}</span>
        <span class="card-stars">${starsHtml}</span>
        ${rec ? `<span class="card-time">${rec.bestTime.toFixed(1)}s</span>` : ''}
      `;
      if (unlocked) card.addEventListener('click', () => startLevel(globalIndex));
      levelGrid.appendChild(card);
    });

    // Daily challenge — one generated stage, refreshed every UTC day.
    const dailyLevels = LEVELS.filter(l => l.isDaily);
    const dailyWrapper = document.createElement('div');
    dailyWrapper.className = 'weekly-section daily-section';
    dailyWrapper.innerHTML = `<div class="weekly-header"><span class="eyebrow">${dailyLevels.length ? 'NEW EVERY DAY' : 'DAILY CHALLENGE'}</span><h3>LEVEL OF THE DAY</h3><p class="daily-date">${dailyChallengeMessage}</p></div>`;
    levelGrid.appendChild(dailyWrapper);
    dailyLevels.forEach((lvl) => {
      const globalIndex = LEVELS.indexOf(lvl), rec = progress[lvl.id];
      const card = document.createElement('div');
      card.className = 'level-card weekly-card daily-card unlocked';
      const starsHtml = [0,1,2].map((si) => `<span class="${rec && si < rec.stars ? 'lit' : ''}">★</span>`).join('');
      card.innerHTML = `<span class="num">${lvl.dailyDate || lvl.id}</span><span class="name">${lvl.name}</span><span class="daily-features">${(lvl.features || []).join(' · ')}</span><span class="card-stars">${starsHtml}</span>${rec ? `<span class="card-time">${rec.bestTime.toFixed(1)}s</span>` : '<span class="card-time">Fresh challenge</span>'}`;
      card.addEventListener('click', () => startLevel(globalIndex));
      levelGrid.appendChild(card);
    });
  }

  // ---------------------------------------------------------
  // UI WIRING & AUDIO SYSTEM
  // ---------------------------------------------------------
  $('#btn-play').addEventListener('click', async () => {
    await loadDailyChallenge();
    renderLevelGrid();
    showScreen('levels');
  });

  $('#btn-back-to-title').addEventListener('click', () => showScreen('title'));

  $('#btn-pause').addEventListener('click', () => {
    paused = true;
    overlayPause.classList.add('show');
  });
  $('#btn-resume').addEventListener('click', () => {
    paused = false;
    overlayPause.classList.remove('show');
    lastT = performance.now();
  });
  $('#btn-restart').addEventListener('click', () => {
    overlayPause.classList.remove('show');
    restartLevel();
    lastT = performance.now();
  });
  $('#btn-quit').addEventListener('click', () => {
    running = false;
    overlayPause.classList.remove('show');
    renderLevelGrid();
    showScreen('levels');
  });

  $('#btn-next').addEventListener('click', () => {
    if (levelIndex < LEVELS.length - 1) startLevel(levelIndex + 1);
  });
  $('#btn-retry').addEventListener('click', () => {
    startLevel(levelIndex);
  });
  $('#btn-back-levels').addEventListener('click', () => {
    running = false;
    renderLevelGrid();
    showScreen('levels');
  });

  $('#btn-profile').addEventListener('click', () => {
    usernameInput.value = currentUsername;
    overlayProfile.classList.add('show');
  });
  $('#btn-close-profile').addEventListener('click', () => {
    overlayProfile.classList.remove('show');
  });

  $('#btn-save-profile').addEventListener('click', async () => {
    const newVal = usernameInput.value.trim();
    if (newVal !== '') {
      currentUsername = newVal;
      try {
        localStorage.setItem(USER_KEY, currentUsername);
        
        // Ensure LootLocker is tracking the session, then sync the name
        const ready = await ensureSession();
        if (ready) {
           await updateLootLockerName(currentUsername);
           updateLeaderboard(); 
        }
      } catch(e) {}
    }
    overlayProfile.classList.remove('show');
  });

  $('#btn-leaderboard').addEventListener('click', () => {
    renderLeaderboard();
    overlayLeaderboard.classList.add('show');
  });
  $('#btn-close-leaderboard').addEventListener('click', () => {
    overlayLeaderboard.classList.remove('show');
  });

  $('#btn-tutorial').addEventListener('click', () => {
    overlayTutorial.classList.add('show');
  });
  $('#btn-close-tutorial').addEventListener('click', () => {
    overlayTutorial.classList.remove('show');
  });

  btnMusicToggle.addEventListener('click', (e) => {
    e.stopPropagation(); 
    musicOptions.classList.toggle('show');
  });

  function setMusic(trackNum) {
    bgm1.pause();
    bgm2.pause();
    btnMusic1.classList.remove('active-music');
    btnMusic2.classList.remove('active-music');
    btnMusicOff.classList.remove('active-music');

    if (trackNum === 1) {
      bgm1.currentTime = 0;
      bgm1.play().catch(e => console.log("Audio play blocked"));
      btnMusic1.classList.add('active-music');
    } else if (trackNum === 2) {
      bgm2.currentTime = 0;
      bgm2.play().catch(e => console.log("Audio play blocked"));
      btnMusic2.classList.add('active-music');
    } else {
      btnMusicOff.classList.add('active-music');
    }
    
    musicOptions.classList.remove('show');
  }

  btnMusic1.addEventListener('click', () => setMusic(1));
  btnMusic2.addEventListener('click', () => setMusic(2));
  btnMusicOff.addEventListener('click', () => setMusic(0));

  document.addEventListener('pointerdown', function(e) {
    if (!screens.title.classList.contains('active')) return;

    const wave = document.createElement('span');
    wave.classList.add('global-ripple');
    
    wave.style.left = `${e.clientX}px`;
    wave.style.top = `${e.clientY}px`;
    
    document.body.appendChild(wave);
    
    setTimeout(() => wave.remove(), 800);
  });

  // Updated touchmove listener to allow scrolling inside the leaderboard and level grid
  document.addEventListener('touchmove', (e) => {
    if (e.target.closest('.leaderboard-list') || e.target.closest('.level-grid')) {
      return;
    }
    e.preventDefault();
  }, { passive: false });

  resizeCanvas();
})();
