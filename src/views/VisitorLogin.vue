<template>
  <div class="phone-input-container">
    <div class="card">
      <h2>请输入您的手机号</h2>
      <form @submit.prevent="handleSubmit">
        <div class="form-group">
          <label for="phone">手机号</label>
          <input
              type="tel"
              id="phone"
              v-model="phone"
              placeholder="请输入11位手机号"
              inputmode="numeric"
              maxlength="11"
              required
          >
          <p v-if="errorMessage" class="error-message">{{ errorMessage }}</p>
        </div>
        <!-- 新增验证码输入框和获取按钮 -->
        <div class="form-group code-group">
          <label for="code">验证码</label>
          <div class="code-input-wrapper">
            <input
                type="tel"
                id="code"
                v-model="verifyCode"
                placeholder="请输入验证码"
                maxlength="8"
                inputmode="numeric"
                required
            >
            <button
                type="button"
                class="get-code-btn"
                :disabled="!canGetCode || countdown > 0"
                @click="getCode"
            >
              {{ countdown > 0 ? `${countdown}s后重新获取` : '获取验证码' }}
            </button>
          </div>
          <p v-if="codeErrorMessage" class="error-message">{{ codeErrorMessage }}</p>
        </div>
        <button type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? '提交中...' : '提交' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { getVerifyCode, verifiedCode } from '@/api/visitor'
const phone = ref('');
const verifyCode = ref(''); // 验证码
const errorMessage = ref('');
const codeErrorMessage = ref(''); // 验证码错误提示
const isSubmitting = ref(false);
const countdown = ref(0); // 验证码倒计时
let countdownTimer = null; // 倒计时定时器

// 能否获取验证码（手机号验证通过且不在倒计时）
const canGetCode = computed(() => {
  return validatePhone(phone.value) && countdown.value === 0;
});

// 手机号验证规则
const validatePhone = (value) => {
  const reg = /^1[3-9]\d{9}$/;
  return reg.test(value);
};

// 验证码验证规则
const validateCode = async (value) => {
  try {
    // 调用verifiedCode，如果验证码正确，request会正常返回（无报错）；
    // 如果验证码错误，request会抛出错误
    await verifiedCode({phone_number: phone.value, verify_code: value});
    return true;
  } catch (error) {
    return false;
  }
};

// 获取验证码
const getCode = async () => {
  // 清空之前的错误提示
  codeErrorMessage.value = '';

  // 模拟发送验证码请求（实际项目中替换为真实接口）
  console.log(`向手机号${phone.value}发送验证码`);

  // 启动倒计时
  countdown.value = 60;
  countdownTimer = setInterval(() => {
    countdown.value--;
    if (countdown.value <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }, 1000);

  const res = await getVerifyCode({phone_number:phone.value});
  console.log(res)
  if(res.code !== 'OK'){
    codeErrorMessage.value = '验证码发送失败，请重试';
    countdown.value = 0;
    clearInterval(countdownTimer);
  }
};

// 提交处理
const handleSubmit = async () => {
  // 清空错误提示
  errorMessage.value = '';
  codeErrorMessage.value = '';

  // 验证手机号
  if (!validatePhone(phone.value)) {
    errorMessage.value = '请输入有效的11位手机号';
    return;
  }

  // 2. 验证验证码（异步，调用后端接口）
  try {
    isSubmitting.value = true; // 开始提交状态
    const isCodeValid = await validateCode(verifyCode.value); // 等待后端验证结果
    // 3. 验证码验证失败
    if (!isCodeValid) {
      codeErrorMessage.value = '验证码错误或已过期';
      isSubmitting.value = false;
      return;
    }

    // 4. 所有验证通过，执行跳转
    const targetUrl = `/api/wechat/receive?mobile=${encodeURIComponent(phone.value)}&code=${encodeURIComponent(verifyCode.value)}`;
    window.location.href = targetUrl;

  } catch (error) {
    // 捕获验证码验证接口的异常
    codeErrorMessage.value = '验证码验证失败，请稍后重试';
    isSubmitting.value = false;
  }
};

// 组件卸载时清除定时器
import { onUnmounted } from 'vue';
onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }
});
</script>

<style scoped>
.phone-input-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f5f5;
  padding: 20px;
}

.card {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

h2 {
  text-align: center;
  margin-bottom: 25px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

/* 验证码组样式 */
.code-group {
  margin-bottom: 20px;
}

.code-input-wrapper {
  display: flex;
  gap: 10px;
  align-items: center;
}

.code-input-wrapper input {
  flex: 1;
}

.get-code-btn {
  width: auto;
  padding: 12px 15px;
  background-color: #88a0d4;
  white-space: nowrap;
}

.get-code-btn:disabled {
  background-color: #cccccc;
}

.get-code-btn:not(:disabled):hover {
  background-color: #7089c2;
}

label {
  display: block;
  margin-bottom: 8px;
  color: #666;
  font-weight: 500;
}

input {
  width: 100%;
  padding: 12px 15px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
  transition: border-color 0.3s;
}

input:focus {
  outline: none;
  border-color: #42b983;
}

.error-message {
  color: #ff4444;
  margin-top: 5px;
  font-size: 14px;
}

button {
  width: 100%;
  padding: 12px;
  background-color: #2c64c8;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

button:disabled {
  background-color: #5e82c2;
  cursor: not-allowed;
}

button:not(:disabled):hover {
  background-color: #5e82c2;
}
</style>