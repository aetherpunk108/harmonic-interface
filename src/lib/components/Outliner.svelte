<script lang="ts">
  /// <reference types="svelte" />
  import type { SceneObject } from '$lib/stores/sceneStore';
  import { getObject3D, updateObjectProperty } from '$lib/stores/sceneStore';

  let { objects = [], selectedId = null, onSelect = (id: string) => {} }: {
    objects?: SceneObject[];
    selectedId?: string | null;
    onSelect?: (id: string) => void;
  } = $props();

  let expanded: Record<string, boolean> = {};
  let popoutObject: SceneObject | null = $state(null);
  let popoutVisible = $state(false);
  let searchQuery = $state('');

  function toggleExpand(id: string) {
    expanded[id] = !expanded[id];
  }

  function handleSelect(id: string) {
    if (selectedId === id) {
      popoutObject = objects.find(o => o.id === id) || null;
      popoutVisible = !popoutVisible;
    } else {
      selectedId = id;
      popoutObject = objects.find(o => o.id === id) || null;
      popoutVisible = true;
    }
    onSelect(id);
  }

  function toggleVisibility(id: string) {
    const obj = objects.find(o => o.id === id);
    if (obj) {
      updateObjectProperty(id, 'visible', !obj.visible);
    }
  }

  function typeIcon(type: string): string {
    const icons: Record<string, string> = {
      'dodecahedron': '⬡',
      'icosahedron': '⬠',
      'torus': '◯',
      'sphere': '●',
      'plane': '▱',
      'light': '✦',
      'particle-field': '⁂',
    };
    return icons[type] || '◇';
  }

  let filtered = $derived(
    searchQuery
      ? objects.filter(o => o.name.toLowerCase().includes(searchQuery.toLowerCase()))
      : objects
  );
</script>

<aside class="outliner">
  <div class="panel-header">
    <h2>Outliner</h2>
    <span class="object-count">{objects.length} objects</span>
  </div>
  
  <div class="search-bar">
    <input 
      type="text" 
      placeholder="Filter objects..." 
      bind:value={searchQuery}
    />
  </div>
  
  <div class="object-list">
    {#each filtered as obj}
      <div 
        class="object-item" 
        class:selected={selectedId === obj.id}
        onclick={() => handleSelect(obj.id)}
        tabindex="0"
        onkeydown={(e) => e.key === 'Enter' && handleSelect(obj.id)}
      >
          <button 
            class="vis-toggle" 
            onclick={(e) => { e.stopPropagation(); toggleVisibility(obj.id); }}
          title={obj.visible ? 'Visible' : 'Hidden'}
        >
          <span class:vis-off={!obj.visible}>👁</span>
        </button>
        <span class="type-icon">{typeIcon(obj.type)}</span>
        <span class="obj-name">{obj.name}</span>
        <span class="type-badge">{obj.type}</span>
      </div>
    {/each}
  </div>
  
  <!-- Property Inspector Panel -->
  {#if popoutVisible && popoutObject}
    <div class="inspector">
      <div class="inspector-header">
        <h3>Properties</h3>
        <button class="close-btn" onclick={() => popoutVisible = false}>×</button>
      </div>
      <div class="inspector-content">
        <div class="prop-section">
          <label>Name</label>
          <span class="prop-value">{popoutObject.name}</span>
        </div>
        <div class="prop-section">
          <label>Type</label>
          <span class="prop-value type-tag">{popoutObject.type}</span>
        </div>
        <div class="prop-section">
          <label>ID</label>
          <span class="prop-value mono">{popoutObject.id.slice(0, 8)}...</span>
        </div>
        <div class="prop-section">
          <label>Visible</label>
          <span class="prop-value">{popoutObject.visible ? '✓' : '✗'}</span>
        </div>
        
        <div class="props-divider"></div>
        <h4 class="props-subtitle">Transform</h4>
        
        {#each Object.entries(popoutObject.properties) as [key, val]}
          <div class="prop-section">
            <label>{key}</label>
            <span class="prop-value mono">
              {typeof val === 'object' ? JSON.stringify(val) : String(val)}
            </span>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</aside>

<style>
  .outliner {
    width: 280px;
    height: 100vh;
    background: var(--panel-bg);
    border-left: 1px solid var(--panel-border);
    backdrop-filter: blur(12px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    position: relative;
    z-index: 10;
  }
  .panel-header {
    padding: 16px 16px 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .panel-header h2 {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
    color: var(--text-bright);
    text-transform: uppercase;
    letter-spacing: 1.5px;
  }
  .object-count {
    font-size: 10px;
    color: var(--text-dim);
    font-family: var(--font-mono);
  }
  .search-bar {
    padding: 8px 16px;
  }
  .search-bar input {
    width: 100%;
    background: rgba(255,255,255,0.05);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 6px;
    padding: 6px 10px;
    font-size: 11px;
    font-family: var(--font-mono);
    color: var(--text);
    outline: none;
    transition: border-color 0.2s;
  }
  .search-bar input:focus {
    border-color: var(--accent-dim);
  }
  .object-list {
    flex: 1;
    overflow-y: auto;
    padding: 4px 8px;
  }
  .object-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.15s ease;
    font-size: 12px;
    user-select: none;
  }
  .object-item:hover {
    background: rgba(100, 255, 218, 0.06);
  }
  .object-item.selected {
    background: rgba(100, 255, 218, 0.12);
    border: 1px solid rgba(100, 255, 218, 0.2);
  }
  .vis-toggle {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 10px;
    padding: 2px;
    opacity: 0.5;
    transition: opacity 0.2s;
  }
  .vis-toggle:hover { opacity: 1; }
  .vis-off { opacity: 0.2; filter: grayscale(1); }
  .type-icon {
    font-size: 14px;
    flex-shrink: 0;
    opacity: 0.7;
  }
  .obj-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text);
  }
  .type-badge {
    font-size: 9px;
    padding: 1px 5px;
    border-radius: 4px;
    background: rgba(100,255,218,0.08);
    color: var(--accent-dim);
    font-family: var(--font-mono);
    text-transform: lowercase;
  }
  
  /* Inspector Panel */
  .inspector {
    border-top: 1px solid var(--panel-border);
    max-height: 50vh;
    overflow-y: auto;
  }
  .inspector-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px 8px;
    position: sticky;
    top: 0;
    background: var(--panel-bg);
    z-index: 1;
  }
  .inspector-header h3 {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--accent);
    letter-spacing: 1px;
  }
  .close-btn {
    background: none;
    border: none;
    color: var(--text-dim);
    font-size: 16px;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 4px;
  }
  .close-btn:hover { color: var(--text); background: rgba(255,255,255,0.05); }
  .inspector-content {
    padding: 0 16px 16px;
  }
  .prop-section {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;
    border-bottom: 1px solid rgba(255,255,255,0.03);
  }
  .prop-section label {
    font-size: 10px;
    color: var(--text-dim);
    font-family: var(--font-mono);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    min-width: 80px;
  }
  .prop-value {
    font-size: 11px;
    color: var(--text);
    text-align: right;
    word-break: break-all;
  }
  .prop-value.mono {
    font-family: var(--font-mono);
    font-size: 10px;
  }
  .prop-value.type-tag {
    color: var(--accent);
  }
  .props-divider {
    height: 1px;
    background: rgba(100,255,218,0.1);
    margin: 8px 0;
  }
  .props-subtitle {
    font-size: 10px;
    font-family: var(--font-mono);
    color: var(--text-dim);
    margin-bottom: 4px;
    letter-spacing: 1px;
  }
</style>
