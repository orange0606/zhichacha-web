/**
 * 智查查前端全局配置
 * 集中管理外部链接等可配置项，方便后期维护
 */
const APP_CONFIG = {
  // 京东商家后台订单列表页
  JD_ORDER_LIST_URL: 'https://shop.jd.com/jdm/trade/orders/order-list?tabType=allOrders',
  // 京东订单详情页（拼接orderId）
  JD_ORDER_DETAIL_URL: 'https://shop.jd.com/jdm/trade/orders/order-details?orderId=',
  // 京巴士物流同步页
  JBS_EXPRESS_URL: 'https://pay.jingbashi.com/back.php/order/status?ref=addtabs',
  // 台账「京巴士自动回填」所用插件ID（externally_connectable）；留空则可在弹窗内手动填写并记住
  LEDGER_EXTENSION_ID: '',
}

export default APP_CONFIG
