<script lang="ts">
  let fps = $state(60);
  let lastTime = performance.now();
  let frames = 0;
  
  function updateFPS() {
    frames++;
    const now = performance.now();
    if (now - lastTime >= 1000) {
      fps = frames;
      frames = 0;
      lastTime = now;
    }
    requestAnimationFrame(updateFPS);
  }
  
  $effect(() => {
    const id = requestAnimationFrame(updateFPS);
    return () => cancelAnimationFrame(id);
  });
</script>

<div class="status-bar">
  <div class="status-item">⚡ {fps} FPS</div>
  <div class="status-item">♾️ Harmonic Interface v0.1</div>
  <div class="status-item">🌐 Shaman Gesture Enabled</div>
</div>

<style>
  .status-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 280px;
    height: 32px;
    background: rgba(10, 10, 18, 0.8);
    border-top: 1px solid var(--panel-border);
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 0 20px;
    z-index: 20;
    backdrop-filter: blur(8px);
  }
  .status-item {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-dim);
    letter-spacing: 0.5px;
  }
</style>
