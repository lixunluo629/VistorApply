<template>
  <div class="visitor-list-page">
    <!-- 头部 -->
    <header class="page-header">
      <h1 class="page-title">我的访客申请列表</h1>
      <!-- 返回申请页按钮 -->
      <button class="back-btn" @click="$router.push('/apply')">创建申请</button>
    </header>

    <!-- 列表区域 -->
    <div class="list-container">
      <!-- 加载中 -->
      <div class="loading" v-if="isLoading">加载中...</div>
      <!-- 空数据 -->
      <div class="empty" v-if="!isLoading && list.length === 0">暂无申请记录</div>
      <!-- 卡片列表：使用网格布局 -->
      <div class="card-list" v-if="!isLoading && list.length > 0">
        <div class="apply-card" v-for="item in list" :key="item.id" @click="$router.push(`/detail/${item.no}`)">
          <!-- 卡片头部：申请编号 + 状态标签组 -->
          <div class="card-header">
            <span class="apply-no">申请编号：{{ item.no }}</span>
            <div class="status-group">
              <span :class="['status-tag', `status-${item.status}`]">
                {{ item.status_label || statusMap[item.status] }}
              </span>
              <span class="visiting-status-tag">
                {{ item.visiting_status_label }}
              </span>
            </div>
          </div>

          <!-- 卡片内容：访客及拜访信息 -->
          <div class="card-content">
            <div class="info-item">
              <span class="label">访客姓名：</span>
              <span class="value">{{ item.visitor_name }}</span>
            </div>
            <div class="info-item">
              <span class="label">申请日期：</span>
              <span class="value">{{ formatDateTime(item.create_date) }}</span>
            </div>
            <div class="info-item">
              <span class="label">拜访时间：</span>
              <span class="value">{{ formatDateTime(item.time_visit) }} 至 {{ formatDateTime(item.time_leave) }}</span>
            </div>
            <div class="info-item">
              <span class="label">来访事由：</span>
              <span class="value">{{ item.reason || '未填写' }}</span>
            </div>
          </div>

          <!-- 卡片底部：查看详情提示 -->
          <div class="card-footer">
            <span class="detail-text">点击查看详情</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {ref, onMounted} from 'vue'
import {getVisitorApplyList} from '@/api/visitor'
import { formatDateTime } from '@/utils/date'

// 响应式数据
const isLoading = ref(false)
const list = ref([])

// 状态映射（兜底：接口未返回status_label时使用）
const statusMap = {
  pending: '审批中',
  approved: '已通过',
  rejected: '已拒绝',
  expired: '已过期'
}

// 获取申请列表
const fetchList = async () => {
  isLoading.value = true
  try {
    const res = await getVisitorApplyList()
    list.value = res || []
  } catch (error) {
    alert('获取列表失败：' + error.message)
  } finally {
    isLoading.value = false
  }
}

// 页面加载时获取列表
onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.visitor-list-page {
  min-height: 100vh;
  background-color: #f8f9fa;
  font-size: 14px;
  color: #333;
  padding-bottom: 20px;
}

/* 头部样式 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px !important;
  background-color: #2c64c8;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.page-title {
  margin: 0;
  font-size: 18px !important;
  font-weight: 600;
}

.back-btn {
  padding: 6px 12px;
  background-color: #fff;
  color: #2c64c8;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s ease;
}

.back-btn:hover {
  background-color: #f0f7ff;
}

/* 列表容器 */
.list-container {
  padding: 0 20px;
}

.loading, .empty {
  text-align: center;
  padding: 50px 0;
  color: #999;
  font-size: 16px;
}

/* 卡片列表：网格布局，适配多列 */
.card-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

/* 申请卡片样式 */
.apply-card {
  background-color: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: box-shadow 0.3s ease, transform 0.2s ease;
}

.apply-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px); /* 轻微上浮，提升交互感 */
}

/* 卡片头部 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f5f5f5;
}

.apply-no {
  font-size: 14px;
  color: #666;
  font-weight: 500;
  white-space: nowrap;
}

/* 状态标签组 */
.status-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* 申请状态标签 */
.status-tag {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.status-pending {
  background-color: #fff7e6;
  color: #ff9800;
}

.status-approved {
  background-color: #e8f5e9;
  color: #4caf50;
}

.status-rejected {
  background-color: #ffebee;
  color: #f44336;
}

.status-expired {
  background-color: #f5f5f5;
  color: #757575;
}

/* 拜访状态标签 */
.visiting-status-tag {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  background-color: #e3f2fd;
  color: #2196f3;
}

/* 卡片内容 */
.card-content {
  margin-bottom: 15px;
}

.info-item {
  display: flex;
  margin-bottom: 10px;
  line-height: 1.5;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-item .label {
  width: 80px;
  color: #999;
  flex-shrink: 0;
}

.info-item .value {
  color: #333;
  flex: 1;
  word-break: break-all; /* 防止长文本溢出 */
}

/* 卡片底部 */
.card-footer {
  padding-top: 10px;
  border-top: 1px solid #f5f5f5;
  text-align: right;
}

.detail-text {
  font-size: 12px;
  color: #2c64c8;
}

/* 响应式适配 */
@media (max-width: 768px) {
  .page-header {
    padding: 10px 15px;
  }

  .page-title {
    font-size: 16px;
  }

  .list-container {
    padding: 0 15px;
  }

  .card-list {
    grid-template-columns: 1fr; /* 移动端单列显示 */
    gap: 15px;
  }

  .apply-card {
    padding: 15px;
  }

  .info-item .label {
    width: 70px;
  }
}
</style>