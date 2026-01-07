import { createRouter, createWebHistory } from 'vue-router';
import VisitorApply from '@/views/VisitorApply.vue';
import VisitorList from '@/views/VisitorList.vue';
import VisitorDetail from '@/views/VisitorDetail.vue';
import VisitorLogin from "@/views/VisitorLogin.vue";
import VisitorDetail2 from "@/views/VisitorDetail2.vue";

const routes = [
    {
        path: '/', // 对应基础路径 /apply/ 的根
        redirect: '/login' // 移除重定向到/apply，改为定向到自身（或直接设置默认路由为apply）
    },
    {
        path: '/login',
        name: 'Login',
        component: VisitorLogin,
        meta: { title: '登录页面'}
    },
    {
        path: '/apply', // 直接将apply作为基础路径下的根路由
        name: 'VisitorApply',
        component: VisitorApply,
        meta: { title: '访客申请' }
    },
    {
        path: '/list', // 对应 url/apply/list
        name: 'VisitorList',
        component: VisitorList,
        meta: { title: '我的申请列表' }
    },
    {
        path: '/detail/:no', // 对应 url/apply/detail/xxx
        name: 'VisitorDetail',
        component: VisitorDetail,
        meta: { title: '申请详情' },
        props: true
    },
    {
        path: '/detail2/:code', // 路径参数 code
        name: 'VisitorDetail2',
        component: VisitorDetail2
    },
    {
        path: '/callback', // 对应 url/apply/callback
        name: 'Callback',
        component: {
            template: '<div></div>'
        }
    }
]

// 注意：createWebHistory的参数是项目的publicPath（即服务器上的访问路径前缀）
// 如果你的项目部署在服务器的 /apply/ 目录下，这里写 '/apply/'；如果是根目录，写 '/'
const router = createRouter({
    history: createWebHistory('/apply/'), // 保持和publicPath一致
    routes
})

// 路由守卫：处理callback参数 + 设置页面标题
router.beforeEach((to, from, next) => {
    // 1. 处理callback路由参数
    if (to.path === '/callback') {
        const { token } = to.query
        if (token) {
            localStorage.setItem('visitor_token', token)
            next('/apply') // 跳转到基础路径下的根（即/apply/，对应VisitorApply组件）
        } else {
            alert('参数缺失，无法完成验证')
            next('/')
        }
        return // 处理完callback后，直接return，避免后续执行标题设置（可选）
    }

    // 2. 设置页面标题
    if (to.meta.title) {
        document.title = to.meta.title
    }
    next() // 其他路由正常放行
})

export default router