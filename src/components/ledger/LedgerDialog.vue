<template>
  <el-dialog
    :title="isEdit ? '编辑台账' : '新增台账'"
    :visible.sync="dialogVisible"
    width="960px"
    top="5vh"
    custom-class="ledger-dialog"
    :close-on-click-modal="false"
    @closed="onClosed"
  >
    <el-form :model="form" :rules="rules" ref="form" label-width="106px" size="mini" class="ledger-form">
      <div class="ledger-body">
      <div class="ledger-main">
      <div class="form-grid">
        <el-form-item label="订单号" prop="order_no" class="span-2">
          <el-input
            v-model="form.order_no"
            :disabled="isEdit"
            placeholder="输入京东订单号，失焦自动回填店铺/商品/京巴士关联单"
            @blur="onOrderNoBlur"
            clearable
          >
            <i slot="suffix" v-if="lookupLoading" class="el-icon-loading"></i>
          </el-input>
          <div class="lookup-tip">
            <span :class="['dot', zccState]"></span>智查查：{{ zccText }}
            <span :class="['dot', jbsState]" style="margin-left:12px;"></span>京巴士：{{ jbsText }}
          </div>
        </el-form-item>

        <el-form-item label="店铺名称">
          <el-select v-model="form.shop_id" placeholder="自动回填 / 可手动选择" filterable clearable style="width:100%;" @change="onShopChange">
            <el-option v-for="s in shops" :key="s.shop_id" :label="s.shop_name" :value="s.shop_id"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="紧急程度">
          <el-select v-model="form.urgency" style="width:100%;">
            <el-option v-for="u in urgencies" :key="u" :label="u" :value="u"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="商品名称" class="span-2">
          <el-input v-model="form.goods_name" placeholder="自动回填 / 可修改" clearable></el-input>
        </el-form-item>

        <el-form-item label="采购订单号" class="span-2">
          <el-input v-model="form.buy_order_no" placeholder="京巴士自动回填 / 可修改" clearable></el-input>
        </el-form-item>
        <el-form-item label="快递单号">
          <el-input v-model="form.express_no" placeholder="京巴士自动回填 / 可修改" clearable></el-input>
        </el-form-item>

        <el-form-item label="快递公司">
          <el-input v-model="form.express_company" placeholder="京巴士自动回填 / 可修改" clearable></el-input>
        </el-form-item>
        <el-form-item label="补发快递单号">
          <el-input v-model="form.resend_no" placeholder="补发件的快递单号" clearable></el-input>
        </el-form-item>

        <el-form-item label="补发快递公司">
          <el-input v-model="form.resend_company" placeholder="补发件的快递公司" clearable></el-input>
        </el-form-item>

        <el-form-item label="类型" prop="type">
          <el-select v-model="form.type" style="width:100%;">
            <el-option v-for="t in types" :key="t" :label="t" :value="t"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" style="width:100%;">
            <el-option v-for="s in statuses" :key="s" :label="s" :value="s"></el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="是否已通知" class="span-2">
          <el-radio-group v-model="form.notified" class="notify-radio">
            <el-radio v-for="n in notifiedOptions" :key="n" :label="n">{{ n }}</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="备注" class="span-2">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="200" show-word-limit placeholder="200字内"></el-input>
        </el-form-item>
      </div>
      </div>

      <!-- 右侧快速复制面板：京巴士关联单原始信息，编辑时用于对比，避免直接覆盖 -->
      <div class="jbs-panel">
        <!-- 桥接说明：启用智查查插件后自动生效，无需配置 -->
        <div class="bridge-box">
          <div class="bridge-title"><i class="el-icon-connection"></i> 京巴士自动回填</div>
          <div class="bridge-tip">启用智查查插件后自动生效，未启用时仅回填智查查订单信息，京巴士字段手动填写。</div>
        </div>
        <div class="jbs-panel-title"><i class="el-icon-connection"></i> 京巴士关联单</div>
        <div class="jbs-panel-tip">{{ isEdit ? '编辑对比用，不会自动覆盖表单；点值快速复制' : '点值快速复制 / 已自动回填首条' }}</div>
        <div v-if="jbsLoading" class="jbs-panel-empty"><i class="el-icon-loading"></i> 查询中…</div>
        <div v-else-if="!jbsRows.length" class="jbs-panel-empty">无关联单 / 未启用插件</div>
        <div v-else class="jbs-rows">
          <div v-for="(r, i) in jbsRows" :key="i" class="jbs-row">
            <div class="jbs-row-head">关联单 {{ i + 1 }}</div>
            <div class="jbs-kv"><span class="jbs-k">采购单号</span>
              <span class="copy-chip" title="点击复制" @click="copyText(r.buy_order_id)"><span class="mono">{{ r.buy_order_id || '-' }}</span><i class="el-icon-copy-document"></i></span>
            </div>
            <div class="jbs-kv"><span class="jbs-k">快递单号</span>
              <span class="copy-chip" title="点击复制" @click="copyText(r.buy_express_id)"><span class="mono">{{ r.buy_express_id || '-' }}</span><i class="el-icon-copy-document"></i></span>
            </div>
            <div class="jbs-kv"><span class="jbs-k">快递公司</span>
              <span class="copy-chip" title="点击复制" @click="copyText(r.buy_express_company)"><span class="mono">{{ r.buy_express_company || '-' }}</span><i class="el-icon-copy-document"></i></span>
            </div>
          </div>
        </div>
      </div>
      </div>
    </el-form>

    <div slot="footer">
      <el-button size="small" @click="dialogVisible = false">取消</el-button>
      <el-button size="small" type="primary" :loading="saving" @click="submit">{{ isEdit ? '保存修改' : '确认新增' }}</el-button>
    </div>
  </el-dialog>
</template>

<script>
import request from '../../utils/request'
import { ledgerLookup } from '../../utils/ledgerBridge'

const TYPES = ['拒收', '补发', '售后', '其它']
const STATUSES = ['待处理', '已处理', '已完结']
const NOTIFIED = ['未通知', '短信', '客服', '短信+客服']
const URGENCIES = ['低', '中', '高']

export default {
  name: 'LedgerDialog',
  props: {
    visible: { type: Boolean, default: false },
    editRow: { type: Object, default: null },
    shops: { type: Array, default: () => [] }
  },
  data() {
    return {
      types: TYPES,
      statuses: STATUSES,
      notifiedOptions: NOTIFIED,
      urgencies: URGENCIES,
      saving: false,
      lookupLoading: false,
      zccState: 'idle',
      zccText: '待输入订单号',
      jbsState: 'idle',
      jbsText: '待输入订单号',
      jbsRows: [],
      jbsLoading: false,
      form: this.emptyForm(),
      rules: {
        order_no: [{ required: true, message: '请输入订单号', trigger: 'blur' }],
        type: [{ required: true, message: '请选择类型', trigger: 'change' }],
        status: [{ required: true, message: '请选择状态', trigger: 'change' }]
      }
    }
  },
  computed: {
    dialogVisible: {
      get() { return this.visible },
      set(v) { this.$emit('update:visible', v) }
    },
    isEdit() { return !!this.editRow }
  },
  watch: {
    visible(v) {
      if (v) {
        if (this.editRow) {
          this.form = Object.assign(this.emptyForm(), this.editRow)
          this.zccState = 'ok'; this.zccText = '编辑模式（订单号不可改）'
          // 编辑也拉取京巴士关联单，但只进右侧对比面板，不自动覆盖表单
          this.jbsRows = []
          this.fetchJbs(this.form.order_no, false)
        } else {
          this.form = this.emptyForm()
          this.jbsRows = []
          this.zccState = 'idle'; this.zccText = '待输入订单号'
          this.jbsState = 'idle'; this.jbsText = '待输入订单号'
        }
        this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
      }
    }
  },
  methods: {
    emptyForm() {
      return {
        id: null, shop_id: '', shop_name: '', order_no: '', goods_name: '',
        buy_order_no: '', express_no: '', express_company: '', resend_no: '', resend_company: '',
        type: '拒收', status: '待处理', urgency: '低', notified: '未通知', remark: ''
      }
    },
    onClosed() { this.$emit('closed') },
    onShopChange(val) {
      const s = this.shops.find(x => x.shop_id === val)
      this.form.shop_name = s ? s.shop_name : ''
    },
    async onOrderNoBlur() {
      if (this.isEdit) return
      const orderNo = (this.form.order_no || '').trim()
      if (!orderNo) return
      this.lookupLoading = true
      this.zccState = 'loading'; this.zccText = '查询中…'
      this.jbsState = 'loading'; this.jbsText = '查询中…'
      // 1) 智查查订单信息
      try {
        const res = await request.get('/ledger/lookup', { params: { orderNo } })
        if (res.data) {
          this.form.shop_id = res.data.shop_id || ''
          this.form.shop_name = res.data.shop_name || ''
          if (!this.form.goods_name) this.form.goods_name = res.data.goods_name || ''
          this.zccState = 'ok'; this.zccText = '已匹配 ' + (res.data.shop_name || '')
        } else {
          this.zccState = 'warn'; this.zccText = '未匹配到智查查订单'
        }
      } catch (e) {
        this.zccState = 'warn'; this.zccText = '查询失败'
      }
      // 2) 京巴士关联单（插件内容脚本桥接，启用插件即自动生效）；新增自动回填首条
      await this.fetchJbs(orderNo, true)
      this.lookupLoading = false
    },
    // 查询京巴士关联单 → 右侧快速复制面板；autofill=true 时(新增)回填表单空字段
    async fetchJbs(orderNo, autofill) {
      if (!orderNo) { this.jbsRows = []; return }
      this.jbsLoading = true
      this.jbsState = 'loading'; this.jbsText = '查询中…'
      const jbs = await ledgerLookup(orderNo)
      this.jbsLoading = false
      if (jbs.ok && jbs.rows && jbs.rows.length) {
        this.jbsRows = jbs.rows
        if (autofill) {
          const first = jbs.rows[0]
          if (!this.form.buy_order_no) this.form.buy_order_no = first.buy_order_id || ''
          if (!this.form.express_no) this.form.express_no = first.buy_express_id || ''
          if (!this.form.express_company) this.form.express_company = first.buy_express_company || ''
        }
        this.jbsState = 'ok'; this.jbsText = (autofill ? '已回填 ' : '已查询 ') + jbs.rows.length + ' 条关联单'
      } else if (jbs.ok && jbs.rows && !jbs.rows.length) {
        this.jbsRows = []
        this.jbsState = 'warn'; this.jbsText = '京巴士无此订单关联单'
      } else if (jbs.notLogin) {
        this.jbsRows = []
        this.jbsState = 'warn'; this.jbsText = '京巴士未登录'
      } else if (jbs.reason === 'noext') {
        this.jbsRows = []
        this.jbsState = 'idle'; this.jbsText = '未启用插件'
      } else {
        this.jbsRows = []
        const em = String(jbs.error || '')
        let hint = '桥接失败'
        if (/Receiving end does not exist|Could not establish connection/i.test(em)) hint = '插件未响应，请重新加载插件'
        else if (em) hint = '桥接失败: ' + em.slice(0, 40)
        this.jbsState = 'warn'; this.jbsText = hint
        console.warn('[ledger] 京巴士桥接失败:', jbs)
      }
    },
    // 快速复制（clipboard 优先，降级 execCommand）
    copyText(text) {
      const val = String(text || '')
      if (!val || val === '-') { this.$message.warning('无内容可复制'); return }
      const done = () => this.$message.success('已复制：' + val)
      const fail = () => this.$message.warning('复制失败，请手动复制')
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(done).catch(() => this.fallbackCopy(val, done, fail))
      } else this.fallbackCopy(val, done, fail)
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
    submit() {
      this.$refs.form.validate(async valid => {
        if (!valid) return
        this.saving = true
        try {
          const payload = Object.assign({}, this.form)
          if (this.isEdit) {
            await request.post('/ledger/edit', payload)
            this.$message.success('修改成功')
          } else {
            await request.post('/ledger/add', payload)
            this.$message.success('新增成功')
          }
          this.dialogVisible = false
          this.$emit('saved')
        } catch (e) {
          // 拦截器已提示
        } finally {
          this.saving = false
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.ledger-form {
  // 左右两栏等高，避免右栏短于表单时下方留白
  .ledger-body { display: flex; gap: 16px; align-items: stretch; }
  .ledger-main { flex: 1; min-width: 0; }
  .form-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 18px;
    .span-2 { grid-column: 1 / -1; }
  }
  // 输入框与行距收紧（mini 规格）
  .form-grid ::v-deep .el-form-item { margin-bottom: 12px; }
  .form-grid ::v-deep .el-form-item__label { font-size: 12px; line-height: 28px; padding-right: 6px; }
  .form-grid ::v-deep .el-input__inner { height: 28px; line-height: 28px; font-size: 12.5px; }
  // 通知方式：单选横排，比下拉更快点选、也不占整行空白
  .notify-radio ::v-deep .el-radio { margin-right: 18px; line-height: 28px; font-size: 12px; }
  .notify-radio ::v-deep .el-radio:last-child { margin-right: 0; }
  .notify-radio ::v-deep .el-radio__label { font-size: 12px; padding-left: 6px; }
  .lookup-tip {
    margin-top: 3px;
    font-size: 12px;
    color: #909399;
    line-height: 1.5;
    .dot {
      display: inline-block;
      width: 7px; height: 7px;
      border-radius: 50%;
      margin-right: 5px;
      background: #c0c4cc;
      &.ok { background: #67c23a; }
      &.warn { background: #e6a23c; }
      &.loading { background: #409eff; }
    }
  }
  // 桥接说明：放在右侧面板顶部，紧凑浅色条
  .bridge-box {
    margin-bottom: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    background: #f4f7ff;
    border: 1px solid rgba(74, 70, 201, .14);
    .bridge-title { font-size: 12px; font-weight: 600; color: #4a46c9; margin-bottom: 4px; i { margin-right: 3px; } }
    .bridge-row { display: flex; gap: 8px; }
    .bridge-tip { font-size: 11.5px; color: #7d88a0; line-height: 1.5; }
  }
  // 右侧京巴士快速复制对比面板
  .jbs-panel {
    width: 336px;
    flex-shrink: 0;
    background: #f8f9fc;
    border: 1px solid #ebeef5;
    border-radius: 10px;
    padding: 12px;
    max-height: 520px;
    overflow-y: auto;
    .jbs-panel-title { font-size: 13px; font-weight: 600; color: #6a4de8; i { margin-right: 4px; } }
    .jbs-panel-tip { margin: 4px 0 10px; font-size: 12px; color: #909399; line-height: 1.5; }
    .jbs-panel-empty { padding: 20px 0; text-align: center; font-size: 12px; color: #c0c4cc; }
    .jbs-row {
      background: #fff;
      border: 1px solid #ebeef5;
      border-radius: 8px;
      padding: 8px 10px;
      margin-bottom: 8px;
      .jbs-row-head { font-size: 12px; font-weight: 600; color: #303133; margin-bottom: 6px; }
      .jbs-kv { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; }
      .jbs-k { font-size: 12px; color: #909399; flex-shrink: 0; width: 56px; }
    }
  }
  .mono { font-family: Consolas, Monaco, monospace; font-size: 12px; }
  .copy-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border: 1px solid #e4e7ed;
    background: #f5f7fa;
    border-radius: 6px;
    cursor: pointer;
    color: #606266;
    max-width: 100%;
    transition: all .18s;
    .mono { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    i { font-size: 13px; color: #c0c4cc; transition: color .18s; }
    &:hover { border-color: #409eff; background: #ecf5ff; color: #409eff; i { color: #409eff; } }
    &:active { transform: scale(.97); }
  }
}
</style>

<!-- 弹窗骨架收紧：标题栏/内容区/底部间距压缩，弹窗更靠上更紧凑（dialog 挂载在 body 外层，需非 scoped 样式才能命中） -->
<style lang="scss">
.ledger-dialog {
  .el-dialog__header { padding: 14px 18px 10px; }
  .el-dialog__headerbtn { top: 15px; right: 14px; }
  .el-dialog__title { font-size: 16px; font-weight: 700; color: #23272f; }
  .el-dialog__body { padding: 6px 18px 10px; }
  .el-dialog__footer { padding: 10px 18px 14px; border-top: 1px solid #f0f2f5; }
}
</style>