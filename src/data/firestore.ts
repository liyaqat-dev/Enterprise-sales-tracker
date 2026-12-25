import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { createRepository } from './repository';

let repository: ReturnType<typeof createRepository> | undefined;

export function getFirebaseApp() {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID;

  if (!apiKey || !projectId || !appId || !authDomain || !databaseId) {
    throw new Error('Firebase project configuration is missing. Check the VITE_FIREBASE_* environment variables.');
  }

  return getApps().find(item => item.name === 'safa-data') ??
    initializeApp({ apiKey, projectId, appId, authDomain }, 'safa-data');
}

export function getFirebaseAuth() {
  return getAuth(getFirebaseApp());
}

export function getFirebaseDb() {
  const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID;
  if (!databaseId) throw new Error('VITE_FIREBASE_DATABASE_ID is missing.');
  return getFirestore(getFirebaseApp(), databaseId);
}

export function getRepository() {
  if (!repository) repository = createRepository(getFirebaseDb());
  return repository;
}
