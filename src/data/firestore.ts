import { getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { createRepository } from './repository';

let repository: ReturnType<typeof createRepository> | undefined;

export function getRepository() {
  if (repository) return repository;
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;
  const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID;
  if (!apiKey || !projectId || !appId || !databaseId) {
    throw new Error('Firebase project configuration is missing.');
  }
  const app = getApps().find(item => item.name === 'safa-data') ??
    initializeApp({ apiKey, projectId, appId,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN }, 'safa-data');
  repository = createRepository(getFirestore(app, databaseId));
  return repository;
}
