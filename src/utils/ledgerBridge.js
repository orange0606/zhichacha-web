/**
 * 台账 ↔ 插件 桥接（postMessage 版）。
 * 插件内容脚本 ledger-bridge.js 注入到本网页源后自动中转，无需 externally_connectable / 插件ID。
 * 未启用插件时请求超时，返回 reason:'noext'。
 */
const EXT_SRC = 'zcc-ledger-ext'
const PAGE_SRC = 'zcc-ledger-page'

let bridgeReady = false
window.addEventListener('message', e => {
  if (e.source === window && e.data && e.data.source === EXT_SRC && e.data.ready) bridgeReady = true
})

export function isBridgeReady() { return bridgeReady }

function call(type, orderNo) {
  return new Promise(resolve => {
    const reqId = 'r' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)
    const handler = e => {
      if (e.source !== window || !e.data || e.data.source !== EXT_SRC || e.data.reqId !== reqId) return
      window.removeEventListener('message', handler)
      clearTimeout(timer)
      resolve(e.data.payload || { ok: false, error: '插件无响应' })
    }
    window.addEventListener('message', handler)
    const timer = setTimeout(() => {
      window.removeEventListener('message', handler)
      resolve({ ok: false, reason: 'noext', error: '未启用智查查插件或插件未重载' })
    }, 8000)
    window.postMessage({ source: PAGE_SRC, type, orderNo, reqId }, '*')
  })
}

export function ledgerLookup(orderNo) { return call('ZCC_LEDGER_LOOKUP', orderNo) }
export function pddEmbedOn() { return call('ZCC_LEDGER_PDD_ON') }
export function pddEmbedOff() { return call('ZCC_LEDGER_PDD_OFF') }