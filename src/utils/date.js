/**
 * 格式化日期：YYYY-MM-DD
 * @param {String|Date} date - 日期字符串或Date对象
 * @returns {String} 格式化后的日期
 */
export const formatDate = (date) => {
    if (!date) return ''
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

/**
 * 格式化日期时间：YYYY-MM-DD HH:mm
 * @param {String|Date} date - 日期字符串或Date对象
 * @returns {String} 格式化后的日期时间
 */
export const formatDateTime = (date) => {
    if (!date) return ''
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hour = String(d.getHours()).padStart(2, '0')
    const minute = String(d.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
}