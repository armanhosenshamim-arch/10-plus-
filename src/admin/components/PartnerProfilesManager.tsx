import {
  CheckCircle2,
  Eye,
  EyeOff,
  ImageOff,
  Languages,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ChangeEvent,
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DefaultAvatarSvg } from '../../games/lifePartner/components/DefaultAvatarSvg';
import {
  createAdminProfile,
  deleteAdminProfile,
  fetchAdminProfiles,
  prepareAdminPhotoDataUrl,
  setAdminProfileEnabled,
  translateAdminProfileBnToEn,
  updateAdminProfile,
  uploadAdminPhotoFile,
} from '../api';
import {
  AdminPartnerProfile,
  AdminPartnerProfilePayload,
  AdminPhotoGender,
  AdminPhotoItem,
  AdminPhotoStatus,
  AdminProfileTranslationInput,
} from '../types';
import { AdminPhotoThumb } from './AdminPhotoThumb';

interface PartnerProfilesManagerProps {
  token: string;
  activePhotos: AdminPhotoItem[];
  onProfilesChanged: () => void;
  onSessionExpired: () => void;
}

type PreviewLang = 'en' | 'bn';

type TranslatableField =
  | 'name'
  | 'hobby'
  | 'favoriteFood'
  | 'interests'
  | 'relationshipStyle'
  | 'personality'
  | 'secretInfo';

type ManualEnMap = Record<TranslatableField, boolean>;

const ALL_TRANSLATABLE_FIELDS: TranslatableField[] = [
  'name',
  'hobby',
  'favoriteFood',
  'interests',
  'relationshipStyle',
  'personality',
  'secretInfo',
];

function createManualEnMap(value: boolean): ManualEnMap {
  return {
    name: value,
    hobby: value,
    favoriteFood: value,
    interests: value,
    relationshipStyle: value,
    personality: value,
    secretInfo: value,
  };
}

interface ProfileFormState {
  customId: string;
  gender: AdminPhotoGender;
  photoId: string | null;
  name: string;
  nameBn: string;
  age: string;
  personality: string;
  personalityBn: string;
  hobby: string;
  hobbyBn: string;
  favoriteFood: string;
  favoriteFoodBn: string;
  interestsText: string;
  interestsBnText: string;
  relationshipStyle: string;
  relationshipStyleBn: string;
  secretInfo: string;
  secretInfoBn: string;
  enManuallyEdited: boolean;
  status: AdminPhotoStatus;
}

const EMPTY_FORM: ProfileFormState = {
  customId: '',
  gender: 'FEMALE',
  photoId: null,
  name: '',
  nameBn: '',
  age: '24',
  personality: '',
  personalityBn: '',
  hobby: '',
  hobbyBn: '',
  favoriteFood: '',
  favoriteFoodBn: '',
  interestsText: '',
  interestsBnText: '',
  relationshipStyle: '',
  relationshipStyleBn: '',
  secretInfo: '',
  secretInfoBn: '',
  enManuallyEdited: false,
  status: 'active',
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBengaliNumber(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function splitInterestList(raw: string): string[] {
  return raw
    .split(/[,،;]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
}

function getBnFieldValue(state: ProfileFormState, field: TranslatableField): string {
  switch (field) {
    case 'name':
      return state.nameBn.trim();
    case 'hobby':
      return state.hobbyBn.trim();
    case 'favoriteFood':
      return state.favoriteFoodBn.trim();
    case 'interests':
      return state.interestsBnText.trim();
    case 'relationshipStyle':
      return state.relationshipStyleBn.trim();
    case 'personality':
      return state.personalityBn.trim();
    case 'secretInfo':
      return state.secretInfoBn.trim();
  }
}

export function PartnerProfilesManager({
  token,
  activePhotos,
  onProfilesChanged,
  onSessionExpired,
}: PartnerProfilesManagerProps) {
  const [profiles, setProfiles] = useState<AdminPartnerProfile[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [genderFilter, setGenderFilter] = useState<'ALL' | AdminPhotoGender>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminPhotoStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [tableLang, setTableLang] = useState<PreviewLang>('en');
  const [rowLangOverrides, setRowLangOverrides] = useState<Record<string, PreviewLang>>({});

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProfileFormState>(EMPTY_FORM);
  const [manualEnFields, setManualEnFields] = useState<ManualEnMap>(() =>
    createManualEnMap(false)
  );
  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState(true);
  const [translating, setTranslating] = useState(false);
  const [translateNotice, setTranslateNotice] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [newlyUploadedPhotos, setNewlyUploadedPhotos] = useState<AdminPhotoItem[]>([]);
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [busyProfileId, setBusyProfileId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [revealedSecretIds, setRevealedSecretIds] = useState<Record<string, boolean>>({});

  // Refs for safe debounced translation without overwriting concurrent manual EN edits
  const formRef = useRef<ProfileFormState>(form);
  formRef.current = form;

  const manualEnRef = useRef<ManualEnMap>(manualEnFields);
  manualEnRef.current = manualEnFields;

  const pendingBnFieldsRef = useRef<Set<TranslatableField>>(new Set());
  const debounceTimerRef = useRef<number | null>(null);
  const translateSeqRef = useRef(0);
  const formOpenRef = useRef(formOpen);
  formOpenRef.current = formOpen;

  const clearPendingTranslation = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    pendingBnFieldsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      clearPendingTranslation();
    };
  }, [clearPendingTranslation]);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminProfiles(token, {
        gender: genderFilter,
        status: statusFilter,
      });
      setProfiles(data.items);
      setTotalCount(data.totalCount);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load partner profiles.';
      if (
        message.toLowerCase().includes('session') ||
        message.toLowerCase().includes('authentication')
      ) {
        onSessionExpired();
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [token, genderFilter, statusFilter, onSessionExpired]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  // Combine parent active photos with any photo uploaded right inside the form
  const combinedActivePhotos = useMemo(() => {
    const map = new Map<string, AdminPhotoItem>();
    for (const p of newlyUploadedPhotos) {
      if (p.status === 'active') map.set(p.id, p);
    }
    for (const p of activePhotos) {
      if (p.status === 'active') map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [activePhotos, newlyUploadedPhotos]);

  const matchingGenderActivePhotos = useMemo(
    () => combinedActivePhotos.filter((p) => p.gender === form.gender),
    [combinedActivePhotos, form.gender]
  );

  const selectedPhotoObj = useMemo(() => {
    if (!form.photoId) return null;
    const fromActive = matchingGenderActivePhotos.find((p) => p.id === form.photoId);
    if (fromActive) return { previewUrl: fromActive.previewUrl, id: fromActive.id };
    if (editingId) {
      const existingProfile = profiles.find((p) => p.id === editingId);
      if (existingProfile && existingProfile.photoId === form.photoId && existingProfile.photoPreviewUrl) {
        return { previewUrl: existingProfile.photoPreviewUrl, id: existingProfile.photoId };
      }
    }
    return null;
  }, [form.photoId, matchingGenderActivePhotos, editingId, profiles]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) => {
      return (
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.nameBn.toLowerCase().includes(q) ||
        p.hobby.toLowerCase().includes(q) ||
        p.hobbyBn.toLowerCase().includes(q) ||
        p.favoriteFood.toLowerCase().includes(q) ||
        p.favoriteFoodBn.toLowerCase().includes(q)
      );
    });
  }, [profiles, searchQuery]);

  const femaleCount = useMemo(
    () => profiles.filter((p) => p.gender === 'FEMALE').length,
    [profiles]
  );
  const maleCount = useMemo(
    () => profiles.filter((p) => p.gender === 'MALE').length,
    [profiles]
  );

  const getRowLang = (profileId: string): PreviewLang =>
    rowLangOverrides[profileId] ?? tableLang;

  const setAllTableLang = (lang: PreviewLang) => {
    setTableLang(lang);
    setRowLangOverrides({});
  };

  const setSingleRowLang = (profileId: string, lang: PreviewLang) => {
    setRowLangOverrides((prev) => ({ ...prev, [profileId]: lang }));
  };

  /**
   * Calls POST /api/admin/profiles/translate for the requested fields.
   * When `forceOverwrite` is false (automatic mode), any field marked as manually
   * edited in English (`manualEnRef.current[field] === true`) is strictly skipped
   * both before sending and when applying the response.
   */
  const runTranslation = useCallback(
    async (fields: TranslatableField[], forceOverwrite: boolean) => {
      const snapshot = formRef.current;
      const targetFields = fields.filter((field) => {
        if (!forceOverwrite && manualEnRef.current[field]) {
          return false;
        }
        return getBnFieldValue(snapshot, field).length > 0;
      });

      if (targetFields.length === 0) {
        if (forceOverwrite) {
          setTranslateError('Enter Bengali text first to translate into English.');
        }
        return;
      }

      const payload: AdminProfileTranslationInput = {};
      for (const field of targetFields) {
        const val = getBnFieldValue(snapshot, field);
        if (!val) continue;
        switch (field) {
          case 'name':
            payload.nameBn = val;
            break;
          case 'hobby':
            payload.hobbyBn = val;
            break;
          case 'favoriteFood':
            payload.favoriteFoodBn = val;
            break;
          case 'interests':
            payload.interestsBn = splitInterestList(val);
            break;
          case 'relationshipStyle':
            payload.relationshipStyleBn = val;
            break;
          case 'personality':
            payload.personalityBn = val;
            break;
          case 'secretInfo':
            payload.secretInfoBn = val;
            break;
        }
      }

      if (Object.keys(payload).length === 0) return;

      const seq = ++translateSeqRef.current;
      setTranslating(true);
      setTranslateError(null);
      setTranslateNotice(null);

      try {
        const translated = await translateAdminProfileBnToEn(token, payload);

        // Ignore if form closed or another forced translation took over
        if (!formOpenRef.current) return;

        const applied: TranslatableField[] = [];
        setForm((prev) => {
          const next = { ...prev };
          const canWrite = (field: TranslatableField) =>
            forceOverwrite || !manualEnRef.current[field];

          if (translated.name && targetFields.includes('name') && canWrite('name')) {
            next.name = translated.name;
            applied.push('name');
          }
          if (translated.hobby && targetFields.includes('hobby') && canWrite('hobby')) {
            next.hobby = translated.hobby;
            applied.push('hobby');
          }
          if (
            translated.favoriteFood &&
            targetFields.includes('favoriteFood') &&
            canWrite('favoriteFood')
          ) {
            next.favoriteFood = translated.favoriteFood;
            applied.push('favoriteFood');
          }
          if (
            Array.isArray(translated.interests) &&
            translated.interests.length > 0 &&
            targetFields.includes('interests') &&
            canWrite('interests')
          ) {
            next.interestsText = translated.interests.join(', ');
            applied.push('interests');
          }
          if (
            translated.relationshipStyle &&
            targetFields.includes('relationshipStyle') &&
            canWrite('relationshipStyle')
          ) {
            next.relationshipStyle = translated.relationshipStyle;
            applied.push('relationshipStyle');
          }
          if (
            translated.personality &&
            targetFields.includes('personality') &&
            canWrite('personality')
          ) {
            next.personality = translated.personality;
            applied.push('personality');
          }
          if (
            translated.secretInfo &&
            targetFields.includes('secretInfo') &&
            canWrite('secretInfo')
          ) {
            next.secretInfo = translated.secretInfo;
            applied.push('secretInfo');
          }

          if (forceOverwrite && applied.length > 0) {
            const nextManual = { ...manualEnRef.current };
            for (const f of applied) {
              nextManual[f] = false;
            }
            next.enManuallyEdited = ALL_TRANSLATABLE_FIELDS.some((f) => nextManual[f]);
          }
          return next;
        });

        if (forceOverwrite && applied.length > 0) {
          setManualEnFields((prev) => {
            const next = { ...prev };
            for (const f of applied) {
              next[f] = false;
            }
            manualEnRef.current = next;
            return next;
          });
        }

        if (seq === translateSeqRef.current) {
          if (applied.length > 0) {
            setTranslateNotice(
              forceOverwrite
                ? `Translated ${applied.length} field${applied.length === 1 ? '' : 's'} from Bengali to English.`
                : `Auto-translated ${applied.length} field${applied.length === 1 ? '' : 's'} (manual English preserved).`
            );
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to translate Bengali fields right now.';
        if (
          message.toLowerCase().includes('session') ||
          message.toLowerCase().includes('authentication')
        ) {
          onSessionExpired();
          return;
        }
        if (seq === translateSeqRef.current) {
          setTranslateError(message);
        }
      } finally {
        if (seq === translateSeqRef.current) {
          setTranslating(false);
        }
      }
    },
    [token, onSessionExpired]
  );

  const scheduleAutoTranslate = useCallback(
    (field: TranslatableField) => {
      if (!autoTranslateEnabled) return;
      if (manualEnRef.current[field]) return;

      pendingBnFieldsRef.current.add(field);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        const fields = Array.from(pendingBnFieldsRef.current);
        pendingBnFieldsRef.current.clear();
        if (fields.length > 0) {
          void runTranslation(fields, false);
        }
      }, 850);
    },
    [autoTranslateEnabled, runTranslation]
  );

  const handleBnChange = (
    field: TranslatableField,
    formKey:
      | 'nameBn'
      | 'hobbyBn'
      | 'favoriteFoodBn'
      | 'interestsBnText'
      | 'relationshipStyleBn'
      | 'personalityBn'
      | 'secretInfoBn',
    value: string
  ) => {
    setForm((prev) => {
      const next = { ...prev, [formKey]: value };
      formRef.current = next;
      return next;
    });
    if (value.trim().length > 0) {
      scheduleAutoTranslate(field);
    }
  };

  const handleEnChange = (
    field: TranslatableField,
    formKey:
      | 'name'
      | 'hobby'
      | 'favoriteFood'
      | 'interestsText'
      | 'relationshipStyle'
      | 'personality'
      | 'secretInfo',
    value: string
  ) => {
    // Immediately protect this English field from automatic BN->EN overwrite
    pendingBnFieldsRef.current.delete(field);
    setManualEnFields((prev) => {
      if (prev[field]) return prev;
      const next = { ...prev, [field]: true };
      manualEnRef.current = next;
      return next;
    });
    setForm((prev) => {
      const next = { ...prev, [formKey]: value, enManuallyEdited: true };
      formRef.current = next;
      return next;
    });
  };

  const openCreateForm = () => {
    clearPendingTranslation();
    translateSeqRef.current += 1;
    setEditingId(null);
    setForm(EMPTY_FORM);
    formRef.current = EMPTY_FORM;
    const cleanManual = createManualEnMap(false);
    setManualEnFields(cleanManual);
    manualEnRef.current = cleanManual;
    setTranslateNotice(null);
    setTranslateError(null);
    setTranslating(false);
    setFormError(null);
    setNotice(null);
    setFormOpen(true);
  };

  const openEditForm = (profile: AdminPartnerProfile) => {
    clearPendingTranslation();
    translateSeqRef.current += 1;
    setEditingId(profile.id);
    const nextForm: ProfileFormState = {
      customId: profile.id,
      gender: profile.gender,
      photoId: profile.photoId,
      name: profile.name,
      nameBn: profile.nameBn ?? '',
      age: String(profile.age),
      personality: profile.personality,
      personalityBn: profile.personalityBn ?? '',
      hobby: profile.hobby,
      hobbyBn: profile.hobbyBn ?? '',
      favoriteFood: profile.favoriteFood,
      favoriteFoodBn: profile.favoriteFoodBn ?? '',
      interestsText: profile.interests.join(', '),
      interestsBnText: (profile.interestsBn ?? []).join(', '),
      relationshipStyle: profile.relationshipStyle,
      relationshipStyleBn: profile.relationshipStyleBn ?? '',
      secretInfo: profile.secretInfo,
      secretInfoBn: profile.secretInfoBn ?? '',
      enManuallyEdited: Boolean(profile.enManuallyEdited),
      status: profile.status,
    };
    setForm(nextForm);
    formRef.current = nextForm;

    // If this profile's English was manually edited before, protect ALL English
    // fields from silent overwrite when editing Bengali unless admin explicitly requests it.
    const nextManual = createManualEnMap(Boolean(profile.enManuallyEdited));
    setManualEnFields(nextManual);
    manualEnRef.current = nextManual;

    setTranslateNotice(null);
    setTranslateError(null);
    setTranslating(false);
    setFormError(null);
    setNotice(null);
    setFormOpen(true);

    // Smooth scroll form into view for quick editing of F01..M20
    const anchor = document.getElementById('profiles-editor-anchor');
    if (anchor) {
      anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const closeForm = () => {
    clearPendingTranslation();
    translateSeqRef.current += 1;
    setFormOpen(false);
    setEditingId(null);
    setTranslating(false);
    setTranslateNotice(null);
    setTranslateError(null);
    setFormError(null);
  };

  const handleGenderChange = (nextGender: AdminPhotoGender) => {
    setForm((prev) => ({
      ...prev,
      gender: nextGender,
      photoId: prev.gender === nextGender ? prev.photoId : null,
    }));
  };

  const handleDirectPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingPhoto(true);
    setFormError(null);
    try {
      const imageDataUrl = await prepareAdminPhotoDataUrl(file);
      const uploaded = await uploadAdminPhotoFile(token, {
        gender: form.gender,
        countryCode: 'BD',
        imageDataUrl,
      });
      setNewlyUploadedPhotos((prev) => [uploaded, ...prev]);
      setForm((prev) => ({ ...prev, photoId: uploaded.id }));
      setNotice(`Uploaded & linked new ${form.gender.toLowerCase()} photo (${uploaded.id}).`);
      onProfilesChanged();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to upload photo.';
      if (
        message.toLowerCase().includes('session') ||
        message.toLowerCase().includes('authentication')
      ) {
        onSessionExpired();
      } else {
        setFormError(message);
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);
    clearPendingTranslation();

    const parsedAge = Number(form.age);
    if (!Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 80) {
      setFormError('Adult age must be between 18 and 80.');
      return;
    }

    const interests = splitInterestList(form.interestsText);
    if (interests.length === 0) {
      setFormError('Enter at least one English interest (comma-separated).');
      return;
    }

    const interestsBn = splitInterestList(form.interestsBnText);
    const trimmedCustomId = form.customId.trim().toUpperCase();

    if (!editingId && trimmedCustomId && !/^[A-Z0-9_-]{2,32}$/.test(trimmedCustomId)) {
      setFormError('Profile ID must be 2–32 characters using A–Z, 0–9, _ or - (e.g. F21).');
      return;
    }

    const payload: AdminPartnerProfilePayload = {
      ...(editingId ? {} : trimmedCustomId ? { id: trimmedCustomId } : {}),
      gender: form.gender,
      photoId: form.photoId || null,
      name: form.name.trim(),
      nameBn: form.nameBn.trim(),
      age: Math.round(parsedAge),
      personality: form.personality.trim(),
      personalityBn: form.personalityBn.trim(),
      hobby: form.hobby.trim(),
      hobbyBn: form.hobbyBn.trim(),
      favoriteFood: form.favoriteFood.trim(),
      favoriteFoodBn: form.favoriteFoodBn.trim(),
      interests,
      interestsBn,
      relationshipStyle: form.relationshipStyle.trim(),
      relationshipStyleBn: form.relationshipStyleBn.trim(),
      secretInfo: form.secretInfo.trim(),
      secretInfoBn: form.secretInfoBn.trim(),
      enManuallyEdited: form.enManuallyEdited,
      status: form.status,
    };

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateAdminProfile(token, editingId, payload);
        setNotice(`Saved profile ${updated.id} (${updated.name}).`);
      } else {
        const created = await createAdminProfile(token, payload);
        setNotice(`Created profile ${created.id} (${created.name}) with locked secret.`);
      }
      closeForm();
      await loadProfiles();
      onProfilesChanged();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save partner profile.';
      if (
        message.toLowerCase().includes('session') ||
        message.toLowerCase().includes('authentication')
      ) {
        onSessionExpired();
      } else {
        setFormError(message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (profile: AdminPartnerProfile) => {
    setBusyProfileId(profile.id);
    setError(null);
    setNotice(null);
    try {
      await setAdminProfileEnabled(token, profile.id, profile.status !== 'active');
      await loadProfiles();
      onProfilesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile status.');
    } finally {
      setBusyProfileId(null);
    }
  };

  const handleDelete = async (profileId: string) => {
    setBusyProfileId(profileId);
    setConfirmDeleteId(null);
    setError(null);
    setNotice(null);
    try {
      await deleteAdminProfile(token, profileId);
      setNotice(`Deleted profile ${profileId}. Uploaded photos were kept intact.`);
      await loadProfiles();
      onProfilesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete partner profile.');
    } finally {
      setBusyProfileId(null);
    }
  };

  const toggleRevealSecret = (id: string) => {
    setRevealedSecretIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderEnFieldMeta = (field: TranslatableField, label: string, htmlFor: string, isSecret = false) => {
    const isManual = manualEnFields[field];
    const hasBn = getBnFieldValue(form, field).length > 0;
    return (
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label
          htmlFor={htmlFor}
          className={`flex items-center gap-1.5 text-xs font-semibold ${
            isSecret ? 'text-rose-700' : 'text-slate-700'
          }`}
        >
          {isSecret && <Lock className="w-3.5 h-3.5" />}
          <span>{label}</span>
          {isManual && (
            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
              Manual EN
            </span>
          )}
        </label>
        <button
          type="button"
          disabled={translating || !hasBn}
          onClick={() => void runTranslation([field], true)}
          title="Translate this field from Bengali to English (overwrites English value)"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          <span>BN → EN</span>
        </button>
      </div>
    );
  };

  return (
    <section id="profiles" className="space-y-4">
      <div id="profiles-editor-anchor" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Fictional Member Profiles (EN / BN)
          </h2>
          <p className="text-sm text-slate-600">
            Showing {filteredProfiles.length} of {totalCount} fictional adult (18+) profiles
            {genderFilter === 'ALL' && statusFilter === 'ALL'
              ? ` · ${femaleCount} Female (F01–F20) · ${maleCount} Male (M01–M20)`
              : ''}
            . English and Bengali are stored separately.
          </p>
        </div>

        <button
          type="button"
          onClick={formOpen && !editingId ? closeForm : openCreateForm}
          className="min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          {formOpen && !editingId ? (
            <>
              <X className="w-4 h-4" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>New Member Profile</span>
            </>
          )}
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Create / Edit Bilingual Partner Profile Form */}
      {formOpen && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Fictional Member Profile' : 'Create Fictional Member Profile'}
                </h3>
                {editingId && (
                  <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                    {editingId}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                English (default) and Bengali versions are stored separately. Secret Information stays
                locked on the server until a player completes a rewarded ad.
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 shrink-0"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div
              className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
              role="alert"
            >
              {formError}
            </div>
          )}

          {/* Core Identity & Pool Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="profile-id"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Profile ID {editingId ? '(Locked)' : '(Optional)'}
              </label>
              <input
                id="profile-id"
                type="text"
                disabled={Boolean(editingId)}
                maxLength={32}
                value={form.customId}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, customId: e.target.value.toUpperCase() }))
                }
                placeholder="e.g. F21 or M21"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white disabled:bg-slate-100 disabled:text-slate-500 px-3 text-sm font-mono text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="profile-age"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Adult Age (18–80) *
              </label>
              <input
                id="profile-age"
                type="number"
                required
                min={18}
                max={80}
                value={form.age}
                onChange={(e) => setForm((prev) => ({ ...prev, age: e.target.value }))}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 tabular-nums focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="profile-status"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Status
              </label>
              <select
                id="profile-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value === 'disabled' ? 'disabled' : 'active',
                  }))
                }
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              >
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>

            <div>
              <p className="block text-xs font-semibold text-slate-700 mb-1.5">Gender Pool *</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['FEMALE', 'MALE'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGenderChange(g)}
                    className={`min-h-[42px] px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                      form.gender === g
                        ? g === 'MALE'
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-rose-600 border-rose-600 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {g === 'FEMALE' ? 'Female' : 'Male'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Profile Photo Manager (Direct Upload + Existing Pool Picker + Placeholder) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                  {selectedPhotoObj ? (
                    <AdminPhotoThumb
                      previewUrl={selectedPhotoObj.previewUrl}
                      token={token}
                      alt="Selected profile portrait"
                      className="w-full h-full"
                    />
                  ) : (
                    <DefaultAvatarSvg gender={form.gender} className="w-full h-full" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Profile Photo ({matchingGenderActivePhotos.length} active in{' '}
                    {form.gender === 'MALE' ? 'Male' : 'Female'} pool)
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {form.photoId
                      ? `Linked photo ID: ${form.photoId}`
                      : 'No photo uploaded or linked — shows clean placeholder (or random active pool photo if available).'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={photoFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleDirectPhotoUpload(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => photoFileInputRef.current?.click()}
                  className="min-h-[38px] px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                </button>
                {form.photoId && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, photoId: null }))}
                    className="min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    Remove Link
                  </button>
                )}
              </div>
            </div>

            {matchingGenderActivePhotos.length > 0 && (
              <div className="grid grid-cols-4 sm:grid-cols-7 md:grid-cols-10 gap-2 max-h-40 overflow-y-auto pt-1">
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, photoId: null }))}
                  className={`aspect-square rounded-lg border-2 p-1.5 flex flex-col items-center justify-center text-center gap-0.5 transition-colors ${
                    form.photoId === null
                      ? 'border-slate-900 bg-white text-slate-900'
                      : 'border-dashed border-slate-300 bg-white text-slate-500 hover:border-slate-400'
                  }`}
                >
                  <ImageOff className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[9px] font-semibold leading-tight">None</span>
                </button>

                {matchingGenderActivePhotos.map((photo) => {
                  const isSelected = form.photoId === photo.id;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, photoId: photo.id }))}
                      title={`Link photo ${photo.id}`}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                        isSelected
                          ? 'border-rose-600 ring-2 ring-rose-500/30'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <AdminPhotoThumb
                        previewUrl={photo.previewUrl}
                        token={token}
                        alt={`Pool photo ${photo.id}`}
                        className="w-full h-full"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bengali -> English Translation Toolbar */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoTranslateEnabled}
                  onChange={(e) => setAutoTranslateEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <Languages className="w-3.5 h-3.5 text-slate-600" />
                <span>Auto-translate Bengali → English while typing</span>
              </label>
              <p className="text-[11px] text-slate-500 pl-6">
                Manually edited English fields are automatically protected and will never be
                overwritten unless you click a re-translate button.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {translating && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Translating...</span>
                </span>
              )}
              {!translating && translateNotice && (
                <span className="text-xs font-medium text-emerald-700">{translateNotice}</span>
              )}
              <button
                type="button"
                disabled={translating}
                onClick={() => void runTranslation(ALL_TRANSLATABLE_FIELDS, true)}
                className="min-h-[36px] px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${translating ? 'animate-spin' : ''}`} />
                <span>Re-translate All BN → EN</span>
              </button>
            </div>
          </div>

          {translateError && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-medium text-amber-800">
              {translateError}
            </div>
          )}

          {/* Column Headers */}
          <div className="hidden md:grid md:grid-cols-2 gap-4 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <div>Bengali Version (বাংলা · BN)</div>
            <div>English Version (Default · EN)</div>
          </div>

          {/* 1. Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-name-bn"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Name (BN · বাংলা)
              </label>
              <input
                id="profile-name-bn"
                lang="bn"
                type="text"
                maxLength={80}
                value={form.nameBn}
                onChange={(e) => handleBnChange('name', 'nameBn', e.target.value)}
                placeholder="যেমন: তাসনিম রহমান"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              {renderEnFieldMeta('name', 'Name (EN) *', 'profile-name-en')}
              <input
                id="profile-name-en"
                type="text"
                required
                maxLength={64}
                value={form.name}
                onChange={(e) => handleEnChange('name', 'name', e.target.value)}
                placeholder="e.g. Tasnim Rahman"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* 2. Hobby */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-hobby-bn"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Hobby (BN · শখ)
              </label>
              <input
                id="profile-hobby-bn"
                lang="bn"
                type="text"
                maxLength={180}
                value={form.hobbyBn}
                onChange={(e) => handleBnChange('hobby', 'hobbyBn', e.target.value)}
                placeholder="যেমন: ছাদবাগান করা ও বর্ষার ছবি তোলা"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              {renderEnFieldMeta('hobby', 'Hobby (EN) *', 'profile-hobby-en')}
              <input
                id="profile-hobby-en"
                type="text"
                required
                maxLength={140}
                value={form.hobby}
                onChange={(e) => handleEnChange('hobby', 'hobby', e.target.value)}
                placeholder="e.g. Rooftop gardening and monsoon photography"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* 3. Favorite Food */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-food-bn"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Favorite Food (BN · প্রিয় খাবার)
              </label>
              <input
                id="profile-food-bn"
                lang="bn"
                type="text"
                maxLength={180}
                value={form.favoriteFoodBn}
                onChange={(e) => handleBnChange('favoriteFood', 'favoriteFoodBn', e.target.value)}
                placeholder="যেমন: পুরান ঢাকার কাচ্চি বিরিয়ানি ও ফুচকা"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              {renderEnFieldMeta('favoriteFood', 'Favorite Food (EN) *', 'profile-food-en')}
              <input
                id="profile-food-en"
                type="text"
                required
                maxLength={140}
                value={form.favoriteFood}
                onChange={(e) => handleEnChange('favoriteFood', 'favoriteFood', e.target.value)}
                placeholder="e.g. Old Dhaka kacchi biryani and fuchka"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* 4. Interests */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-interests-bn"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Interests (BN · কমা দিয়ে আলাদা করুন)
              </label>
              <input
                id="profile-interests-bn"
                lang="bn"
                type="text"
                maxLength={280}
                value={form.interestsBnText}
                onChange={(e) => handleBnChange('interests', 'interestsBnText', e.target.value)}
                placeholder="যেমন: চায়ের আড্ডা, ইন্ডি গান, রোড ট্রিপ"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              {renderEnFieldMeta(
                'interests',
                'Interests (EN · comma-separated) *',
                'profile-interests-en'
              )}
              <input
                id="profile-interests-en"
                type="text"
                required
                maxLength={240}
                value={form.interestsText}
                onChange={(e) => handleEnChange('interests', 'interestsText', e.target.value)}
                placeholder="e.g. Tea talks, Indie music, Road trips"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* 5. Relationship Style */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-rel-bn"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Relationship Style (BN · সম্পর্কের ধরন)
              </label>
              <input
                id="profile-rel-bn"
                lang="bn"
                type="text"
                maxLength={320}
                value={form.relationshipStyleBn}
                onChange={(e) =>
                  handleBnChange('relationshipStyle', 'relationshipStyleBn', e.target.value)
                }
                placeholder="যেমন: বন্ধুত্বপূর্ণ সম্পর্ক ও রাতের শান্ত আড্ডা"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              {renderEnFieldMeta(
                'relationshipStyle',
                'Relationship Style (EN) *',
                'profile-rel-en'
              )}
              <input
                id="profile-rel-en"
                type="text"
                required
                maxLength={260}
                value={form.relationshipStyle}
                onChange={(e) =>
                  handleEnChange('relationshipStyle', 'relationshipStyle', e.target.value)
                }
                placeholder="e.g. Best-friend energy with calm late-night talks"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* 6. Personality */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-personality-bn"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Personality (BN · ব্যক্তিত্ব)
              </label>
              <textarea
                id="profile-personality-bn"
                lang="bn"
                rows={2}
                maxLength={380}
                value={form.personalityBn}
                onChange={(e) => handleBnChange('personality', 'personalityBn', e.target.value)}
                placeholder="কাল্পনিক চরিত্রের ব্যক্তিত্ব নিয়ে ১-২ লাইন বাংলায় লিখুন।"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              {renderEnFieldMeta('personality', 'Personality (EN) *', 'profile-personality-en')}
              <textarea
                id="profile-personality-en"
                required
                rows={2}
                maxLength={320}
                value={form.personality}
                onChange={(e) => handleEnChange('personality', 'personality', e.target.value)}
                placeholder="1–2 lighthearted sentences describing this fictional character."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* 7. Secret Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-secret-bn"
                className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 mb-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Secret Information (BN · গোপন তথ্য)</span>
              </label>
              <textarea
                id="profile-secret-bn"
                lang="bn"
                rows={2}
                maxLength={480}
                value={form.secretInfoBn}
                onChange={(e) => handleBnChange('secretInfo', 'secretInfoBn', e.target.value)}
                placeholder="যেমন: ছোট্ট লাল নোটবুকে পাড়ার প্রতিটি চায়ের দোকানের নম্বর লিখে রাখেন।"
                className="w-full rounded-lg border border-rose-300 bg-rose-50/40 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-rose-600"
              />
            </div>
            <div>
              {renderEnFieldMeta(
                'secretInfo',
                'Secret Information (EN · Locked) *',
                'profile-secret-en',
                true
              )}
              <textarea
                id="profile-secret-en"
                required
                rows={2}
                maxLength={420}
                value={form.secretInfo}
                onChange={(e) => handleEnChange('secretInfo', 'secretInfo', e.target.value)}
                placeholder="e.g. Secretly rates every neighborhood tea stall in a tiny red notebook."
                className="w-full rounded-lg border border-rose-300 bg-rose-50/40 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-rose-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <p className="text-[11px] text-slate-500">
              {form.enManuallyEdited
                ? 'Manual English edits detected — protected from automatic overwrite on save & future edits.'
                : 'Auto-translation ready for edited Bengali fields.'}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={closeForm}
                className="min-h-[42px] px-4 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingPhoto}
                className="min-h-[42px] px-5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingId ? 'Save Changes' : 'Create Profile'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search + Filter + Global EN/BN Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[210px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID (F01, M12) or EN / BN name..."
            className="w-full min-h-[38px] pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Table-wide EN / BN Toggle */}
          <div
            className="flex items-center gap-0.5 p-1 bg-slate-200/70 rounded-lg"
            role="group"
            aria-label="Preview all profiles language"
          >
            {(['en', 'bn'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setAllTableLang(lang)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase transition-colors ${
                  tableLang === lang && Object.keys(rowLangOverrides).length === 0
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['ALL', 'FEMALE', 'MALE'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  genderFilter === g
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g === 'ALL' ? 'All Pools' : g === 'FEMALE' ? 'Female (F)' : 'Male (M)'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['ALL', 'active', 'disabled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

      {/* Profiles Table */}
      {loading && profiles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Loading member profiles...
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">
            {searchQuery.trim()
              ? `No profiles matching "${searchQuery.trim()}"`
              : 'No member profiles match this filter'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try clearing the search query or filter, or click New Member Profile to add one.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">ID &amp; Photo</th>
                  <th className="py-3 px-4">Member Profile</th>
                  <th className="py-3 px-4">Lang</th>
                  <th className="py-3 px-4">Locked Secret</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredProfiles.map((profile) => {
                  const isBusy = busyProfileId === profile.id;
                  const isConfirming = confirmDeleteId === profile.id;
                  const isSecretVisible = Boolean(revealedSecretIds[profile.id]);
                  const lang = getRowLang(profile.id);
                  const isBn = lang === 'bn';

                  const displayName = isBn && profile.nameBn ? profile.nameBn : profile.name;
                  const displayAge = isBn ? toBengaliNumber(profile.age) : String(profile.age);
                  const displayGender = isBn
                    ? profile.gender === 'FEMALE'
                      ? 'নারী'
                      : 'পুরুষ'
                    : profile.gender === 'FEMALE'
                      ? 'Female'
                      : 'Male';
                  const displayPersonality =
                    isBn && profile.personalityBn ? profile.personalityBn : profile.personality;
                  const displayHobby = isBn && profile.hobbyBn ? profile.hobbyBn : profile.hobby;
                  const displayFood =
                    isBn && profile.favoriteFoodBn ? profile.favoriteFoodBn : profile.favoriteFood;
                  const displayInterests =
                    isBn && profile.interestsBn && profile.interestsBn.length > 0
                      ? profile.interestsBn
                      : profile.interests;
                  const displayRel =
                    isBn && profile.relationshipStyleBn
                      ? profile.relationshipStyleBn
                      : profile.relationshipStyle;
                  const displaySecret =
                    isBn && profile.secretInfoBn ? profile.secretInfoBn : profile.secretInfo;

                  return (
                    <tr
                      key={profile.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        editingId === profile.id ? 'bg-rose-50/30' : ''
                      }`}
                    >
                      <td className="py-3 px-4 w-28 align-top">
                        <div className="flex flex-col items-start gap-1.5">
                          <span
                            className={`font-mono text-xs font-bold ${
                              profile.gender === 'MALE' ? 'text-blue-700' : 'text-rose-700'
                            }`}
                          >
                            {profile.id}
                          </span>
                          {profile.photoPreviewUrl ? (
                            <div className="w-14 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                              <AdminPhotoThumb
                                previewUrl={profile.photoPreviewUrl}
                                token={token}
                                alt={`Portrait for ${profile.name}`}
                                className="w-full h-full"
                              />
                            </div>
                          ) : (
                            <div
                              title="No photo linked yet — shows clean placeholder"
                              className="w-14 h-14 rounded-lg overflow-hidden border border-dashed border-slate-300 bg-slate-50 relative"
                            >
                              <DefaultAvatarSvg gender={profile.gender} className="w-full h-full" />
                              <span className="absolute bottom-0 inset-x-0 bg-slate-900/65 text-white text-[9px] font-semibold text-center leading-tight py-0.5">
                                No photo
                              </span>
                            </div>
                          )}
                          {profile.photoId && profile.photoStatus === 'disabled' && (
                            <span className="text-[10px] text-amber-700 font-semibold">
                              Photo disabled
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top max-w-[330px]" lang={isBn ? 'bn' : 'en'}>
                        <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
                          <span className="text-sm font-bold text-slate-900">{displayName}</span>
                          <span className="text-xs font-semibold text-slate-500 tabular-nums">
                            · {displayAge} · {displayGender}
                          </span>
                          {profile.enManuallyEdited && (
                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                              Manual EN
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-700 mt-1 leading-snug">
                          {displayPersonality}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-1">
                          <span className="font-semibold text-slate-500">
                            {isBn ? 'শখ:' : 'Hobby:'}
                          </span>{' '}
                          {displayHobby}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          <span className="font-semibold text-slate-500">
                            {isBn ? 'খাবার:' : 'Food:'}
                          </span>{' '}
                          {displayFood}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          <span className="font-semibold">
                            {isBn ? 'সম্পর্ক:' : 'Style:'}
                          </span>{' '}
                          {displayRel}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {displayInterests.join(' · ')}
                        </p>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap align-top">
                        <div
                          className="inline-flex items-center p-0.5 rounded-md bg-slate-100 border border-slate-200"
                          role="group"
                          aria-label={`Language toggle for ${profile.id}`}
                        >
                          {(['en', 'bn'] as const).map((code) => (
                            <button
                              key={code}
                              type="button"
                              onClick={() => setSingleRowLang(profile.id, code)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors ${
                                lang === code
                                  ? 'bg-slate-900 text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {code}
                            </button>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top max-w-[230px]" lang={isBn ? 'bn' : 'en'}>
                        <button
                          type="button"
                          onClick={() => toggleRevealSecret(profile.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800"
                        >
                          {isSecretVisible ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5 shrink-0" />
                              <span>{isBn ? 'লুকান' : 'Hide secret'}</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>{isBn ? 'গোপন তথ্য' : 'View secret'}</span>
                            </>
                          )}
                        </button>
                        {isSecretVisible && (
                          <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                            {displaySecret}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap align-top">
                        {profile.status === 'active' ? (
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

                      <td className="py-3 px-4 text-right whitespace-nowrap align-top">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditForm(profile)}
                            className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleStatus(profile)}
                            className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{profile.status === 'active' ? 'Disable' : 'Enable'}</span>
                          </button>

                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDelete(profile.id)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[34px] px-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(profile.id)}
                              className="min-h-[34px] px-2.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center gap-1"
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
  );
}
