import { api } from '../api/api.js'

export function parseJsonFile(text) {
  return JSON.parse(String(text || '').replace(/^\uFEFF/, ''))
}

export async function importBackupFile(file) {
  const text = await file.text()
  return api.importBackup(parseJsonFile(text))
}
