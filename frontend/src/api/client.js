import { apiBaseUrl } from '../config/environment.js';

export async function getJson(path) {
  const response = await fetch(new URL(path, apiBaseUrl));
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json();
}
