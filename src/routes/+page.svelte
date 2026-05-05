<script lang="ts">
  import { onMount } from 'svelte';
  import HarmonicScene from '$lib/components/HarmonicScene.svelte';
  import Outliner from '$lib/components/Outliner.svelte';
  import { scene } from '$lib/stores/sceneStore';
  import { getSceneObjects } from '$lib/stores/sceneStore';
  import StatusBar from '$lib/components/StatusBar.svelte';
  
  let objects: any[] = $state([]);
  let selectedId: string | null = $state(null);
  
  function handleSelect(id: string) {
    selectedId = id;
  }
  
  $effect(() => {
    objects = getSceneObjects();
  });
</script>

<div class="app">
  <HarmonicScene {selectedId} />
  <Outliner objects={objects} selectedId={selectedId} onSelect={handleSelect} />
  <StatusBar />
</div>

<style>
  .app {
    width: 100vw;
    height: 100vh;
    display: flex;
    position: relative;
    overflow: hidden;
  }
</style>
