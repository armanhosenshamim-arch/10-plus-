import {
  CheckCircle2,
  EyeOff,
  Loader2,
  LogOut,
  Power,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteAdminPhoto,
  fetchAdminAuthStatus,
  fetchAdminDashboard,
  fetchAdminPhotos,
  logoutAdmin,
  prepareAdminPhotoDataUrl,
  setAdminPhotoEnabled,
  uploadAdminPhotoFile,
} from './api';
import { AdminAuthScreen } from './components/AdminAuthScreen';
import { AdminPhotoThumb } from './components/AdminPhotoThumb';
import { PartnerProfilesManager } from './components/PartnerProfilesManager';
import {
  AdminAuthStatus,
  AdminDashboardStats,
  AdminPhotoGender,
  AdminPhotoItem,
  AdminPhotoStatus,
  AdminSession,
} from './types';

const COUNTRY_OPTIONS = [
  { code: 'BD', label: 'Bangladesh (BD)' },
  { code: 'IN', label: 'India (IN)' },
  { code: 'PK', label: 'Pakistan (PK)' },
  { code: 'NP', label: 'Nepal (NP)' },
  { code: 'LK', label: 'Sri Lanka (LK)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
];

function formatUploadDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function AdminApp() {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [authCheckError, setAuthCheckError] = useState<string | null>(null);
  const [session, setSession] = useState<AdminSession | null>(null);

  const [dashboard, setDashboard] = useState<AdminDashboardStats | null>(null);
  const [photos, setPhotos] = useState<AdminPhotoItem[]>([]);
  const [activePhotos, setActivePhotos] = useState<AdminPhotoItem[]>([]);
  const [totalMatchingPhotos, setTotalMatchingPhotos] = useState(0);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [genderFilter, setGenderFilter] = useState<'ALL' | AdminPhotoGender>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminPhotoStatus>('ALL');

  const [maleUploadCountry, setMaleUploadCountry] = useState('BD');
  const [femaleUploadCountry, setFemaleUploadCountry] = useState('BD');
  const [uploadingPool, setUploadingPool] = useState<AdminPhotoGender | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [busyPhotoId, setBusyPhotoId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const maleInputRef = useRef<HTMLInputElement>(null);
  const femaleInputRef = useRef<HTMLInputElement>(null);

  const loadAuthStatus = useCallback(async () => {
    setAuthCheckError(null);
    try {
      const status = await fetchAdminAuthStatus();
      setAuthStatus(status);
    } catch (err) {
      setAuthCheckError(err instanceof Error ? err.message : 'Unable to reach admin backend.');
    }
  }, []);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  const refreshAll = useCallback(
    async (activeToken: string, gFilter = genderFilter, sFilter = statusFilter) => {
      setLoadingData(true);
      setDataError(null);
      try {
        const [dash, list, activeList] = await Promise.all([
          fetchAdminDashboard(activeToken),
          fetchAdminPhotos(activeToken, { gender: gFilter, status: sFilter }),
          fetchAdminPhotos(activeToken, { gender: 'ALL', status: 'active', limit: 200 }),
        ]);
        setDashboard(dash);
        setPhotos(list.items);
        setActivePhotos(activeList.items);
        setTotalMatchingPhotos(list.totalCount);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load dashboard data.';
        if (message.toLowerCase().includes('session') || message.toLowerCase().includes('authentication')) {
          setSession(null);
        } else {
          setDataError(message);
        }
      } finally {
        setLoadingData(false);
      }
    },
    [genderFilter, statusFilter]
  );

  useEffect(() => {
    if (session) {
      void refreshAll(session.token, genderFilter, statusFilter);
    }
  }, [session, genderFilter, statusFilter, refreshAll]);

  const handleUploadFiles = async (gender: AdminPhotoGender, e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0 || !session) return;

    const files = Array.from(fileList);
    e.target.value = '';

    setUploadingPool(gender);
    setUploadError(null);
    setUploadNotice(null);

    const countryCode = gender === 'MALE' ? maleUploadCountry : femaleUploadCountry;
    let uploadedCount = 0;

    try {
      for (const file of files) {
        const dataUrl = await prepareAdminPhotoDataUrl(file);
        await uploadAdminPhotoFile(session.token, {
          gender,
          countryCode,
          imageDataUrl: dataUrl,
        });
        uploadedCount += 1;
      }

      setUploadNotice(
        `Uploaded ${uploadedCount} ${gender === 'MALE' ? 'Male' : 'Female'} ${
          uploadedCount === 1 ? 'photo' : 'photos'
        } (${countryCode}) to active pool.`
      );
      await refreshAll(session.token);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingPool(null);
    }
  };

  const handleToggleStatus = async (photo: AdminPhotoItem) => {
    if (!session) return;
    setBusyPhotoId(photo.id);
    setDataError(null);
    try {
      await setAdminPhotoEnabled(session.token, photo.id, photo.status !== 'active');
      await refreshAll(session.token);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Could not update photo status.');
    } finally {
      setBusyPhotoId(null);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!session) return;
    setBusyPhotoId(photoId);
    setConfirmDeleteId(null);
    setDataError(null);
    try {
      await deleteAdminPhoto(session.token, photoId);
      await refreshAll(session.token);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Could not delete photo.');
    } finally {
      setBusyPhotoId(null);
    }
  };

  const handleSignOut = async () => {
    if (session) {
      await logoutAdmin(session.token);
    }
    setSession(null);
    setDashboard(null);
    setPhotos([]);
    void loadAuthStatus();
  };

  if (authCheckError) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
          <h1 className="text-lg font-bold text-slate-900">Admin Service Unavailable</h1>
          <p className="text-sm text-slate-600">{authCheckError}</p>
          <button
            type="button"
            onClick={() => void loadAuthStatus()}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!authStatus) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Checking admin session...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return <AdminAuthScreen authStatus={authStatus} onAuthenticated={setSession} />;
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Photo Pool Admin
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#overview" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#upload" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Upload Photos
            </a>
            <a href="#recent" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Recent Uploads
            </a>
            <a href="#library" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Photo Library
            </a>
            <a href="#profiles" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Partner Profiles
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs font-medium text-slate-500 whitespace-nowrap">
              {session.username}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 space-y-10 flex-1">
        {/* 1. Dashboard Overview */}
        <section id="overview" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Real Photo Pool Overview
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Manage active Male and Female portraits served to Online Game modes.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingData}
              onClick={() => void refreshAll(session.token)}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Total Male Photos</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {dashboard ? dashboard.totalMale : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {dashboard ? `${dashboard.activeMale} active` : 'Loading...'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Total Female Photos</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {dashboard ? dashboard.totalFemale : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {dashboard ? `${dashboard.activeFemale} active` : 'Loading...'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Total Photos</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {dashboard ? dashboard.totalPhotos : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {dashboard ? `${dashboard.disabledPhotos} disabled` : 'Loading...'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Recent Uploads</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {dashboard ? dashboard.recentUploads.length : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {dashboard ? `${dashboard.playerSubmittedCount} player-consented` : 'Loading...'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 md:col-span-1">
              <p className="text-xs font-semibold text-slate-500">Partner Profiles</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {dashboard ? dashboard.totalProfiles : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {dashboard ? `${dashboard.activeProfiles} active` : 'Loading...'}
              </p>
            </div>
          </div>
        </section>

        {/* 2. Separate Upload Pools (MALE PHOTO / FEMALE PHOTO) */}
        <section id="upload" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Upload Photos</h2>
            <p className="text-sm text-slate-600">
              Upload verified adult portraits directly into the Male or Female pool. Supports JPG, PNG, and WEBP.
            </p>
          </div>

          {uploadNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{uploadNotice}</span>
            </div>
          )}

          {uploadError && (
            <div
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700"
              role="alert"
            >
              {uploadError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* MALE PHOTO UPLOAD */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">MALE PHOTO</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Uploads to Male Photo Pool · Shown randomly to Female players
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
                  {dashboard ? `${dashboard.activeMale} active` : ''}
                </span>
              </div>

              <div>
                <label
                  htmlFor="male-country-select"
                  className="block text-xs font-semibold text-slate-600 mb-1.5"
                >
                  Region Tag
                </label>
                <select
                  id="male-country-select"
                  value={maleUploadCountry}
                  onChange={(e) => setMaleUploadCountry(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <input
                ref={maleInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => void handleUploadFiles('MALE', e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPool !== null}
                onClick={() => maleInputRef.current?.click()}
                className="w-full min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                {uploadingPool === 'MALE' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Upload Male Photo(s)</span>
              </button>
            </div>

            {/* FEMALE PHOTO UPLOAD */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">FEMALE PHOTO</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Uploads to Female Photo Pool · Shown randomly to Male players
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-rose-700 tabular-nums">
                  {dashboard ? `${dashboard.activeFemale} active` : ''}
                </span>
              </div>

              <div>
                <label
                  htmlFor="female-country-select"
                  className="block text-xs font-semibold text-slate-600 mb-1.5"
                >
                  Region Tag
                </label>
                <select
                  id="female-country-select"
                  value={femaleUploadCountry}
                  onChange={(e) => setFemaleUploadCountry(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <input
                ref={femaleInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => void handleUploadFiles('FEMALE', e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPool !== null}
                onClick={() => femaleInputRef.current?.click()}
                className="w-full min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                {uploadingPool === 'FEMALE' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Upload Female Photo(s)</span>
              </button>
            </div>
          </div>
        </section>

        {/* 3. Recent Uploads */}
        <section id="recent" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-900">Recent Uploads</h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              Latest {dashboard?.recentUploads.length ?? 0} entries
            </span>
          </div>

          {!dashboard || dashboard.recentUploads.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
              No recent uploads yet. Upload Male or Female portraits above to populate the pool.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {dashboard.recentUploads.map((item) => (
                <div
                  key={`recent-${item.id}`}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-square bg-slate-100">
                    <AdminPhotoThumb
                      previewUrl={item.previewUrl}
                      token={session.token}
                      alt={`${item.gender} portrait ${item.id}`}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-2 text-[11px] space-y-0.5">
                    <p className="font-semibold text-slate-800 truncate">
                      {item.gender} · {item.countryCode}
                    </p>
                    <p
                      className={`font-medium ${
                        item.status === 'active' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {item.status === 'active' ? 'Active' : 'Disabled'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Photo Management Library */}
        <section id="library" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Photo Management</h2>
              <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                Showing {photos.length} of {totalMatchingPhotos} matching photos
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Gender Filter */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                {(['ALL', 'MALE', 'FEMALE'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenderFilter(g)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      genderFilter === g
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {g === 'ALL' ? 'All Pools' : g === 'MALE' ? 'Male Pool' : 'Female Pool'}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                {(['ALL', 'active', 'disabled'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === st
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st === 'ALL' ? 'All Status' : st === 'active' ? 'Active' : 'Disabled'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {dataError && (
            <div
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700"
              role="alert"
            >
              {dataError}
            </div>
          )}

          {loadingData && photos.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Loading photo database...
            </div>
          ) : photos.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">No photos match this filter</p>
              <p className="text-xs text-slate-500">
                Upload new Male or Female photos above, or switch your filter selection.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-4">Photo</th>
                      <th className="py-3 px-4">Photo ID &amp; Storage Ref</th>
                      <th className="py-3 px-4">Pool</th>
                      <th className="py-3 px-4">Uploaded</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {photos.map((photo) => {
                      const isBusy = busyPhotoId === photo.id;
                      const isConfirmingDelete = confirmDeleteId === photo.id;
                      return (
                        <tr key={photo.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 w-20">
                            <div className="w-14 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                              <AdminPhotoThumb
                                previewUrl={photo.previewUrl}
                                token={session.token}
                                alt={`Photo ${photo.id}`}
                                className="w-full h-full"
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-mono text-xs font-semibold text-slate-900">
                              {photo.id}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 truncate max-w-[240px]">
                              {photo.storageDriver}: {photo.storageKey}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              {photo.sourceType === 'player_consent'
                                ? 'Player Consent Upload'
                                : 'Admin Upload'}{' '}
                              · {formatByteSize(photo.byteSize)}
                            </p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <p
                              className={`text-xs font-bold ${
                                photo.gender === 'MALE' ? 'text-blue-700' : 'text-rose-700'
                              }`}
                            >
                              {photo.gender}
                            </p>
                            <p className="text-xs text-slate-500">{photo.countryCode}</p>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                            {formatUploadDate(photo.createdAt)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {photo.status === 'active' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Active</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Disabled</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleToggleStatus(photo)}
                                className="min-h-[36px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>{photo.status === 'active' ? 'Disable' : 'Enable'}</span>
                              </button>

                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDeletePhoto(photo.id)}
                                    className="min-h-[36px] px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 whitespace-nowrap"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(photo.id)}
                                  className="min-h-[36px] px-3 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* 5. Fictional Partner Profiles & Locked Secret Information */}
        <PartnerProfilesManager
          token={session.token}
          activePhotos={activePhotos}
          onProfilesChanged={() => void refreshAll(session.token)}
          onSessionExpired={() => setSession(null)}
        />
      </main>
    </div>
  );
}
