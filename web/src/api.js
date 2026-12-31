import axios from 'axios';
import { basePath } from './basePath.js';

export const api = axios.create({
  baseURL: `${basePath}/api`,
  withCredentials: true,
  timeout: 120000,
});

export function errorMessage(error) {
  return error?.response?.data?.error || error?.message || 'Terjadi kesalahan.';
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}
