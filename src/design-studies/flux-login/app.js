/** @file Steuert den fließenden Übergang und die Formular-Demo von FLUX/IN. */

const card = document.querySelector('#auth-card');
const liquidPath = document.querySelector('#liquid-path');
const form = document.querySelector('#auth-form');
const status = document.querySelector('#status');
const switchButton = document.querySelector('#switch-mode');
const nameField = document.querySelector('#name-field');
const nameInput = document.querySelector('#name');
const passwordInput = document.querySelector('#password');
const revealButton = document.querySelector('#reveal');
const flowBubbles = [...document.querySelectorAll('.flow-bubble')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const smallScreen = window.matchMedia('(max-width: 720px)');

let mode = 'login';
let moving = false;

const copy = {
  login: {
    visualKicker: 'WILLKOMMEN ZURÜCK', visualTitle: 'Schön, dich<br>wiederzusehen<span>.</span>',
    visualDescription: 'Dein Raum ist bereit. Ein Klick und du bist drin.',
    formTitle: 'Melde dich an<span>.</span>', formDescription: 'Gut, dass du wieder da bist.',
    submit: 'Anmelden', question: 'Neu hier?', switch: 'Konto erstellen',
  },
  register: {
    visualKicker: 'NEU HIER?', visualTitle: 'Willkommen<br>bei FLUX/IN<span>.</span>',
    visualDescription: 'Erstelle dein Konto und starte direkt.',
    formTitle: 'Konto erstellen<span>.</span>', formDescription: 'Trag deine Daten ein und erstelle dein Konto.',
    submit: 'Registrieren', question: 'Schon dabei?', switch: 'Zur Anmeldung',
  },
};

/** Zeichnet eine Fläche mit zwei unabhängig verformten, organischen Kanten. */
function drawLiquid(left, right, intensity = 0, time = 0) {
  const front = [];
  const back = [];
  for (let y = -32; y <= 652; y += 12) {
    const shape = Math.sin(y / 78 + time * 8) * 0.7
      + Math.sin(y / 39 - time * 11) * 0.22
      + Math.sin(y / 132 + time * 5) * 0.35;
    const frontX = right + shape * intensity;
    const backX = left + shape * intensity;
    front.push(`${Math.abs(frontX) < 0.05 ? '0.0' : frontX.toFixed(1)} ${y}`);
    back.unshift(`${Math.abs(backX) < 0.05 ? '0.0' : backX.toFixed(1)} ${y}`);
  }
  liquidPath.setAttribute('d', `M${front[0]} L${front.slice(1).join(' L')} L${back.join(' L')} Z`);
}

/** Zeichnet auf Mobilgeräten eine Fläche mit zwei horizontalen Wellenkanten. */
function drawMobileLiquid(top, bottom, intensity = 0, time = 0) {
  const upper = [];
  const lower = [];
  for (let x = -32; x <= 1032; x += 12) {
    const shape = Math.sin(x / 112 + time * 8) * 0.72
      + Math.sin(x / 57 - time * 9) * 0.22
      + Math.sin(x / 188 + time * 5) * 0.31;
    upper.push(`${x} ${(top + shape * intensity).toFixed(1)}`);
    lower.unshift(`${x} ${(bottom + shape * intensity).toFixed(1)}`);
  }
  liquidPath.setAttribute('d', `M${upper[0]} L${upper.slice(1).join(' L')} L${lower.join(' L')} Z`);
}

/** Leitet die Ruheposition aus der Reihenfolge und Höhe der Kartenhälften ab. */
function mobileRestBounds() {
  const visualHeight = document.querySelector('.visual').offsetHeight || 255;
  const formHeight = document.querySelector('.form-side').offsetHeight || (mode === 'register' ? 635 : 565);
  const cardHeight = card.clientHeight || visualHeight + formHeight;
  return mode === 'login'
    ? { top: -80, bottom: visualHeight / cardHeight * 620 }
    : { top: formHeight / cardHeight * 620, bottom: 700 };
}

/** Berechnet den abgefederten Fortschritt einer einzelnen Fließphase. */
function easeFlow(value) {
  const progress = Math.max(0, Math.min(1, value));
  return progress * progress * (3 - 2 * progress);
}

/** Schaltet Texte und Eingabefelder erst um, wenn die Flüssigkeit das Formular verdeckt. */
function updateMode(nextMode) {
  mode = nextMode;
  const content = copy[mode];
  document.querySelector('#visual-kicker').textContent = content.visualKicker;
  document.querySelector('#visual-title').innerHTML = content.visualTitle;
  document.querySelector('#visual-description').textContent = content.visualDescription;
  document.querySelector('#form-title').innerHTML = content.formTitle;
  document.querySelector('#form-description').textContent = content.formDescription;
  document.querySelector('#submit-label').textContent = content.submit;
  document.querySelector('#switch-question').textContent = content.question;
  switchButton.textContent = content.switch;
  nameField.hidden = mode === 'login';
  nameInput.disabled = mode === 'login';
  nameInput.required = mode === 'register';
  passwordInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  card.dataset.mode = mode;
  status.textContent = '';
}

const bubblePositions = {
  left: [320, 395, 210],
  right: [680, 605, 790],
  leftY: [205, 115, 455],
  rightY: [205, 115, 455],
  mobileLeft: [700, 500, 300],
  mobileRight: [630, 760, 380],
  mobileLeftY: [95, 125, 160],
  mobileRightY: [520, 550, 585],
};

/** Bewegt die Glaskugeln zwischen zwei festen Ruhepositionen. */
function moveBubbles(progress, goingRight) {
  const mobile = smallScreen.matches;
  const from = mobile
    ? (goingRight ? bubblePositions.mobileLeft : bubblePositions.mobileRight)
    : (goingRight ? bubblePositions.left : bubblePositions.right);
  const to = mobile
    ? (goingRight ? bubblePositions.mobileRight : bubblePositions.mobileLeft)
    : (goingRight ? bubblePositions.right : bubblePositions.left);
  const fromY = mobile
    ? (goingRight ? bubblePositions.mobileLeftY : bubblePositions.mobileRightY)
    : (goingRight ? bubblePositions.leftY : bubblePositions.rightY);
  const toY = mobile
    ? (goingRight ? bubblePositions.mobileRightY : bubblePositions.mobileLeftY)
    : (goingRight ? bubblePositions.rightY : bubblePositions.leftY);

  flowBubbles.forEach((bubble, index) => {
    const travel = easeFlow((progress - index * 0.035) / (1 - index * 0.035));
    const x = from[index] + (to[index] - from[index]) * travel;
    const y = fromY[index] + (toY[index] - fromY[index]) * travel
      + Math.sin(progress * Math.PI) * (mobile ? [45, -30, 20] : [45, -55, 30])[index];
    const depth = 0.8 + Math.sin(progress * Math.PI) * [0.35, 0.18, 0.4][index];
    bubble.style.left = `${x / 10}%`;
    bubble.style.top = `${y / 6.2}%`;
    bubble.style.transform = `translate(-50%, -50%) scale(${depth})`;
    bubble.style.opacity = String([0.85, 0.76, 0.8][index]);
  });
}

/** Lässt die Fläche erst alles überdecken und dann auf der Gegenseite landen. */
function switchMode() {
  if (moving) return;
  const nextMode = mode === 'login' ? 'register' : 'login';
  if (reducedMotion.matches) {
    updateMode(nextMode);
    drawRestingLiquid();
    moveBubbles(1, nextMode === 'register');
    return;
  }

  moving = true;
  card.classList.add('is-transitioning');
  card.classList.remove('is-text-revealing');
  switchButton.disabled = true;
  const started = performance.now();
  const duration = 1750;
  const goingRight = nextMode === 'register';
  let swapped = false;
  const startBounds = smallScreen.matches ? mobileRestBounds() : null;
  let destinationBounds = startBounds;

  function frame(now) {
    const progress = Math.min((now - started) / duration, 1);
    const expand = easeFlow(progress / 0.56);
    const settle = easeFlow((progress - 0.56) / 0.44);
    const mobile = smallScreen.matches;
    let left;
    let right;

    if (goingRight) {
      left = -100 + settle * 605;
      right = 495 + expand * 655 - settle * 50;
    } else {
      left = 505 - expand * 605;
      right = 1100 - settle * 605;
    }

    const agitation = 38 + Math.sin(progress * Math.PI) * (mobile ? 58 : 104);
    const shapeTime = goingRight ? progress : 1 - progress;
    const recoil = Math.sin(settle * Math.PI * 2.6) * (1 - settle) * 15;
    if (mobile) {
      const top = goingRight
        ? startBounds.top + settle * (destinationBounds.top - startBounds.top)
        : startBounds.top + expand * (-80 - startBounds.top);
      const bottom = goingRight
        ? startBounds.bottom + expand * (720 - startBounds.bottom) + settle * (destinationBounds.bottom - 720)
        : startBounds.bottom + settle * (destinationBounds.bottom - startBounds.bottom);
      drawMobileLiquid(top, bottom, 27 + Math.sin(progress * Math.PI) * 55, shapeTime);
    } else {
      drawLiquid(left, right + recoil, agitation, shapeTime);
    }
    moveBubbles(progress, goingRight);

    if (progress >= 0.56 && !swapped) {
      updateMode(nextMode);
      if (mobile) destinationBounds = mobileRestBounds();
      swapped = true;
    }

    if (progress >= 0.68) card.classList.add('is-text-revealing');

    if (progress < 1) {
      requestAnimationFrame(frame);
    } else {
      drawRestingLiquid();
      card.classList.remove('is-transitioning', 'is-text-revealing');
      moving = false;
      switchButton.disabled = false;
      switchButton.focus({ preventScroll: true });
    }
  }
  requestAnimationFrame(frame);
}

/** Stellt die Fläche an die dem aktuellen Formular gegenüberliegende Seite. */
function drawRestingLiquid() {
  if (smallScreen.matches) {
    const bounds = mobileRestBounds();
    drawMobileLiquid(bounds.top, bounds.bottom, 27, mode === 'login' ? 0 : 1);
  } else {
    drawLiquid(mode === 'login' ? -100 : 505, mode === 'login' ? 495 : 1100, 38, mode === 'login' ? 0 : 1);
  }
}

switchButton.addEventListener('click', switchMode);
revealButton.addEventListener('click', () => {
  const visible = passwordInput.type === 'password';
  passwordInput.type = visible ? 'text' : 'password';
  revealButton.textContent = visible ? 'VERBERGEN' : 'ZEIGEN';
  revealButton.setAttribute('aria-label', visible ? 'Passwort verbergen' : 'Passwort anzeigen');
  revealButton.setAttribute('aria-pressed', String(visible));
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  status.textContent = mode === 'login'
    ? 'Demo: Die Anmeldung wurde nicht an einen Server gesendet.'
    : 'Demo: Es wurde kein Konto angelegt und nichts übertragen.';
});
drawRestingLiquid();
moveBubbles(0, true);

smallScreen.addEventListener('change', () => {
  if (!moving) {
    drawRestingLiquid();
    moveBubbles(mode === 'login' ? 0 : 1, true);
  }
});
