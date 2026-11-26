<template>
  <div class="ledger-page">
    <!-- 顶部主视觉 -->
    <div class="hero">
      <div class="hero-left">
        <div class="hero-title"><i class="el-icon-notebook-2"></i> 店铺快递补发拒收台账</div>
        <div class="hero-sub">集中管理自己账号下所有店铺的拒收 / 补发 / 售后快递单据，跟踪处理进度与通知状态</div>
      </div>
      <el-button class="hero-add" type="primary" icon="el-icon-plus" @click="openAdd">新增台账</el-button>
    </div>

    <!-- 统计卡 -->
    <div class="stats">
      <div class="stat-card" :class="{ active: tab === 'unfinished' }" @click="switchTab('unfinished')">
        <span class="stat-ic amber"><i class="el-icon-bell"></i></span>
        <div class="stat-copy">
          <div class="stat-label">未完结</div>
          <div class="stat-num warn">{{ counts.unfinished }}</div>
          <div class="stat-desc">待处理 {{ counts.pending }} · 已处理 {{ counts.done }}</div>
        </div>
      </div>
      <div class="stat-card" :class="{ active: tab === 'finished' }" @click="switchTab('finished')">
        <span class="stat-ic green"><i class="el-icon-circle-check"></i></span>
        <div class="stat-copy">
          <div class="stat-label">已完结</div>
          <div class="stat-num ok">{{ counts.finished }}</div>
          <div class="stat-desc">已闭环单据</div>
        </div>
      </div>
      <div class="stat-card" :class="{ active: tab === 'all' }" @click="switchTab('all')">
        <span class="stat-ic indigo"><i class="el-icon-files"></i></span>
        <div class="stat-copy">
          <div class="stat-label">全部</div>
          <div class="stat-num total">{{ counts.all }}</div>
          <div class="stat-desc">历史累计</div>
        </div>
      </div>
    </div>

    <!-- 主面板 -->
    <div class="panel">
      <!-- tab + 筛选 -->
      <div class="panel-head">
        <div class="tabs">
          <div v-for="t in tabs" :key="t.key" class="tab" :class="{ on: tab === t.key }" @click="switchTab(t.key)">
            {{ t.label }}<span class="tab-count">{{ t.count }}</span>
          </div>
        </div>
        <div class="filters">
          <el-input v-model="query.keyword" size="small" placeholder="订单号 / 商品 / 采购单 / 快递单 / 店铺" clearable style="width:250px;" @keyup.enter.native="reload" @clear="reload">
            <i slot="prefix" class="el-icon-search"></i>
          </el-input>
          <el-select v-model="query.shopId" size="small" placeholder="全部店铺" clearable filterable style="width:160px;" @change="reload">
            <el-option v-for="s in shops" :key="s.shop_id" :label="s.shop_name" :value="s.shop_id"></el-option>
          </el-select>
          <el-select v-model="query.type" size="small" placeholder="全部类型" clearable style="width:110px;" @change="reload">
            <el-option v-for="t in types" :key="t" :label="t" :value="t"></el-option>
          </el-select>
          <el-select v-model="query.status" size="small" placeholder="全部状态" clearable style="width:110px;" @change="reload">
            <el-option v-for="s in statuses" :key="s" :label="s" :value="s"></el-option>
          </el-select>
          <el-select v-model="query.urgency" size="small" placeholder="紧急程度" clearable style="width:110px;" @change="reload">
            <el-option v-for="u in urgencies" :key="u" :label="u" :value="u"></el-option>
          </el-select>
          <el-button size="small" icon="el-icon-refresh" @click="resetQuery">重置</el-button>
        </div>
      </div>

      <!-- 订单卡片列表 -->
      <div v-loading="loading" class="card-list">
        <div v-for="row in list" :key="row.id" class="order-card" :class="'ug-' + (row.urgency || '低')">
          <!-- 顶栏：左 店铺/订单编号/日期，右 类型/状态/编辑/删除（紧急程度只靠顶部色条区分） -->
          <div class="card-top">
            <div class="top-left">
              <span class="ic ic-shop"><i class="el-icon-office-building"></i></span>
              <span class="shop">{{ row.shop_name || '-' }}</span>
              <span class="kv"><span class="k">订单编号</span><span class="mono link order-no" title="点击跳转京东订单详情" @click="openJd(row.order_no)">{{ row.order_no }}</span></span>
              <span class="date"><i class="el-icon-time"></i>{{ fmtDateTime(row.created_at) }}</span>
            </div>
            <div class="top-right">
              <span class="field"><span class="f-label">类型</span><span class="tag" :class="'type-' + row.type">{{ row.type }}</span></span>
              <!-- 状态徽章：浅底深字 + 圆点，轻量提示牌 -->
              <span class="status" :class="'st-' + row.status"><i class="dot"></i>{{ row.status }}</span>
              <button v-if="row.status !== '已完结'" type="button" class="mini-btn finish" title="将工单状态改为已完结" @click="finish(row)"><i class="el-icon-circle-check"></i>完结</button>
              <button type="button" class="mini-btn" title="编辑" @click="openEdit(row)"><i class="el-icon-edit"></i></button>
              <button type="button" class="mini-btn danger" title="删除" @click="remove(row)"><i class="el-icon-delete"></i></button>
            </div>
          </div>
          <!-- 中间：商品名称（无商品名称不显示） -->
          <div v-if="row.goods_name" class="card-mid">
            <div class="goods">
              <span class="ic ic-goods"><i class="el-icon-s-goods"></i></span>
              <span class="goods-text">{{ row.goods_name }}</span>
            </div>
          </div>
          <!-- 底部：采购订单号 / 发货物流 / 补发物流 / 备注（空值字段隐藏） -->
          <div class="card-bottom">
            <div v-if="row.buy_order_no" class="b-item">
              <span class="ic ic-buy"><i class="el-icon-link"></i></span>
              <span class="k">采购订单号</span>
              <span class="mono link" title="点击小窗打开拼多多采购单" @click="openPdd(row.buy_order_no)">{{ row.buy_order_no }}</span>
            </div>
            <div v-if="row.express_no" class="b-item">
              <span class="ic ic-express"><i class="el-icon-ship"></i></span>
              <span class="k">发货物流</span>
              <span v-if="row.express_company" class="company">{{ row.express_company }}</span>
              <span class="copy-chip" title="点击复制快递单号" @click="copyText(row.express_no)">
                <span class="mono">{{ row.express_no }}</span><i class="el-icon-copy-document"></i>
              </span>
            </div>
            <div v-if="row.resend_no" class="b-item">
              <span class="ic ic-resend"><i class="el-icon-box"></i></span>
              <span class="k">补发物流</span>
              <span class="copy-chip" title="点击复制（含快递公司）" @click="copyResend(row)">
                <span class="mono">{{ row.resend_company ? row.resend_company + ' ' + row.resend_no : row.resend_no }}</span><i class="el-icon-copy-document"></i>
              </span>
            </div>
            <!-- 备注：默认显示在最后一行 -->
            <div v-if="row.remark" class="b-remark">
              <span class="ic ic-remark"><i class="el-icon-chat-line-square"></i></span>
              <span class="k">备注</span>
              <span class="remark-text">{{ row.remark }}</span>
            </div>
          </div>
        </div>
        <div v-if="!loading && !list.length" class="empty"><i class="el-icon-folder-opened"></i><div>暂无台账数据</div></div>
      </div>

      <!-- 分页 -->
      <div class="pager">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :page-size="query.pageSize"
          :current-page="query.page"
          :page-sizes="[20, 50, 100]"
          @current-change="onPage"
          @size-change="onSize"
        ></el-pagination>
      </div>
    </div>

    <ledger-dialog :visible.sync="dialogVisible" :edit-row="editRow" :shops="shops" @saved="onSaved"></ledger-dialog>
    <pdd-window :visible.sync="pddVisible" :sn="pddSn"></pdd-window>
  </div>
</template>

<script>
import request from '../../utils/request'
import LedgerDialog from '../../components/ledger/LedgerDialog.vue'
import PddWindow from '../../components/ledger/PddWindow.vue'

export default {
  name: 'ExpressLedger',
  components: { LedgerDialog, PddWindow },
  data() {
    return {
      types: ['拒收', '补发', '售后', '其它'],
      statuses: ['待处理', '已处理', '已完结'],
      urgencies: ['低', '中', '高'],
      tab: 'unfinished',
      loading: false,
      list: [],
      total: 0,
      counts: { unfinished: 0, finished: 0, all: 0, pending: 0, done: 0 },
      shops: [],
      query: { keyword: '', shopId: '', type: '', status: '', urgency: '', page: 1, pageSize: 20 },
      dialogVisible: false,
      editRow: null,
      pddVisible: false,
      pddSn: ''
    }
  },
  computed: {
    tabs() {
      return [
        { key: 'unfinished', label: '未完结', count: this.counts.unfinished },
        { key: 'finished', label: '已完结', count: this.counts.finished },
        { key: 'all', label: '全部', count: this.counts.all }
      ]
    }
  },
  created() {
    this.loadShops()
    this.loadCounts()
    this.reload()
  },
  methods: {
    fmtDate(v) {
      if (!v) return '-'
      const d = new Date(v)
      if (isNaN(d.getTime())) return String(v)
      const p = n => String(n).padStart(2, '0')
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
    },
    // 卡片顶栏日期：含时分秒
    fmtDateTime(v) {
      if (!v) return '-'
      const d = new Date(v)
      if (isNaN(d.getTime())) return String(v)
      const p = n => String(n).padStart(2, '0')
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
    },
    // 订单号 → 京东订单详情（新标签）
    openJd(orderNo) {
      if (!orderNo) return
      window.open('https://shop.jd.com/jdm/trade/orders/order-details?orderId=' + encodeURIComponent(orderNo), '_blank', 'noopener')
    },
    // 采购订单号 → 拼多多小窗
    openPdd(sn) {
      if (!sn) return
      this.pddSn = sn
      this.pddVisible = true
    },
    // 补发单号复制：有快递公司则「公司 单号」，否则仅单号
    copyResend(row) {
      const no = row.resend_no || ''
      if (!no) return
      this.copyText(row.resend_company ? (row.resend_company + ' ' + no) : no)
    },
    // 通用复制（clipboard API 优先，降级 execCommand）
    copyText(text) {
      const done = () => this.$message.success('已复制：' + text)
      const fail = () => this.$message.warning('复制失败，请手动复制')
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => this.fallbackCopy(text, done, fail))
      } else {
        this.fallbackCopy(text, done, fail)
      }
    },
    fallbackCopy(text, done, fail) {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;'
      document.body.appendChild(ta)
      ta.select()
      let ok = false
      try { ok = document.execCommand('copy') } catch (e) { ok = false }
      document.body.removeChild(ta)
      ok ? done() : fail()
    },
    async loadShops() {
      try {
        const res = await request.get('/shop/list')
        this.shops = res.data || []
      } catch (e) { /* 拦截器已提示 */ }
    },
    async loadCounts() {
      try {
        const res = await request.get('/ledger/counts')
        this.counts = res.data || this.counts
      } catch (e) { /* 拦截器已提示 */ }
    },
    async reload() {
      this.loading = true
      try {
        const res = await request.get('/ledger/list', { params: Object.assign({ tab: this.tab }, this.query) })
        this.list = (res.data && res.data.list) || []
        this.total = (res.data && res.data.total) || 0
      } catch (e) {
        this.list = []; this.total = 0
      } finally {
        this.loading = false
      }
    },
    switchTab(k) {
      if (this.tab === k) return
      this.tab = k
      this.query.page = 1
      this.query.status = ''
      this.reload()
    },
    resetQuery() {
      this.query = { keyword: '', shopId: '', type: '', status: '', urgency: '', page: 1, pageSize: this.query.pageSize }
      this.reload()
    },
    onPage(p) { this.query.page = p; this.reload() },
    onSize(s) { this.query.pageSize = s; this.query.page = 1; this.reload() },
    openAdd() { this.editRow = null; this.dialogVisible = true },
    openEdit(row) { this.editRow = Object.assign({}, row); this.dialogVisible = true },
    onSaved() { this.loadCounts(); this.reload() },
    finish(row) {
      this.$confirm('确定将订单号【' + row.order_no + '】的工单状态改为“已完结”吗？', '完结确认', {
        confirmButtonText: '确定完结',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(async () => {
        try {
          // 保留原工单全部字段，仅更新状态，复用现有台账编辑接口
          await request.post('/ledger/edit', Object.assign({}, row, { status: '已完结' }))
          this.$message.success('工单已完结')
          this.loadCounts()
          this.reload()
        } catch (e) { /* 拦截器已提示 */ }
      }).catch(() => {})
    },
    remove(row) {
      this.$confirm('确定删除订单号【' + row.order_no + '】的台账记录吗？删除后不可恢复。', '删除确认', {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }).then(async () => {
        try {
          await request.delete('/ledger/del', { data: { id: row.id } })
          this.$message.success('删除成功')
          this.loadCounts()
          this.reload()
        } catch (e) { /* 拦截器已提示 */ }
      }).catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.ledger-page { min-height: 100%; }

.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px;
  border-radius: 16px;
  background: linear-gradient(120deg, #4a46c9 0%, #6459d8 58%, #0e7fa8 135%);
  box-shadow: 0 14px 32px -14px rgba(74, 70, 201, .45);
  color: #fff;
  .hero-title { font-size: 22px; font-weight: 750; letter-spacing: .3px; i { margin-right: 8px; } }
  .hero-sub { margin-top: 5px; font-size: 12.5px; opacity: .82; }
  .hero-add {
    border: none;
    background: #fff;
    color: #4a46c9;
    border-radius: 6px;
    padding: 8px 16px;
    font-weight: 700;
    box-shadow: 0 8px 18px rgba(20, 20, 60, .18);
    &:hover { background: #fff; opacity: .92; }
  }
}

.stats {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr;
  gap: 10px;
  margin: 12px 0;
  .stat-card {
    display: flex;
    align-items: center;
    gap: 10px;
    background: #fff;
    border: 1px solid rgba(35, 39, 47, .08);
    border-radius: 10px;
    padding: 10px 14px;
    cursor: pointer;
    transition: all .2s ease;
    box-shadow: 0 1px 2px rgba(35, 39, 47, .04), 0 10px 26px -14px rgba(74, 70, 201, .16);
    &:hover { transform: translateY(-1px); }
    &.active { border-color: rgba(74, 70, 201, .42); box-shadow: 0 0 0 3px rgba(74, 70, 201, .09); }
    // 左侧彩色图标块
    .stat-ic {
      width: 32px; height: 32px;
      border-radius: 9px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      flex-shrink: 0;
      &.amber { background: #fff4e5; color: #b77a16; }
      &.green { background: #e9f6ee; color: #1e8a5f; }
      &.indigo { background: #eeedfb; color: #4a46c9; }
    }
    .stat-copy { min-width: 0; }
    .stat-label { font-size: 12.5px; font-weight: 600; color: #6f7c91; }
    .stat-num { font-size: 22px; font-weight: 800; line-height: 1.2;
      &.warn { color: #b77a16; } &.ok { color: #1e8a5f; } &.total { color: #4a46c9; } }
    .stat-desc { margin-top: 1px; font-size: 12px; color: #6f7c91; }
    &.active .stat-num { color: #4a46c9; }
  }
}

.panel {
  background: #fff;
  border: 1px solid rgba(35, 39, 47, .08);
  border-radius: 14px;
  padding: 14px;
  box-shadow: 0 1px 2px rgba(35, 39, 47, .04), 0 10px 26px -14px rgba(74, 70, 201, .16);
  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 12px;
    .tabs {
      display: flex;
      gap: 4px;
      background: #f5f7fb;
      border: 1px solid rgba(35, 39, 47, .08);
      padding: 4px;
      border-radius: 9px;
      .tab {
        padding: 6px 14px;
        border-radius: 6px;
        font-size: 13px;
        color: #6f7c91;
        cursor: pointer;
        transition: all .2s;
        .tab-count { margin-left: 6px; font-size: 11px; color: #9aa5b6; }
        &.on {
          background: #fff;
          color: #4a46c9;
          font-weight: 700;
          box-shadow: 0 2px 8px rgba(35, 39, 47, .08);
          .tab-count { color: rgba(74, 70, 201, .7); }
        }
      }
    }
    .filters { display: flex; gap: 8px; flex-wrap: wrap; }
  }
  .card-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 120px;
    .order-card {
      position: relative;
      background: #fff;
      border: 1px solid rgba(35, 39, 47, .08);
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(35, 39, 47, .035);
      transition: box-shadow .22s ease, transform .22s ease, border-color .22s ease;
      animation: cardIn .35s ease both;
      // 顶部渐变能量条（按紧急程度变色），低调不抢主体
      &::before {
        content: '';
        position: absolute;
        top: 0; left: 0; right: 0;
        height: 3px;
        background: linear-gradient(90deg, #4a46c9, #0e7fa8);
        background-size: 200% 100%;
        animation: flow 6s linear infinite;
      }
      // 悬停扫光特效
      &::after {
        content: '';
        position: absolute;
        top: 0; left: -60%;
        width: 40%; height: 100%;
        background: linear-gradient(105deg, transparent, rgba(255, 255, 255, .35), transparent);
        transform: skewX(-20deg);
        pointer-events: none;
        transition: left .6s ease;
      }
      &:hover {
        box-shadow: 0 12px 28px -12px rgba(74, 70, 201, .22);
        transform: translateY(-2px);
        border-color: rgba(74, 70, 201, .22);
        &::after { left: 120%; }
      }
      &.ug-低::before { background: linear-gradient(90deg, #4a46c9, #0e7fa8); }
      &.ug-中::before { background: linear-gradient(90deg, #b77a16, #e3aa43); }
      &.ug-高::before { background: linear-gradient(90deg, #c0453c, #b4485e); }
    }
    // 顶栏纯白（整体卡片内容背景纯白）
    .card-top { background: #fff; }
    // 状态徽章：浅底深字 + 圆点，轻量提示牌
    .status {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 9px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
      user-select: none;
      .dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
      &.st-待处理 { background: #fff4e5; color: #9b610e; }
      &.st-已处理 { background: #eaf2fc; color: #2d5bd8; }
      &.st-已完结 { background: #e9f6ee; color: #0a6b3c; }
    }
    // 顶栏字段标注
    .field { display: inline-flex; align-items: center; gap: 4px; }
    .f-label { font-size: 12px; color: #6f7c91; }
    // 彩色图标块
    .ic {
      width: 20px; height: 20px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      flex-shrink: 0;
    }
    .ic-shop { background: #eeedfb; color: #6459d8; }
    .ic-goods { background: #eaf2fc; color: #2d5bd8; }
    .ic-express { background: #e7f5f4; color: #176c6b; }
    .ic-buy { background: #fff3e3; color: #b77a16; }
    .ic-resend { background: #eaf6ee; color: #1e8a5f; }
    .ic-remark { background: #fbeaf0; color: #b4485e; }
    // 字段标注
    .k { font-size: 12px; color: #6f7c91; flex-shrink: 0; &::after { content: '：'; } }
    .kv { display: inline-flex; align-items: center; gap: 2px; }
    .card-top {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 12px 6px;
      .top-left { display: flex; align-items: center; gap: 7px; min-width: 0; flex: 1; flex-wrap: wrap; }
      .shop { font-size: 13px; font-weight: 700; color: #23272f; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 160px; }
      .order-no { font-size: 13px; font-weight: 700; }
      .date { font-size: 12px; color: #6f7c91; white-space: nowrap; i { margin-right: 3px; color: #b3bccb; } }
      .top-right { display: flex; align-items: center; gap: 9px; flex-shrink: 0; }
    }
    .card-mid {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 6px 12px;
      border-top: 1px solid rgba(35, 39, 47, .08);
      .goods { flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px;
        .goods-text { font-size: 13px; color: #454e5e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } }
      .express { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    }
    .card-bottom {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 4px 12px;
      background: #fff;
      border-top: 1px solid rgba(35, 39, 47, .08);
      .b-item { display: flex; align-items: center; gap: 6px; min-width: 0; line-height: 1.3; }
      .ic { width: 18px; height: 18px; font-size: 11px; }
      // 备注：顶部边框连接线与上行分隔，图标与文字对齐
      .b-remark {
        flex-basis: 100%;
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 2px;
        padding-top: 5px;
        border-top: 1px dashed rgba(35, 39, 47, .14);
        .ic-remark { align-self: center; }
        .remark-text { font-size: 12.5px; color: #6f7c91; line-height: 1.5; word-break: break-all; }
      }
    }
    .company { font-size: 12px; color: #6f7c91; white-space: nowrap; }
    // 可复制值：纯文本 + 小复制图标，不用框包裹，悬停才高亮
    .copy-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 0;
      border: 0;
      background: transparent;
      border-radius: 4px;
      cursor: pointer;
      color: #454e5e;
      transition: all .18s;
      i { font-size: 13px; color: #6f7c91; opacity: .55; transition: all .18s; }
      &:hover {
        color: #4a46c9;
        i { color: #4a46c9; opacity: 1; }
      }
      &:active { transform: scale(.97); }
    }
    .mini-btn {
      border: 1px solid rgba(35, 39, 47, .08);
      background: #fff;
      color: #6f7c91;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      height: 26px;
      width: 26px;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      transition: all .18s;
      &:hover { border-color: rgba(74, 70, 201, .3); color: #4a46c9; background: rgba(74, 70, 201, .09); }
      &.on { border-color: #4a46c9; color: #4a46c9; background: rgba(74, 70, 201, .09); }
      &.finish { width: auto; padding: 0 7px; font-size: 12px; color: #0a6b3c; border-color: rgba(10, 107, 60, .18); }
      &.finish:hover { color: #085c34; border-color: rgba(10, 107, 60, .35); background: #e9f6ee; }
      &.danger:hover { border-color: rgba(192, 69, 60, .25); color: #c0453c; background: #fbeaec; }
    }
    .mono { font-family: Consolas, Monaco, monospace; font-size: 13px; }
    .link { color: #4a46c9; cursor: pointer; &:hover { text-decoration: underline; } }
    .muted { color: #c0c4cc; }
    // 类型标签：淡底 + 细描边 + 小方块前缀，精致小标签
    .tag {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 1px 7px;
      border-radius: 5px;
      border: 1px solid transparent;
      font-size: 11.5px;
      line-height: 1.4;
      font-weight: 600;
      &::before { content: ''; width: 3px; height: 3px; border-radius: 1px; background: currentColor; }
      &.type-拒收 { background: rgba(192, 69, 60, .08); color: #a83a32; border-color: rgba(192, 69, 60, .16); }
      &.type-补发 { background: rgba(45, 91, 216, .08); color: #2d5bd8; border-color: rgba(45, 91, 216, .16); }
      &.type-售后 { background: rgba(183, 122, 22, .09); color: #8a5a10; border-color: rgba(183, 122, 22, .18); }
      &.type-其它 { background: rgba(35, 39, 47, .05); color: #6f7c91; border-color: rgba(35, 39, 47, .12); }
    }
    .empty { padding: 30px 0; color: #c0c4cc; text-align: center; i { font-size: 40px; } div { margin-top: 8px; font-size: 13px; } }
  }
  .pager { margin-top: 12px; display: flex; justify-content: flex-end; }
}

// 卡片进入与顶部能量条动画
@keyframes cardIn {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes flow {
  from { background-position: 0% 50%; }
  to { background-position: 200% 50%; }
}
</style>