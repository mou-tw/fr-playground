// Timer port, real implementation (BR-017): start() calls onTick once a second until stop().
export function createBrowserTimer({ onTick }) {
  let id = null;
  const stop = () => { clearInterval(id); id = null; };
  return {
    start() {
      stop();
      id = setInterval(onTick, 1000);
    },
    stop,
  };
}
