import axios from 'axios'

/** 业务错误(后端返回 code!==0 或 HTTP 4xx/5xx),携带状态码与提示文案 */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const api = axios.create({
  baseURL: '/',
  timeout: 15000,
})

// 统一解包 {code, message, data}:成功时 resp.data 直接变成业务数据;失败抛 ApiError
api.interceptors.response.use(
  (resp) => {
    const body = resp.data
    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code !== 0) {
        throw new ApiError(body.message ?? '请求失败', resp.status)
      }
      resp.data = body.data
    }
    return resp
  },
  (error) => {
    if (axios.isAxiosError(error) && error.response) {
      const data = error.response.data
      const message =
        data && typeof data === 'object' && 'message' in data
          ? String(data.message)
          : error.message
      throw new ApiError(message, error.response.status)
    }
    throw error
  }
)

export async function apiGet<T>(url: string, params?: object): Promise<T> {
  const resp = await api.get(url, { params })
  return resp.data as T
}

export async function apiPost<T>(url: string, body?: object): Promise<T> {
  const resp = await api.post(url, body)
  return resp.data as T
}

export async function apiPut<T>(url: string, body?: object): Promise<T> {
  const resp = await api.put(url, body)
  return resp.data as T
}

export async function apiPatch<T>(url: string, body?: object): Promise<T> {
  const resp = await api.patch(url, body)
  return resp.data as T
}

export async function apiDelete<T>(url: string): Promise<T> {
  const resp = await api.delete(url)
  return resp.data as T
}

export interface PageData<T> {
  records: T[]
  total: number
  size: number
  current: number
  pages: number
}
