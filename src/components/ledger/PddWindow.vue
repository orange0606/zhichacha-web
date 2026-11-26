<template>
  <!-- 拼多多采购单小窗：与插件小窗同款交互（可拖动/右下角缩放/新标签/关闭） -->
  <div v-show="visible" ref="win" class="pdd-win" :style="winStyle">
    <div class="pdd-win-header" @mousedown="onDragStart">
      <span class="pdd-win-title">采购单 {{ sn }}</span>
      <button type="button" class="pdd-win-btn" title="在新标签页打开" @click.stop="openTab">↗ 新标签</button>
      <button type="button" class="pdd-win-btn close" title="关闭" @click.stop="close">×</button>
    </div>
    <iframe ref="frame" src="about:blank" class="pdd-win-frame" allow="clipboard-read; clipboard-write"></iframe>
    <!-- 拖动时盖住 iframe，防止鼠标移入后丢失 move 事件 -->
    <div v-show="dragging" class="pdd-win-shield"></div>
  </div>
</template>

<script>
import { pddEmbedOn, pddEmbedOff } from '../../utils/ledgerBridge'

function pddUrl(sn) { return 'https://mobile.yangkeduo.com/order.html?order_sn=' + encodeURIComponent(sn) }

export default {
  name: 'PddWindow',
  props: {
    visible: { type: Boolean, default: false },
    sn: { type: String, default: '' }
  },
  data() {
    return {
      dragging: false,
      pos: { left: 60, top: 60 },
      size: { width: 500, height: 600 },
      _drag: null
    }
  },
  computed: {
    winStyle() {
      return {
        left: this.pos.left + 'px',
        top: this.pos.top + 'px',
        width: this.size.width + 'px',
        height: this.size.height + 'px'
      }
    }
  },
  watch: {
    visible(v) {
      if (v) this.load()
      else pddEmbedOff()
    },
    sn() { if (this.visible) this.load() }
  },
  beforeDestroy() {
    this.unbindDrag()
    if (this.visible) pddEmbedOff()
  },
  methods: {
    async load() {
      if (!this.sn) return
      // 先让插件注入拼多多登录态，再加载 iframe（与插件小窗一致）
      await pddEmbedOn()
      if (this.$refs.frame) this.$refs.frame.src = pddUrl(this.sn)
    },
    close() {
      this.$emit('update:visible', false)
    },
    openTab() {
      window.open(pddUrl(this.sn), '_blank', 'noopener')
    },
    onDragStart(e) {
      if (e.target.closest('button')) return
      this.dragging = true
      this._drag = { sx: e.clientX, sy: e.clientY, ol: this.pos.left, ot: this.pos.top }
      // 性能：仅拖动期间挂载 move/up，松手即移除
      document.addEventListener('mousemove', this.onDragMove)
      document.addEventListener('mouseup', this.onDragEnd)
      e.preventDefault()
    },
    onDragMove(e) {
      if (!this._drag) return
      this.pos.left = this._drag.ol + e.clientX - this._drag.sx
      this.pos.top = this._drag.ot + e.clientY - this._drag.sy
    },
    onDragEnd() {
      this.dragging = false
      this._drag = null
      this.unbindDrag()
    },
    unbindDrag() {
      document.removeEventListener('mousemove', this.onDragMove)
      document.removeEventListener('mouseup', this.onDragEnd)
    }
  }
}
</script>

<style lang="scss" scoped>
.pdd-win {
  position: fixed;
  z-index: 3000;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, .25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  resize: both;
  min-width: 360px;
  min-height: 320px;
  .pdd-win-header {
    flex: 0 0 34px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 10px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
    cursor: move;
    user-select: none;
    font-size: 13px;
    .pdd-win-title { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pdd-win-btn {
      border: none;
      background: rgba(255, 255, 255, .2);
      color: #fff;
      border-radius: 3px;
      cursor: pointer;
      font-size: 12px;
      height: 22px;
      padding: 0 8px;
      &.close { width: 22px; padding: 0; font-size: 14px; line-height: 20px; }
      &:hover { background: rgba(255, 255, 255, .32); }
    }
  }
  .pdd-win-frame { flex: 1; width: 100%; border: none; background: #fff; }
  .pdd-win-shield { position: absolute; inset: 34px 0 0 0; z-index: 2; }
}
</style>