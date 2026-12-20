import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './firebase';
import {
  fetchSiteContentFromFirestore,
  subscribeToSiteContent,
} from './services/firebaseCms';
import { DEFAULT_SITE_CONTENT } from './data/defaultSiteContent';
import type { SiteContent } from './types/cms';
import { PublicSiteView } from './components/PublicSiteView';
import { AdminPanel } from './components/AdminPanel';

function isAdminPath(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export const LIVE_BROADCAST_CHANNEL = 'studio_cms_live';

export default function App() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [isAdminView, setIsAdminView] = useState<boolean>(() => isAdminPath());
  // Auth bearer token held strictly in memory (never in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setFirebaseAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitialContent() {
      const firestoreContent = await fetchSiteContentFromFirestore();
      if (active && firestoreContent) {
        setContent(firestoreContent);
        return;
      }

      try {
        const res = await fetch('/api/content');
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = (await res.json()) as SiteContent;
          if (active && data && data.brand && data.hero) {
            setContent(data);
          }
        }
      } catch {
        // Fallback to DEFAULT_SITE_CONTENT
      }
    }

    void loadInitialContent();

    // 1. Live Firestore listener (updates immediately across devices/visitors)
    const unsubscribeFirestore = subscribeToSiteContent((liveContent) => {
      if (active) {
        setContent(liveContent);
      }
    });

    // 2. Live same-browser BroadcastChannel sync across tabs
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(LIVE_BROADCAST_CHANNEL);
      channel.onmessage = (event) => {
        if (
          active &&
          event.data &&
          event.data.type === 'content-updated' &&
          event.data.content
        ) {
          setContent(event.data.content as SiteContent);
        }
      };
    }

    // 3. Live SSE stream from Express backend when server.ts is active
    let eventSource: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      try {
        eventSource = new EventSource('/api/content/stream');
        eventSource.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data) as Partial<SiteContent>;
            if (active && parsed && parsed.brand && parsed.hero) {
              setContent(parsed as SiteContent);
            }
          } catch {
            // Ignore malformed SSE frame
          }
        };
        eventSource.onerror = () => {
          // Close quietly on static hosting where /api/content/stream does not exist
          eventSource?.close();
        };
      } catch {
        // Ignore EventSource failures
      }
    }

    return () => {
      active = false;
      unsubscribeFirestore();
      channel?.close();
      eventSource?.close();
    };
  }, []);

  useEffect(() => {
    if (content.brand.pageTitle) {
      document.title = content.brand.pageTitle;
    }
  }, [content.brand.pageTitle]);

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminView(isAdminPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openAdminView = () => {
    if (!isAdminPath()) {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminView(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const exitAdminView = () => {
    if (isAdminPath()) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminView(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (isAdminView) {
    return (
      <AdminPanel
        content={content}
        token={adminToken}
        firebaseUser={firebaseUser}
        firebaseAuthReady={firebaseAuthReady}
        onTokenChange={setAdminToken}
        onContentSaved={(updated) => setContent(updated)}
        onExitAdmin={exitAdminView}
      />
    );
  }

  return <PublicSiteView content={content} onOpenAdmin={openAdminView} />;
}
