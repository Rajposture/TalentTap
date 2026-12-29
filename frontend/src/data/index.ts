import { HttpRepository } from './httpRepository';
import { LocalStorageRepository } from './localRepository';
import type { RecruiterRepository } from './repository';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const isRemoteApiMode = Boolean(apiBaseUrl);

export const recruiterRepository: RecruiterRepository = apiBaseUrl
  ? new HttpRepository(apiBaseUrl)
  : new LocalStorageRepository();
