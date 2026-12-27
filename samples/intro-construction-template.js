(() => {
  const body = document.body;
  const stageItems = [...document.querySelectorAll('[data-stage]')];
  const consoleMessage = document.getElementById('console-message');
  const progressFill = document.getElementById('progress-fill');
  const progressOutput = document.getElementById('progress-output');
  const skipButton = document.getElementById('skip-intro');
  const replayButton = document.getElementById('replay-intro');
  const clock = document.getElementById('console-clock');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const timeline = [
    { at: 0, phase: 1, progress: 7, message: '建立空间坐标与安全区域' },
    { at: 900, phase: 2, progress: 24, message: '装配品牌、导航与状态通道' },
    { at: 2150, phase: 3, progress: 47, message: '写入标题、说明与主要操作' },
    { at: 3550, phase: 4, progress: 69, message: '生成视觉焦点与空间遮罩' },
    { at: 5050, phase: 5, progress: 88, message: '激活内容卡片与交互模块' },
    { at: 6800, phase: 6, progress: 100, message: '界面建设完成 / 等待进入' }
  ];
  const totalDuration = timeline.at(-1).at;
  let timers = [];
  let progressFrame = 0;
  let startedAt = 0;

  function updateClock() {
    if (!clock) return;
    clock.textContent = new Intl.DateTimeFormat('zh-CN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    }).format(new Date());
  }

  function setStage(phase, message) {
    for (let index = 1; index <= 5; index += 1) {
      body.classList.toggle(`phase-${index}`, index <= phase);
    }
    stageItems.forEach(item => {
      const stage = Number(item.dataset.stage);
      item.classList.toggle('is-active', stage === Math.min(phase, 5));
      item.classList.toggle('is-done', stage < phase || phase >= 6);
    });
    consoleMessage.textContent = message;
  }

  function setProgress(value) {
    const normalized = Math.max(0, Math.min(100, value));
    progressFill.style.transform = `scaleX(${normalized / 100})`;
    progressOutput.value = `${String(Math.round(normalized)).padStart(3, '0')}%`;
    progressOutput.textContent = progressOutput.value;
  }

  function finish() {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(progressFrame);
    setStage(6, '界面建设完成 / 等待进入');
    setProgress(100);
    body.classList.remove('is-running');
    body.classList.add('is-complete');
    skipButton.textContent = '建设完成';
    skipButton.disabled = true;
    replayButton?.focus({ preventScroll: true });
  }

  function animateProgress() {
    const elapsed = performance.now() - startedAt;
    setProgress((elapsed / totalDuration) * 100);
    if (elapsed < totalDuration) progressFrame = requestAnimationFrame(animateProgress);
  }

  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(progressFrame);
    body.className = 'intro-page';
    stageItems.forEach(item => item.classList.remove('is-active', 'is-done'));
    setProgress(0);
    consoleMessage.textContent = '正在初始化建设环境';
    skipButton.textContent = '跳过建设动画';
    skipButton.disabled = false;
  }

  function start() {
    reset();
    if (reducedMotion.matches) {
      timeline.slice(0, -1).forEach(step => setStage(step.phase, step.message));
      finish();
      return;
    }
    body.classList.add('is-running');
    startedAt = performance.now();
    timeline.forEach(step => {
      timers.push(setTimeout(() => {
        setStage(step.phase, step.message);
        if (step.phase === 6) finish();
      }, step.at));
    });
    progressFrame = requestAnimationFrame(animateProgress);
  }

  skipButton.addEventListener('click', finish);
  replayButton.addEventListener('click', start);
  reducedMotion.addEventListener('change', () => reducedMotion.matches && finish());
  updateClock();
  setInterval(updateClock, 1000);
  start();
})();
