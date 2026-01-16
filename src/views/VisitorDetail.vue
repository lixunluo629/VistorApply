<template>
  <div class="visitor-detail-page">
    <!-- 头部 -->
    <header class="page-header">
      <button class="back-btn" @click="$router.back()">← 返回列表</button>
      <h1 class="page-title">申请详情</h1>
    </header>

    <!-- 详情区域 -->
    <div class="detail-container">
      <!-- 加载中 -->
      <div class="loading" v-if="isLoading">加载中...</div>
      <!-- 详情内容 -->
      <div v-if="!isLoading && detail" class="detail-content">
        <!-- 核心状态/二维码区域 -->
        <div class="qrcode-section">
          <!-- 1. 已通过（含过期）：显示本地生成的二维码 -->
          <div v-if="detail.status === 'approved'" class="qrcode-container">
            <!-- 本地生成的二维码（base64格式） -->
            <img v-if="qrcodeBase64" :src="qrcodeBase64" alt="访客二维码" class="qrcode-img">
            <!-- 二维码生成中占位 -->
            <div v-else class="qrcode-placeholder">二维码生成中...</div>
            <!-- 过期标识 -->
            <div class="expired-tag" v-if="isExpired">已过期</div>
          </div>

          <!-- 2. 审批中/已拒绝：显示状态 -->
          <div v-else class="status-container">
            <div class="status-icon" :class="detail.status">
              {{ statusMap[detail.status] || '未知状态' }}
            </div>
          </div>
        </div>

        <!-- 拜访信息（可折叠） -->
        <div class="info-card foldable-card">
          <div class="card-header" @click="toggleFold('visit')">
            <h3 class="card-title">拜访信息</h3>
            <span class="fold-icon">{{ foldStatus.visit ? '▲' : '▼' }}</span>
          </div>
          <div class="card-body" :class="{ folded: foldStatus.visit }">
            <div class="info-item">
              <span class="label">拜访人：</span>
              <span class="value">{{ detail.interviewee || '未知' }}（{{ detail.host_department || '未知部门' }}）</span>
            </div>
            <div class="info-item">
              <span class="label">拜访区域：</span>
              <span class="value">{{ detail.area_names || '未选择' }}</span>
            </div>
            <div class="info-item">
              <span class="label">拜访时间：</span>
              <span class="value">{{ formatDateTime(detail.plan_visit_time) }} 至 {{ formatDateTime(detail.plan_leave_time) }}</span>
            </div>
            <div class="info-item">
              <span class="label">来访事由：</span>
              <span class="value">{{ detail.reason || '未选择' }}</span>
            </div>
            <div class="info-item">
              <span class="label">车牌号：</span>
              <span class="value">{{ detail.vehicle_list?.join('、') || '未填写' }}</span>
            </div>
            <div class="info-item">
              <span class="label">备注：</span>
              <span class="value">无</span>
            </div>
          </div>
        </div>

        <!-- 访客信息（可折叠） -->
        <div class="info-card foldable-card">
          <div class="card-header" @click="toggleFold('visitor')">
            <h3 class="card-title">访客信息</h3>
            <span class="fold-icon">{{ foldStatus.visitor ? '▲' : '▼' }}</span>
          </div>
          <div class="card-body" :class="{ folded: foldStatus.visitor }">
            <div class="info-item">
              <span class="label">访客姓名：</span>
              <span class="value">{{ detail.visitor_name }}</span>
            </div>
            <div class="info-item">
              <span class="label">手机号：</span>
              <span class="value">{{ detail.visitor_phone }}</span>
            </div>
            <div class="info-item">
              <span class="label">身份证号：</span>
              <span class="value">{{ detail.visitor_idcard || '未填写' }}</span>
            </div>
            <div class="info-item">
              <span class="label">访客单位：</span>
              <span class="value">{{ detail.visitor_company }}</span>
            </div>
            <div class="info-item">
              <span class="label">来访人数：</span>
              <span class="value">{{ detail.num_visitor }} 人</span>
            </div>
          </div>
        </div>

        <!-- 申请信息（可折叠） -->
        <div class="info-card foldable-card">
          <div class="card-header" @click="toggleFold('apply')">
            <h3 class="card-title">申请信息</h3>
            <span class="fold-icon">{{ foldStatus.apply ? '▲' : '▼' }}</span>
          </div>
          <div class="card-body" :class="{ folded: foldStatus.apply }">
            <div class="info-item">
              <span class="label">申请编号：</span>
              <span class="value">{{ detail.no || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="label">申请日期：</span>
              <span class="value">{{ formatDateTime(detail.apply_time) || '未知' }}</span>
            </div>
            <div class="info-item">
              <span class="label">申请状态：</span>
              <span class="value status-tag" :class="detail.status">{{ statusMap[detail.status] || '未知状态' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import QRCode from 'qrcode' // 导入本地二维码生成库
import { getVisitorApplyDetail } from '@/api/visitor'
import { formatDateTime } from '@/utils/date'

// ========== 路由参数获取 ==========
const route = useRoute()
// 兼容路径参数（/detail/202512110002）和query参数（/detail?no=202512110002）
const applyNo = route.query.no || route.params.no

// ========== 响应式数据 ==========
const isLoading = ref(false) // 加载状态
const detail = ref(null) // 详情数据
const qrcodeBase64 = ref('') // 存储本地生成的二维码base64
// 新增：折叠状态管理（默认全部展开）
const foldStatus = ref({
  visitor: false, // 访客信息：false=展开，true=折叠
  visit: false,   // 拜访信息：false=展开，true=折叠
  apply: false    // 申请信息：false=展开，true=折叠
})

// ========== 状态映射（和后端约定） ==========
const statusMap = {
  pending: '审批中',
  approved: '已通过',
  rejected: '已拒绝'
}

// ========== 计算属性：判断二维码是否过期 ==========
const isExpired = computed(() => {
  if (!detail.value || detail.value.status !== 'approved' || !detail.value.plan_leave_time) {
    return false
  }
  // 对比当前时间和计划离开时间
  return new Date() > new Date(detail.value.plan_leave_time)
})

// ========== 新增：切换折叠状态方法 ==========
const toggleFold = (type) => {
  foldStatus.value[type] = !foldStatus.value[type]
}

// ========== 核心：本地生成二维码 ==========
const generateQrcode = async (content) => {
  try {
    // 清空之前的二维码
    qrcodeBase64.value = ''
    // 生成二维码：返回base64格式，设置宽度200px，容错级别H（最高）
    const base64 = await QRCode.toDataURL(content, {
      width: 200,
      errorCorrectionLevel: 'H' // 容错级别：L/M/Q/H（H最高，适合远距离扫描）
    })
    qrcodeBase64.value = base64
  } catch (error) {
    // console.error('二维码生成失败：', error)
    alert('二维码生成失败，请重试')
  }
}

// ========== 获取详情数据 ==========
const fetchDetail = async () => {
  // 校验申请编号
  if (!applyNo) {
    alert('申请编号不能为空')
    return
  }

  isLoading.value = true
  try {
    // 调用详情接口
    const res = await getVisitorApplyDetail({no: applyNo})
    detail.value = res
    // console.log('详情数据：', res)

    // 补充：若后端未返回status字段，临时设置（需和后端确认状态来源）
    if (!detail.value.status) {
      detail.value.status = 'approved' // 示例：默认设为已通过
    }

    // 生成二维码：内容为申请编号（可扩展添加更多信息）
    // 扩展示例：`访客申请编号：${res.no}\n访客姓名：${res.visitor_name}\n拜访时间：${res.plan_visit_time}`
    const qrcodeContent = `访客申请编号：${res.no}`
    await generateQrcode(qrcodeContent)

  } catch (error) {
    alert('获取详情失败：' + error.message)
  } finally {
    isLoading.value = false
  }
}

// ========== 页面挂载时执行 ==========
onMounted(() => {
  fetchDetail()
})
</script>

<style scoped>
@import '@/assets/static/css/detail.css';


</style>