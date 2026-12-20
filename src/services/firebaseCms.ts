import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../firebase';
import type { ContactMessage, SiteContent } from '../types/cms';

const SITE_CONTENT_COLLECTION = 'siteContent';
const SITE_CONTENT_DOC_ID = 'main';
const MESSAGES_COLLECTION = 'contactMessages';

export async function fetchSiteContentFromFirestore(): Promise<SiteContent | null> {
  const path = `${SITE_CONTENT_COLLECTION}/${SITE_CONTENT_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, SITE_CONTENT_COLLECTION, SITE_CONTENT_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<SiteContent>;
    if (!data || !data.brand || !data.hero) return null;
    return data as SiteContent;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('offline')) {
      console.warn('Firestore public read fallback active:', msg);
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToSiteContent(
  onUpdate: (content: SiteContent) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, SITE_CONTENT_COLLECTION, SITE_CONTENT_DOC_ID),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as Partial<SiteContent>;
      if (data && data.brand && data.hero) {
        onUpdate(data as SiteContent);
      }
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('offline')) {
        console.warn('Firestore live listener waiting for rules/network:', msg);
        return;
      }
      handleFirestoreError(error, OperationType.GET, `${SITE_CONTENT_COLLECTION}/${SITE_CONTENT_DOC_ID}`);
    }
  );
}

export async function saveSiteContentToFirestore(content: SiteContent): Promise<void> {
  const path = `${SITE_CONTENT_COLLECTION}/${SITE_CONTENT_DOC_ID}`;
  try {
    const cleanPayload = JSON.parse(JSON.stringify(content)) as SiteContent;
    await setDoc(doc(db, SITE_CONTENT_COLLECTION, SITE_CONTENT_DOC_ID), {
      ...cleanPayload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitContactMessageToFirestore(input: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<ContactMessage> {
  const sentAt = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  try {
    const docRef = await addDoc(collection(db, MESSAGES_COLLECTION), {
      name: input.name.trim().slice(0, 100),
      email: input.email.trim().slice(0, 120),
      topic: input.topic.trim().slice(0, 80),
      message: input.message.trim().slice(0, 2000),
      sentAt,
      createdAt: serverTimestamp(),
    });
    return {
      id: docRef.id,
      name: input.name.trim().slice(0, 100),
      email: input.email.trim().slice(0, 120),
      topic: input.topic.trim().slice(0, 80),
      message: input.message.trim().slice(0, 2000),
      sentAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, MESSAGES_COLLECTION);
  }
}

export async function fetchContactMessagesFromFirestore(): Promise<ContactMessage[]> {
  try {
    const q = query(
      collection(db, MESSAGES_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Partial<ContactMessage>;
      return {
        id: d.id,
        name: String(data.name || ''),
        email: String(data.email || ''),
        topic: String(data.topic || 'General'),
        message: String(data.message || ''),
        sentAt: String(data.sentAt || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MESSAGES_COLLECTION);
  }
}

export async function deleteContactMessageFromFirestore(id: string): Promise<void> {
  const path = `${MESSAGES_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, MESSAGES_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function uploadImageToFirebaseStorage(file: File): Promise<string> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Only PNG, JPEG, or WebP images are supported.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Image must be smaller than 2MB.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `uploads/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}
