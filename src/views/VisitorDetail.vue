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

        <!-- 访客信息 -->
        <div class="info-card">
          <h3 class="card-title">访客信息</h3>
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

        <!-- 拜访信息 -->
        <div class="info-card">
          <h3 class="card-title">拜访信息</h3>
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

        <!-- 申请信息 -->
        <div class="info-card">
          <h3 class="card-title">申请信息</h3>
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
    console.log('详情数据：', res)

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
.visitor-detail-page {
  min-height: 100vh;
  background-color: #f8f9fa;
  font-size: 14px;
  color: #333;
}

.page-header {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background-color: #2c64c8;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.back-btn {
  padding: 6px 12px;
  background-color: transparent;
  color: #fff;
  border: 1px solid #fff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  margin-right: 15px;
}

.back-btn:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.detail-container {
  padding: 20px;
}

.loading {
  text-align: center;
  padding: 50px 0;
  color: #999;
  font-size: 16px;
}

.detail-content {
  max-width: 800px;
  margin: 0 auto;
}

/* 二维码/状态区域 */
.qrcode-section {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 30px 0;
  position: relative;
}

.qrcode-container {
  position: relative;
}

.qrcode-img {
  width: 200px;
  height: 200px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
}

.qrcode-placeholder {
  width: 200px;
  height: 200px;
  border: 1px dashed #e0e0e0;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  color: #999;
}

.expired-tag {
  position: absolute;
  top: -10px;
  right: -10px;
  background-color: #f44336;
  color: #fff;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: bold;
}

.status-container {
  display: flex;
  justify-content: center;
  align-items: center;
}

.status-icon {
  width: 200px;
  height: 200px;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 24px;
  font-weight: bold;
}

.status-icon.pending {
  background-color: #fff7e6;
  color: #ff9800;
  border: 2px solid #ff9800;
}

.status-icon.rejected {
  background-color: #ffebee;
  color: #f44336;
  border: 2px solid #f44336;
}

.status-icon.approved {
  background-color: #e8f5e9;
  color: #4caf50;
  border: 2px solid #4caf50;
}

/* 信息卡片 */
.info-card {
  background-color: #fff;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.card-title {
  margin: 0 0 15px 0;
  font-size: 16px;
  font-weight: 500;
  color: #2c64c8;
  border-bottom: 1px solid #f5f5f5;
  padding-bottom: 8px;
}

.info-item {
  display: flex;
  margin-bottom: 10px;
  line-height: 1.5;
}

.label {
  width: 100px;
  color: #666;
  flex-shrink: 0;
}

.value {
  //flex: 1;
  color: #333;
}

.status-tag {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.status-tag.pending {
  background-color: #fff7e6;
  color: #ff9800;
}

.status-tag.approved {
  background-color: #e8f5e9;
  color: #4caf50;
}

.status-tag.rejected {
  background-color: #ffebee;
  color: #f44336;
}
</style>