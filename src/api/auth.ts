import { owGetMe, owSignin } from './openWebui'

/**
 * 获取 Open WebUI 当前用户信息（管理端）
 * 返回结构与 art-design-pro 的 UserInfo 对齐，角色 admin -> R_ADMIN
 */
export async function fetchOwUserInfo(): Promise<Api.Auth.UserInfo> {
  const user = await owGetMe()
  return {
    userId: user.id,
    userName: user.name,
    email: user.email,
    avatar: user.profile_image_url,
    roles: user.role === 'admin' ? ['R_ADMIN'] : ['R_USER'],
    buttons: []
  }
}

/** Open WebUI 管理员登录，返回 token 与用户信息 */
export async function fetchOwLogin(email: string, password: string) {
  // 静默请求：错误提示由登录页统一展示，避免重复弹窗
  const result = await owSignin(email, password, true)
  if (result.role !== 'admin') {
    throw new Error('仅管理员账号可登录管理后台')
  }
  return result
}
