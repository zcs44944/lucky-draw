<script setup lang="ts">
import ThemeBrandPanel from '@/components/settings/ThemeBrandPanel.vue'
import AudioPanel from '@/components/settings/AudioPanel.vue'
import ImportExportPanel from '@/components/common/ImportExportPanel.vue'
import DataManagementPanel from '@/components/settings/DataManagementPanel.vue'
</script>

<template>
  <div class="settings-view">
    <h1 class="card-title" style="font-size: 1.35rem">⚙️ 设置</h1>
    <div style="display: flex; flex-direction: column; gap: 18px">
      <ThemeBrandPanel />
      <AudioPanel />
      <ImportExportPanel />
      <DataManagementPanel />
    </div>
  </div>
</template>
