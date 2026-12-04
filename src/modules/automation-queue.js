/** Serialize HUD automation tasks and preserve the legacy error/progress handling. */
export function createAutomationQueue({ setStatus, setProgress, schedule = (callback, delay) => setTimeout(callback, delay) }) {
  let queue = Promise.resolve();
  const run = fn => {
    queue = queue
      .then(fn)
      .catch(error => setStatus('Error: ' + error.message))
      .finally(() => schedule(() => setProgress(0), 500));
    return queue;
  };
  return { run };
}
