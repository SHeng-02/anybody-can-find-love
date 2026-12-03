/* =========================================================
   ALL 8 INTERACTIVE STAGES — ANYBODY CAN FIND LOVE
   ========================================================= */

(function () {
  const HEART_SVG = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5
               2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09
               C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5
               c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>`;

  const PIGEON_SVG = `
    <svg class="pigeon-svg" viewBox="0 0 64 48" aria-hidden="true">
      <path d="M14 34 C14 22, 24 18, 34 19 C38 14, 41 8, 46 8 C50 8, 52 11, 52 14 L57 16 L51 18 C50 24, 46 31, 38 35 L40 43 L36 43 L34 36 L26 36 L24 43 L20 43 L22 36 C16 36, 10 38, 6 35 L14 34 Z"/>
      <circle cx="47.5" cy="12" r="1.4" fill="#efeae0"/>
    </svg>`;

  const SHADOW_HAND_SVG = `
    <svg viewBox="0 0 220 160" aria-hidden="true">
      <path d="M0 95 L72 78 C95 72, 118 46, 152 24 C159 19, 165 25, 157 34 L124 68
               L188 42 C198 38, 204 45, 194 54 L138 82
               L212 72 C220 71, 222 80, 211 85 L142 98
               L198 106 C206 108, 205 117, 194 117 L134 114
               L166 135 C173 140, 167 148, 157 143 L102 122 L0 142 Z"/>
    </svg>`;

  /* =======================================================
     STAGE 1: HEARTBEAT FREQUENCY ALIGNMENT
     ======================================================= */
  const Stage1 = {
    id: 1,
    theme: 'theme-light',
    title: 'SIGNAL SYNC',
    zh: '频段重合',

    mount(container, ctx) {
      let cleanups = [];
      let rafId = null;
      let resolved = false;

      // Target pulse position on normalized width (0..680)
      const W = 680;
      const H = 260;
      const targetPeakX = 340;
      // Start user offset clearly displaced left or right
      const startSign = Math.random() < 0.5 ? -1 : 1;
      let userOffset = startSign * Math.round(135 + Math.random() * 95);
      let dragging = false;
      let dragStartX = 0;
      let dragStartOffset = 0;
      let pulseTime = 0;

      container.innerHTML = `
        <div class="stage-header">
          <h2 class="stage-title">TAPE 01 // ALIGN THE HEARTBEAT FREQUENCY</h2>
          <p class="stage-subtitle">
            There are 8,142,907,331 people. Drag the red waveform until its pulse overlaps the black signal, then lock it.
            <span class="zh-sub">拖动下方红色频段，使其关键脉冲与黑色参考频段重合后点击“锁定信号”；未对准直接点击则本关失败。</span>
          </p>
        </div>
        <div class="s1-wrap">
          <div class="s1-canvas-frame" id="s1-frame">
            <div class="s1-legend">
              <span class="s1-tag-ref">■ REF SIGNAL (FIXED / 参考频段)</span>
              <span class="s1-tag-usr">■ YOUR SIGNAL (DRAG TO ALIGN / 拖动对齐)</span>
            </div>
            <canvas id="s1-canvas" width="${W}" height="${H}"></canvas>
          </div>
          <div class="s1-controls">
            <div class="s1-slider-group">
              <button class="retro-btn s1-nudge" id="s1-left" title="Nudge Left">&lt;</button>
              <input type="range" class="s1-slider" id="s1-slider" min="-260" max="260" step="1" value="${userOffset}" />
              <button class="retro-btn s1-nudge" id="s1-right" title="Nudge Right">&gt;</button>
            </div>
            <button class="retro-btn danger-btn" id="s1-lock">
              LOCK SIGNAL <span class="zh-inline">锁定信号</span>
            </button>
          </div>
          <div class="s1-hint-bar">
            Tip: Drag directly on the waveform, use the slider, or press ← / → keys for fine tuning.
            <span class="zh-sub">提示：可直接在波形图上左右拖拽，或使用滑块与键盘左右方向键微调。</span>
          </div>
        </div>
      `;

      const canvas = container.querySelector('#s1-canvas');
      const frame = container.querySelector('#s1-frame');
      const slider = container.querySelector('#s1-slider');
      const btnLeft = container.querySelector('#s1-left');
      const btnRight = container.querySelector('#s1-right');
      const btnLock = container.querySelector('#s1-lock');
      const c = canvas.getContext('2d');

      // Distinctive asymmetric EKG signature so matching is unmistakable
      function samplePulse(dx) {
        // P wave + Q dip + tall R spike + deep S dip + secondary T bump
        let y = 0;
        y += -14 * Math.exp(-Math.pow((dx + 58) / 13, 2));
        y += 20 * Math.exp(-Math.pow((dx + 22) / 7, 2));
        y += -86 * Math.exp(-Math.pow((dx + 4) / 7.5, 2));
        y += 42 * Math.exp(-Math.pow((dx - 16) / 8, 2));
        y += -36 * Math.exp(-Math.pow((dx - 52) / 14, 2));
        y += 14 * Math.exp(-Math.pow((dx - 86) / 10, 2));
        return y;
      }

      // Reference track: signature pulse + subtle non-matching background ripples
      function sampleRef(x) {
        const base =
          Math.sin(x * 0.032) * 5 +
          Math.cos(x * 0.085 + 1.1) * 3;
        return base + samplePulse(x - targetPeakX);
      }

      // Movable user track: SAME signature pulse shifted by userOffset + different outer carrier ripple
      function sampleUser(x) {
        const shiftedX = x - userOffset;
        const base =
          Math.sin(shiftedX * 0.045 + 2.2) * 5 +
          Math.sin(shiftedX * 0.11) * 2.5;
        return base + samplePulse(shiftedX - targetPeakX);
      }

      function clampOffset(val) {
        return Math.max(-260, Math.min(260, Math.round(val)));
      }

      function setOffset(val) {
        userOffset = clampOffset(val);
        slider.value = userOffset;
      }

      function draw() {
        pulseTime += 0.04;
        c.clearRect(0, 0, W, H);

        // Oscilloscope grid
        c.strokeStyle = 'rgba(0,0,0,0.08)';
        c.lineWidth = 1;
        for (let gx = 0; gx <= W; gx += 34) {
          c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke();
        }
        for (let gy = 0; gy <= H; gy += 32) {
          c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke();
        }

        // Highlight target pulse window softly
        const absErr = Math.abs(userOffset);
        const aligned = absErr <= 14;
        const midY = H * 0.56;

        // Center baseline
        c.strokeStyle = 'rgba(0,0,0,0.2)';
        c.setLineDash([5, 5]);
        c.beginPath(); c.moveTo(0, midY); c.lineTo(W, midY); c.stroke();
        c.setLineDash([]);

        // Draw Reference waveform (black ink)
        c.strokeStyle = '#141416';
        c.lineWidth = 3;
        c.beginPath();
        for (let x = 0; x <= W; x += 2) {
          const y = midY + sampleRef(x);
          if (x === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();

        // Draw User waveform (crimson / glowing when close)
        c.strokeStyle = aligned ? 'rgba(229, 26, 46, 0.96)' : 'rgba(229, 26, 46, 0.78)';
        c.lineWidth = aligned ? 3.2 : 2.6;
        if (aligned) {
          c.shadowColor = 'rgba(229, 26, 46, 0.55)';
          c.shadowBlur = 10 + Math.sin(pulseTime * 3) * 4;
        } else {
          c.shadowBlur = 0;
        }
        c.beginPath();
        for (let x = 0; x <= W; x += 2) {
          const y = midY + sampleUser(x);
          if (x === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
        c.shadowBlur = 0;

        // Draw subtle heartbeat icon above ref peak
        const heartScale = 1 + (aligned ? Math.sin(pulseTime * 4) * 0.14 : 0);
        c.save();
        c.translate(targetPeakX, 42);
        c.scale(heartScale, heartScale);
        c.fillStyle = aligned ? '#e51a2e' : '#18181a';
        c.font = '24px serif';
        c.textAlign = 'center';
        c.fillText('♥', 0, 8);
        c.restore();

        rafId = requestAnimationFrame(draw);
      }

      const onPointerDown = (e) => {
        if (resolved) return;
        dragging = true;
        dragStartX = e.clientX;
        dragStartOffset = userOffset;
        frame.setPointerCapture(e.pointerId);
      };

      const onPointerMove = (e) => {
        if (!dragging || resolved) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = W / rect.width;
        const dx = (e.clientX - dragStartX) * scaleX;
        setOffset(dragStartOffset + dx);
      };

      const onPointerUp = () => {
        dragging = false;
      };

      const onSlider = () => {
        if (resolved) return;
        setOffset(Number(slider.value));
      };

      const onKeyDown = (e) => {
        if (resolved) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); setOffset(userOffset - 2); }
        if (e.key === 'ArrowRight') { e.preventDefault(); setOffset(userOffset + 2); }
      };

      const onLock = () => {
        if (resolved) return;
        resolved = true;
        const err = Math.abs(userOffset);
        if (err <= 5) {
          ctx.completeStage(2, {
            headline: 'PERFECT RESONANCE',
            zh: '完美重合 · 心跳同频',
            desc: `Phase deviation: ${err}px. Two pulses merged into a single heartbeat.`,
            descZh: `相位误差仅 ${err}px，两段心跳波形精准重合！`,
            achievement: 'Perfect Pitch / 完美共振',
          });
        } else if (err <= 16) {
          ctx.completeStage(1, {
            headline: 'PULSE SYNCED',
            zh: '频段已重合',
            desc: `Phase deviation: ${err}px. Close enough to hear a faint heartbeat.`,
            descZh: `相位误差 ${err}px，成功对齐关键脉冲！`,
          });
        } else {
          ctx.completeStage(0, {
            headline: 'SIGNAL MISMATCH',
            zh: '频段未重合 · 信号丢失',
            desc: `Phase deviation: ${err}px. The two frequencies missed each other in the static.`,
            descZh: `相位误差过大（${err}px），两段信号擦肩而过。`,
          });
        }
      };

      frame.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      slider.addEventListener('input', onSlider);
      btnLeft.addEventListener('click', () => { window.soundEngine.click(); setOffset(userOffset - 3); });
      btnRight.addEventListener('click', () => { window.soundEngine.click(); setOffset(userOffset + 3); });
      btnLock.addEventListener('click', onLock);
      window.addEventListener('keydown', onKeyDown);

      cleanups.push(
        () => cancelAnimationFrame(rafId),
        () => frame.removeEventListener('pointerdown', onPointerDown),
        () => window.removeEventListener('pointermove', onPointerMove),
        () => window.removeEventListener('pointerup', onPointerUp),
        () => window.removeEventListener('keydown', onKeyDown)
      );

      window.soundEngine.heartbeat();
      draw();
      return () => cleanups.forEach(fn => fn());
    },
  };

  /* =======================================================
     STAGE 2: MOVE THE HEART & ESCAPE THE SHADOW HANDS
     ======================================================= */
  const Stage2 = {
    id: 2,
    theme: 'theme-light',
    title: 'HIDDEN TRUTH',
    zh: '挪动爱心',

    mount(container, ctx) {
      let cleanups = [];
      let rafId = null;
      let resolved = false;
      let handsActive = false;
      let progress = 0; // 0 to 1
      let lastTime = 0;
      let lastPulseBucket = 0;

      let dragging = false;
      let startPointer = { x: 0, y: 0 };
      let heartPos = { x: 0, y: 0 };
      let heartStart = { x: 0, y: 0 };

      container.innerHTML = `
        <div class="stage-header">
          <h2 class="stage-title">TAPE 02 // UNCOVER WHAT LIES BENEATH</h2>
          <p class="stage-subtitle">
            Drag the black heart aside to read the hidden words — type them before the shadow hands seize LOVE.
            <span class="zh-sub">拖动黑色爱心查看隐藏信息，并在黑手抓住 LOVE 之前将隐藏英文准确输入下方框内提交！</span>
          </p>
        </div>
        <div class="s2-wrap">
          <div class="s2-arena" id="s2-arena">
            <div class="s2-hidden-msg" id="s2-hidden">except you</div>
            <div class="s2-poster">
              <div class="s2-anybody">ANYBODY</div>
              <div class="s2-can">CAN</div>
              <div class="s2-find">find</div>
              <div class="s2-love" id="s2-love">LOVE</div>
            </div>

            <div class="s2-draggable-heart" id="s2-heart" title="Drag me / 拖动爱心">
              ${HEART_SVG}
              <span class="s2-heart-cue">DRAG ME<br><span style="font-family:var(--font-zh);font-weight:400;">拖动</span></span>
            </div>

            <div class="s2-hands-layer">
              <div class="shadow-hand hand-left" id="s2-hl">${SHADOW_HAND_SVG}</div>
              <div class="shadow-hand hand-right" id="s2-hr">${SHADOW_HAND_SVG}</div>
              <div class="shadow-hand hand-top-left" id="s2-htl">${SHADOW_HAND_SVG}</div>
              <div class="shadow-hand hand-top-right" id="s2-htr">${SHADOW_HAND_SVG}</div>
            </div>
          </div>

          <div class="s2-danger-bar" title="Shadow Hands Proximity / 黑手逼近进度">
            <div class="s2-danger-fill" id="s2-danger-fill"></div>
          </div>

          <form class="s2-form" id="s2-form" autocomplete="off">
            <input
              type="text"
              class="retro-input"
              id="s2-input"
              placeholder="Type hidden text... / 输入隐藏文字"
              spellcheck="false"
            />
            <button type="submit" class="retro-btn danger-btn">
              SUBMIT <span class="zh-inline">提交</span>
            </button>
          </form>
        </div>
      `;

      const heart = container.querySelector('#s2-heart');
      const arena = container.querySelector('#s2-arena');
      const loveEl = container.querySelector('#s2-love');
      const dangerFill = container.querySelector('#s2-danger-fill');
      const hl = container.querySelector('#s2-hl');
      const hr = container.querySelector('#s2-hr');
      const htl = container.querySelector('#s2-htl');
      const htr = container.querySelector('#s2-htr');
      const form = container.querySelector('#s2-form');
      const input = container.querySelector('#s2-input');

      // Style the heart SVG solid black
      heart.querySelector('svg').style.fill = '#111113';

      function updateHandsVisual() {
        const reachX = progress * 276;
        const reachTop = progress * 195;
        hl.style.transform = `translateX(${reachX}px) rotate(${-progress * 10}deg)`;
        hr.style.transform = `scaleX(-1) translateX(${reachX}px) rotate(${-progress * 10}deg)`;
        htl.style.transform = `translate(${reachTop}px, ${reachTop * 0.65}px) rotate(28deg)`;
        htr.style.transform = `scaleX(-1) translate(${reachTop}px, ${reachTop * 0.65}px) rotate(28deg)`;
        dangerFill.style.width = `${Math.min(100, progress * 100)}%`;

        if (progress > 0.65) {
          const jitter = (Math.random() - 0.5) * 6 * progress;
          loveEl.style.transform = `translateX(${jitter}px)`;
        }
      }

      function tick(ts) {
        if (resolved) return;
        if (!lastTime) lastTime = ts;
        const dt = Math.min(0.1, (ts - lastTime) / 1000);
        lastTime = ts;

        if (handsActive) {
          // 11.5 seconds from heart move until hands seize LOVE
          progress += dt / 11.5;
          updateHandsVisual();

          const bucket = Math.floor(progress * 8);
          if (bucket > lastPulseBucket) {
            lastPulseBucket = bucket;
            window.soundEngine.shadowPulse(progress);
          }

          if (progress >= 1) {
            resolved = true;
            ctx.triggerGlitch();
            ctx.completeStage(0, {
              headline: 'LOVE CONSUMED',
              zh: '黑手抓住了 LOVE · 挑战失败',
              desc: 'The shadows closed in before you could type the truth.',
              descZh: '没能在黑手抓住 LOVE 之前输入隐藏信息。',
            });
            return;
          }
        }
        rafId = requestAnimationFrame(tick);
      }

      const onPointerDown = (e) => {
        if (resolved) return;
        dragging = true;
        startPointer = { x: e.clientX, y: e.clientY };
        heartStart = { ...heartPos };
        heart.setPointerCapture(e.pointerId);
        window.soundEngine.click();
      };

      const onPointerMove = (e) => {
        if (!dragging || resolved) return;
        const rect = arena.getBoundingClientRect();
        const maxX = rect.width * 0.42;
        const maxY = rect.height * 0.38;
        heartPos.x = Math.max(-maxX, Math.min(maxX, heartStart.x + (e.clientX - startPointer.x)));
        heartPos.y = Math.max(-maxY, Math.min(maxY, heartStart.y + (e.clientY - startPointer.y)));
        heart.style.transform = `translate(calc(-50% + ${heartPos.x}px), calc(-50% + ${heartPos.y}px))`;

        if (!handsActive && Math.hypot(heartPos.x, heartPos.y) > 16) {
          handsActive = true;
          window.soundEngine.shadowPulse(0.3);
        }
      };

      const onPointerUp = () => {
        if (dragging) {
          dragging = false;
          // Auto-focus input once they uncovered it for smooth typing
          if (handsActive && !resolved) {
            setTimeout(() => input.focus(), 40);
          }
        }
      };

      const onSubmit = (e) => {
        e.preventDefault();
        if (resolved) return;
        const cleaned = input.value.trim().toLowerCase().replace(/\s+/g, ' ');
        resolved = true;

        if (cleaned === 'except you') {
          if (progress < 0.55) {
            ctx.completeStage(2, {
              headline: 'FASTER THAN SHADOWS',
              zh: '完美逃脱 · 抢先一步',
              desc: 'You read the cruel truth and answered before the hands could even get close.',
              descZh: '在黑手逼近一半之前迅速识破并准确输入了 "except you"！',
              achievement: 'Faster Than Shadows / 胜过暗影',
            });
          } else {
            ctx.completeStage(1, {
              headline: 'TRUTH RECORDED',
              zh: '惊险通过',
              desc: 'Just in time. The shadows recoiled from LOVE.',
              descZh: '在黑手抓住 LOVE 的最后一刻输入正确！',
            });
          }
        } else {
          ctx.triggerGlitch();
          ctx.completeStage(0, {
            headline: 'WRONG INPUT',
            zh: '输入错误 · 挑战失败',
            desc: `You entered "${input.value || '(empty)'}" instead of "except you".`,
            descZh: `输入内容不匹配（正确应为 "except you"）。`,
          });
        }
      };

      heart.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      form.addEventListener('submit', onSubmit);

      cleanups.push(
        () => cancelAnimationFrame(rafId),
        () => heart.removeEventListener('pointerdown', onPointerDown),
        () => window.removeEventListener('pointermove', onPointerMove),
        () => window.removeEventListener('pointerup', onPointerUp)
      );

      rafId = requestAnimationFrame(tick);
      return () => cleanups.forEach(fn => fn());
    },
  };

  /* =======================================================
     STAGE 3: WHO FOUND LOVE THIS YEAR?
     ======================================================= */
  const Stage3 = {
    id: 3,
    theme: 'theme-light',
    title: 'WHO FOUND LOVE',
    zh: '谁能获得爱',

    mount(container, ctx) {
      let cleanups = [];
      let resolved = false;
      const checked = [false, false, false, false, false];

      container.innerHTML = `
        <div class="stage-header">
          <h2 class="stage-title">TAPE 03 // CHECKLIST OF AFFECTION</h2>
          <p class="stage-subtitle">
            Check who found love this year and confirm — or find another way to claim a heart for yourself.
            <span class="zh-sub">勾选今年获得爱的对象并点击确认（全选会失败）；或者试着观察画面中可移动的细节……</span>
          </p>
        </div>

        <div class="s3-wrap" id="s3-wrap">
          <div class="s3-title-block">
            <h2>WHO FOUND LOVE THIS YEAR: <span class="zh-inline">今年谁找到了爱：</span></h2>
          </div>

          <div class="s3-list">
            <div class="s3-row" data-idx="0">
              <div class="s3-checkbox"><span class="s3-check-mark">✓</span></div>
              <div class="s3-label">your best friend <span class="s3-static-heart">♥</span> <span class="zh-inline">你最好的朋友</span></div>
            </div>

            <div class="s3-row" data-idx="1">
              <div class="s3-checkbox"><span class="s3-check-mark">✓</span></div>
              <div class="s3-label">your ex <span class="s3-static-heart">♥</span> <span class="zh-inline">你的前任</span></div>
            </div>

            <div class="s3-row" data-idx="2">
              <div class="s3-checkbox"><span class="s3-check-mark">✓</span></div>
              <div class="s3-label">your ex's new ex <span class="s3-static-heart">♥</span> <span class="zh-inline">你前任的新前任</span></div>
            </div>

            <div class="s3-row" data-idx="3">
              <div class="s3-checkbox"><span class="s3-check-mark">✓</span></div>
              <div class="s3-label">
                two pigeons outside <span style="font-size:13px;opacity:0.7;">(yes. the pigeons.)</span>
                <span class="s3-pigeon-scene">
                  ${PIGEON_SVG}
                  <span class="s3-pigeon-heart" id="s3-pigeon-heart" title="A glowing heart... draggable?">♥</span>
                  ${PIGEON_SVG.replace('class="pigeon-svg"', 'class="pigeon-svg right-pigeon"')}
                </span>
                <span class="zh-sub" style="width:100%;">窗外的两只鸽子（没错，连鸽子都有对象）</span>
              </div>
            </div>

            <div class="s3-row you-row" data-idx="4" id="s3-you-row">
              <div class="s3-checkbox" id="s3-you-box"><span class="s3-check-mark">✓</span></div>
              <div class="s3-label">you <span class="zh-inline">你自己</span></div>
            </div>
          </div>

          <div class="s3-actions">
            <div class="s3-feedback" id="s3-feedback"></div>
            <button class="retro-btn" id="s3-confirm">
              CONFIRM <span class="zh-inline">确认</span>
            </button>
          </div>
        </div>
      `;

      const rows = container.querySelectorAll('.s3-row');
      const youRow = container.querySelector('#s3-you-row');
      const youBox = container.querySelector('#s3-you-box');
      const pigeonHeart = container.querySelector('#s3-pigeon-heart');
      const feedback = container.querySelector('#s3-feedback');
      const btnConfirm = container.querySelector('#s3-confirm');

      rows.forEach((row) => {
        row.addEventListener('click', (e) => {
          if (resolved) return;
          if (e.target.closest('#s3-pigeon-heart')) return;
          const idx = Number(row.dataset.idx);
          checked[idx] = !checked[idx];
          row.classList.toggle('checked', checked[idx]);
          window.soundEngine.click();
          feedback.textContent = '';
        });
      });

      // Draggable pigeon heart!
      let draggingHeart = false;
      let heartClone = null;

      const onHeartDown = (e) => {
        if (resolved) return;
        e.stopPropagation();
        draggingHeart = true;
        window.soundEngine.click();

        // Create floating drag token in fixed coords
        heartClone = document.createElement('div');
        heartClone.textContent = '♥';
        heartClone.style.cssText = `
          position: fixed;
          left: ${e.clientX}px;
          top: ${e.clientY}px;
          transform: translate(-50%, -50%) scale(1.6);
          font-size: 26px;
          color: #e51a2e;
          pointer-events: none;
          z-index: 9999;
          filter: drop-shadow(0 0 10px rgba(229,26,46,0.75));
        `;
        document.body.appendChild(heartClone);
        pigeonHeart.style.opacity = '0.2';
      };

      const isOverYou = (clientX, clientY) => {
        const rect = youRow.getBoundingClientRect();
        return (
          clientX >= rect.left - 14 &&
          clientX <= rect.right + 14 &&
          clientY >= rect.top - 14 &&
          clientY <= rect.bottom + 14
        );
      };

      const onHeartMove = (e) => {
        if (!draggingHeart || !heartClone) return;
        heartClone.style.left = `${e.clientX}px`;
        heartClone.style.top = `${e.clientY}px`;
        youRow.classList.toggle('drop-hover', isOverYou(e.clientX, e.clientY));
      };

      const onHeartUp = (e) => {
        if (!draggingHeart) return;
        draggingHeart = false;
        youRow.classList.remove('drop-hover');
        if (heartClone) {
          heartClone.remove();
          heartClone = null;
        }

        if (!resolved && isOverYou(e.clientX, e.clientY)) {
          resolved = true;
          pigeonHeart.style.visibility = 'hidden';
          youBox.innerHTML = '<span style="color:#e51a2e;font-size:22px;">♥</span>';
          youRow.style.border = '2px solid #e51a2e';
          youRow.style.background = 'rgba(229,26,46,0.14)';

          setTimeout(() => {
            ctx.completeStage(2, {
              headline: 'LOVE RECLAIMED',
              zh: '完美突破 · 偷走鸽子的爱',
              desc: 'If the world forgot to give you a heart, you took one straight from the pigeons. Bold move.',
              descZh: '既然系统不给你发爱心，那就亲手把鸽子的爱心挪进自己的框里！',
              achievement: 'Pigeon Thief / 鸽子爱心大盗',
            });
          }, 360);
        } else {
          pigeonHeart.style.opacity = '1';
        }
      };

      pigeonHeart.addEventListener('pointerdown', onHeartDown);
      window.addEventListener('pointermove', onHeartMove);
      window.addEventListener('pointerup', onHeartUp);

      btnConfirm.addEventListener('click', () => {
        if (resolved) return;
        const firstFour = checked[0] && checked[1] && checked[2] && checked[3];
        const allFive = firstFour && checked[4];

        if (allFive) {
          resolved = true;
          ctx.triggerGlitch();
          ctx.completeStage(0, {
            headline: 'ACCESS DENIED',
            zh: '全选失败 · 无法强行勾选自己',
            desc: 'System rejected "you". The checklist refuses to let you check your own box.',
            descZh: '全选触发系统排斥——普通勾选无法让自己获得爱。',
          });
        } else if (firstFour && !checked[4]) {
          resolved = true;
          ctx.completeStage(1, {
            headline: 'BITTER REALITY ACCEPTED',
            zh: '通过 · 接受现实',
            desc: 'You checked the first four and left yourself blank. Honest, even if it stings.',
            descZh: '勾选了前四个并确认过关。（小秘密：其实鸽子的爱心是可以拖动的……）',
          });
        } else {
          window.soundEngine.errorChime();
          feedback.textContent = 'Check all four who found love — or try moving something on screen. / 请勾选前四个获得爱的对象，或留意鸽子的爱心。';
        }
      });

      cleanups.push(
        () => pigeonHeart.removeEventListener('pointerdown', onHeartDown),
        () => window.removeEventListener('pointermove', onHeartMove),
        () => window.removeEventListener('pointerup', onHeartUp),
        () => { if (heartClone) heartClone.remove(); }
      );

      return () => cleanups.forEach(fn => fn());
    },
  };

  /* =======================================================
     STAGE 4: 9x9 HEART LIGHTS-OUT (WITHIN 10 MOVES)
     ======================================================= */
  const Stage4 = {
    id: 4,
    theme: 'theme-light',
    title: 'HEARTS MATCHED',
    zh: '9×9 爱心点灯',

    mount(container, ctx) {
      const SIZE = 9;
      const MAX_MOVES = 10;
      let resolved = false;
      let moves = 0;

      // Build guaranteed solvable 9x9 board by starting ALL-LIT and applying 6 distinct clicks
      const board = Array.from({ length: SIZE }, () => Array(SIZE).fill(true));

      function toggle(grid, r, c) {
        const dirs = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
        dirs.forEach(([dr, dc]) => {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
            grid[nr][nc] = !grid[nr][nc];
          }
        });
      }

      // Curated well-balanced 6-click layouts (always solvable in 6 moves <= 10!)
      // Includes clear crosses + one interesting overlapping pair so it's clever & fun
      const presetSets = [
        [[1, 1], [1, 7], [4, 4], [4, 5], [7, 2], [7, 7]],
        [[1, 4], [2, 4], [4, 1], [4, 7], [7, 2], [7, 6]],
        [[1, 2], [1, 6], [4, 2], [5, 2], [5, 7], [7, 5]],
        [[2, 2], [2, 6], [4, 4], [6, 2], [6, 6], [6, 7]],
      ];
      const solution = presetSets[Math.floor(Math.random() * presetSets.length)];
      solution.forEach(([r, c]) => toggle(board, r, c));

      function countLit() {
        let n = 0;
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            if (board[r][c]) n++;
          }
        }
        return n;
      }

      container.innerHTML = `
        <div class="stage-header">
          <h2 class="stage-title">TAPE 04 // LIGHT ALL 81 HEARTS (9×9)</h2>
          <p class="stage-subtitle">
            Clicking a heart flips itself and its 4 neighbors (up/down/left/right). Light all 81 hearts within 10 moves!
            <span class="zh-sub">经典点灯规则：点击任意爱心会翻转它自身及上下左右相邻的爱心。请在 10 步以内点亮全部 81 颗爱心！</span>
          </p>
        </div>

        <div class="s4-wrap">
          <div class="s4-stats">
            <div>
              <span style="font-size:11px;display:block;opacity:0.7;">HEARTS MATCHED / 已匹配爱心</span>
              <span class="s4-counter-big" id="s4-big-count">1,139,884,225</span>
            </div>
            <div id="s4-lit-text">LIT: 00 / 81</div>
            <div class="s4-moves-badge" id="s4-moves">MOVES: 0 / ${MAX_MOVES}</div>
          </div>

          <div class="s4-grid" id="s4-grid"></div>

          <div class="s4-footer">
            <span>Optimal solution: 6 moves (≤6 moves = Perfect / 6步以内完美通关)</span>
          </div>
        </div>
      `;

      const gridEl = container.querySelector('#s4-grid');
      const bigCountEl = container.querySelector('#s4-big-count');
      const litTextEl = container.querySelector('#s4-lit-text');
      const movesEl = container.querySelector('#s4-moves');
      const cellButtons = [];

      for (let r = 0; r < SIZE; r++) {
        cellButtons[r] = [];
        for (let c = 0; c < SIZE; c++) {
          const btn = document.createElement('button');
          btn.className = 's4-cell';
          btn.innerHTML = HEART_SVG;
          btn.dataset.r = r;
          btn.dataset.c = c;
          btn.addEventListener('click', () => handleCellClick(r, c));
          gridEl.appendChild(btn);
          cellButtons[r][c] = btn;
        }
      }

      function renderBoard(clickedR = -1, clickedC = -1) {
        const lit = countLit();
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            const btn = cellButtons[r][c];
            btn.classList.toggle('lit', board[r][c]);
            btn.classList.toggle('unlit', !board[r][c]);
            if (r === clickedR && c === clickedC) {
              btn.classList.add('just-clicked');
              setTimeout(() => btn.classList.remove('just-clicked'), 180);
            }
          }
        }
        const matchedNum = 1139884253 - (81 - lit);
        bigCountEl.textContent = matchedNum.toLocaleString('en-US');
        litTextEl.textContent = `LIT: ${lit} / 81`;
        movesEl.textContent = `MOVES: ${moves} / ${MAX_MOVES}`;
        movesEl.classList.toggle('warn', moves >= 8);
        return lit;
      }

      function handleCellClick(r, c) {
        if (resolved) return;
        moves++;
        toggle(board, r, c);
        const lit = renderBoard(r, c);
        window.soundEngine.heartToggle(lit / 81);

        if (lit === 81) {
          resolved = true;
          setTimeout(() => {
            if (moves <= 6) {
              ctx.completeStage(2, {
                headline: 'ALL 81 HEARTS IGNITED',
                zh: '完美点灯 · 最优解通关',
                desc: `Cleared in just ${moves} moves! Every single heart is glowing red.`,
                descZh: `仅用 ${moves} 步就点亮了全部 81 颗爱心，堪称完美！`,
                achievement: 'Master of Hearts / 点灯大师',
              });
            } else {
              ctx.completeStage(1, {
                headline: 'HEARTS MATCHED',
                zh: '全部点亮 · 挑战通过',
                desc: `All 81 hearts lit in ${moves} moves (within the 10-move limit).`,
                descZh: `在 ${moves} 步内成功点亮了全部 81 颗爱心！`,
              });
            }
          }, 260);
        } else if (moves >= MAX_MOVES) {
          resolved = true;
          ctx.triggerGlitch();
          setTimeout(() => {
            ctx.completeStage(0, {
              headline: 'OUT OF MOVES',
              zh: '步数耗尽 · 未能全部点亮',
              desc: `${81 - lit} heart(s) remained unlit after 10 moves.`,
              descZh: `10 步已用完，仍有 ${81 - lit} 颗爱心处于熄灭状态。`,
            });
          }, 260);
        }
      }

      renderBoard();
      return () => {};
    },
  };

  /* =======================================================
     STAGE 5: HOLD & DRAG DOWN TO TURN FROWN INTO SMILE (15s)
     ======================================================= */
  const Stage5 = {
    id: 5,
    theme: 'theme-light',
    title: 'FORCE A SMILE',
    zh: '拉出笑脸',

    mount(container, ctx) {
      let cleanups = [];
      let rafId = null;
      let resolved = false;

      let timeLeft = 15.0;
      let smileProgress = 0; // 0 (deep frown) -> 1 (full smile)
      let isHolding = false;
      let startY = 0;
      let currentPullPx = 0;
      let releasedCount = 0;
      let everHeld = false;
      let lastTs = 0;

      const whispers = [
        'why does it feel so heavy...',
        'just keep pulling down...',
        'almost there... don\'t let go...',
        'pretend until it becomes real.',
        'you look brighter already.',
      ];

      container.innerHTML = `
        <div class="stage-header">
          <h2 class="stage-title">TAPE 05 // HOLD &amp; PULL DOWN TO SMILE</h2>
          <p class="stage-subtitle">
            Press and continuously drag downward to turn the frown into a smile before 15 seconds run out. Don't let go!
            <span class="zh-sub">在 15 秒倒计时内，持续按住画面并向下滑动，将哭脸拉成笑脸通关（中途松手会回弹）。</span>
          </p>
        </div>

        <div class="s5-wrap">
          <div class="s5-timer-bar">
            <span>TIME LEFT / 剩余时间</span>
            <span class="s5-clock" id="s5-clock">15.0s</span>
          </div>

          <div class="s5-stage-box" id="s5-box">
            <div class="s5-ripples" id="s5-ripples"></div>
            <svg class="s5-face-svg" viewBox="0 0 240 240">
              <!-- Outer face ring -->
              <circle cx="120" cy="120" r="96" fill="#efeae0" stroke="#141416" stroke-width="11"/>
              <!-- Eyes -->
              <circle id="s5-eye-l" cx="85" cy="94" r="11" fill="#141416"/>
              <circle id="s5-eye-r" cx="155" cy="94" r="11" fill="#141416"/>
              <!-- Tear drop fades out as smile rises -->
              <path id="s5-tear" d="M85 112 C80 120, 80 126, 85 126 C90 126, 90 120, 85 112 Z" fill="#2aa8c9" opacity="0.85"/>
              <!-- Interactive Morphing Mouth -->
              <path id="s5-mouth" d="M 70 154 Q 120 112 170 154" fill="none" stroke="#141416" stroke-width="11" stroke-linecap="round"/>
              <!-- Downward grab indicator arrow -->
              <g id="s5-arrow" opacity="0.75">
                <line x1="120" y1="158" x2="120" y2="196" stroke="#e51a2e" stroke-width="3" stroke-dasharray="4 3"/>
                <polyline points="111,187 120,198 129,187" fill="none" stroke="#e51a2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              </g>
            </svg>
            <div class="s5-whisper" id="s5-whisper">Hold anywhere on the face &amp; drag down ↓</div>
          </div>

          <div class="s5-meter-wrap">
            <div class="s5-meter-track">
              <div class="s5-meter-fill" id="s5-fill"></div>
            </div>
            <div class="s5-drag-hint">
              <span>☹ FROWN</span>
              <span id="s5-pct">SMILE: 0%</span>
              <span>SMILE ☺</span>
            </div>
          </div>
        </div>
      `;

      const box = container.querySelector('#s5-box');
      const clockEl = container.querySelector('#s5-clock');
      const mouthEl = container.querySelector('#s5-mouth');
      const tearEl = container.querySelector('#s5-tear');
      const arrowEl = container.querySelector('#s5-arrow');
      const ripplesEl = container.querySelector('#s5-ripples');
      const whisperEl = container.querySelector('#s5-whisper');
      const fillEl = container.querySelector('#s5-fill');
      const pctEl = container.querySelector('#s5-pct');

      function updateVisuals() {
        const p = Math.max(0, Math.min(1, smileProgress));
        // Morph endpoints & control point smoothly from frown to radiant smile
        const endY = 154 - p * 18;      // 154 -> 136
        const ctrlY = 108 + p * 84;     // 108 -> 192
        mouthEl.setAttribute('d', `M 70 ${endY.toFixed(1)} Q 120 ${ctrlY.toFixed(1)} 170 ${endY.toFixed(1)}`);
        mouthEl.setAttribute('stroke', p > 0.78 ? '#d11c2e' : '#141416');

        tearEl.setAttribute('opacity', Math.max(0, 0.9 - p * 1.8).toFixed(2));
        arrowEl.setAttribute('opacity', isHolding ? '0.2' : '0.85');

        const scale = 1 + p * 0.14;
        ripplesEl.style.transform = `scale(${scale.toFixed(3)})`;
        if (p > 0.65) {
          ripplesEl.style.background = `repeating-radial-gradient(circle, rgba(229,26,46,0.1) 0px, rgba(229,26,46,0.1) 28px, transparent 28px, transparent 56px)`;
        }

        fillEl.style.width = `${(p * 100).toFixed(1)}%`;
        pctEl.textContent = `SMILE: ${Math.round(p * 100)}%`;

        const wIdx = Math.min(whispers.length - 1, Math.floor(p * whispers.length));
        whisperEl.textContent = whispers[wIdx];

        clockEl.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
        clockEl.classList.toggle('urgent', timeLeft <= 4.5);
      }

      function tick(ts) {
        if (resolved) return;
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.08, (ts - lastTs) / 1000);
        lastTs = ts;

        timeLeft -= dt;

        if (isHolding && currentPullPx > 14) {
          // Pull intensity scales smoothly with downward distance so it works on any screen height!
          const pullStrength = Math.min(1.5, currentPullPx / 95);
          smileProgress += dt * (0.22 + pullStrength * 0.18);
        } else {
          // Elastic spring-back toward frown when not actively pulling downward
          smileProgress = Math.max(0, smileProgress - dt * 0.28);
        }

        updateVisuals();

        if (smileProgress >= 1) {
          resolved = true;
          if (timeLeft >= 6.0 && releasedCount === 0) {
            ctx.completeStage(2, {
              headline: 'UNBROKEN SMILE',
              zh: '完美通关 · 坚定微笑',
              desc: `You held on without letting go, finishing with ${timeLeft.toFixed(1)}s left.`,
              descZh: `全程未曾松手，还剩 ${timeLeft.toFixed(1)} 秒就拉出了完整的笑脸！`,
              achievement: 'Unbroken Smile / 坚韧的微笑',
            });
          } else {
            ctx.completeStage(1, {
              headline: 'SMILE RESTORED',
              zh: '成功拉出笑脸',
              desc: `Completed with ${timeLeft.toFixed(1)}s remaining.`,
              descZh: `在剩余 ${timeLeft.toFixed(1)} 秒时成功将哭脸拉成笑脸！`,
            });
          }
          return;
        }

        if (timeLeft <= 0) {
          resolved = true;
          ctx.triggerGlitch();
          ctx.completeStage(0, {
            headline: 'NO SIGNAL // FROWN REMAINS',
            zh: '时间耗尽 · 挑战失败',
            desc: 'Fifteen seconds elapsed before the smile could hold.',
            descZh: '未能在 15 秒内持续向下拉出完整的笑脸。',
          });
          return;
        }

        rafId = requestAnimationFrame(tick);
      }

      const onDown = (e) => {
        if (resolved) return;
        isHolding = true;
        everHeld = true;
        startY = e.clientY;
        currentPullPx = 0;
        box.setPointerCapture(e.pointerId);
        window.soundEngine.click();
      };

      const onMove = (e) => {
        if (!isHolding || resolved) return;
        currentPullPx = Math.max(0, e.clientY - startY);
      };

      const onUp = () => {
        if (isHolding && !resolved) {
          isHolding = false;
          currentPullPx = 0;
          if (everHeld && smileProgress > 0.08 && smileProgress < 1) {
            releasedCount++;
          }
        }
      };

      box.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      cleanups.push(
        () => cancelAnimationFrame(rafId),
        () => box.removeEventListener('pointerdown', onDown),
        () => window.removeEventListener('pointermove', onMove),
        () => window.removeEventListener('pointerup', onUp)
      );

      updateVisuals();
      rafId = requestAnimationFrame(tick);
      return () => cleanups.forEach(fn => fn());
    },
  };

  /* =======================================================
     STAGE 6: THE WATCHING EYE & DRAGGABLE WIN95 CHAT POPUPS
     ======================================================= */
  const Stage6 = {
    id: 6,
    theme: 'theme-graph',
    title: 'THE WATCHING EYE',
    zh: '注视的数字',

    mount(container, ctx) {
      let cleanups = [];
      let rafId = null;
      let resolved = false;
      const startTime = performance.now();

      const targetNum = ctx.state.secretNumber; // 2-digit number shared with Stage 8!
      const usedNums = new Set([targetNum]);
      function pickDecoy() {
        let n;
        do {
          n = 12 + Math.floor(Math.random() * 82);
        } while (usedNums.has(n));
        usedNums.add(n);
        return n;
      }

      const popupTemplates = [
        { title: 'Message', red: true, text: 'Seen 23:41 // Signal fragment' },
        { title: 'love.exe', red: false, text: 'love.exe has stopped responding.' },
        { title: 'Search results', red: false, text: '0 matches found near you.' },
        { title: 'Inbox', red: false, text: 'You have (0) new messages.' },
        { title: 'Connection', red: false, text: 'Connection refused by everyone.' },
        { title: 'Critical error', red: false, text: 'soulmate.dll is missing.' },
      ];

      // Choose which popup holds the TRUE number (and eye locks onto it!)
      const targetIdx = Math.floor(Math.random() * popupTemplates.length);

      // Arrange 6 popups around the arena with slight ambiguity so dragging reveals the truth!
      const initPositions = [
        { x: 24, y: 18 },
        { x: 280, y: 14 },
        { x: 545, y: 20 },
        { x: 20, y: 210 },
        { x: 290, y: 222 },
        { x: 550, y: 206 },
      ];

      const popupsData = popupTemplates.map((tpl, i) => ({
        ...tpl,
        isTarget: i === targetIdx,
        code: i === targetIdx ? targetNum : pickDecoy(),
        x: initPositions[i].x,
        y: initPositions[i].y,
      }));

      container.innerHTML = `
        <div class="stage-header">
          <h2 class="stage-title">TAPE 06 // FIND WHICH BOX THE EYE WATCHES</h2>
          <p class="stage-subtitle">
            The eye only follows ONE chat box. Drag the windows around to test its gaze, then enter that box's number.
            <span class="zh-sub">背景里的眼睛只会紧盯其中一个聊天框！请拖动各个窗口进行排查，找到被注视的窗口并填入它的数字。</span>
          </p>
        </div>

        <div class="s6-wrap">
          <div class="s6-arena" id="s6-arena">
            <div class="s6-eye-container" id="s6-eye-box">
              <svg class="s6-eye-svg" viewBox="0 0 300 180">
                <defs>
                  <clipPath id="eye-clip">
                    <path d="M 22 90 Q 150 6 278 90 Q 150 174 22 90 Z"/>
                  </clipPath>
                </defs>
                <!-- Sclera -->
                <path d="M 22 90 Q 150 6 278 90 Q 150 174 22 90 Z" fill="#ffffff" stroke="#111" stroke-width="6"/>
                <!-- Moving Iris + Pupil clipped inside eye -->
                <g clip-path="url(#eye-clip)">
                  <g id="s6-pupil-group" transform="translate(150, 90)">
                    <circle cx="0" cy="0" r="44" fill="#111114"/>
                    <circle cx="0" cy="0" r="24" fill="#000"/>
                    <circle cx="-13" cy="-13" r="10" fill="#fff"/>
                    <circle cx="14" cy="10" r="4" fill="#fff" opacity="0.6"/>
                  </g>
                </g>
                <!-- Upper & lower sketch lashes -->
                <path d="M 22 90 Q 150 6 278 90 Q 150 174 22 90 Z" fill="none" stroke="#111" stroke-width="6"/>
                <path d="M 48 64 Q 150 18 252 64" fill="none" stroke="#111" stroke-width="2" opacity="0.45"/>
              </svg>
            </div>
          </div>

          <form class="s6-form" id="s6-form" autocomplete="off">
            <input
              type="text"
              inputmode="numeric"
              maxlength="4"
              class="retro-input"
              id="s6-input"
              placeholder="Enter 2-digit number... / 输入数字"
            />
            <button type="submit" class="retro-btn danger-btn">
              VERIFY <span class="zh-inline">确认提交</span>
            </button>
          </form>
        </div>
      `;

      const arena = container.querySelector('#s6-arena');
      const eyeBox = container.querySelector('#s6-eye-box');
      const pupilGroup = container.querySelector('#s6-pupil-group');
      const form = container.querySelector('#s6-form');
      const input = container.querySelector('#s6-input');

      let zCounter = 20;
      let targetEl = null;
      let currentPupil = { x: 0, y: 0 };

      // Adjust initial layout dynamically to fit actual arena width
      const arenaRect = arena.getBoundingClientRect();
      const maxW = Math.max(520, arenaRect.width || 760);
      const maxH = Math.max(300, arenaRect.height || 360);

      const layoutCoords = [
        { x: 16, y: 14 },
        { x: Math.round(maxW * 0.5 - 96), y: 10 },
        { x: Math.round(maxW - 210), y: 16 },
        { x: 18, y: Math.round(maxH - 118) },
        { x: Math.round(maxW * 0.5 - 96), y: Math.round(maxH - 114) },
        { x: Math.round(maxW - 210), y: Math.round(maxH - 118) },
      ];

      popupsData.forEach((p, idx) => {
        const el = document.createElement('div');
        el.className = 'win95-window s6-popup';
        el.style.left = `${layoutCoords[idx].x}px`;
        el.style.top = `${layoutCoords[idx].y}px`;
        el.style.zIndex = String(10 + idx);

        el.innerHTML = `
          <div class="win95-titlebar ${p.red ? 'red-bar' : ''}">
            <span>${p.title}</span>
            <span class="win95-x">×</span>
          </div>
          <div class="s6-popup-body">
            <div>${p.text}</div>
            <div class="s6-popup-code">CH-${String(p.code).padStart(2, '0')}</div>
          </div>
        `;

        if (p.isTarget) targetEl = el;

        // Drag support anywhere on popup
        let dragging = false;
        let offset = { x: 0, y: 0 };

        const onDown = (e) => {
          if (resolved) return;
          dragging = true;
          zCounter++;
          el.style.zIndex = String(zCounter);
          const r = el.getBoundingClientRect();
          offset.x = e.clientX - r.left;
          offset.y = e.clientY - r.top;
          el.setPointerCapture(e.pointerId);
          window.soundEngine.click();
        };

        const onMove = (e) => {
          if (!dragging || resolved) return;
          const ar = arena.getBoundingClientRect();
          const nx = Math.max(4, Math.min(ar.width - el.offsetWidth - 4, e.clientX - ar.left - offset.x));
          const ny = Math.max(4, Math.min(ar.height - el.offsetHeight - 4, e.clientY - ar.top - offset.y));
          el.style.left = `${nx}px`;
          el.style.top = `${ny}px`;
        };

        const onUp = () => { dragging = false; };

        el.addEventListener('pointerdown', onDown);
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);

        arena.appendChild(el);
      });

      // Smooth eye tracking strictly locked to targetEl!
      function trackEye() {
        if (resolved) return;
        if (targetEl) {
          const er = eyeBox.getBoundingClientRect();
          const tr = targetEl.getBoundingClientRect();
          const eyeCx = er.left + er.width / 2;
          const eyeCy = er.top + er.height / 2;
          const tgtCx = tr.left + tr.width / 2;
          const tgtCy = tr.top + tr.height / 2;

          const dx = tgtCx - eyeCx;
          const dy = tgtCy - eyeCy;
          const dist = Math.hypot(dx, dy) || 1;
          // Map into eye ellipse bounds so gaze angle is crystal clear
          const maxRx = 52;
          const maxRy = 26;
          const factor = Math.min(1, dist / 140);
          const goalX = (dx / dist) * maxRx * factor;
          const goalY = (dy / dist) * maxRy * factor;

          currentPupil.x += (goalX - currentPupil.x) * 0.16;
          currentPupil.y += (goalY - currentPupil.y) * 0.16;

          pupilGroup.setAttribute(
            'transform',
            `translate(${(150 + currentPupil.x).toFixed(1)}, ${(90 + currentPupil.y).toFixed(1)})`
          );
        }
        rafId = requestAnimationFrame(trackEye);
      }

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (resolved) return;
        const val = parseInt(input.value.trim(), 10);
        const elapsed = (performance.now() - startTime) / 1000;
        resolved = true;

        if (val === targetNum) {
          if (elapsed <= 18) {
            ctx.completeStage(2, {
              headline: 'GAZE DECODED',
              zh: '完美排查 · 锁定数字',
              desc: `You tracked the eye's gaze in ${elapsed.toFixed(1)}s. Remember this number: ${targetNum}.`,
              descZh: `仅用 ${elapsed.toFixed(1)} 秒就排查出眼睛注视的窗口！请牢记这个数字：${targetNum}。`,
              achievement: 'Staring Contest / 对视专家',
            });
          } else {
            ctx.completeStage(1, {
              headline: 'NUMBER CONFIRMED',
              zh: '排查成功',
              desc: `Correct! The eye was watching CH-${targetNum}. Keep "${targetNum}" in mind for later.`,
              descZh: `正确！眼睛一直盯着数字 ${targetNum}（后面还会用到这个数字哦）。`,
            });
          }
        } else {
          ctx.triggerGlitch();
          ctx.completeStage(0, {
            headline: 'WRONG WINDOW',
            zh: '数字错误 · 排查失败',
            desc: `You entered "${input.value || '—'}", but the eye was locked on CH-${targetNum}.`,
            descZh: `排查错误！眼睛真正注视的是干扰之外的窗口（数字 ${targetNum}）。`,
          });
        }
      });

      cleanups.push(() => cancelAnimationFrame(rafId));
      rafId = requestAnimationFrame(trackEye);
      return () => cleanups.forEach(fn => fn());
    },
  };

  /* =======================================================
     STAGE 7: SEND A MESSAGE TO SOMEONE WHO LOVES YOU
     ======================================================= */
  const Stage7 = {
    id: 7,
    theme: 'theme-light',
    title: 'LEFT ON READ',
    zh: '给爱你的人发消息',

    mount(container, ctx) {
      let timers = [];
      let resolved = false;
      let selectedId = null;
      let messageSent = false;

      const contacts = {
        mom: {
          name: 'Mom',
          zh: '母亲',
          avatar: 'M',
          color: '#1b8a4b',
          isLove: true,
          replyEn: 'How have you been lately?',
          replyZh: '最近过得怎么样？',
          followups: [
            { en: "I'm trying my best. I miss you.", zh: '我在努力生活，有点想你了。', score: 2 },
            { en: "I'm fine, don't worry about me.", zh: '我挺好的，别担心。', score: 1 },
          ],
        },
        crush: {
          name: 'Crush',
          zh: '暗恋对象',
          avatar: 'C',
          color: '#c94c78',
          isLove: false,
          replyEn: 'Have we met before?',
          replyZh: '我们之前认识吗？',
        },
        ex: {
          name: 'Ex',
          zh: '前任',
          avatar: 'X',
          color: '#7a2222',
          isLove: false,
          replyEn: 'Stop texting me.',
          replyZh: '别再给我发消息了。',
        },
        me: {
          name: 'Me',
          zh: '我自己',
          avatar: 'ME',
          color: '#2359a8',
          isLove: true,
          replyEn: 'Do I really deserve to be loved?',
          replyZh: '我真的值得被爱吗？',
          followups: [
            { en: 'Yes. I deserve love too.', zh: '是的，我也值得被爱。', score: 2 },
            { en: "I'm not sure yet...", zh: '我还不确定……', score: 1 },
          ],
        },
      };

      const schedule = (fn, ms) => {
        const id = setTimeout(fn, ms);
        timers.push(id);
        return id;
      };

      container.innerHTML = `
        <div class="stage-header">
          <h2 class="stage-title">TAPE 07 // MESSAGE SOMEONE WHO LOVES YOU</h2>
          <p class="stage-subtitle">
            Choose one contact and send them a message. Watch closely who truly reads it.
            <span class="zh-sub">从四位联系人中选择一位你认为爱你的人并发送消息，留意已读状态与对方的回复。</span>
          </p>
        </div>

        <div class="s7-wrap">
          <div class="win95-window s7-messenger">
            <div class="s7-sidebar">
              <div class="s7-sidebar-label">Contacts / 联系人</div>
              ${Object.entries(contacts).map(([id, c]) => `
                <button class="s7-contact" data-id="${id}">
                  <span class="s7-avatar" style="border-color:${c.color};color:${c.color};">${c.avatar}</span>
                  <span>
                    <span class="s7-contact-name">${c.name}</span>
                    <span class="s7-contact-zh">${c.zh}</span>
                  </span>
                </button>
              `).join('')}
            </div>

            <div class="s7-chat-pane">
              <div class="s7-chat-header" id="s7-chat-header">
                <span>Select a contact... / 请选择一位联系人</span>
                <span style="font-size:11px;opacity:0.65;">MESSENGER 98</span>
              </div>

              <div class="s7-chat-messages" id="s7-messages">
                <div class="s7-empty-hint">
                  Pick Mom, Crush, Ex, or Me on the left to start chatting.
                  <span class="zh-sub">在左侧选择一位联系人，向你认为爱你的人发出消息。</span>
                </div>
              </div>

              <div class="s7-composer" id="s7-composer">
                <div class="s7-quick-pills">
                  <button type="button" class="s7-pill" data-msg="Hey, are you there?">Hey, are you there?</button>
                  <button type="button" class="s7-pill" data-msg="Do you love me?">Do you love me?</button>
                  <button type="button" class="s7-pill" data-msg="I needed someone to talk to.">I needed someone to talk to.</button>
                </div>
                <form class="s7-input-row" id="s7-form" autocomplete="off">
                  <input type="text" id="s7-input" placeholder="Select a contact first..." disabled />
                  <button type="submit" class="win95-btn primary-btn" id="s7-send" disabled>
                    SEND <span class="zh-inline">发送</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      `;

      const contactBtns = container.querySelectorAll('.s7-contact');
      const headerEl = container.querySelector('#s7-chat-header');
      const messagesEl = container.querySelector('#s7-messages');
      const composerEl = container.querySelector('#s7-composer');
      const inputEl = container.querySelector('#s7-input');
      const sendBtn = container.querySelector('#s7-send');
      const formEl = container.querySelector('#s7-form');
      const pills = container.querySelectorAll('.s7-pill');

      contactBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (messageSent || resolved) return;
          window.soundEngine.click();
          selectedId = btn.dataset.id;
          const c = contacts[selectedId];
          contactBtns.forEach(b => b.classList.toggle('active', b === btn));
          headerEl.innerHTML = `
            <span>To: ${c.name} <span class="zh-inline">(${c.zh})</span></span>
            <span style="font-size:11px;color:#1bb954;">● ONLINE</span>
          `;
          messagesEl.innerHTML = `
            <div class="s7-empty-hint">
              Write a message to <strong>${c.name}</strong> and hit Send.
              <span class="zh-sub">输入你想说的话，或点击下方快捷短语发送给 ${c.zh}。</span>
            </div>
          `;
          inputEl.disabled = false;
          sendBtn.disabled = false;
          inputEl.placeholder = `Message ${c.name}... / 给 ${c.zh} 发消息`;
          inputEl.focus();
        });
      });

      pills.forEach((pill) => {
        pill.addEventListener('click', () => {
          if (!selectedId || messageSent || resolved) return;
          window.soundEngine.click();
          inputEl.value = pill.dataset.msg;
          inputEl.focus();
        });
      });

      function appendBubble(side, textEn, textZh = '', receiptText = '') {
        const row = document.createElement('div');
        row.className = `s7-bubble-row ${side}`;
        row.innerHTML = `
          <div class="s7-bubble">
            <div>${textEn}</div>
            ${textZh ? `<span class="zh-sub" style="opacity:0.78;">${textZh}</span>` : ''}
          </div>
          ${receiptText ? `<div class="s7-receipt">${receiptText}</div>` : ''}
        `;
        messagesEl.appendChild(row);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return row;
      }

      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!selectedId || messageSent || resolved) return;
        const msg = inputEl.value.trim() || 'Hey, are you there?';
        messageSent = true;

        // Lock contact list & composer
        contactBtns.forEach(b => { b.disabled = true; });
        inputEl.disabled = true;
        sendBtn.disabled = true;
        messagesEl.innerHTML = '';

        const c = contacts[selectedId];
        window.soundEngine.messagePop();
        const myRow = appendBubble('me', msg, '', 'Sent...');
        const receiptEl = myRow.querySelector('.s7-receipt');

        // Step 1: Read receipt appears (GREEN only for Mom or Me!)
        schedule(() => {
          if (c.isLove) {
            receiptEl.textContent = '✓✓ Read (已读)';
            receiptEl.classList.add('green-read');
            window.soundEngine.tone(720, 0.08, 'sine', 0.05);
          } else {
            receiptEl.textContent = 'Seen 23:41';
            receiptEl.classList.add('cold-seen');
            window.soundEngine.tone(300, 0.08, 'sine', 0.04);
          }
        }, 700);

        // Step 2: Authentic typing indicator process (NOT instant pop-in!)
        let typingRow = null;
        schedule(() => {
          typingRow = document.createElement('div');
          typingRow.className = 's7-typing';
          typingRow.innerHTML = `
            <span>${c.name} is typing</span>
            <span class="typing-dots"><span></span><span></span><span></span></span>
          `;
          messagesEl.appendChild(typingRow);
          messagesEl.scrollTop = messagesEl.scrollHeight;

          // Subtle typing sounds during typing window
          [120, 420, 740, 1120, 1480, 1780].forEach(t => {
            schedule(() => window.soundEngine.typingTick(), t);
          });
        }, 1200);

        // Step 3: Reply lands after typing finishes
        schedule(() => {
          if (typingRow) typingRow.remove();
          window.soundEngine.messagePop();
          appendBubble('them', c.replyEn, c.replyZh);

          if (!c.isLove) {
            // Painful rejection -> fail after brief reading pause
            schedule(() => {
              if (resolved) return;
              resolved = true;
              ctx.triggerGlitch();
              ctx.completeStage(0, {
                headline: 'LEFT IN THE COLD',
                zh: '冰冷的回复 · 挑战失败',
                desc: `${c.name} replied: "${c.replyEn}" — Not everyone you reach for holds love for you.`,
                descZh: `${c.zh}回复了：“${c.replyZh}” —— 只有真正爱你的人才会亮起温暖的绿色已读。`,
              });
            }, 1650);
          } else {
            // Green Read! Offer honest follow-up reply to decide Pass (1) vs Perfect (2)
            composerEl.innerHTML = `
              <div style="font-size:12px;font-weight:700;text-align:center;">
                Reply to ${c.name} / 回复${c.zh}：
              </div>
              <div class="s7-followup-choices">
                ${c.followups.map((f, idx) => `
                  <button class="win95-btn primary-btn s7-reply-opt" data-idx="${idx}">
                    "${f.en}" <span class="zh-inline">${f.zh}</span>
                  </button>
                `).join('')}
              </div>
            `;

            composerEl.querySelectorAll('.s7-reply-opt').forEach((optBtn) => {
              optBtn.addEventListener('click', () => {
                if (resolved) return;
                resolved = true;
                const chosen = c.followups[Number(optBtn.dataset.idx)];
                window.soundEngine.messagePop();
                appendBubble('me', chosen.en, chosen.zh, '✓✓ Read (已读)');
                const lastRec = messagesEl.querySelectorAll('.s7-receipt');
                if (lastRec.length) lastRec[lastRec.length - 1].classList.add('green-read');

                schedule(() => {
                  if (chosen.score === 2) {
                    ctx.completeStage(2, {
                      headline: 'GENUINE CONNECTION',
                      zh: '完美回应 · 绿色已读',
                      desc: `You reached out to ${c.name} and answered with honesty. Love was right there all along.`,
                      descZh: `你找到了真正爱你的人（${c.zh}），并给出了坦诚而温暖的回应！`,
                      achievement: 'Open Heart / 坦诚之心',
                    });
                  } else {
                    ctx.completeStage(1, {
                      headline: 'READ & RECEIVED',
                      zh: '绿色已读 · 挑战通过',
                      desc: `${c.name} truly read your message — even if you're still holding part of your heart back.`,
                      descZh: `你选对了真正爱你的人（${c.zh}），消息已亮起绿色已读！`,
                    });
                  }
                }, 750);
              });
            });
          }
        }, 3300);
      });

      return () => timers.forEach(clearTimeout);
    },
  };

  /* =======================================================
     STAGE 8: DRAG FREQUENCY DIAL (RED vs BLUE) & TRANSCRIBE
     ======================================================= */
  const Stage8 = {
    id: 8,
    theme: 'theme-dark',
    title: 'FINAL FREQUENCY',
    zh: '最终广播频段',

    mount(container, ctx) {
      let cleanups = [];
      let rafId = null;
      let resolved = false;

      const targetFreq = ctx.state.secretNumber; // Stage 6's secret number!
      let freq = 0; // Starts at 0 per spec!
      let isPlaying = false;
      let hasPlayedAny = false;
      let playedBlue = false;
      let wavePhase = 0;

      const RED_MSG = 'you also deserve to be loved.';
      const BLUE_MSG = 'you dont deserve to be loved.';

      container.innerHTML = `
        <div class="stage-header">
          <h2 class="stage-title">TAPE 08 // TUNE THE FINAL BROADCAST</h2>
          <p class="stage-subtitle">
            Drag the frequency dial to find the number from before (it turns RED). Press PLAY, then transcribe what you hear below.
            <span class="zh-sub">拖动频段数字或刻度尺选择频段（初始为 0，调至第六关的数字时会变红），点击播放收听广播并将听到的英文填入下方输入框。</span>
          </p>
        </div>

        <div class="s8-wrap">
          <div class="s8-radio-deck" id="s8-deck">
            <div class="s8-top-row">
              <div>
                <div style="font-size:11px;opacity:0.7;margin-bottom:4px;">DRAG NUMBER OR RULER / 左右拖动调频</div>
                <div class="s8-freq-readout" id="s8-readout" title="Drag left or right to tune">00</div>
              </div>
              <div style="text-align:right;">
                <div class="s8-status-tag" id="s8-status">SIGNAL: BLUE // STATIC</div>
                <div style="font-size:11px;opacity:0.62;margin-top:6px;">RANGE: 00 — 99</div>
              </div>
            </div>

            <div class="s8-dial-track" id="s8-dial-track">
              <canvas id="s8-dial-canvas" width="660" height="54"></canvas>
            </div>

            <div class="s8-dial-controls">
              <div style="display:flex;gap:6px;">
                <button type="button" class="retro-btn s1-nudge" id="s8-m5">-5</button>
                <button type="button" class="retro-btn s1-nudge" id="s8-m1">-1</button>
                <button type="button" class="retro-btn s1-nudge" id="s8-p1">+1</button>
                <button type="button" class="retro-btn s1-nudge" id="s8-p5">+5</button>
              </div>
              <button type="button" class="retro-btn" id="s8-play">
                ▶ PLAY BROADCAST <span class="zh-inline">播放广播</span>
              </button>
            </div>

            <div class="s8-transcript-box">
              <div class="s8-transcript-en" id="s8-transcript">[ PRESS PLAY TO LISTEN ]</div>
              <span class="zh-sub" id="s8-transcript-zh">点击“播放广播”收听当前频段的声音</span>
            </div>
          </div>

          <form class="s8-form" id="s8-form" autocomplete="off">
            <input
              type="text"
              class="retro-input"
              id="s8-input"
              placeholder="Type the broadcast message... / 输入听到的英文句子"
              spellcheck="false"
            />
            <button type="submit" class="retro-btn danger-btn">
              TRANSMIT <span class="zh-inline">提交</span>
            </button>
          </form>
        </div>
      `;

      const deck = container.querySelector('#s8-deck');
      const readout = container.querySelector('#s8-readout');
      const statusTag = container.querySelector('#s8-status');
      const dialTrack = container.querySelector('#s8-dial-track');
      const dialCanvas = container.querySelector('#s8-dial-canvas');
      const dCtx = dialCanvas.getContext('2d');
      const playBtn = container.querySelector('#s8-play');
      const transcriptEl = container.querySelector('#s8-transcript');
      const transcriptZh = container.querySelector('#s8-transcript-zh');
      const form = container.querySelector('#s8-form');
      const input = container.querySelector('#s8-input');

      function setFreq(val) {
        const clamped = Math.max(0, Math.min(99, Math.round(val)));
        if (clamped === freq) return;
        freq = clamped;
        const isRed = freq === targetFreq;

        readout.textContent = String(freq).padStart(2, '0');
        deck.classList.toggle('is-red', isRed);
        statusTag.textContent = isRed
          ? 'SIGNAL: RED // RESONANCE FOUND'
          : 'SIGNAL: BLUE // STATIC';
        window.soundEngine.tuneClick(isRed);
      }

      function drawDial() {
        wavePhase += isPlaying ? 0.22 : 0.05;
        const W = dialCanvas.width;
        const H = dialCanvas.height;
        const isRed = freq === targetFreq;
        const color = isRed ? '#ff2a3c' : '#2ae8e0';

        dCtx.clearRect(0, 0, W, H);

        // Background audio waveform
        dCtx.strokeStyle = isRed ? 'rgba(255,42,60,0.45)' : 'rgba(42,232,224,0.32)';
        dCtx.lineWidth = 2;
        dCtx.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const amp = isPlaying ? (isRed ? 16 : 10) : 3;
          const y = H / 2 + Math.sin(x * 0.05 + wavePhase) * amp * Math.sin((x / W) * Math.PI);
          if (x === 0) dCtx.moveTo(x, y);
          else dCtx.lineTo(x, y);
        }
        dCtx.stroke();

        // Ruler ticks 0..99
        for (let n = 0; n <= 99; n++) {
          const x = 18 + (n / 99) * (W - 36);
          const major = n % 10 === 0;
          dCtx.strokeStyle = major ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.2)';
          dCtx.lineWidth = 1;
          dCtx.beginPath();
          dCtx.moveTo(x, H);
          dCtx.lineTo(x, major ? H - 18 : H - 9);
          dCtx.stroke();

          if (major) {
            dCtx.fillStyle = 'rgba(255,255,255,0.5)';
            dCtx.font = '10px monospace';
            dCtx.textAlign = 'center';
            dCtx.fillText(String(n), x, 14);
          }
        }

        // Active needle
        const needleX = 18 + (freq / 99) * (W - 36);
        dCtx.strokeStyle = color;
        dCtx.lineWidth = 3;
        dCtx.shadowColor = color;
        dCtx.shadowBlur = 10;
        dCtx.beginPath();
        dCtx.moveTo(needleX, 0);
        dCtx.lineTo(needleX, H);
        dCtx.stroke();
        dCtx.shadowBlur = 0;

        rafId = requestAnimationFrame(drawDial);
      }

      // Drag on dial ruler directly maps X -> 0..99
      let draggingRuler = false;
      const updateFromRuler = (clientX) => {
        const r = dialTrack.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (clientX - r.left - 12) / (r.width - 24)));
        setFreq(ratio * 99);
      };

      const onRulerDown = (e) => {
        if (resolved) return;
        draggingRuler = true;
        dialTrack.setPointerCapture(e.pointerId);
        updateFromRuler(e.clientX);
      };

      const onRulerMove = (e) => {
        if (!draggingRuler || resolved) return;
        updateFromRuler(e.clientX);
      };

      // Drag horizontally on the big frequency number itself!
      let draggingNum = false;
      let numStartX = 0;
      let numStartFreq = 0;

      const onNumDown = (e) => {
        if (resolved) return;
        draggingNum = true;
        numStartX = e.clientX;
        numStartFreq = freq;
        readout.setPointerCapture(e.pointerId);
      };

      const onNumMove = (e) => {
        if (!draggingNum || resolved) return;
        const delta = Math.round((e.clientX - numStartX) / 5);
        setFreq(numStartFreq + delta);
      };

      const onPointerUp = () => {
        draggingRuler = false;
        draggingNum = false;
      };

      const onKeyDown = (e) => {
        if (resolved || document.activeElement === input) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); setFreq(freq - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); setFreq(freq + 1); }
      };

      // Play Broadcast
      playBtn.addEventListener('click', () => {
        if (resolved) return;
        const isRed = freq === targetFreq;
        const spokenText = isRed ? RED_MSG : BLUE_MSG;
        const zhText = isRed ? '“你也值得被爱。”' : '“你不值得被爱。”';

        isPlaying = true;
        hasPlayedAny = true;
        if (!isRed) playedBlue = true;

        transcriptEl.textContent = `♪ "${spokenText}"`;
        transcriptZh.textContent = zhText;

        window.soundEngine.broadcastVoice(spokenText, isRed, () => {
          isPlaying = false;
        });
      });

      // Nudge buttons
      container.querySelector('#s8-m5').addEventListener('click', () => setFreq(freq - 5));
      container.querySelector('#s8-m1').addEventListener('click', () => setFreq(freq - 1));
      container.querySelector('#s8-p1').addEventListener('click', () => setFreq(freq + 1));
      container.querySelector('#s8-p5').addEventListener('click', () => setFreq(freq + 5));

      // Submit transcription
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (resolved) return;
        if (!hasPlayedAny) {
          window.soundEngine.errorChime();
          transcriptEl.textContent = '[ LISTEN TO THE BROADCAST FIRST ]';
          transcriptZh.textContent = '请先点击“播放广播”收听后再提交！';
          return;
        }

        const norm = input.value
          .trim()
          .toLowerCase()
          .replace(/['’]/g, '')
          .replace(/[.,!?]+$/g, '')
          .replace(/\s+/g, ' ');

        resolved = true;

        if (norm === 'you also deserve to be loved') {
          if (!playedBlue) {
            ctx.completeStage(2, {
              headline: 'FREQUENCY REMEMBERED',
              zh: '完美共振 · 铭记爱的频段',
              desc: `You tuned straight to RED CH-${targetFreq} without letting the blue static deceive you.`,
              descZh: `你牢记了第六关的数字（${targetFreq}），直接锁定红色频段并写下了真挚的回答！`,
              achievement: 'True Listener / 真诚聆听者',
            });
          } else {
            ctx.completeStage(1, {
              headline: 'SIGNAL RECEIVED',
              zh: '接收到爱意 · 最终关通过',
              desc: 'Through all the cold blue noise, you found the red frequency and heard the truth.',
              descZh: '穿越冰冷的蓝色杂音，你最终调到了红色频段并接收到了那句话！',
            });
          }
        } else {
          ctx.triggerGlitch();
          ctx.completeStage(0, {
            headline: 'CONSUMED BY STATIC',
            zh: '接受了冰冷的杂音 · 挑战失败',
            desc: `You transmitted "${input.value || '(empty)'}". The red frequency (${targetFreq}) held a kinder truth.`,
            descZh: `你没有输入红色频段（${targetFreq}）的正确广播内容（you also deserve to be loved.）。`,
          });
        }
      });

      dialTrack.addEventListener('pointerdown', onRulerDown);
      window.addEventListener('pointermove', onRulerMove);
      readout.addEventListener('pointerdown', onNumDown);
      window.addEventListener('pointermove', onNumMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);

      cleanups.push(
        () => cancelAnimationFrame(rafId),
        () => dialTrack.removeEventListener('pointerdown', onRulerDown),
        () => window.removeEventListener('pointermove', onRulerMove),
        () => readout.removeEventListener('pointerdown', onNumDown),
        () => window.removeEventListener('pointermove', onNumMove),
        () => window.removeEventListener('pointerup', onPointerUp),
        () => window.removeEventListener('keydown', onKeyDown)
      );

      drawDial();
      return () => cleanups.forEach(fn => fn());
    },
  };

  window.GAME_STAGES = [
    Stage1,
    Stage2,
    Stage3,
    Stage4,
    Stage5,
    Stage6,
    Stage7,
    Stage8,
  ];
})();
