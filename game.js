/* =========================================================
   Main Game Controller — Flow, VHS Transitions, Scoring & Endings
   ========================================================= */

(function () {
  const SECRET_POOL = [23, 37, 41, 52, 64, 73, 81, 88];

  const crtShell = document.getElementById('crt-shell');
  const viewport = document.getElementById('stage-viewport');
  const hudMode = document.getElementById('hud-mode');
  const hudStage = document.getElementById('hud-stage');
  const hudScore = document.getElementById('hud-score');
  const hudTime = document.getElementById('hud-time');
  const btnMute = document.getElementById('btn-mute');
  const btnChapters = document.getElementById('btn-chapters');

  const transitionEl = document.getElementById('vhs-transition');
  const staticCanvas = document.getElementById('static-canvas');
  const noSignalLabel = document.getElementById('no-signal-label');

  const resultOverlay = document.getElementById('result-overlay');
  const resultTitlebar = document.getElementById('result-titlebar');
  const resultWindowTitle = document.getElementById('result-window-title');
  const resultBadge = document.getElementById('result-badge');
  const resultHeadline = document.getElementById('result-headline');
  const resultZh = document.getElementById('result-zh');
  const resultDesc = document.getElementById('result-desc');
  const resultDescZh = document.getElementById('result-desc-zh');
  const btnNextStage = document.getElementById('btn-next-stage');

  const chapterModal = document.getElementById('chapter-modal');
  const chapterGrid = document.getElementById('chapter-grid');
  const btnCloseChapters = document.getElementById('btn-close-chapters');
  const btnRestartFull = document.getElementById('btn-restart-full');
  const btnViewEnding = document.getElementById('btn-view-ending');

  let activeUnmount = null;
  let elapsedSec = 0;

  const state = {
    currentStageIndex: -1, // -1 = title, 0..7 = stages 1..8, 8 = ending
    scores: Array(8).fill(null), // null | 0 | 1 | 2
    achievements: new Set(),
    secretNumber: SECRET_POOL[Math.floor(Math.random() * SECRET_POOL.length)],
  };

  /* ---------------- VHS Timecode Clock ---------------- */
  function formatTimecode(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `SP ${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  setInterval(() => {
    elapsedSec++;
    hudTime.textContent = formatTimecode(elapsedSec);
  }, 1000);

  /* ---------------- Helpers ---------------- */
  function totalScore() {
    return state.scores.reduce((sum, v) => sum + (typeof v === 'number' ? v : 0), 0);
  }

  function updateHud() {
    const score = totalScore();
    hudScore.textContent = `SCORE ${String(score).padStart(2, '0')}/16`;
    if (state.currentStageIndex < 0) {
      hudMode.textContent = 'STOP ■';
      hudStage.textContent = 'TAPE 00/08';
    } else if (state.currentStageIndex >= 8) {
      hudMode.textContent = 'EJECT ▲';
      hudStage.textContent = 'END OF TAPE';
    } else {
      hudMode.textContent = 'PLAY >';
      hudStage.textContent = `TAPE 0${state.currentStageIndex + 1}/08`;
    }
  }

  function setTheme(themeClass) {
    crtShell.classList.remove('theme-light', 'theme-dark', 'theme-graph', 'theme-warm');
    crtShell.classList.add(themeClass || 'theme-light');
  }

  function triggerGlitch() {
    crtShell.classList.remove('glitch-shake');
    void crtShell.offsetWidth;
    crtShell.classList.add('glitch-shake');
    window.soundEngine.staticBurst(0.28);
  }

  function unmountActive() {
    if (typeof activeUnmount === 'function') {
      try { activeUnmount(); } catch (_) {}
      activeUnmount = null;
    }
  }

  /* ---------------- VHS Static Transition ---------------- */
  function playVhsTransition(labelText, onMidpoint) {
    noSignalLabel.textContent = labelText || 'NO SIGNAL';
    transitionEl.classList.remove('hidden');
    window.soundEngine.staticBurst(0.32);

    const ctx2d = staticCanvas.getContext('2d');
    staticCanvas.width = 240;
    staticCanvas.height = 160;
    let frames = 0;

    function drawNoise() {
      const img = ctx2d.createImageData(staticCanvas.width, staticCanvas.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx2d.putImageData(img, 0, 0);
      frames++;
      if (frames < 14) {
        requestAnimationFrame(drawNoise);
      }
    }
    drawNoise();

    setTimeout(() => {
      if (typeof onMidpoint === 'function') onMidpoint();
    }, 240);

    setTimeout(() => {
      transitionEl.classList.add('hidden');
    }, 520);
  }

  /* ---------------- Title Screen ---------------- */
  function showTitleScreen() {
    unmountActive();
    resultOverlay.classList.add('hidden');
    state.currentStageIndex = -1;
    setTheme('theme-light');
    updateHud();

    viewport.innerHTML = `
      <div class="title-screen">
        <div class="title-heart">♥</div>
        <div class="title-pop-count" id="title-typewriter">there are _</div>
        <div class="title-poster">
          <div class="tp-anybody">ANYBODY</div>
          <div class="tp-can-wrap"><span class="tp-can">CAN</span></div>
          <div class="tp-find">find</div>
          <div class="tp-love">LOVE</div>
          <div class="tp-except">(except you)</div>
        </div>
        <p class="title-desc">
          An 8-tape interactive CRT puzzle experience. Fail = 0 pts, Pass = 1 pt, Perfect = 2 pts.
          Your final score out of 16 decides how this tape ends.
          <span class="zh-sub">8 关交互式复古录像带解谜游戏：失败记 0 分，通过记 1 分，完美通过记 2 分，最终总分决定你的结局走向。</span>
        </p>
        <button class="retro-btn title-start-btn" id="btn-start-game">
          INSERT TAPE // PLAY &gt; <span class="zh-inline">开始播放</span>
        </button>
      </div>
    `;

    // Typewriter effect for "there are 8,142,907,331 people."
    const fullLine = 'there are 8,142,907,331 people.';
    const twEl = viewport.querySelector('#title-typewriter');
    let charIdx = 0;
    const twTimer = setInterval(() => {
      charIdx++;
      twEl.textContent = fullLine.slice(0, charIdx) + (charIdx < fullLine.length ? '_' : '');
      if (charIdx >= fullLine.length) clearInterval(twTimer);
    }, 55);

    viewport.querySelector('#btn-start-game').addEventListener('click', () => {
      window.soundEngine.ensureContext();
      window.soundEngine.startAmbient();
      window.soundEngine.click();
      resetGameRun();
      loadStage(0);
    });

    activeUnmount = () => clearInterval(twTimer);
  }

  function resetGameRun() {
    state.scores = Array(8).fill(null);
    state.achievements = new Set();
    state.secretNumber = SECRET_POOL[Math.floor(Math.random() * SECRET_POOL.length)];
    elapsedSec = 0;
    updateHud();
  }

  /* ---------------- Load a Stage (0..7) ---------------- */
  function loadStage(index) {
    const stageDef = window.GAME_STAGES[index];
    if (!stageDef) {
      showEndingScreen();
      return;
    }

    resultOverlay.classList.add('hidden');
    playVhsTransition(`TAPE 0${index + 1} // ${stageDef.title}`, () => {
      unmountActive();
      state.currentStageIndex = index;
      setTheme(stageDef.theme);
      updateHud();

      const ctx = {
        state,
        triggerGlitch,
        completeStage: (score, meta) => handleStageComplete(index, score, meta),
      };

      activeUnmount = stageDef.mount(viewport, ctx) || null;
    });
  }

  function handleStageComplete(index, score, meta) {
    state.scores[index] = score;
    if (meta && meta.achievement) {
      state.achievements.add(meta.achievement);
    }
    updateHud();

    if (score === 2) window.soundEngine.perfectChime();
    else if (score === 1) window.soundEngine.winChime();
    else window.soundEngine.errorChime();

    // Configure Win95 intermission dialog
    resultTitlebar.classList.remove('red-bar', 'green-bar');
    if (score === 0) {
      resultTitlebar.classList.add('red-bar');
      resultWindowTitle.textContent = `TAPE_0${index + 1}.ERR — FAILED`;
      resultBadge.className = 'result-badge score-0';
      resultBadge.textContent = 'FAILED // 0 PTS (失败 · 0分)';
    } else if (score === 1) {
      resultWindowTitle.textContent = `TAPE_0${index + 1}.LOG — CLEARED`;
      resultBadge.className = 'result-badge score-1';
      resultBadge.textContent = 'PASSED // +1 PT (通过 · 1分)';
    } else {
      resultTitlebar.classList.add('green-bar');
      resultWindowTitle.textContent = `TAPE_0${index + 1}.LOG — PERFECT`;
      resultBadge.className = 'result-badge score-2';
      resultBadge.textContent = 'PERFECT // +2 PTS (完美通过 · 2分)';
    }

    resultHeadline.textContent = meta.headline || 'SEGMENT COMPLETE';
    resultZh.textContent = meta.zh || '';
    resultDesc.textContent = meta.desc || '';
    resultDescZh.textContent = meta.descZh || '';

    if (index < 7) {
      btnNextStage.innerHTML = `NEXT TAPE 0${index + 2} &gt; <span class="zh-inline">进入下一关</span>`;
    } else {
      btnNextStage.innerHTML = `VIEW FINAL ENDING &gt; <span class="zh-inline">查看最终结局</span>`;
    }

    resultOverlay.classList.remove('hidden');
  }

  btnNextStage.addEventListener('click', () => {
    window.soundEngine.click();
    resultOverlay.classList.add('hidden');
    if (state.currentStageIndex < 7) {
      loadStage(state.currentStageIndex + 1);
    } else {
      showEndingScreen();
    }
  });

  /* ---------------- Endings & Achievements ---------------- */
  function evaluateEnding(score) {
    if (score <= 4) {
      return {
        theme: 'theme-dark',
        tier: 'ENDING I OF IV // SCORE 0–4',
        title: 'FATAL ERROR: (except you)',
        zh: '结局一：致命错误 · 唯独你',
        symbol: '✕',
        color: '#e51a2e',
        narrativeEn:
          'Static swallowed the tape. Error windows piled over the screen until only a quiet silhouette remained in the dark. Even so, a VHS tape is never truly finished — rewind, and try listening closer.',
        narrativeZh:
          '雪花噪点吞没了整盘录像带，弹窗层层叠叠，黑暗中只剩下抱膝独坐的剪影。但录像带永远可以倒带——试着再听一次吧。',
        endAchievement: 'Static Wanderer / 噪点行者',
      };
    }
    if (score <= 9) {
      return {
        theme: 'theme-light',
        tier: 'ENDING II OF IV // SCORE 5–9',
        title: 'WEAK SIGNAL: LEFT ON READ',
        zh: '结局二：微弱信号 · 已读的余温',
        symbol: '♡',
        color: '#2a9fd6',
        narrativeEn:
          'You made it through the glitches and caught real moments of connection, though parts of the signal still broke into static. You are guarded, yet a faint pulse is undeniably beating back.',
        narrativeZh:
          '你在错乱的弹窗与杂音中抓住了些许温暖的片段。尽管仍怀有防备，但屏幕另一端已传来微弱却真实的心跳回音。',
        endAchievement: 'Faint Pulse / 微弱回音',
      };
    }
    if (score <= 13) {
      return {
        theme: 'theme-warm',
        tier: 'ENDING III OF IV // SCORE 10–13',
        title: 'SIGNAL FOUND: (including you.)',
        zh: '结局三：寻获频率 · 也包括你',
        symbol: '♥',
        color: '#d91e36',
        narrativeEn:
          'You pushed past the shadow hands, stared back at the watching eye, and tuned past the blue noise. The tape rewrites its own subtitle: anybody can find love — including you.',
        narrativeZh:
          '你抵挡住了逼近的黑手，排查出注视的真相，并调离了冰冷的蓝色杂音。录像带改写了结尾字幕：任何人都能找到爱——包括你。',
        endAchievement: 'Frequency Seeker / 寻频之人',
      };
    }
    return {
      theme: 'theme-warm',
      tier: 'TRUE ENDING IV OF IV // SCORE 14–16',
      title: 'LOVE.EXE IS RESPONDING — ESPECIALLY YOU',
      zh: '真结局：满分共振 · 你也值得被爱',
      symbol: '♥♥♥',
      color: '#e51a2e',
      narrativeEn:
        'Every single heartbeat aligned. Every shadow outrun. Even among 8,142,907,331 people, your frequency shines unmistakable red. The broadcast was always meant for you: you also deserve to be loved.',
      narrativeZh:
        '每一次心跳精准同频，每一道暗影都被远远甩在身后。在 8,142,907,331 人之中，你的红色频率无比耀眼。这卷录像带从头至尾都在诉说同一句话：你也值得被爱。',
      endAchievement: '8,142,907,331 Resonant / 万亿分之一的共振',
    };
  }

  function showEndingScreen() {
    playVhsTransition('END OF TAPE // COMPUTING', () => {
      unmountActive();
      resultOverlay.classList.add('hidden');
      state.currentStageIndex = 8;

      const score = totalScore();
      const ending = evaluateEnding(score);
      setTheme(ending.theme);
      updateHud();

      if (score >= 10) window.soundEngine.perfectChime();
      else if (score >= 5) window.soundEngine.winChime();
      else window.soundEngine.errorChime();

      // Build final achievements list
      const allBadges = new Set(state.achievements);
      allBadges.add(ending.endAchievement);
      if (state.scores.every(s => s !== null)) {
        allBadges.add('Tape Witness / 完整见证者');
      }
      if (score === 16) {
        allBadges.add('Flawless Tape 16/16 / 满分传奇');
      }

      const stageRowsHtml = window.GAME_STAGES.map((st, idx) => {
        const sc = state.scores[idx];
        const label =
          sc === 2 ? 'PERFECT (+2)' :
          sc === 1 ? 'PASSED (+1)' :
          sc === 0 ? 'FAILED (0)' : 'SKIPPED (0)';
        const cls = sc === 2 ? 'score-tag-2' : sc === 1 ? 'score-tag-1' : 'score-tag-0';
        return `
          <div class="score-row">
            <span>0${st.id}. ${st.title} <span class="zh-inline">${st.zh}</span></span>
            <span class="${cls}">${label}</span>
          </div>
        `;
      }).join('');

      const badgesHtml = Array.from(allBadges)
        .map(b => `<span class="ach-badge">★ ${b}</span>`)
        .join('');

      viewport.innerHTML = `
        <div class="ending-screen">
          <div class="ending-banner">
            <div class="ending-tier">${ending.tier}</div>
            <div style="font-size:28px;color:${ending.color};margin-top:4px;">${ending.symbol}</div>
            <h1 class="ending-title" style="color:${ending.color};">${ending.title}</h1>
            <span class="zh-sub" style="font-size:14px;opacity:0.9;">${ending.zh}</span>
            <div class="ending-score-pill">FINAL SCORE: ${score} / 16</div>
            <p class="ending-narrative">
              ${ending.narrativeEn}
              <span class="zh-sub">${ending.narrativeZh}</span>
            </p>
          </div>

          <div class="ending-grid">
            <div class="ending-panel">
              <h3>TAPE REPORT CARD / 8关评分明细</h3>
              ${stageRowsHtml}
            </div>
            <div class="ending-panel">
              <h3>ACHIEVEMENTS / 已解锁成就 (${allBadges.size})</h3>
              <div class="badge-list">${badgesHtml}</div>
              <div style="margin-top:12px;font-size:11px;opacity:0.75;line-height:1.5;">
                <strong>Ending Tiers / 结局分数段划分：</strong><br/>
                • 0–4 pts: Ending I — Fatal Error (except you)<br/>
                • 5–9 pts: Ending II — Weak Signal<br/>
                • 10–13 pts: Ending III — Signal Found<br/>
                • 14–16 pts: True Ending IV — Love.exe Responding
              </div>
            </div>
          </div>

          <div class="ending-actions">
            <button class="retro-btn danger-btn" id="btn-end-replay">
              ◄◄ REWIND &amp; PLAY AGAIN <span class="zh-inline">倒带重玩</span>
            </button>
            <button class="retro-btn" id="btn-end-chapters">
              CHAPTER SELECT <span class="zh-inline">自由选关</span>
            </button>
          </div>
        </div>
      `;

      viewport.querySelector('#btn-end-replay').addEventListener('click', () => {
        window.soundEngine.click();
        resetGameRun();
        loadStage(0);
      });

      viewport.querySelector('#btn-end-chapters').addEventListener('click', () => {
        window.soundEngine.click();
        openChapterModal();
      });
    });
  }

  /* ---------------- Chapter Select Modal ---------------- */
  function openChapterModal() {
    chapterGrid.innerHTML = window.GAME_STAGES.map((st, idx) => {
      const sc = state.scores[idx];
      const scText = sc === null ? '—/2' : `${sc}/2`;
      return `
        <button class="chapter-card" data-idx="${idx}">
          <span>
            <span class="chapter-card-title">0${st.id}. ${st.title}</span>
            <span class="chapter-card-zh">${st.zh}</span>
          </span>
          <span class="chapter-card-score">${scText}</span>
        </button>
      `;
    }).join('');

    chapterGrid.querySelectorAll('.chapter-card').forEach((card) => {
      card.addEventListener('click', () => {
        window.soundEngine.ensureContext();
        window.soundEngine.startAmbient();
        window.soundEngine.click();
        chapterModal.classList.add('hidden');
        loadStage(Number(card.dataset.idx));
      });
    });

    chapterModal.classList.remove('hidden');
  }

  btnChapters.addEventListener('click', () => {
    window.soundEngine.click();
    openChapterModal();
  });

  btnCloseChapters.addEventListener('click', () => {
    window.soundEngine.click();
    chapterModal.classList.add('hidden');
  });

  btnRestartFull.addEventListener('click', () => {
    window.soundEngine.ensureContext();
    window.soundEngine.startAmbient();
    window.soundEngine.click();
    chapterModal.classList.add('hidden');
    resetGameRun();
    loadStage(0);
  });

  btnViewEnding.addEventListener('click', () => {
    window.soundEngine.click();
    chapterModal.classList.add('hidden');
    showEndingScreen();
  });

  btnMute.addEventListener('click', () => {
    const muted = window.soundEngine.toggleMute();
    btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  });

  // Boot into Title Screen!
  showTitleScreen();
})();
