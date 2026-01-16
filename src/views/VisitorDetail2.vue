<template>
  <div class="visitor-detail-page">
    <!-- 头部（简化：去掉返回列表，适配公开访问场景） -->
    <header class="page-header">
      <h1 class="page-title">访客申请详情</h1>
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
      <!-- 加载失败/无参数 -->
      <div v-if="!isLoading && !detail" class="error-tip">
        {{ applyCode ? '暂无相关申请信息，请检查链接是否正确' : '缺少申请编号，请检查访问链接' }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import QRCode from 'qrcode' // 导入本地二维码生成库
import axios from 'axios' // 直接使用原生axios，不依赖带token的封装

// ========== 日期格式化工具 ==========
const formatDateTime = (dateStr) => {
  if (!dateStr) return '未知'
  try {
    const date = new Date(dateStr)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hours}:${minutes}`
  } catch (error) {
    return dateStr
  }
}

// ========== 路由参数获取（适配 /apply/detail2/${code} 路径） ==========
const route = useRoute()
// 从路径参数中获取 code（链接格式：/apply/detail2/123456 → code=123456）
const applyCode = route.params.code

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
    console.error('二维码生成失败：', error)
  }
}

// ========== 获取详情数据（无token版，使用applyCode请求） ==========
const fetchDetail = async () => {
  // 校验申请编号（code）
  if (!applyCode) {
    isLoading.value = false
    return
  }

  isLoading.value = true
  try {
    // 直接使用axios请求公开接口（替换为你的新接口地址）
    // 关键：不携带任何token，直接请求，参数为applyCode
    const response = await axios.post('/api/public/visitor/detail2', { // 适配新接口地址
      code: applyCode
    })

    // 适配后端返回格式（根据你的新接口调整）
    const res = response.data.result
    if (res.code === 0 && res.data) {
      detail.value = res.data
    } else {
      detail.value = null
    }
    // console.log('公开详情数据：', res)

    // 补充：若后端未返回status字段，临时设置
    if (detail.value && !detail.value.status) {
      detail.value.status = 'approved' // 示例：默认设为已通过
    }

    // 生成二维码：内容为申请编号/code（可扩展添加更多信息）
    if (detail.value) {
      const qrcodeContent = `访客申请码：${applyCode}` // 用code生成二维码
      await generateQrcode(qrcodeContent)
    }

  } catch (error) {
    console.error('获取公开详情失败：', error)
    detail.value = null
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

/* 原页面专属样式（如果有），比如保留返回按钮的样式微调 */
.page-header {
  justify-content: flex-start; /* 原页面标题居左，因为有返回按钮 */
}
</style>