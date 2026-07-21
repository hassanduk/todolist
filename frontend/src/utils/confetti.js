import confetti from 'canvas-confetti';

export function launchTaskConfetti() {
  const defaults = {
    particleCount: 80,
    spread: 70,
    startVelocity: 42,
    ticks: 160,
    scalar: 0.9,
    zIndex: 1000,
  };

  confetti({ ...defaults, origin: { x: 0.2, y: 0.72 } });
  confetti({ ...defaults, origin: { x: 0.8, y: 0.72 } });
}

