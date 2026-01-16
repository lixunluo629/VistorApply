import axios from 'axios'
import router from '@/router'

// 把 token 存在 localStorage 中，key 为 'visitor_token'
const getToken = () => {
    return localStorage.getItem('visitor_token') || ''
}

// 创建 axios 实例
const service = axios.create({
    baseURL: '/api', // 接口基准地址
    timeout: 5000
})

// ========== 新增：请求拦截器 - 统一添加 token 到请求头 ==========
service.interceptors.request.use(
    (config) => {
        // 获取 token
        const token = getToken()
        // 如果有 token，添加到请求头（常用的 Authorization 字段，也可根据后端要求改字段名）
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        return config
    },
    (error) => {
        // 请求错误时的处理
        return Promise.reject(error)
    }
)

/**
 * 通用请求方法（兼容所有请求类型 + 适配JSON-RPC响应格式）
 * GET请求直接传params，POST请求传data
 * @param {String} method - 请求方法：get/post/put/delete 等
 * @param {String} url - 请求接口路径（不含baseURL）
 * @param {Object} data - GET=URL参数 / POST=请求体参数
 * @returns {Promise} - 成功返回data，失败抛出错误
 */
const request = async (method, url, data = {}) => {
    try {
        // 区分请求类型处理参数
        const config = {
            method,
            url,
            // GET请求：参数拼URL；POST/PUT等：参数放请求体
            ...(method.toLowerCase() === 'get'
                    ? { params: data }  // GET - params（URL参数）
                    : { data: data }    // POST/PUT - data（请求体）
            )
        }

        // 发起请求
        const response = await service(config)
        const responseData = response.data
        // ========== 核心适配：兼容两种响应格式 ==========
        let code, msg, resData;
        // 1. POST请求：JSON-RPC格式（result嵌套）
        // 注：这里原逻辑是判断post请求，若部分post请求不是JSON-RPC格式，可根据url或其他条件调整
        if (method.toLowerCase() === 'post' && responseData.result) {
            code = responseData.result.code;
            msg = responseData.result.msg;
            resData = responseData.result.data;
        }
        // 2. 其他请求：原有格式（直接顶级字段）
        else {
            code = responseData.code;
            msg = responseData.msg;
            resData = responseData.data;
        }

        // 统一错误判断
        if (code !== 0) {
            const error = new Error(msg || '接口请求失败')
            error.code = code // 给错误对象挂载code属性
            throw error
        }
        return resData // 成功直接返回业务data

    } catch (error) {
        // 错误提示（兼容两种格式的错误信息）
        let errMsg = error.message || '请求异常，请重试';
        // 捕获JSON-RPC格式的错误
        if (error.response?.data?.result) {
            errMsg = error.response.data.result.msg || errMsg;
        }
        // 捕获原有格式的错误
        else if (error.response?.data) {
            errMsg = error.response.data.msg || errMsg;
        }
        // console.info(`${errMsg}请求失败[${url}]：`, error);
        alert(errMsg);

        // 2. 401错误跳转到登录页（兼容不同路由使用方式）
        const is401 = error.code === 401 ||
            error.response?.data?.code === 401 ||
            (error.response?.data?.result?.code === 401);
        if (is401) {
            // 清除无效token
            localStorage.removeItem('token');
            sessionStorage.removeItem('token');

            if (router && typeof router.push === 'function') {
                router.push({ name: 'Login' }).catch(() => {
                    // 兜底：直接页面跳转（对应 /apply/login）
                    window.location.href = '/apply/login';
                });
            } else {
                // 纯前端跳转（最终兜底）
                window.location.href = '/apply/login';
            }
        }
        throw error; // 抛出错误让上层处理
    }
}

// 通过keyword获取拜访人
export const searchContact = (keyword) => {
    return request('get', '/wecom/search_contact', { keyword })
}

// 通过keywork获取拜访区域
export const getFormArea = (keyword) => {
    return request('get', '/wecom/form_area', { keyword })
}

// 获取拜访事由
export const getFormReason = () => {
    return request('get', '/wecom/form_reason')
}

// 提交申请
export const submitApply = (data) => {
    return request('post', '/visitor/application/create', data)
}

// 获取申请列表
export const getVisitorApplyList = () => {
    return request('get', '/wechat/applyList')
}

// 获取申请详情
export const getVisitorApplyDetail = (apply_no) => {
    return request('post', '/wechat/applyDetail', apply_no)
}

// 发送手机验证码
export const getVerifyCode = (data) => {
    return request('post', '/wechat/getVerifyCode', data)
}
// 验证手机验证码
export const verifiedCode = (data) => {
    return request('post', '/wechat/verifiedCode', data)
}
export default {
    searchContact,
    getFormArea,
    getFormReason,
    submitApply,
    getVisitorApplyList,
    getVisitorApplyDetail,
    getVerifyCode
}