import React, { useCallback, useEffect, useRef, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Inbox,
  KeyRound,
  LayoutTemplate,
  LogOut,
  MessageSquareQuote,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { LIVE_BROADCAST_CHANNEL } from '../App';
import { auth, firebaseProjectId, googleProvider } from '../firebase';
import { PublicSiteView } from './PublicSiteView';
import {
  deleteContactMessageFromFirestore,
  fetchContactMessagesFromFirestore,
  saveSiteContentToFirestore,
  uploadImageToFirebaseStorage,
} from '../services/firebaseCms';
import { DEFAULT_SITE_CONTENT } from '../data/defaultSiteContent';
import type {
  BlogPost,
  CapabilityItem,
  ContactMessage,
  ExperienceItem,
  IllustrationKey,
  LogoStyle,
  ProjectItem,
  SiteContent,
  TestimonialItem,
} from '../types/cms';
import { BrandMark } from './Navbar';

type AdminTab =
  | 'brand'
  | 'hero'
  | 'portfolio'
  | 'blog'
  | 'testimonials'
  | 'about'
  | 'inbox'
  | 'account';

interface AuthStatus {
  configured: boolean;
  envManaged: boolean;
  authenticated: boolean;
  username?: string;
}

interface AdminPanelProps {
  content: SiteContent;
  token: string | null;
  firebaseUser: User | null;
  firebaseAuthReady: boolean;
  onTokenChange: (token: string | null) => void;
  onContentSaved: (updated: SiteContent) => void;
  onExitAdmin: () => void;
}

const ILLUSTRATION_OPTIONS: { value: IllustrationKey; label: string }[] = [
  { value: 'wayfinder', label: 'Transit Route Sketch' },
  { value: 'koto', label: 'Editorial Book Sketch' },
  { value: 'loomis', label: 'Studio Speaker Sketch' },
  { value: 'fieldnotes', label: 'Writer Manuscript Sketch' },
  { value: 'verve', label: 'Coffee Mug Character' },
  { value: 'monotype', label: 'Typography Specimen' },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  content,
  token,
  firebaseUser,
  firebaseAuthReady,
  onTokenChange,
  onContentSaved,
  onExitAdmin,
}) => {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('brand');
  const [draft, setDraft] = useState<SiteContent>(() => structuredClone(content));
  const [isDirty, setIsDirty] = useState(false);
  const [autoSaveLive, setAutoSaveLive] = useState(true);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');
  const [saveError, setSaveError] = useState('');
  const isDirtyRef = useRef(false);
  isDirtyRef.current = isDirty;

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newAdminUser, setNewAdminUser] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const isBackendAuthed = Boolean(token && authStatus?.authenticated);
  const isFirebaseAuthed = Boolean(firebaseUser);
  const isSignedIn = isFirebaseAuthed || isBackendAuthed;

  useEffect(() => {
    if (!isDirtyRef.current) {
      setDraft(structuredClone(content));
    }
  }, [content]);

  useEffect(() => {
    let active = true;
    async function checkAuth() {
      setAuthLoading(true);
      try {
        const res = await fetch('/api/admin/auth-status', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Backend unavailable');
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Static deployment');
        }
        const data = (await res.json()) as AuthStatus;
        if (!active) return;
        setBackendAvailable(true);
        setAuthStatus(data);
        if (token && !data.authenticated) {
          onTokenChange(null);
        }
      } catch {
        if (active) {
          setBackendAvailable(false);
          setAuthStatus({ configured: true, envManaged: false, authenticated: false });
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    checkAuth();
    return () => {
      active = false;
    };
  }, [token, onTokenChange]);

  useEffect(() => {
    if (!isSignedIn || activeTab !== 'inbox') return;
    let active = true;
    setMessagesLoading(true);

    async function loadMessages() {
      let loaded: ContactMessage[] = [];
      if (isFirebaseAuthed) {
        try {
          loaded = await fetchContactMessagesFromFirestore();
        } catch {
          // Fallback to backend inbox if Firestore rules deny or collection empty
        }
      }
      if (loaded.length === 0 && isBackendAuthed && token) {
        try {
          const res = await fetch('/api/admin/messages', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) loaded = data;
          }
        } catch {
          // Ignore network errors
        }
      }
      if (active) {
        setMessages(loaded);
        setMessagesLoading(false);
      }
    }

    void loadMessages();
    return () => {
      active = false;
    };
  }, [isSignedIn, isFirebaseAuthed, isBackendAuthed, token, activeTab]);

  const updateDraft = (updater: (prev: SiteContent) => SiteContent) => {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setSaveFeedback('');
    setSaveError('');
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(
        msg.includes('popup-closed-by-user')
          ? 'Sign-in popup was closed before completing.'
          : msg
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const isClaimMode = authStatus && !authStatus.configured;
    if (!loginUser.trim() || !loginPass) {
      setAuthError('Please enter both username and password.');
      return;
    }

    if (isClaimMode) {
      if (loginUser.trim().length < 3) {
        setAuthError('Username must be at least 3 characters.');
        return;
      }
      if (loginPass.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      if (loginPass !== confirmPass) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = isClaimMode ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUser.trim(),
          password: loginPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Authentication failed.');
        return;
      }

      onTokenChange(data.token);
      setAuthStatus({
        configured: true,
        envManaged: Boolean(authStatus?.envManaged),
        authenticated: true,
        username: data.username,
      });
      setLoginPass('');
      setConfirmPass('');
    } catch {
      setAuthError('Backend login is unavailable on static hosting. Please sign in with Google above.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const broadcastLiveUpdate = useCallback((updated: SiteContent) => {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(LIVE_BROADCAST_CHANNEL);
        channel.postMessage({ type: 'content-updated', content: updated });
        channel.close();
      } catch {
        // Ignore BroadcastChannel errors
      }
    }
  }, []);

  const persistDraft = useCallback(
    async (payloadToSave: SiteContent) => {
      if (!isSignedIn) return;
      setSaving(true);
      setSaveError('');

      let savedToFirebase = false;
      let savedToBackend = false;
      let firebaseErrMsg = '';
      let finalSaved: SiteContent = payloadToSave;

      try {
        if (isFirebaseAuthed) {
          try {
            await saveSiteContentToFirestore(payloadToSave);
            savedToFirebase = true;
          } catch (err) {
            firebaseErrMsg =
              err instanceof Error ? err.message : 'Failed to save to Firestore.';
          }
        }

        if (isBackendAuthed && token) {
          try {
            const res = await fetch('/api/admin/content', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(payloadToSave),
            });
            if (res.status === 401) {
              onTokenChange(null);
            } else if (res.ok) {
              const updated = (await res.json()) as SiteContent;
              finalSaved = updated;
              savedToBackend = true;
            }
          } catch {
            // Ignore backend error if running static + Firebase
          }
        }

        if (!savedToFirebase && !savedToBackend) {
          setSaveError(
            firebaseErrMsg ||
              'Could not save changes. Ensure Firestore rules allow your signed-in admin email.'
          );
          return;
        }

        onContentSaved(finalSaved);
        broadcastLiveUpdate(finalSaved);
        setIsDirty(false);
        if (savedToFirebase && savedToBackend) {
          setSaveFeedback(`Live synced to Firebase (${firebaseProjectId}) & studio server.`);
        } else if (savedToFirebase) {
          setSaveFeedback(`Live published to Firebase (${firebaseProjectId}).`);
        } else {
          setSaveFeedback('Live published to studio server.');
        }
      } finally {
        setSaving(false);
      }
    },
    [
      isSignedIn,
      isFirebaseAuthed,
      isBackendAuthed,
      token,
      onTokenChange,
      onContentSaved,
      broadcastLiveUpdate,
    ]
  );

  const handleSaveChanges = async () => {
    await persistDraft(draft);
  };

  // Debounced auto-save so edits publish live automatically (1.2s after pausing edits)
  useEffect(() => {
    if (!autoSaveLive || !isSignedIn || !isDirty || saving) return;
    const timer = window.setTimeout(() => {
      void persistDraft(draft);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [autoSaveLive, isSignedIn, isDirty, saving, draft, persistDraft]);

  const handleUploadImage = async (
    file: File,
    onSuccess: (uploadedUrl: string) => void
  ) => {
    setSaveError('');
    if (file.size > 2 * 1024 * 1024) {
      setSaveError('Image must be smaller than 2MB.');
      return;
    }

    if (isFirebaseAuthed) {
      try {
        const url = await uploadImageToFirebaseStorage(file);
        onSuccess(url);
        return;
      } catch {
        // Fallback to backend upload if Storage rules are not enabled yet
      }
    }

    if (isBackendAuthed && token) {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('/api/admin/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              filename: file.name,
              mimeType: file.type,
              dataBase64: reader.result,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setSaveError(data?.error || 'Upload failed.');
            return;
          }
          onSuccess(data.url);
        } catch {
          setSaveError('Image upload failed.');
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    setSaveError('Connect Google Firebase or studio backend to upload images.');
  };

  const handleDeleteMessage = async (id: string) => {
    if (isFirebaseAuthed) {
      try {
        await deleteContactMessageFromFirestore(id);
      } catch {
        // Continue to try backend deletion
      }
    }
    if (isBackendAuthed && token) {
      try {
        await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors
      }
    }
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    setSaveError('');
    try {
      const resetCopy = structuredClone(DEFAULT_SITE_CONTENT);
      if (isFirebaseAuthed) {
        await saveSiteContentToFirestore(resetCopy);
      }
      if (isBackendAuthed && token) {
        await fetch('/api/admin/reset-defaults', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      setDraft(structuredClone(resetCopy));
      setIsDirty(false);
      onContentSaved(resetCopy);
      broadcastLiveUpdate(resetCopy);
      setConfirmReset(false);
      setSaveFeedback('Site content restored to initial defaults.');
    } catch {
      setSaveError('Could not reset defaults. Please verify your permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPwdError('');
    setPwdFeedback('');

    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: currentPwd,
          newUsername: newAdminUser.trim(),
          newPassword: newPwd,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdError(data?.error || 'Could not update credentials.');
        return;
      }
      if (data.token) onTokenChange(data.token);
      setCurrentPwd('');
      setNewPwd('');
      setPwdFeedback(`Updated credentials for ${data.username}.`);
    } catch {
      setPwdError('Network error while updating credentials.');
    }
  };

  const handleSignOutAll = async () => {
    onTokenChange(null);
    if (firebaseUser) {
      await signOut(auth);
    }
  };

  const moveItem = <T,>(arr: T[], index: number, direction: -1 | 1): T[] => {
    const target = index + direction;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    return copy;
  };

  if (authLoading || !firebaseAuthReady) {
    return (
      <div className="min-h-screen bg-[#EFEFEF] flex items-center justify-center p-6">
        <div className="rounded-[28px] bg-white px-8 py-6 shadow-sm text-sm text-[#555555]">
          Checking admin session...
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    const isClaimMode = backendAvailable && authStatus && !authStatus.configured;
    return (
      <div className="min-h-screen bg-[#EFEFEF] flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md rounded-[28px] bg-white p-8 sm:p-10 shadow-[0_4px_28px_rgba(0,0,0,0.04)] border border-black/5">
          <div className="flex items-center justify-between gap-4">
            <BrandMark brand={content.brand} />
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] hover:text-[#111111] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to site
            </button>
          </div>

          <h1 className="mt-7 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
            {isClaimMode ? 'Set up admin access' : 'Admin sign in'}
          </h1>
          <p className="mt-2 text-sm text-[#555555] leading-relaxed">
            Sign in with Google to save changes directly to Firebase ({firebaseProjectId}), or use your studio credentials.
          </p>

          <button
            type="button"
            disabled={authSubmitting}
            onClick={handleGoogleSignIn}
            className="mt-6 w-full rounded-full border border-[#141414] bg-[#141414] py-2.5 px-6 text-sm font-medium text-white hover:bg-[#2B2B2B] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {authSubmitting ? 'Connecting...' : 'Sign in with Google (Firebase)'}
          </button>

          {backendAvailable && (
            <>
              <div className="my-6 flex items-center gap-3 text-xs text-[#8A8A8A]">
                <span className="h-px flex-1 bg-black/10" />
                <span>or studio login</span>
                <span className="h-px flex-1 bg-black/10" />
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-username"
                    className="block text-xs font-medium text-[#555555] mb-1.5"
                  >
                    Admin Username
                  </label>
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    value={loginUser}
                    onChange={(e) => setLoginUser(e.target.value)}
                    placeholder="Enter username"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-medium text-[#555555] mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete={isClaimMode ? 'new-password' : 'current-password'}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
                  />
                </div>

                {isClaimMode && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-xs font-medium text-[#555555] mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="admin-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full rounded-full border border-[#141414] bg-white py-2.5 px-6 text-sm font-medium text-[#141414] hover:bg-[#141414] hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {authSubmitting
                    ? 'Verifying...'
                    : isClaimMode
                      ? 'Claim Studio Access'
                      : 'Sign In'}
                </button>
              </form>
            </>
          )}

          {authError && (
            <p role="alert" className="mt-4 text-xs font-medium text-[#B91C1C]">
              {authError}
            </p>
          )}
        </div>
      </div>
    );
  }

  const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'brand', label: 'Brand & Logo', icon: <Palette className="w-4 h-4" /> },
    { id: 'hero', label: 'Hero & Contact', icon: <LayoutTemplate className="w-4 h-4" /> },
    { id: 'portfolio', label: 'Portfolio', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'blog', label: 'Blog Posts', icon: <FileText className="w-4 h-4" /> },
    { id: 'testimonials', label: 'Testimonials', icon: <MessageSquareQuote className="w-4 h-4" /> },
    { id: 'about', label: 'About & Skills', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'inbox', label: 'Inbox', icon: <Inbox className="w-4 h-4" /> },
    { id: 'account', label: 'Security & Reset', icon: <KeyRound className="w-4 h-4" /> },
  ];

  const signedInIdentity = firebaseUser?.email || authStatus?.username || 'Admin';

  return (
    <div className="min-h-screen bg-[#EFEFEF] py-5 sm:py-8 px-4 sm:px-8 text-[#141414]">
      <div className="max-w-[1280px] mx-auto space-y-6">
        <header className="rounded-[24px] bg-white px-6 sm:px-8 py-4 shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg font-extrabold tracking-tight text-[#111111]">
              Studio Admin
            </span>
            <span className="text-xs text-[#757575] hidden sm:inline">
              {signedInIdentity} · Firebase: {firebaseProjectId}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isFirebaseAuthed && (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#141414] px-4 py-2 text-xs font-medium text-[#141414] hover:bg-[#141414] hover:text-white transition-colors cursor-pointer"
              >
                Connect Google for Firebase
              </button>
            )}

            <button
              type="button"
              onClick={() => setAutoSaveLive((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                autoSaveLive
                  ? 'border-[#141414] bg-[#F5F5F5] text-[#141414]'
                  : 'border-[#D4D4D4] text-[#666666] hover:border-[#141414]'
              }`}
            >
              Auto-Save Live: {autoSaveLive ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={() => setShowLivePreview((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                showLivePreview
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : 'border-[#D4D4D4] text-[#141414] hover:border-[#141414]'
              }`}
            >
              {showLivePreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showLivePreview ? 'Hide Preview' : 'Live Preview'}
            </button>

            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4D4] px-4 py-2 text-xs font-medium text-[#141414] hover:border-[#141414] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              View Live Site
            </button>

            <button
              type="button"
              onClick={handleSaveChanges}
              disabled={saving || !isDirty}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isDirty
                  ? 'bg-[#141414] text-white hover:bg-[#2A2A2A]'
                  : 'bg-[#E9E9E9] text-[#7A7A7A] cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Syncing...' : isDirty ? 'Save Now' : 'Live Synced'}
            </button>

            <button
              type="button"
              onClick={handleSignOutAll}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E2E2] px-3.5 py-2 text-xs font-medium text-[#555555] hover:text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </header>

        {(saveFeedback || saveError) && (
          <div
            role="status"
            className={`rounded-2xl px-5 py-3 text-sm font-medium flex items-center gap-2 ${
              saveError
                ? 'bg-[#FEE2E2] text-[#991B1B]'
                : 'bg-white text-[#141414] border border-black/10'
            }`}
          >
            {!saveError && <Check className="w-4 h-4" />}
            {saveError || saveFeedback}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-3 rounded-[24px] bg-white p-3 shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
            <nav aria-label="Admin sections" className="flex lg:flex-col gap-1 overflow-x-auto">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#141414] text-white'
                        : 'text-[#555555] hover:bg-[#F5F5F5] hover:text-[#111111]'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          <section className="lg:col-span-9 rounded-[24px] bg-white p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
            {activeTab === 'brand' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#111111]">
                    Brand &amp; Logo
                  </h2>
                  <p className="mt-1 text-sm text-[#555555]">
                    Customize your header logo style, site name, browser title, and footer details.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F7F7F7] border border-black/8 p-5">
                  <p className="text-xs font-medium text-[#757575] mb-3">
                    Header Logo Preview
                  </p>
                  <BrandMark brand={draft.brand} />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#555555] mb-2">
                    Logo Style
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'wordmark', label: 'Text Wordmark' },
                        { id: 'monogram', label: 'Monogram + Name' },
                        { id: 'image', label: 'Custom Logo Image' },
                      ] as { id: LogoStyle; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            brand: { ...prev.brand, logoStyle: opt.id },
                          }))
                        }
                        className={`rounded-full px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                          draft.brand.logoStyle === opt.id
                            ? 'bg-[#141414] text-white'
                            : 'bg-[#F3F3F3] text-[#4A4A4A] hover:bg-[#E7E7E7]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Site / Brand Name"
                    value={draft.brand.siteName}
                    onChange={(v) =>
                      updateDraft((p) => ({ ...p, brand: { ...p.brand, siteName: v } }))
                    }
                  />
                  <Field
                    label="Logo Text (displayed next to icon)"
                    value={draft.brand.logoText}
                    onChange={(v) =>
                      updateDraft((p) => ({ ...p, brand: { ...p.brand, logoText: v } }))
                    }
                  />
                  <Field
                    label="Monogram Initials (2-3 chars)"
                    value={draft.brand.logoMonogram}
                    onChange={(v) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, logoMonogram: v.slice(0, 4) },
                      }))
                    }
                  />
                  <Field
                    label="Browser Page Title"
                    value={draft.brand.pageTitle}
                    onChange={(v) =>
                      updateDraft((p) => ({ ...p, brand: { ...p.brand, pageTitle: v } }))
                    }
                  />
                  <Field
                    label="Studio Contact Email"
                    value={draft.brand.studioEmail}
                    onChange={(v) =>
                      updateDraft((p) => ({ ...p, brand: { ...p.brand, studioEmail: v } }))
                    }
                  />
                  <Field
                    label="Footer Copyright Text"
                    value={draft.brand.footerCopyright}
                    onChange={(v) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, footerCopyright: v },
                      }))
                    }
                  />
                </div>

                <div className="rounded-2xl border border-black/10 p-5 space-y-3">
                  <p className="text-xs font-semibold text-[#111111]">
                    Custom Logo Image (PNG, JPG, or WebP)
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 rounded-full border border-[#141414] px-4 py-2 text-xs font-medium text-[#141414] hover:bg-[#141414] hover:text-white transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Logo File
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          void handleUploadImage(file, (url) => {
                            updateDraft((p) => ({
                              ...p,
                              brand: {
                                ...p.brand,
                                logoStyle: 'image',
                                logoImageUrl: url,
                              },
                            }));
                          });
                        }}
                      />
                    </label>
                    {draft.brand.logoImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            brand: { ...p.brand, logoImageUrl: '', logoStyle: 'wordmark' },
                          }))
                        }
                        className="text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                      >
                        Remove logo image
                      </button>
                    )}
                  </div>
                  <Field
                    label="Or paste direct image URL (https://...)"
                    value={draft.brand.logoImageUrl}
                    onChange={(v) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, logoImageUrl: v },
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {activeTab === 'hero' && (
              <div className="space-y-8">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#111111]">
                    Hero &amp; Contact Section
                  </h2>
                  <p className="mt-1 text-sm text-[#555555]">
                    Edit your opening headline, studio stats, and the closing Say hello card.
                  </p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-display text-base font-bold text-[#111111]">
                    Opening Hero
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field
                      label="Role / Kicker"
                      value={draft.hero.kicker}
                      onChange={(v) =>
                        updateDraft((p) => ({ ...p, hero: { ...p.hero, kicker: v } }))
                      }
                    />
                    <Field
                      label="Headline"
                      value={draft.hero.headline}
                      onChange={(v) =>
                        updateDraft((p) => ({ ...p, hero: { ...p.hero, headline: v } }))
                      }
                    />
                    <Field
                      label="Primary Button Label"
                      value={draft.hero.primaryCtaLabel}
                      onChange={(v) =>
                        updateDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, primaryCtaLabel: v },
                        }))
                      }
                    />
                    <Field
                      label="Secondary Link Label"
                      value={draft.hero.secondaryCtaLabel}
                      onChange={(v) =>
                        updateDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, secondaryCtaLabel: v },
                        }))
                      }
                    />
                  </div>
                  <TextAreaField
                    label="Hero Description"
                    rows={3}
                    value={draft.hero.description}
                    onChange={(v) =>
                      updateDraft((p) => ({ ...p, hero: { ...p.hero, description: v } }))
                    }
                  />

                  <div className="pt-2">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-[#111111]">
                        Hero Metrics Strip
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            hero: {
                              ...p.hero,
                              stats: [
                                ...p.hero.stats,
                                { id: `stat-${Date.now()}`, value: '10+', label: 'New Metric' },
                              ],
                            },
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#141414] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add stat
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {draft.hero.stats.map((stat, idx) => (
                        <div
                          key={stat.id}
                          className="rounded-xl border border-black/10 p-3 flex items-start gap-2"
                        >
                          <div className="flex-1 grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={stat.value}
                              placeholder="Value"
                              onChange={(e) => {
                                const stats = [...draft.hero.stats];
                                stats[idx] = { ...stat, value: e.target.value };
                                updateDraft((p) => ({ ...p, hero: { ...p.hero, stats } }));
                              }}
                              className="rounded-lg border border-black/12 px-2.5 py-1.5 text-sm font-semibold"
                            />
                            <input
                              type="text"
                              value={stat.label}
                              placeholder="Label"
                              onChange={(e) => {
                                const stats = [...draft.hero.stats];
                                stats[idx] = { ...stat, label: e.target.value };
                                updateDraft((p) => ({ ...p, hero: { ...p.hero, stats } }));
                              }}
                              className="rounded-lg border border-black/12 px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <button
                            type="button"
                            aria-label="Remove stat"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                hero: {
                                  ...p.hero,
                                  stats: p.hero.stats.filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            className="p-1.5 text-[#757575] hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-black/8 space-y-4">
                  <h3 className="font-display text-base font-bold text-[#111111]">
                    Closing Contact Card
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Field
                      label="Heading"
                      value={draft.contact.heading}
                      onChange={(v) =>
                        updateDraft((p) => ({ ...p, contact: { ...p.contact, heading: v } }))
                      }
                    />
                    <Field
                      label="Button Label"
                      value={draft.contact.ctaLabel}
                      onChange={(v) =>
                        updateDraft((p) => ({ ...p, contact: { ...p.contact, ctaLabel: v } }))
                      }
                    />
                    <Field
                      label="Availability Note"
                      value={draft.contact.availabilityNote}
                      onChange={(v) =>
                        updateDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, availabilityNote: v },
                        }))
                      }
                    />
                  </div>
                  <TextAreaField
                    label="Contact Message"
                    rows={3}
                    value={draft.contact.description}
                    onChange={(v) =>
                      updateDraft((p) => ({
                        ...p,
                        contact: { ...p.contact, description: v },
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {activeTab === 'portfolio' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#111111]">
                      Portfolio Projects
                    </h2>
                    <p className="mt-1 text-sm text-[#555555]">
                      Add, edit, reorder, or upload custom artwork for every case study.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newProj: ProjectItem = {
                        id: `proj-${Date.now()}`,
                        title: 'New Case Study',
                        category: 'Product Design',
                        year: '2026',
                        client: 'Client Name',
                        summary: 'Short overview of the project and its impact.',
                        illustration: 'wayfinder',
                        imageUrl: '',
                        role: 'Lead Designer',
                        deliverables: ['UI Design', 'Design System'],
                        outcomeMetric: 'Measured client outcome',
                        challenge: 'Describe the core problem solved.',
                        solution: 'Describe your design approach.',
                      };
                      updateDraft((p) => ({ ...p, projects: [newProj, ...p.projects] }));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-5 py-2 text-xs font-medium text-white hover:bg-[#2A2A2A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Project
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Section Heading"
                    value={draft.portfolioHeading}
                    onChange={(v) => updateDraft((p) => ({ ...p, portfolioHeading: v }))}
                  />
                  <Field
                    label="Section Subheading"
                    value={draft.portfolioSubheading}
                    onChange={(v) => updateDraft((p) => ({ ...p, portfolioSubheading: v }))}
                  />
                </div>

                <div className="space-y-5">
                  {draft.projects.map((proj, idx) => (
                    <div
                      key={proj.id}
                      className="rounded-2xl border border-black/12 p-5 space-y-4 bg-[#FAFAFA]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#111111]">
                          {idx + 1}. {proj.title || 'Untitled Project'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Move up"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                projects: moveItem(p.projects, idx, -1),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 hover:border-black cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Move down"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                projects: moveItem(p.projects, idx, 1),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 hover:border-black cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete project"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                projects: p.projects.filter((item) => item.id !== proj.id),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 text-[#B91C1C] hover:border-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Field
                          label="Title"
                          value={proj.title}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, title: v };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />
                        <Field
                          label="Category"
                          value={proj.category}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, category: v };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />
                        <Field
                          label="Year"
                          value={proj.year}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, year: v };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />
                        <Field
                          label="Client"
                          value={proj.client}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, client: v };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />
                        <Field
                          label="Role"
                          value={proj.role}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, role: v };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />
                        <Field
                          label="Outcome Metric"
                          value={proj.outcomeMetric}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, outcomeMetric: v };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />
                      </div>

                      <TextAreaField
                        label="Summary"
                        rows={2}
                        value={proj.summary}
                        onChange={(v) => {
                          const next = [...draft.projects];
                          next[idx] = { ...proj, summary: v };
                          updateDraft((p) => ({ ...p, projects: next }));
                        }}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <TextAreaField
                          label="Challenge"
                          rows={2}
                          value={proj.challenge}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, challenge: v };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />
                        <TextAreaField
                          label="Solution"
                          rows={2}
                          value={proj.solution}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, solution: v };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <Field
                          label="Deliverables (comma separated)"
                          value={proj.deliverables.join(', ')}
                          onChange={(v) => {
                            const next = [...draft.projects];
                            next[idx] = {
                              ...proj,
                              deliverables: v
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                        />

                        <div>
                          <label className="block text-xs font-medium text-[#555555] mb-1.5">
                            Ink Illustration Style
                          </label>
                          <select
                            value={proj.illustration}
                            onChange={(e) => {
                              const next = [...draft.projects];
                              next[idx] = {
                                ...proj,
                                illustration: e.target.value as IllustrationKey,
                              };
                              updateDraft((p) => ({ ...p, projects: next }));
                            }}
                            className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#141414]"
                          >
                            {ILLUSTRATION_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <label className="inline-flex items-center gap-1.5 rounded-full border border-[#141414] bg-white px-4 py-1.5 text-xs font-medium text-[#141414] hover:bg-[#141414] hover:text-white transition-colors cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Upload Custom Image
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              void handleUploadImage(file, (url) => {
                                const next = [...draft.projects];
                                next[idx] = { ...proj, imageUrl: url };
                                updateDraft((p) => ({ ...p, projects: next }));
                              });
                            }}
                          />
                        </label>

                        <input
                          type="text"
                          value={proj.imageUrl || ''}
                          placeholder="Or paste custom image URL (optional)"
                          onChange={(e) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, imageUrl: e.target.value };
                            updateDraft((p) => ({ ...p, projects: next }));
                          }}
                          className="flex-1 min-w-[200px] rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs"
                        />

                        {proj.imageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...draft.projects];
                              next[idx] = { ...proj, imageUrl: '' };
                              updateDraft((p) => ({ ...p, projects: next }));
                            }}
                            className="text-xs text-[#B91C1C] hover:underline cursor-pointer"
                          >
                            Use ink sketch instead
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'blog' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#111111]">
                      Blog Posts
                    </h2>
                    <p className="mt-1 text-sm text-[#555555]">
                      Write, update, or remove journal articles shown on your site.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newPost: BlogPost = {
                        id: `post-${Date.now()}`,
                        title: 'New Studio Note',
                        topic: 'Design Craft',
                        date: new Date().toLocaleDateString('en-US', {
                          month: 'long',
                          day: '2-digit',
                          year: 'numeric',
                        }),
                        readTime: '3 min read',
                        excerpt: 'A brief introduction to what you are exploring.',
                        keyTakeaway: 'One concise sentence summarizing the note.',
                        paragraphs: ['Write your full essay paragraphs here.'],
                      };
                      updateDraft((p) => ({ ...p, posts: [newPost, ...p.posts] }));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-5 py-2 text-xs font-medium text-white hover:bg-[#2A2A2A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> New Post
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Section Heading"
                    value={draft.blogHeading}
                    onChange={(v) => updateDraft((p) => ({ ...p, blogHeading: v }))}
                  />
                  <Field
                    label="Section Subheading"
                    value={draft.blogSubheading}
                    onChange={(v) => updateDraft((p) => ({ ...p, blogSubheading: v }))}
                  />
                </div>

                <div className="space-y-5">
                  {draft.posts.map((post, idx) => (
                    <div
                      key={post.id}
                      className="rounded-2xl border border-black/12 p-5 space-y-4 bg-[#FAFAFA]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#111111]">
                          {idx + 1}. {post.title || 'Untitled Note'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Move up"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                posts: moveItem(p.posts, idx, -1),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 hover:border-black cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Move down"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                posts: moveItem(p.posts, idx, 1),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 hover:border-black cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete post"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                posts: p.posts.filter((item) => item.id !== post.id),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 text-[#B91C1C] hover:border-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Field
                          label="Topic"
                          value={post.topic}
                          onChange={(v) => {
                            const next = [...draft.posts];
                            next[idx] = { ...post, topic: v };
                            updateDraft((p) => ({ ...p, posts: next }));
                          }}
                        />
                        <Field
                          label="Date"
                          value={post.date}
                          onChange={(v) => {
                            const next = [...draft.posts];
                            next[idx] = { ...post, date: v };
                            updateDraft((p) => ({ ...p, posts: next }));
                          }}
                        />
                        <Field
                          label="Read Time"
                          value={post.readTime}
                          onChange={(v) => {
                            const next = [...draft.posts];
                            next[idx] = { ...post, readTime: v };
                            updateDraft((p) => ({ ...p, posts: next }));
                          }}
                        />
                      </div>

                      <Field
                        label="Title"
                        value={post.title}
                        onChange={(v) => {
                          const next = [...draft.posts];
                          next[idx] = { ...post, title: v };
                          updateDraft((p) => ({ ...p, posts: next }));
                        }}
                      />

                      <TextAreaField
                        label="Excerpt"
                        rows={2}
                        value={post.excerpt}
                        onChange={(v) => {
                          const next = [...draft.posts];
                          next[idx] = { ...post, excerpt: v };
                          updateDraft((p) => ({ ...p, posts: next }));
                        }}
                      />

                      <TextAreaField
                        label="Article Body (separate paragraphs with a blank line)"
                        rows={5}
                        value={post.paragraphs.join('\n\n')}
                        onChange={(v) => {
                          const next = [...draft.posts];
                          next[idx] = {
                            ...post,
                            paragraphs: v
                              .split(/\n\s*\n/)
                              .map((s) => s.trim())
                              .filter(Boolean),
                          };
                          updateDraft((p) => ({ ...p, posts: next }));
                        }}
                      />

                      <Field
                        label="Studio Takeaway"
                        value={post.keyTakeaway}
                        onChange={(v) => {
                          const next = [...draft.posts];
                          next[idx] = { ...post, keyTakeaway: v };
                          updateDraft((p) => ({ ...p, posts: next }));
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'testimonials' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#111111]">
                      Testimonials
                    </h2>
                    <p className="mt-1 text-sm text-[#555555]">
                      Manage client quotes, names, roles, companies, and outcomes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newItem: TestimonialItem = {
                        id: `test-${Date.now()}`,
                        quote: 'Working together made our product feel remarkably clear and joyful.',
                        authorName: 'Client Name',
                        authorRole: 'Founder',
                        company: 'Studio Co.',
                        outcome: 'Delivered ahead of launch',
                        avatarUrl: '',
                      };
                      updateDraft((p) => ({
                        ...p,
                        testimonials: [newItem, ...p.testimonials],
                      }));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-5 py-2 text-xs font-medium text-white hover:bg-[#2A2A2A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Testimonial
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Section Heading"
                    value={draft.testimonialsHeading}
                    onChange={(v) => updateDraft((p) => ({ ...p, testimonialsHeading: v }))}
                  />
                  <Field
                    label="Section Subheading"
                    value={draft.testimonialsSubheading}
                    onChange={(v) =>
                      updateDraft((p) => ({ ...p, testimonialsSubheading: v }))
                    }
                  />
                </div>

                <div className="space-y-4">
                  {draft.testimonials.map((t, idx) => (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-black/12 p-5 space-y-4 bg-[#FAFAFA]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#111111]">
                          {idx + 1}. {t.authorName} ({t.company})
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Move up"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                testimonials: moveItem(p.testimonials, idx, -1),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 hover:border-black cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Move down"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                testimonials: moveItem(p.testimonials, idx, 1),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 hover:border-black cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete testimonial"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                testimonials: p.testimonials.filter((item) => item.id !== t.id),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-white border border-black/10 text-[#B91C1C] hover:border-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <TextAreaField
                        label="Client Quote"
                        rows={3}
                        value={t.quote}
                        onChange={(v) => {
                          const next = [...draft.testimonials];
                          next[idx] = { ...t, quote: v };
                          updateDraft((p) => ({ ...p, testimonials: next }));
                        }}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Field
                          label="Author Name"
                          value={t.authorName}
                          onChange={(v) => {
                            const next = [...draft.testimonials];
                            next[idx] = { ...t, authorName: v };
                            updateDraft((p) => ({ ...p, testimonials: next }));
                          }}
                        />
                        <Field
                          label="Role / Title"
                          value={t.authorRole}
                          onChange={(v) => {
                            const next = [...draft.testimonials];
                            next[idx] = { ...t, authorRole: v };
                            updateDraft((p) => ({ ...p, testimonials: next }));
                          }}
                        />
                        <Field
                          label="Company / Organization"
                          value={t.company}
                          onChange={(v) => {
                            const next = [...draft.testimonials];
                            next[idx] = { ...t, company: v };
                            updateDraft((p) => ({ ...p, testimonials: next }));
                          }}
                        />
                        <Field
                          label="Outcome Highlight (optional)"
                          value={t.outcome}
                          onChange={(v) => {
                            const next = [...draft.testimonials];
                            next[idx] = { ...t, outcome: v };
                            updateDraft((p) => ({ ...p, testimonials: next }));
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="space-y-8">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#111111]">
                    About, Capabilities &amp; Experience
                  </h2>
                  <p className="mt-1 text-sm text-[#555555]">
                    Update your biography, service capabilities, and work history.
                  </p>
                </div>

                <div className="space-y-4">
                  <Field
                    label="About Heading"
                    value={draft.about.heading}
                    onChange={(v) =>
                      updateDraft((p) => ({ ...p, about: { ...p.about, heading: v } }))
                    }
                  />
                  <TextAreaField
                    label="Biography"
                    rows={4}
                    value={draft.about.bio}
                    onChange={(v) =>
                      updateDraft((p) => ({ ...p, about: { ...p.about, bio: v } }))
                    }
                  />
                </div>

                <div className="pt-4 border-t border-black/8 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#111111]">
                      Capabilities
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const nextCap: CapabilityItem = {
                          id: `cap-${Date.now()}`,
                          index: String(draft.about.capabilities.length + 1).padStart(2, '0'),
                          title: 'New Capability',
                          description: 'Describe what you offer.',
                        };
                        updateDraft((p) => ({
                          ...p,
                          about: {
                            ...p.about,
                            capabilities: [...p.about.capabilities, nextCap],
                          },
                        }));
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#141414] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add capability
                    </button>
                  </div>

                  {draft.about.capabilities.map((cap, idx) => (
                    <div
                      key={cap.id}
                      className="rounded-xl border border-black/10 p-4 space-y-3 bg-[#FAFAFA]"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          value={cap.index}
                          onChange={(e) => {
                            const caps = [...draft.about.capabilities];
                            caps[idx] = { ...cap, index: e.target.value };
                            updateDraft((p) => ({
                              ...p,
                              about: { ...p.about, capabilities: caps },
                            }));
                          }}
                          className="w-16 rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm font-semibold tabular-nums"
                        />
                        <input
                          type="text"
                          value={cap.title}
                          onChange={(e) => {
                            const caps = [...draft.about.capabilities];
                            caps[idx] = { ...cap, title: e.target.value };
                            updateDraft((p) => ({
                              ...p,
                              about: { ...p.about, capabilities: caps },
                            }));
                          }}
                          className="flex-1 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-sm font-semibold"
                        />
                        <button
                          type="button"
                          aria-label="Remove capability"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              about: {
                                ...p.about,
                                capabilities: p.about.capabilities.filter((c) => c.id !== cap.id),
                              },
                            }))
                          }
                          className="p-1.5 text-[#757575] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={cap.description}
                        onChange={(e) => {
                          const caps = [...draft.about.capabilities];
                          caps[idx] = { ...cap, description: e.target.value };
                          updateDraft((p) => ({
                            ...p,
                            about: { ...p.about, capabilities: caps },
                          }));
                        }}
                        className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm resize-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-black/8 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#111111]">
                      Background / Experience
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const nextExp: ExperienceItem = {
                          id: `exp-${Date.now()}`,
                          period: '2026',
                          role: 'Design Role',
                          studio: 'Studio Name',
                          location: 'Remote',
                        };
                        updateDraft((p) => ({
                          ...p,
                          about: {
                            ...p.about,
                            experience: [...p.about.experience, nextExp],
                          },
                        }));
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#141414] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add experience
                    </button>
                  </div>

                  {draft.about.experience.map((exp, idx) => (
                    <div
                      key={exp.id}
                      className="rounded-xl border border-black/10 p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-[#FAFAFA]"
                    >
                      <input
                        type="text"
                        value={exp.role}
                        placeholder="Role"
                        onChange={(e) => {
                          const list = [...draft.about.experience];
                          list[idx] = { ...exp, role: e.target.value };
                          updateDraft((p) => ({
                            ...p,
                            about: { ...p.about, experience: list },
                          }));
                        }}
                        className="sm:col-span-4 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-sm font-medium"
                      />
                      <input
                        type="text"
                        value={exp.studio}
                        placeholder="Studio"
                        onChange={(e) => {
                          const list = [...draft.about.experience];
                          list[idx] = { ...exp, studio: e.target.value };
                          updateDraft((p) => ({
                            ...p,
                            about: { ...p.about, experience: list },
                          }));
                        }}
                        className="sm:col-span-3 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        value={exp.location}
                        placeholder="Location"
                        onChange={(e) => {
                          const list = [...draft.about.experience];
                          list[idx] = { ...exp, location: e.target.value };
                          updateDraft((p) => ({
                            ...p,
                            about: { ...p.about, experience: list },
                          }));
                        }}
                        className="sm:col-span-2 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        value={exp.period}
                        placeholder="Period"
                        onChange={(e) => {
                          const list = [...draft.about.experience];
                          list[idx] = { ...exp, period: e.target.value };
                          updateDraft((p) => ({
                            ...p,
                            about: { ...p.about, experience: list },
                          }));
                        }}
                        className="sm:col-span-2 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs tabular-nums"
                      />
                      <button
                        type="button"
                        aria-label="Remove experience"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            about: {
                              ...p.about,
                              experience: p.about.experience.filter((item) => item.id !== exp.id),
                            },
                          }))
                        }
                        className="sm:col-span-1 justify-self-end p-1.5 text-[#757575] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'inbox' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#111111]">
                    Visitor Inbox
                  </h2>
                  <p className="mt-1 text-sm text-[#555555]">
                    Messages submitted through the &ldquo;{draft.contact.ctaLabel}&rdquo; form.
                  </p>
                </div>

                {messagesLoading ? (
                  <p className="text-sm text-[#666666]">Loading messages...</p>
                ) : messages.length === 0 ? (
                  <div className="rounded-2xl border border-black/8 bg-[#FAFAFA] p-8 text-center">
                    <p className="text-sm font-medium text-[#555555]">
                      No visitor messages yet.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-black/8 border-t border-black/8">
                    {messages.map((msg) => (
                      <div key={msg.id} className="py-5 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6E6E]">
                            <span className="font-semibold text-[#111111]">{msg.name}</span>
                            <span aria-hidden="true">·</span>
                            <span>{msg.email}</span>
                            <span aria-hidden="true">·</span>
                            <span>{msg.topic}</span>
                            <span aria-hidden="true">·</span>
                            <span>{msg.sentAt}</span>
                          </div>
                          <p className="text-sm leading-relaxed text-[#333333] pt-1">
                            {msg.message}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          aria-label="Delete message"
                          className="p-2 rounded-full text-[#757575] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/50 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'account' && (
              <div className="space-y-8">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#111111]">
                    Firebase &amp; Security
                  </h2>
                  <p className="mt-1 text-sm text-[#555555]">
                    Connected Firebase project: {firebaseProjectId}
                  </p>
                </div>

                <div className="rounded-2xl border border-black/10 bg-[#FAFAFA] p-5 space-y-2 text-sm text-[#4A4A4A]">
                  <p className="font-semibold text-[#111111]">
                    Firebase Console Checklist for {firebaseProjectId}
                  </p>
                  <p>
                    1. Enable Firestore Database and Google Sign-In in Authentication inside the Firebase Console.
                  </p>
                  <p>
                    2. Copy the rules from <code className="text-xs bg-white px-1.5 py-0.5 rounded border border-black/10">firestore.rules</code> into Firestore Rules so only your verified admin account can write content and read inbox messages.
                  </p>
                </div>

                {isBackendAuthed && !authStatus?.envManaged && (
                  <form onSubmit={handleChangeCredentials} className="max-w-md space-y-4">
                    <h3 className="font-display text-base font-bold text-[#111111]">
                      Change Studio Server Credentials
                    </h3>
                    <Field
                      label="Current Password"
                      type="password"
                      value={currentPwd}
                      onChange={setCurrentPwd}
                    />
                    <Field
                      label="New Username (optional)"
                      value={newAdminUser}
                      onChange={setNewAdminUser}
                    />
                    <Field
                      label="New Password (min 6 characters)"
                      type="password"
                      value={newPwd}
                      onChange={setNewPwd}
                    />
                    {pwdError && (
                      <p className="text-xs font-medium text-[#B91C1C]">{pwdError}</p>
                    )}
                    {pwdFeedback && (
                      <p className="text-xs font-medium text-[#111111]">{pwdFeedback}</p>
                    )}
                    <button
                      type="submit"
                      className="rounded-full bg-[#141414] px-6 py-2 text-xs font-medium text-white hover:bg-[#2A2A2A] cursor-pointer"
                    >
                      Update Credentials
                    </button>
                  </form>
                )}

                <div className="pt-6 border-t border-black/8 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#111111]">
                    Restore Default Content
                  </h3>
                  <p className="text-sm text-[#555555] max-w-xl">
                    Reset all brand details, hero copy, portfolio items, blog posts, and testimonials back to the original template defaults.
                  </p>
                  {confirmReset ? (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleResetDefaults}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#B91C1C] px-5 py-2 text-xs font-medium text-white hover:bg-[#991B1B] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Confirm Reset to Defaults
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-full border border-[#D4D4D4] px-4 py-2 text-xs font-medium text-[#141414] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#B91C1C] px-5 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#B91C1C] hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Site Content
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {showLivePreview && (
          <div className="rounded-[28px] bg-white p-4 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-black/8 space-y-4">
            <div className="flex items-center justify-between gap-4 px-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111111]">
                  Live Site Preview
                </h2>
                <p className="text-xs text-[#666666]">
                  Updates instantaneously as you edit any field above.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLivePreview(false)}
                className="rounded-full border border-[#D4D4D4] px-4 py-1.5 text-xs font-medium text-[#141414] hover:border-[#141414] cursor-pointer"
              >
                Close Preview
              </button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto rounded-2xl border border-black/8">
              <PublicSiteView content={draft} isPreview />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}

const Field: React.FC<FieldProps> = ({ label, value, onChange, type = 'text' }) => (
  <div>
    <label className="block text-xs font-medium text-[#555555] mb-1.5">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
    />
  </div>
);

interface TextAreaFieldProps {
  label: string;
  value: string;
  rows?: number;
  onChange: (value: string) => void;
}

const TextAreaField: React.FC<TextAreaFieldProps> = ({
  label,
  value,
  rows = 3,
  onChange,
}) => (
  <div>
    <label className="block text-xs font-medium text-[#555555] mb-1.5">{label}</label>
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-[#141414] focus:outline-none focus:border-[#141414] resize-y"
    />
  </div>
);
