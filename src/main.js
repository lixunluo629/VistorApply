import { createApp } from 'vue'
import App from './App.vue'
// 1. 导入我们配置好的路由实例（路径根据你的项目结构调整）
import router from './router/index.js' // 也可以简写为 './router'（因为默认读取index.js）

// 2. 创建Vue实例并挂载路由
const app = createApp(App)
app.use(router) // 关键：将路由挂载到Vue应用上
app.mount('#app')