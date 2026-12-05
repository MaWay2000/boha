(() => {
  // The shell survives tab navigation. Remember entry for reloads in this tab, too.
  const sessionKey = 'boha-nexus-entered-v1';
  try { if (sessionStorage.getItem(sessionKey) === '1') return; } catch {}
  if (window.self !== window.top || !HTMLDialogElement.prototype.showModal) return;
  const assets = new URL('./nexus-welcome/', document.currentScript.src);
  const dialog = document.createElement('dialog');
  dialog.className = 'nexus-welcome';
  dialog.setAttribute('aria-label', 'Welcome, Commander. Enter the command center.');
  dialog.innerHTML = `
    <div class="nexus-welcome-stage">
      <img class="nexus-welcome-background" alt="Warzone command center welcome screen" width="1200" height="675">
      <div class="nexus-welcome-arrival"><div class="nexus-welcome-head" aria-hidden="true">
        <img class="nexus-welcome-face" alt="">
        <img class="nexus-welcome-eye nexus-welcome-eye-left" alt="">
        <img class="nexus-welcome-eye nexus-welcome-eye-right" alt="">
      </div></div>
      <button class="nexus-welcome-enter" type="button" autofocus><span class="nexus-welcome-label">Enter Command Center</span></button>
    </div>
    <button class="nexus-welcome-motion" type="button">Enable animation</button>`;
  dialog.querySelector('.nexus-welcome-background').src = new URL('background.jpg', assets);
  dialog.querySelector('.nexus-welcome-face').src = new URL('face.jpg', assets);
  dialog.querySelectorAll('.nexus-welcome-eye').forEach(image => image.src = new URL('closed.jpg', assets));
  const head = dialog.querySelector('.nexus-welcome-head');
  const arrival = dialog.querySelector('.nexus-welcome-arrival');
  const eyes = [...dialog.querySelectorAll('.nexus-welcome-eye')];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = dialog.querySelector('.nexus-welcome-motion');
  let motionEnabled = !motion.matches;
  let entered = false, timer, idle, entrance, blinks = [];
  const previousFocus = document.activeElement;
  document.body.append(dialog);
  document.documentElement.classList.add('nexus-welcome-open');
  dialog.showModal();
  function scheduleBlink() {
    clearTimeout(timer);
    if (entered || document.hidden || !motionEnabled) return;
    timer = setTimeout(() => {
      blinks = eyes.map(eye => eye.animate([
        {opacity:0,offset:0},{opacity:1,offset:.36},{opacity:1,offset:.58},{opacity:0,offset:1}
      ], {duration:190,easing:'ease-in-out'}));
      scheduleBlink();
    }, 2600 + Math.random() * 1800);
  }
  function syncMotion() {
    if (entered) return;
    idle?.cancel();
    blinks.forEach(animation => animation.cancel());
    motionButton.textContent = motionEnabled ? 'Pause animation' : 'Enable animation';
    motionButton.setAttribute('aria-pressed', String(motionEnabled));
    if (motionEnabled) {
      idle = head.animate([
        {transform:'translate(0,0) rotateY(0deg) rotateZ(0deg)'},
        {transform:'translate(-.48%,-.32%) rotateY(-9deg) rotateZ(-.9deg)'},
        {transform:'translate(.18%,.2%) rotateY(2deg) rotateZ(.3deg)'},
        {transform:'translate(.55%,-.18%) rotateY(8deg) rotateZ(.8deg)'},
        {transform:'translate(0,0) rotateY(0deg) rotateZ(0deg)'}
      ], {duration:11500,iterations:Infinity,easing:'ease-in-out'});
      if (document.hidden) idle.pause();
    }
    scheduleBlink();
  }
  function visibilityChanged() {
    if (document.hidden) { idle?.pause(); clearTimeout(timer); }
    else { if (motionEnabled) idle?.play(); scheduleBlink(); }
  }
  function motionChanged() { motionEnabled = !motion.matches; syncMotion(); }
  function finish() {
    clearTimeout(timer);
    idle?.cancel(); entrance?.cancel(); blinks.forEach(animation => animation.cancel());
    document.removeEventListener('visibilitychange', visibilityChanged);
    motion.removeEventListener('change', motionChanged);
    dialog.close(); dialog.remove();
    document.documentElement.classList.remove('nexus-welcome-open');
    if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({preventScroll:true});
  }
  function enter() {
    if (entered) return;
    entered = true;
    try { sessionStorage.setItem(sessionKey, '1'); } catch {}
    clearTimeout(timer); idle?.pause(); entrance?.cancel();
    if (!motionEnabled) { finish(); return; }
    entrance = arrival.animate([
      {opacity:1,transform:'translateY(0)'},
      {opacity:1,transform:'translateY(1%)',offset:.4},
      {opacity:0,transform:'scale(.97) translateY(0)'}
    ], {duration:650,fill:'forwards',easing:'ease-in-out'});
    entrance.finished.then(finish, finish);
  }
  dialog.addEventListener('cancel', event => event.preventDefault());
  dialog.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); enter(); } });
  dialog.querySelector('button').addEventListener('click', enter);
  motionButton.addEventListener('click', () => { motionEnabled = !motionEnabled; syncMotion(); });
  document.addEventListener('visibilitychange', visibilityChanged);
  motion.addEventListener('change', motionChanged);
  Promise.all([...dialog.querySelectorAll('img')].map(image => image.decode().catch(() => {}))).then(() => {
    if (entered) return;
    entrance = arrival.animate([{opacity:0,transform:'scale(.96) translateY(1%)'},{opacity:1,transform:'scale(1) translateY(0)'}], {duration:motion.matches?0:1000,fill:'forwards',easing:'ease-out'});
    syncMotion();
  });
})();
