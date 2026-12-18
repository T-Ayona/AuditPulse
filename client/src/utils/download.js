import api from '../api/axios'

/**
 * Download an authenticated binary file (PDF, XLSX, CSV) using axios JWT header.
 */
export async function downloadFile(url, fallbackFilename) {
  const response = await api.get(url, { responseType: 'blob' })
  const disposition = response.headers['content-disposition'] || ''
  const match = disposition.match(/filename="?([^";]+)"?/i)
  const filename = match ? match[1] : fallbackFilename

  const blob = new Blob([response.data], { type: response.headers['content-type'] || 'application/octet-stream' })
  const objectUrl = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(objectUrl)
}
