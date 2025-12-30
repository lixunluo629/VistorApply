const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  // 1. 全局配置项（放在 devServer 外面，这是关键！）
  publicPath: '/apply/', // 生产环境的公共路径
  outputDir: 'dist', // 打包输出目录
  productionSourceMap: false, // 关闭生产环境sourcemap（全局配置，非devServer配置）
  assetsDir: 'static', // 静态资源目录（可选）

  // 2. 开发服务器配置（仅包含 devServer 支持的属性）
  devServer: {
    port: 8080, // 开发服务器端口
    open: true, // 启动后自动打开浏览器
    proxy: {
      // 接口代理配置
      '/api': {
        target: 'http://xjyfk.szpdc.vip', // 后端接口地址
        changeOrigin: true, // 开启跨域代理
        pathRewrite: { '^/api': '/api' } // 路径重写
      }
    }
    // 注意：这里不要放 productionSourceMap、publicPath 等全局配置！
  }
})