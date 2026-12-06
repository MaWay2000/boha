(() => {
  // The shell survives tab navigation. Remember entry for reloads in this tab, too.
  const sessionKey = 'boha-nexus-entered-v1';
  try { if (sessionStorage.getItem(sessionKey) === '1') return; } catch {}
  if (window.self !== window.top || !HTMLDialogElement.prototype.showModal) return;
  const assets = new URL('./nexus-welcome/', document.currentScript.src);
  const motionModule = import(new URL('../nexus-idle-motion.mjs?v=20261206-1', assets));
  const entrySound = new Audio(new URL('enter.wav', assets));
  entrySound.preload = 'auto';
  entrySound.volume = .45;
  entrySound.setAttribute('aria-hidden', 'true');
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
    </div>`;
  dialog.querySelector('.nexus-welcome-background').src = new URL('background-divider.jpg', assets);
  dialog.querySelector('.nexus-welcome-face').src = new URL('face.jpg', assets);
  dialog.querySelectorAll('.nexus-welcome-eye').forEach(image => image.src = new URL('closed.jpg', assets));
  const head = dialog.querySelector('.nexus-welcome-head');
  const eyes = [...dialog.querySelectorAll('.nexus-welcome-eye')];
  let entered = false, timer, idle, entrance, blinks = [];
  const previousFocus = document.activeElement;
  document.body.append(dialog);
  dialog.append(entrySound);
  document.documentElement.classList.add('nexus-welcome-open');
  dialog.showModal();
  function scheduleBlink() {
    clearTimeout(timer);
    if (entered || document.hidden) return;
    timer = setTimeout(() => {
      blinks = eyes.map(eye => eye.animate([
        {opacity:0,offset:0},{opacity:1,offset:.36},{opacity:1,offset:.58},{opacity:0,offset:1}
      ], {duration:190,easing:'ease-in-out'}));
      scheduleBlink();
    }, 2600 + Math.random() * 1800);
  }
  function syncMotion(motion) {
    if (entered) return;
    idle?.cancel();
    blinks.forEach(animation => animation.cancel());
    idle = head.animate(motion.frames, {duration:motion.duration,iterations:Infinity,easing:'linear'});
    if (document.hidden) idle.pause();
    scheduleBlink();
  }
  function visibilityChanged() {
    if (document.hidden) { idle?.pause(); clearTimeout(timer); }
    else { idle?.play(); scheduleBlink(); }
  }
  function finish() {
    clearTimeout(timer);
    idle?.cancel(); entrance?.cancel(); blinks.forEach(animation => animation.cancel());
    document.removeEventListener('visibilitychange', visibilityChanged);
    dialog.close(); dialog.remove();
    document.documentElement.classList.remove('nexus-welcome-open');
    if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({preventScroll:true});
  }
  function enter() {
    if (entered) return;
    entered = true;
    // Both click and keyboard entry play inside the user gesture, once only.
    entrySound.play().catch(() => {});
    try { sessionStorage.setItem(sessionKey, '1'); } catch {}
    const opacity = getComputedStyle(dialog).opacity;
    clearTimeout(timer); idle?.pause(); entrance?.cancel();
    dialog.classList.add('is-leaving');
    entrance = dialog.animate([{opacity}, {opacity:0}], {
      duration:2000, fill:'forwards', easing:'ease-in-out'
    });
    entrance.finished.then(finish, finish);
  }
  dialog.addEventListener('cancel', event => event.preventDefault());
  dialog.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); enter(); } });
  dialog.querySelector('button').addEventListener('click', enter);
  document.addEventListener('visibilitychange', visibilityChanged);
  const imagesReady = Promise.all([...dialog.querySelectorAll('img')].map(image => image.decode().catch(() => {})));
  imagesReady.then(() => {
    if (entered) return;
    entrance = dialog.animate([{opacity:0}, {opacity:1}], {
      duration:2000, fill:'forwards', easing:'ease-in-out'
    });
  });
  Promise.all([imagesReady, motionModule]).then(([, {createNexusIdleMotion}]) => {
    if (entered) return;
    syncMotion(createNexusIdleMotion());
  }).catch(error => console.warn('NEXUS animation unavailable.', error));
})();
