<template>
  <div class="visitor-apply-page">
    <!-- 头部导航 -->
    <header class="page-header">
      <h1 class="page-title">访客申请</h1>
      <!-- 新增跳转到列表的按钮 -->
      <button class="list-btn" @click="$router.push('/list')">我的申请</button>
    </header>

    <!-- 表单区域 -->
    <form class="apply-form" @submit.prevent="handleSubmit">
      <!-- 访客姓名 -->
      <div class="form-item">
        <label class="form-label">访客姓名<span class="required">*</span></label>
        <input type="text" v-model="form.visitorName" placeholder="请填写" class="form-input" required>
      </div>

      <!-- 手机号 -->
      <div class="form-item">
        <label class="form-label">手机号<span class="required">*</span></label>
        <input type="tel" v-model="form.phone" placeholder="请填写" class="form-input" required>
        <div class="validation-text" v-if="phoneError">{{ phoneError }}</div>
      </div>

      <!-- 身份证号 -->
      <div class="form-item">
        <label class="form-label">身份证号</label>
        <input type="text" v-model="form.idCard" placeholder="请填写" class="form-input" @blur="validateIdCard">
        <div class="validation-text" v-if="idCardError">{{ idCardError }}</div>
      </div>

      <!-- 访客单位 -->
      <div class="form-item">
        <label class="form-label">访客单位<span class="required">*</span></label>
        <input type="text" v-model="form.visitorUnit" placeholder="请填写" class="form-input" required>
      </div>

      <!-- 拜访人 - 单选搜索选择组件 -->
      <div class="form-item">
        <label class="form-label">拜访人<span class="required">*</span></label>
        <div class="search-select-container" ref="visitorSelect">
          <!-- 搜索输入框 -->
          <input
              type="text"
              v-model="visitorSearchKeyword"
              :placeholder="selectedVisitor.name ? selectedVisitor.name : '请输入姓名/拼音搜索拜访人'"
              class="form-input search-input"
              @input="handleVisitorSearchInput"
              @click="toggleVisitorDropdown"
          >

          <!-- 下拉选项列表 -->
          <div class="dropdown-list" v-show="showVisitorDropdown && visitorList.length > 0">
            <div
                class="dropdown-item"
                v-for="(item, index) in visitorList"
                :key="item.id || index"
                @click="selectVisitor(item)"
                :class="{ active: item.id === form.visitor }"
            >
              {{ item.name }} - {{ item.department }}
            </div>
          </div>

          <!-- 无结果提示 -->
          <div class="dropdown-empty" v-show="showVisitorDropdown && visitorList.length === 0 && visitorSearchKeyword">
            暂无匹配的拜访人
          </div>

          <!-- 加载中提示 -->
          <div class="dropdown-loading" v-show="showVisitorDropdown && isVisitorLoading">
            加载中...
          </div>
        </div>
      </div>

      <!-- 拜访区域 - 多选搜索选择组件 -->
      <div class="form-item">
        <label class="form-label">拜访区域<span class="required">*</span></label>
        <div class="search-select-container" ref="areaSelect">
          <!-- 多选标签 + 搜索输入框 -->
          <div class="multi-select-input">
            <!-- 已选中的区域标签 -->
            <div
                class="selected-tag"
                v-for="(item, index) in selectedAreas"
                :key="item.id || index"
            >
              {{ item.name }}
              <button type="button" class="tag-close" @click.stop="removeAreaTag(item)">×</button>
            </div>
            <!-- 搜索输入框 -->
            <input
                type="text"
                v-model="areaSearchKeyword"
                placeholder="请输入区域名称搜索"
                class="form-input search-input multi-input"
                @input="handleAreaSearchInput"
                @click="toggleAreaDropdown"
            >
          </div>

          <!-- 下拉选项列表 -->
          <div class="dropdown-list" v-show="showAreaDropdown && areaList.length > 0">
            <div
                class="dropdown-item"
                v-for="(item, index) in areaList"
                :key="item.id || index"
                @click="toggleAreaSelection(item)"
                :class="{ active: isAreaSelected(item.id) }"
            >
              <input type="checkbox" :checked="isAreaSelected(item.id)" class="multi-checkbox">
              {{ item.name }}
            </div>
          </div>

          <!-- 无结果提示 -->
          <div class="dropdown-empty" v-show="showAreaDropdown && areaList.length === 0 && areaSearchKeyword">
            暂无匹配的拜访区域
          </div>

          <!-- 加载中提示 -->
          <div class="dropdown-loading" v-show="showAreaDropdown && isAreaLoading">
            加载中...
          </div>
        </div>
      </div>

      <!-- 到访时间 -->
      <div class="form-item">
        <label class="form-label">到访时间<span class="required">*</span></label>
        <input type="datetime-local" v-model="form.arriveTime" class="form-input" required>
      </div>

      <!-- 离开时间 -->
      <div class="form-item">
        <label class="form-label">离开时间<span class="required">*</span></label>
        <input type="datetime-local" v-model="form.leaveTime" class="form-input" required>
      </div>

      <!-- 来访人数 -->
      <div class="form-item">
        <label class="form-label">来访人数<span class="required">*</span></label>
        <input type="number" v-model="form.visitorCount" placeholder="请填写" class="form-input" required min="1">
      </div>

      <!-- 来访事由 - 对接接口数据 -->
      <div class="form-item">
        <label class="form-label">来访事由<span class="required">*</span></label>
        <div class="select-container">
          <select v-model="form.visitReason" class="form-select" required>
            <option value="" disabled>请选择</option>
            <option
                v-for="(item, index) in reasonList"
                :key="item.id || index"
                :value="item.value || item.id"
            >
              {{ item.name }}
            </option>
          </select>
          <!-- 加载中提示 -->
          <div class="select-loading" v-show="isReasonLoading">
            加载中...
          </div>
        </div>
      </div>

      <!-- 照片上传 -->
      <div class="form-item">
        <label class="form-label">照片</label>
        <div class="upload-container">
          <button type="button" class="upload-btn" @click="triggerFileInput">+</button>
          <input type="file" ref="fileInput" accept="image/*" @change="handleImageUpload" class="file-input">

          <!-- 预览已上传的图片 -->
          <div class="preview-container" v-if="uploadedImage">
            <img :src="uploadedImage" alt="访客照片" class="preview-image">
            <button type="button" class="remove-img-btn" @click="removeImage">×</button>
          </div>
        </div>
      </div>

      <!-- 车辆信息 -->
      <!-- 车牌号列表 -->
      <div class="plate-numbers-container">
        <!-- 初始车牌号输入框 -->
        <div class="plate-item" v-for="(plate, plateIndex) in form.plateNumbers" :key="plateIndex">
          <label class="form-label plate-label">
            车牌号
            <span v-if="form.plateNumbers.length >= 2" class="plate-seq">
              {{ plateIndex + 1 }}
            </span>
          </label>
          <div class="plate-input-group">
            <!-- 第1框：省份简称选择 -->
            <div
                class="plate-char-input province-input"
                @click.stop="openProvinceKeyboard(plateIndex)"
                :class="{ empty: !plate.province }"
            >
              {{ plate.province || '选' }}
            </div>

            <!-- 第2框：仅字母（城市代号） -->
            <input
                type="text"
                v-model="plate.plateChars[0]"
                class="plate-char-input letter-only"
                placeholder="A"
                maxlength="1"
                @input="filterLetterOnly($event, plateIndex, 0)"
                data-plate="{{ plateIndex }}"
                data-char="0"
            >

            <!-- 第3-8框：数字+字母（车牌后缀） -->
            <input
                type="text"
                v-model="plate.plateChars[1]"
                class="plate-char-input num-letter"
                placeholder="0"
                maxlength="1"
                @input="filterLetterNumber($event, plateIndex, 1)"
                data-plate="{{ plateIndex }}"
                data-char="1"
            >
            <input
                type="text"
                v-model="plate.plateChars[2]"
                class="plate-char-input num-letter"
                placeholder="0"
                maxlength="1"
                @input="filterLetterNumber($event, plateIndex, 2)"
                data-plate="{{ plateIndex }}"
                data-char="2"
            >
            <input
                type="text"
                v-model="plate.plateChars[3]"
                class="plate-char-input num-letter"
                placeholder="0"
                maxlength="1"
                @input="filterLetterNumber($event, plateIndex, 3)"
                data-plate="{{ plateIndex }}"
                data-char="3"
            >
            <input
                type="text"
                v-model="plate.plateChars[4]"
                class="plate-char-input num-letter"
                placeholder="0"
                maxlength="1"
                @input="filterLetterNumber($event, plateIndex, 4)"
                data-plate="{{ plateIndex }}"
                data-char="4"
            >
            <input
                type="text"
                v-model="plate.plateChars[5]"
                class="plate-char-input num-letter"
                placeholder="0"
                maxlength="1"
                @input="filterLetterNumber($event, plateIndex, 5)"
                data-plate="{{ plateIndex }}"
                data-char="5"
            >
            <input
                type="text"
                v-model="plate.plateChars[6]"
                class="plate-char-input num-letter"
                placeholder="0"
                maxlength="1"
                @input="filterLetterNumber($event, plateIndex, 6)"
                data-plate="{{ plateIndex }}"
                data-char="6"
            >
            <!-- 多于一行时显示删除按钮 -->
            <button
                type="button"
                class="remove-plate-btn"
                @click="removePlateNumber(index)"
                v-if="form.plateNumbers.length > 1"
            >
              ×
            </button>
          </div>
        </div>
      </div>

      <!-- 添加明细按钮 -->
      <div class="form-item">
        <button type="button" class="add-detail-btn" @click="addPlateNumber">+ 添加车牌号</button>
      </div>

      <!-- 备注 -->
      <div class="form-item">
        <label class="form-label">备注</label>
        <textarea v-model="form.remark" placeholder="请填写" class="form-textarea"></textarea>
      </div>

      <!-- 提交按钮 -->
      <div class="form-item submit-section">
        <button type="submit" class="submit-btn">提交申请</button>
      </div>
    </form>

    <!-- 底部省份输入法弹窗（核心新增） -->
    <div class="province-keyboard" v-show="provincePopup.show">
      <div class="keyboard-header">
        <span>选择省份简称</span>
        <button class="close-btn" @click="closeProvinceKeyboard">×</button>
      </div>
      <div class="keyboard-body">
        <div class="province-grid">
          <div
              class="province-key"
              v-for="province in provinceList"
              :key="province.code"
              @click="selectProvince(province.code)"
          >
            {{ province.code }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {ref, reactive, onMounted, onBeforeUnmount, watch} from 'vue';
import { searchContact, getFormArea, getFormReason, submitApply } from '@/api/visitor'

// 表单数据
const form = reactive({
  visitorName: '',
  phone: '',
  idCard: '',
  visitorUnit: '',
  visitor: '', // 拜访人ID（单选）
  visitAreas: [], // 拜访区域IDs（多选）
  arriveTime: '',
  leaveTime: '',
  visitorCount: '',
  visitReason: '', // 来访事由值（对接接口返回的value/id）
  // 车牌号结构：[{ province: '', plateChars: ['', '', '', '', '', '', '', ''] }, ...]
  plateNumbers: [{
    province: '', // 省份简称
    plateChars: ['', '', '', '', '', '', ''] // 7位字符：[城市字母, 后缀1, 后缀2, ..., 后缀6]
  }],
  remark: ''
});

// 响应式变量
const uploadedImage = ref(null);
const phoneError = ref('');
const idCardError = ref('');

// 拜访人搜索相关
const visitorSearchKeyword = ref('');
const visitorList = ref([]); // 存储请求结果（全量/搜索）
const selectedVisitor = ref({});
const showVisitorDropdown = ref(false);
const isVisitorLoading = ref(false);
let visitorSearchTimer = null;
const visitorInited = ref(false); // 标记是否已初始化全量

// 拜访区域搜索相关
const areaSearchKeyword = ref('');
const areaList = ref([]); // 存储请求结果（全量/搜索）
const selectedAreas = ref([]);
const showAreaDropdown = ref(false);
const isAreaLoading = ref(false);
let areaSearchTimer = null;
const areaInited = ref(false); // 标记是否已初始化全量

// 来访事由相关（核心修改）
const reasonList = ref([]); // 存储接口返回的来访事由列表
const isReasonLoading = ref(false); // 来访事由加载状态
const reasonInited = ref(false); // 标记是否已初始化

// 模板引用
const visitorSelect = ref(null);
const areaSelect = ref(null);
const fileInput = ref(null);

// 验证手机号
const validatePhone = () => {
  const phoneReg = /^1[3-9]\d{9}$/;
  if (form.phone && !phoneReg.test(form.phone)) {
    phoneError.value = '请输入有效的手机号';
    return false;
  }
  phoneError.value = '';
  return true;
};

// 验证身份证号
const validateIdCard = () => {
  if (!form.idCard) return true;
  const idCardReg = /(^\d{18}$)|(^\d{17}(\d|X|x)$)/;
  if (!idCardReg.test(form.idCard)) {
    idCardError.value = '请输入有效的18位身份证号';
    return false;
  }
  idCardError.value = '';
  return true;
};

// 触发文件选择框
const triggerFileInput = () => {
  fileInput.value?.click();
};

// 处理图片上传
const handleImageUpload = (e) => {
  const file = e.target.files[0];
  if (file) {
    if (!file.type.startsWith('image/')) {
      alert('请上传图片文件');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('图片大小不能超过5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      uploadedImage.value = event.target.result;
    };
    reader.readAsDataURL(file);
  }
};

// 移除已上传的图片
const removeImage = () => {
  uploadedImage.value = null;
  if (fileInput.value) {
    fileInput.value.value = '';
  }
};

// 添加车牌号输入行
// ========== 新增：全国车牌简称数据 ==========
const provinceList = ref([
  { code: '京', name: '北京市' },
  { code: '粤', name: '广东省' },
  { code: '沪', name: '上海市' },
  { code: '港', name: '香港特别行政区' },
  { code: '澳', name: '澳门特别行政区' },
  { code: '台', name: '台湾省' },
  { code: '津', name: '天津市' },
  { code: '渝', name: '重庆市' },
  { code: '冀', name: '河北省' },
  { code: '晋', name: '山西省' },
  { code: '蒙', name: '内蒙古自治区' },
  { code: '辽', name: '辽宁省' },
  { code: '吉', name: '吉林省' },
  { code: '黑', name: '黑龙江省' },
  { code: '苏', name: '江苏省' },
  { code: '浙', name: '浙江省' },
  { code: '皖', name: '安徽省' },
  { code: '闽', name: '福建省' },
  { code: '赣', name: '江西省' },
  { code: '鲁', name: '山东省' },
  { code: '豫', name: '河南省' },
  { code: '鄂', name: '湖北省' },
  { code: '湘', name: '湖南省' },
  { code: '桂', name: '广西壮族自治区' },
  { code: '琼', name: '海南省' },
  { code: '川', name: '四川省' },
  { code: '贵', name: '贵州省' },
  { code: '云', name: '云南省' },
  { code: '藏', name: '西藏自治区' },
  { code: '陕', name: '陕西省' },
  { code: '甘', name: '甘肃省' },
  { code: '青', name: '青海省' },
  { code: '宁', name: '宁夏回族自治区' },
  { code: '新', name: '新疆维吾尔自治区' },
]);
// 全局弹窗控制（核心：模拟输入法）
const provincePopup = reactive({
  show: false,        // 弹窗是否显示
  currentPlateIndex: -1 // 当前操作的车牌号行索引
});

// 添加车牌号行
const addPlateNumber = () => {
  form.plateNumbers.push({
    province: '',
    plateChars: ['', '', '', '', '', '', '', '']
  });
};

// 移除车牌号行
const removePlateNumber = (index) => {
  if (form.plateNumbers.length <= 1) return;
  form.plateNumbers.splice(index, 1);
};
// 打开省份输入法弹窗
const openProvinceKeyboard = (plateIndex) => {
  provincePopup.currentPlateIndex = plateIndex;
  provincePopup.show = true;
};


// 选择省份并关闭弹窗
const selectProvince = (provinceCode) => {
  if (provincePopup.currentPlateIndex === -1) return;
  const currentPlateIndex = provincePopup.currentPlateIndex;
  form.plateNumbers[provincePopup.currentPlateIndex].province = provinceCode;
  provincePopup.show = false;
  // 微任务中聚焦第2框（charIndex=0）
  setTimeout(() => {
    focusNextPlateInput(currentPlateIndex, -1); // 传入 -1，强制聚焦第0位（第2框）
  }, 50);

  provincePopup.currentPlateIndex = -1;
};
// 关闭省份弹窗
const closeProvinceKeyboard = () => {
  provincePopup.show = false;
  provincePopup.currentPlateIndex = -1;
};
// 点击页面空白处关闭弹窗（排除输入框和弹窗区域）
const handleClickOutside = (e) => {
  const isPlateInput = e.target.closest('.plate-input-group');
  const isProvincePopup = e.target.closest('.province-keyboard');
  if (!isPlateInput && !isProvincePopup) {
    closeProvinceKeyboard();
  }
};
const focusNextPlateInput = (plateIndex, charIndex) => {
  // 最后一个输入框（第8框，charIndex=7）不跳转
  if (charIndex >= 6) return;

  // 方式1：通过 data 属性定位（推荐，稳定）
  const nextInput = document.querySelector(
      `.plate-char-input[data-plate="${plateIndex}"][data-char="${charIndex + 1}"]`
  );

  // 方式2：通过 ref 定位（兜底）
  const allPlateInputs = document.querySelectorAll('.plate-char-input.num-letter, .plate-char-input.letter-only');
  // 计算当前输入框在所有输入框中的索引（省份框不算）
  const inputIndex = plateIndex * 7 + charIndex; // 每个车牌号有7个输入框（2-8位）
  const nextInputByRef = allPlateInputs[inputIndex + 1];

  // 优先用 data 属性，备选 ref
  const targetInput = nextInput || nextInputByRef;

  if (targetInput) {
    targetInput.focus();
    targetInput.select(); // 选中内容，方便直接输入
  }
};
// 过滤输入：仅字母（第2框）
const filterLetterOnly = (e, plateIndex, charIndex) => {
  if (plateIndex >= form.plateNumbers.length) return;
  const plateItem = form.plateNumbers[plateIndex];
  if (!plateItem || !plateItem.plateChars) return;

  // 过滤逻辑：仅字母，转大写，最多1个字符
  const value = e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 1);
  plateItem.plateChars[charIndex] = value;
  e.target.value = value;

  // 输入完成后自动聚焦下一个
  if (value) {
    focusNextPlateInput(plateIndex, charIndex);
  }
};

// 过滤数字+字母（第3-8框）+ 自动聚焦下一个
const filterLetterNumber = (e, plateIndex, charIndex) => {
  if (plateIndex >= form.plateNumbers.length) return;
  const plateItem = form.plateNumbers[plateIndex];
  if (!plateItem || !plateItem.plateChars) return;

  // 过滤逻辑：数字+字母，转大写，最多1个字符
  const value = e.target.value.replace(/[^0-9a-zA-Z]/g, '').toUpperCase().slice(0, 1);
  plateItem.plateChars[charIndex] = value;
  e.target.value = value;

  // 输入完成后自动聚焦下一个
  if (value) {
    focusNextPlateInput(plateIndex, charIndex);
  }
};

// 拼接完整车牌号
const getFullPlateNumber = (plateItem) => {
  if (!plateItem.province) return '';
  const plateStr = plateItem.plateChars.join('').trim();
  return plateItem.province + plateStr;
};

// 验证车牌号完整性
const validatePlateNumber = (plateItem) => {
  const fullPlate = getFullPlateNumber(plateItem);
  // 普通车牌：7位（省份1 + 6位字符）| 新能源车牌：8位（省份1 + 7位字符）
  // console.log(fullPlate.length);
  return fullPlate.length === 7 || fullPlate.length === 8;
};

// 重置表单
const resetForm = () => {
  form.visitorName = '';
  form.phone = '';
  form.idCard = '';
  form.visitorUnit = '';
  form.visitor = '';
  form.visitAreas = [];
  form.arriveTime = '';
  form.leaveTime = '';
  form.visitorCount = '';
  form.visitReason = '';
  form.plateNumbers = [{
    province: '',
    plateChars: ['', '', '', '', '', '', '', '']
  }];
  form.remark = '';

  uploadedImage.value = null;
  phoneError.value = '';
  idCardError.value = '';

  // 重置拜访人相关
  visitorSearchKeyword.value = '';
  selectedVisitor.value = {};
  showVisitorDropdown.value = false;

  // 重置拜访区域相关
  areaSearchKeyword.value = '';
  selectedAreas.value = [];
  showAreaDropdown.value = false;

  if (fileInput.value) {
    fileInput.value.value = '';
  }
};

// 提交表单
const handleSubmit = async () => {
  // 表单验证
  if (!validatePhone()) return;
  if (!validateIdCard()) return;
  // 车牌号验证
  if (form.plateNumbers.some(item => item.province || item.plateChars.some(char => char))) {
    const invalidPlate = form.plateNumbers.find(item =>
        !validatePlateNumber(item)
    );
    console.log(invalidPlate)
    if (invalidPlate) {
      alert('车牌号格式错误！普通车牌需填写7位（如粤A12345），新能源车牌需填写8位（如粤A123456）');
      return;
    }
  }
  // 检查必填项
  const requiredFields = [
    'visitorName', 'phone', 'visitorUnit', 'visitor',
    'visitAreas', 'arriveTime', 'leaveTime', 'visitorCount', 'visitReason'
  ];

  for (const field of requiredFields) {
    // 特殊处理拜访区域（多选数组不能为空）
    if (field === 'visitAreas') {
      if (form.visitAreas.length === 0) {
        alert('请选择拜访区域！');
        const areaInput = areaSelect.value?.querySelector('.search-input');
        areaInput?.focus();
        return;
      }
      continue;
    }

    if (!form[field]) {
      alert('请填写所有必填项！');
      // 自动聚焦到未填写的字段
      if (field === 'visitor') {
        const visitorInput = visitorSelect.value?.querySelector('.search-input');
        visitorInput?.focus();
      } else if (field === 'visitAreas') {
        const areaInput = areaSelect.value?.querySelector('.search-input');
        areaInput?.focus();
      } else if (field === 'visitReason') {
        const reasonSelect = document.querySelector('.form-select');
        reasonSelect?.focus();
      }
      return;
    }
  }

  // 检查时间逻辑
  if (new Date(form.arriveTime) >= new Date(form.leaveTime)) {
    alert('离开时间必须晚于到访时间！');
    return;
  }

  // 构建提交数据
  const submitData = {
    ...form,
    plateNumbers: form.plateNumbers.map(item => getFullPlateNumber(item)).filter(Boolean),
    photo: uploadedImage.value
  };
  const data = await submitApply(submitData);
  console.log('提交的表单数据：', submitData);
  if(data){
    alert('申请提交成功！');
  }
  // 重置表单
  resetForm();
};

// ========== 拜访人相关方法 ==========
const initVisitorList = async () => {
  if (visitorInited.value) return; // 已初始化则直接返回
  isVisitorLoading.value = true;
  try {
    // const data = await searchContact(''); 第一次不请求
    visitorList.value = [];
    visitorInited.value = true; // 标记已初始化
  } catch (error) {
    console.info('初始化拜访人列表失败：', error);
    visitorList.value = [];
  } finally {
    isVisitorLoading.value = false;
  }
};

const searchVisitors = async (keyword) => {
  clearTimeout(visitorSearchTimer);
  visitorSearchTimer = setTimeout(async () => {
    isVisitorLoading.value = true;
    try {
      if(keyword){
        const data = await searchContact(keyword);
        visitorList.value = data || [];
      } else visitorList.value = [];
    } catch (error) {
      console.info('搜索拜访人失败：', error);
      visitorList.value = [];
    } finally {
      isVisitorLoading.value = false;
    }
  }, 300);
};

const handleVisitorSearchInput = (e) => {
  visitorSearchKeyword.value = e.target.value.trim();
  showVisitorDropdown.value = true;
  searchVisitors(visitorSearchKeyword.value);
};

const toggleVisitorDropdown = () => {
  showVisitorDropdown.value = !showVisitorDropdown.value;
  if (showVisitorDropdown.value && !visitorInited.value) {
    initVisitorList();
  }
};

const selectVisitor = (item) => {
  form.visitor = item.id;
  selectedVisitor.value = item;
  visitorSearchKeyword.value = item.name;
  showVisitorDropdown.value = false;
};

// ========== 拜访区域相关方法 ==========
const initAreaList = async () => {
  if (areaInited.value) return; // 已初始化则直接返回
  isAreaLoading.value = true;
  try {
    const data = await getFormArea('');
    areaList.value = data || [];
    areaInited.value = true; // 标记已初始化
  } catch (error) {
    console.info('初始化拜访区域列表失败：', error);
    areaList.value = [];
  } finally {
    isAreaLoading.value = false;
  }
};

const searchAreas = async (keyword) => {
  clearTimeout(areaSearchTimer);
  areaSearchTimer = setTimeout(async () => {
    isAreaLoading.value = true;
    try {
      const data = await getFormArea(keyword);
      areaList.value = data || [];
    } catch (error) {
      console.info('搜索拜访区域失败：', error);
      areaList.value = [];
    } finally {
      isAreaLoading.value = false;
    }
  }, 300);
};

const handleAreaSearchInput = (e) => {
  areaSearchKeyword.value = e.target.value.trim();
  showAreaDropdown.value = true; // 修复：之前错误设置为showVisitorDropdown
  searchAreas(areaSearchKeyword.value);
};

const toggleAreaDropdown = () => {
  showAreaDropdown.value = !showAreaDropdown.value;
  if (showAreaDropdown.value && !areaInited.value) {
    initAreaList();
  }
};

const isAreaSelected = (areaId) => {
  return form.visitAreas.includes(areaId);
};

const toggleAreaSelection = (item) => {
  const index = form.visitAreas.findIndex(id => id === item.id);
  if (index > -1) {
    form.visitAreas.splice(index, 1);
    selectedAreas.value.splice(index, 1);
  } else {
    form.visitAreas.push(item.id);
    selectedAreas.value.push(item);
  }
};

const removeAreaTag = (item) => {
  const index = form.visitAreas.findIndex(id => id === item.id);
  if (index > -1) {
    form.visitAreas.splice(index, 1);
    selectedAreas.value.splice(index, 1);
  }
};

// ========== 来访事由相关方法（核心修改） ==========
const initReasonList = async () => {
  if (reasonInited.value) return; // 已初始化则直接返回
  isReasonLoading.value = true;
  try {
    // 调用接口获取来访事由列表
    const data = await getFormReason();
    reasonList.value = data || [];
    reasonInited.value = true; // 标记已初始化
  } catch (error) {
    console.info('初始化来访事由列表失败：', error);
    // 接口失败时提供默认选项
    reasonList.value = [
      { id: 1, name: '业务洽谈', value: 1 },
      { id: 2, name: '技术交流', value: 2 },
      { id: 3, name: '参观考察', value: 3 },
      { id: 4, name: '面试', value: 4 },
      { id: 5, name: '其他', value: 5 }
    ];
  } finally {
    isReasonLoading.value = false;
  }
};

// 点击页面其他区域关闭下拉框
const handleDocumentClick = (e) => {
  if (visitorSelect.value && !visitorSelect.value.contains(e.target)) {
    showVisitorDropdown.value = false;
  }
  if (areaSelect.value && !areaSelect.value.contains(e.target)) {
    showAreaDropdown.value = false;
  }
};

// 生命周期钩子（页面加载时初始化所有列表）
onMounted(async () => {
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('click', handleClickOutside);
  // 监听手机号变化自动验证
  watch(() => form.phone, () =>  validatePhone());

  // 页面初始化时并行请求所有全量数据
  await Promise.all([
    initVisitorList(),
    initAreaList(),
    initReasonList()
  ]);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
  document.removeEventListener('click', handleClickOutside);
  clearTimeout(visitorSearchTimer);
  clearTimeout(areaSearchTimer);
});
</script>

<style scoped>
/* 全局样式重置 */
:global(body) {
  margin: 0 !important;
  padding: 0 !important;
}
.list-btn {
  padding: 6px 12px;
  background-color: #fff;
  color: #2c64c8;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}
.list-btn:hover {
  background-color: #f0f7ff;
}
.visitor-apply-page {
  min-height: 100vh;
  background-color: #f8f9fa;
  font-size: 14px;
  color: #333;
}

/* 头部样式 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background-color: #2c64c8;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

/* 表单样式 */
.apply-form {
  padding: 20px 15px;
  background-color: #fff;
  margin: 10px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.form-item {
  display: flex;
  align-items: flex-start;
  padding: 15px 0;
  border-bottom: 1px solid #f5f5f5;
  flex-wrap: wrap;
}

.form-item:last-child {
  border-bottom: none;
}

.form-label {
  width: 25%;
  color: #333;
  font-weight: 500;
  padding-top: 8px;
  box-sizing: border-box;
}

.required {
  color: #e53935;
  margin-left: 4px;
}

.form-input, .form-select {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  box-sizing: border-box;
  transition: border-color 0.3s;
}

.form-input:focus, .form-select:focus {
  outline: none;
  border-color: #2c64c8;
  box-shadow: 0 0 0 2px rgba(44, 100, 200, 0.1);
}

.form-textarea {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  min-height: 80px;
  resize: none;
  transition: border-color 0.3s;
}

.form-textarea:focus {
  outline: none;
  border-color: #2c64c8;
  box-shadow: 0 0 0 2px rgba(44, 100, 200, 0.1);
}

/* 验证提示文本 */
.validation-text {
  color: #e53935;
  font-size: 12px;
  margin-top: 4px;
  margin-left: 25%;
  width: 75%;
}

/* 上传按钮样式 */
.upload-container {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 15px;
}

.upload-btn {
  width: 40px;
  height: 40px;
  border: 1px dashed #e0e0e0;
  border-radius: 6px;
  background-color: #fafafa;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  transition: all 0.3s;
}

.upload-btn:hover {
  border-color: #2c64c8;
  color: #2c64c8;
  background-color: #f0f7ff;
}

.file-input {
  display: none;
}

/* 图片预览样式 */
.preview-container {
  position: relative;
}

.preview-image {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.remove-img-btn {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: #e53935;
  color: white;
  border: none;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 车牌号样式 */
.plate-numbers-container {
  /*margin-top: -15px;*/
}

.plate-label {
  display: block;
  margin-bottom: 8px;
}

.plate-item {
  display: flex;
  align-items: flex-start;
  padding: 15px 0;
  border-bottom: 1px solid #f5f5f5;
  flex-wrap: wrap;
}

/* 车牌号输入组样式 */
.plate-input-group {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap; /* 之前配置的自动换行 */
  justify-content: flex-start;
}

/* 单个字符输入框样式 */
.plate-char-input {
  width: 30px;
  height: 40px;
  text-align: center;
  padding: 0;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 16px;
  flex-shrink: 0;
}

.province-input {
  width: 30px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.province-input.empty {
  color: #999;
}
.remove-plate-btn {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 4px;
  background: #f5f5f5;
  color: #666;
  cursor: pointer;
}

/* 核心：输入法弹窗（屏幕底部覆盖式） */
.province-keyboard {
  /* 固定在屏幕底部，占满宽度 */
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  /* 最高层级，强制覆盖所有内容 */
  z-index: 9999;
  /* 背景白色，带阴影 */
  background: #ffffff;
  box-shadow: 0 -2px 15px rgba(0, 0, 0, 0.1);
  /* 从屏幕底部滑入动画 */
  animation: slideUp 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  /* 禁止被页面滚动影响 */
  transform: translateZ(0);
}

/* 滑入动画：从屏幕外（bottom: -100%）滑到 bottom: 0 */
@keyframes slideUp {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}

/* 输入法头部 */
.keyboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  border-bottom: 1px solid #f0f0f0;
}
.close-btn {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: #f5f5f5;
  color: #666;
  cursor: pointer;
  font-size: 14px;
}

/* 输入法键盘主体（占满屏幕宽度） */
.keyboard-body {
  padding: 15px;
}
.province-grid {
  /* 1. 固定每行显示8个按键（适配所有屏幕） */
  display: grid;
  grid-template-columns: repeat(8, 1fr); /* 每行8列，平均分配宽度 */
  gap: 8px; /* 按键间距 */
  /* 2. 容器居中（可选，确保键盘在屏幕中间） */
  max-width: 600px;
  margin: 0 auto;
}

/* 省份按键样式（保持不变，适配grid布局） */
.province-key {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f8f8;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 18px;
  color: #333;
  cursor: pointer;
  transition: all 0.1s ease;
}
.province-key:active {
  background: #e5e5e5;
  transform: scale(0.95);
}

/* 输入框聚焦样式 */
.plate-char-input:focus {
  outline: none;
  border-color: #2c64c8;
  box-shadow: 0 0 0 2px rgba(44, 100, 200, 0.1);
}

/* 删除按钮样式 */
.remove-plate-btn {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  background-color: #f5f5f5;
  color: #666;
  border: none;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.remove-plate-btn:hover {
  background-color: #e53935;
  color: white;
}

/* 功能按钮样式 */
.add-detail-btn {
  color: #2c64c8;
  background: transparent;
  border: 1px dashed #2c64c8;
  border-radius: 6px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
  margin-top: 5px;
}

.add-detail-btn:hover {
  background-color: #f0f7ff;
}

/* 提交按钮样式 */
.submit-section {
  padding-top: 20px;
  display: flex;
  justify-content: center;
}

.submit-btn {
  width: 100%;
  padding: 12px;
  background-color: #2c64c8;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.3s;
  box-shadow: 0 2px 8px rgba(44, 100, 200, 0.2);
}

.submit-btn:hover {
  background-color: #1e50a8;
}

.submit-btn:active {
  transform: translateY(1px);
}

/* 搜索选择组件样式 */
.search-select-container {
  flex: 1;
  position: relative;
}

.search-input {
  width: 100%;
}

.multi-select-input {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 6px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  min-height: 40px;
  align-items: center;
}

.selected-tag {
  background-color: #f0f7ff;
  color: #2c64c8;
  padding: 4px 8px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.tag-close {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background-color: #2c64c8;
  color: white;
  border: none;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.multi-input {
  border: none;
  flex: 1;
  min-width: 120px;
  outline: none;
  padding: 4px 0;
}

.dropdown-list {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  max-height: 200px;
  overflow-y: auto;
  background-color: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  z-index: 1000;
}

.dropdown-item {
  padding: 10px 12px;
  cursor: pointer;
  transition: background-color 0.2s;
  border-bottom: 1px solid #f5f5f5;
  display: flex;
  align-items: center;
  gap: 8px;
}

.dropdown-item:last-child {
  border-bottom: none;
}

.dropdown-item:hover, .dropdown-item.active {
  background-color: #f0f7ff;
  color: #2c64c8;
}

.multi-checkbox {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.dropdown-empty, .dropdown-loading {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  padding: 12px;
  background-color: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  color: #999;
  text-align: center;
}

/* 来访事由下拉加载样式 */
.select-container {
  flex: 1;
  position: relative;
}

.select-loading {
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  color: #999;
  font-size: 12px;
}
</style>