import React, { useEffect, useState } from 'react';
import {
  ActivityLogEntry,
  StaffMemberRecord,
  StaffPermissions,
  StaffRole,
  SystemSettingsConfig,
} from '../types';
import {
  DEFAULT_STAFF_PERMISSIONS_BY_ROLE,
  createDefaultSystemSettings,
  validateStaffInput,
} from '../utils/businessLogic';
import {
  deleteStaffMemberForAdmin,
  fetchSystemSettings,
  listActivityLogsForAdmin,
  listStaffMembersForAdmin,
  recordActivityLog,
  saveStaffMemberForAdmin,
  saveSystemSettingsForAdmin,
} from '../utils/businessService';
import {
  Activity,
  CheckCircle2,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';

const ROLE_LABELS: Record<StaffRole, string> = {
  owner_admin: 'ওনার অ্যাডমিন (Owner Admin)',
  manager: 'ম্যানেজার (Manager)',
  operator: 'অপারেটর (Operator)',
  accountant: 'অ্যাকাউন্ট্যান্ট (Accountant)',
};

const PERMISSION_LABELS: Array<{ key: keyof StaffPermissions; label: string }> = [
  { key: 'manageUsers', label: 'ইউজার নিয়ন্ত্রণ' },
  { key: 'managePos', label: 'POS ও ইনভয়েস' },
  { key: 'manageInventory', label: 'স্টক ও ইনভেন্টরি' },
  { key: 'viewReports', label: 'বিজনেস রিপোর্ট' },
  { key: 'manageContent', label: 'নোটিশ, প্রম্পট ও ব্যানার' },
  { key: 'manageSettings', label: 'সিস্টেম সেটিংস' },
];

export const AdminStaffManager: React.FC<{
  adminUid: string;
  adminName: string;
  onNotice: (msg: string) => void;
}> = ({ adminUid, adminName, onNotice }) => {
  const [staffList, setStaffList] = useState<StaffMemberRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [role, setRole] = useState<StaffRole>('operator');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [permissions, setPermissions] = useState<StaffPermissions>({
    ...DEFAULT_STAFF_PERMISSIONS_BY_ROLE.operator,
  });
  const [errMsg, setErrMsg] = useState('');

  const refresh = async () => {
    setLoading(true);
    const list = await listStaffMembersForAdmin();
    setStaffList(list);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setEmail('');
    setMobile('');
    setRole('operator');
    setStatus('active');
    setPermissions({ ...DEFAULT_STAFF_PERMISSIONS_BY_ROLE.operator });
    setErrMsg('');
  };

  const handleSelectRole = (nextRole: StaffRole) => {
    setRole(nextRole);
    setPermissions({ ...DEFAULT_STAFF_PERMISSIONS_BY_ROLE[nextRole] });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateStaffInput({ name, email, mobile });
    if (err) {
      setErrMsg(err);
      return;
    }
    setErrMsg('');
    const existing = editingId ? staffList.find((s) => s.id === editingId) : undefined;
    const record: StaffMemberRecord = {
      id: existing?.id || `staff-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      mobile: mobile.trim(),
      role,
      status,
      permissions,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await saveStaffMemberForAdmin(record);
    await recordActivityLog({
      actorUid: adminUid,
      actorName: adminName,
      actorRole: 'owner_admin',
      action: editingId ? 'স্টাফ ও রোল আপডেট' : 'নতুন স্টাফ যুক্ত',
      target: record.email,
      details: `${record.name} (${ROLE_LABELS[record.role]})`,
    });
    await refresh();
    resetForm();
    onNotice('স্টাফ অ্যাকাউন্ট ও পারমিশন সংরক্ষিত হয়েছে।');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 cyber-glass-strong cyber-hairline-top rounded-2xl p-5 space-y-3.5 text-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#f2fbff] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#2bf2b6]" />
            {editingId ? 'স্টাফ রোল আপডেট' : 'নতুন স্টাফ ও রোল যোগ করুন'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-[#9cb6c0] hover:text-[#f2fbff]">
              বাতিল
            </button>
          )}
        </div>

        {errMsg && (
          <div className="p-2.5 rounded-lg bg-rose-500/12 border border-rose-400/35 text-rose-200 font-semibold">
            {errMsg}
          </div>
        )}

        <div>
          <label className="block font-semibold text-[#9cb6c0] mb-1">
            স্টাফের নাম *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="পূর্ণ নাম লিখুন"
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#9cb6c0] mb-1">
              ইমেইল *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@example.com"
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#9cb6c0] mb-1">
              মোবাইল *
            </label>
            <input
              type="text"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 font-mono-num text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#9cb6c0] mb-1">
              পদবি / রোল (Role)
            </label>
            <select
              value={role}
              onChange={(e) => handleSelectRole(e.target.value as StaffRole)}
              className="w-full bg-[#020a0e] border border-[#8cffd4]/20 rounded-lg px-2.5 py-2 text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
            >
              {Object.entries(ROLE_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#9cb6c0] mb-1">
              স্ট্যাটাস
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
              className="w-full bg-[#020a0e] border border-[#8cffd4]/20 rounded-lg px-2.5 py-2 text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
            >
              <option value="active">সক্রিয় (Active)</option>
              <option value="inactive">নিষ্ক্রিয় (Inactive)</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <div className="font-bold text-[#d3e6ec] flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#2bf2b6]" />
            রোল-ভিত্তিক পারমিশন (Role Permissions)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PERMISSION_LABELS.map((p) => (
              <label
                key={p.key}
                className="flex items-center gap-2 p-2 rounded-lg bg-[#040d13]/85 border border-[#8cffd4]/16 text-[#d3e6ec] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={permissions[p.key]}
                  onChange={(e) =>
                    setPermissions((prev) => ({ ...prev, [p.key]: e.target.checked }))
                  }
                  className="rounded border-[#8cffd4]/30 accent-[#2bf2b6]"
                />
                <span className="text-[11px] font-medium">{p.label}</span>
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="cyber-cta w-full py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          {editingId ? 'স্টাফ আপডেট করুন' : 'স্টাফ সংরক্ষণ করুন'}
        </button>
      </form>

      <div className="lg:col-span-7 cyber-glass-strong cyber-hairline-top rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#8cffd4]/14 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#f2fbff]">
            অ্যাডমিন ও স্টাফ তালিকা ({staffList.length})
          </h3>
          <button
            type="button"
            onClick={refresh}
            className="text-xs font-semibold text-[#9cb6c0] hover:text-[#2bf2b6] flex items-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>

        <div className="divide-y divide-[#8cffd4]/10">
          {staffList.map((s) => (
            <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-[#2bf2b6]/6 transition-colors">
              <div className="space-y-1">
                <div className="font-bold text-[#f2fbff] flex items-center gap-2">
                  <span>{s.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      s.status === 'active'
                        ? 'bg-[#2bf2b6]/12 border-[#2bf2b6]/35 text-[#8dff5e]'
                        : 'bg-[#040d13] border-[#8cffd4]/16 text-[#7d97a1]'
                    }`}
                  >
                    {s.status === 'active' ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                  </span>
                </div>
                <div className="text-[#7d97a1] font-mono-num">
                  {s.email} · {s.mobile}
                </div>
                <div className="text-[11px] font-semibold text-[#34e7ff]">
                  {ROLE_LABELS[s.role]}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(s.id);
                    setName(s.name);
                    setEmail(s.email);
                    setMobile(s.mobile);
                    setRole(s.role);
                    setStatus(s.status);
                    setPermissions({ ...s.permissions });
                  }}
                  className="cyber-ghost px-2.5 py-1.5 rounded-lg font-semibold"
                >
                  এডিট
                </button>
                {s.role !== 'owner_admin' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteStaffMemberForAdmin(s.id);
                      await refresh();
                      onNotice('স্টাফ অ্যাকাউন্ট মুছে ফেলা হয়েছে।');
                    }}
                    aria-label="মুছুন"
                    className="p-1.5 text-[#7d97a1] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AdminActivityLogsView: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const data = await listActivityLogsForAdmin();
    setLogs(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="cyber-glass-strong cyber-hairline-top rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-[#8cffd4]/14 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-[#f2fbff] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#2bf2b6]" />
            অ্যাক্টিভিটি লগ ও অডিট ট্রেইল ({logs.length})
          </h3>
          <p className="text-xs text-[#7d97a1]">
            ইনভয়েস, স্টাফ পরিবর্তন, ইউজার কন্ট্রোল ও সিস্টেম সেটিংস পরিবর্তনের ইতিহাস
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          className="cyber-ghost px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#2bf2b6] ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ
        </button>
      </div>

      {logs.length === 0 ? (
        <div className="p-10 text-center text-xs text-[#7d97a1]">
          এখনো কোনো অ্যাক্টিভিটি লগ রেকর্ড হয়নি। POS বিল বা সেটিংস পরিবর্তন করলে এখানে দেখাবে।
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#040d13]/85 text-[#7d97a1] border-b border-[#8cffd4]/14">
                <th className="py-3 px-4 font-semibold">সময়</th>
                <th className="py-3 px-4 font-semibold">ব্যবহারকারী</th>
                <th className="py-3 px-4 font-semibold">অ্যাকশন</th>
                <th className="py-3 px-4 font-semibold">টার্গেট / বিস্তারিত</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#8cffd4]/10">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#2bf2b6]/6">
                  <td className="py-3 px-4 font-mono-num text-[#7d97a1] whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString('bn-BD')}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#f2fbff]">
                    {log.actorName}{' '}
                    <span className="text-[10px] text-[#7d97a1]">({log.actorRole})</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#2bf2b6]">
                    {log.action}
                  </td>
                  <td className="py-3 px-4 text-[#9cb6c0]">
                    <strong className="text-[#f2fbff]">{log.target}</strong> {log.details ? `— ${log.details}` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const AdminSystemSettingsView: React.FC<{
  adminUid: string;
  adminName: string;
  onNotice: (msg: string) => void;
}> = ({ adminUid, adminName, onNotice }) => {
  const [settings, setSettings] = useState<SystemSettingsConfig>(() =>
    createDefaultSystemSettings()
  );
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');

  useEffect(() => {
    fetchSystemSettings().then(setSettings);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await saveSystemSettingsForAdmin(settings);
      setSettings(updated);
      await recordActivityLog({
        actorUid: adminUid,
        actorName: adminName,
        actorRole: 'owner_admin',
        action: 'সিস্টেম সেটিংস আপডেট',
        target: 'settings/system',
        details: `Prefix: ${updated.invoicePrefix}, Tax: ${updated.defaultTaxPercent}%`,
      });
      setSavedBanner('সিস্টেম সেটিংস সংরক্ষিত হয়েছে।');
      onNotice('সিস্টেম সেটিংস আপডেট করা হয়েছে।');
      window.setTimeout(() => setSavedBanner(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl cyber-glass-strong cyber-hairline-top rounded-2xl p-6 space-y-4 text-xs"
    >
      <div className="flex items-center gap-2 border-b border-[#8cffd4]/14 pb-3">
        <Settings className="w-4 h-4 text-[#2bf2b6]" />
        <h3 className="text-sm font-bold text-[#f2fbff]">
          গ্লোবাল সিস্টেম ও বিলিং সেটিংস
        </h3>
      </div>

      {savedBanner && (
        <div className="p-3 rounded-lg bg-[#2bf2b6]/12 border border-[#2bf2b6]/35 text-[#9ef8d8] font-semibold flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-[#8dff5e]" />
          {savedBanner}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-semibold text-[#9cb6c0] mb-1">
            প্ল্যাটফর্মের নাম
          </label>
          <input
            type="text"
            value={settings.platformName}
            onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        <div>
          <label className="block font-semibold text-[#9cb6c0] mb-1">
            ইনভয়েস নম্বর প্রিফিক্স (Invoice Prefix)
          </label>
          <input
            type="text"
            value={settings.invoicePrefix}
            onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        <div>
          <label className="block font-semibold text-[#9cb6c0] mb-1">
            ডিফল্ট ভ্যাট / ট্যাক্স (%)
          </label>
          <input
            type="number"
            min={0}
            max={100}
            value={settings.defaultTaxPercent}
            onChange={(e) =>
              setSettings({ ...settings, defaultTaxPercent: Number(e.target.value) })
            }
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        <div>
          <label className="block font-semibold text-[#9cb6c0] mb-1">
            ডিফল্ট লো-স্টক অ্যালার্ট সীমা
          </label>
          <input
            type="number"
            min={0}
            value={settings.defaultLowStockAlert}
            onChange={(e) =>
              setSettings({ ...settings, defaultLowStockAlert: Number(e.target.value) })
            }
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>
      </div>

      <div>
        <label className="block font-semibold text-[#9cb6c0] mb-1">
          সিস্টেম ঘোষণা / মেইনটেন্যান্স ব্যানার (ফাঁকা রাখলে দেখাবে না)
        </label>
        <input
          type="text"
          value={settings.maintenanceBanner}
          onChange={(e) => setSettings({ ...settings, maintenanceBanner: e.target.value })}
          placeholder="যেমন: আজ রাত ১১টায় সার্ভার আপডেট হবে"
          className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
        />
      </div>

      <label className="flex items-center gap-2 font-semibold text-[#d3e6ec] cursor-pointer">
        <input
          type="checkbox"
          checked={settings.enableDarkModeToggle}
          onChange={(e) =>
            setSettings({ ...settings, enableDarkModeToggle: e.target.checked })
          }
          className="rounded border-[#8cffd4]/30 accent-[#2bf2b6]"
        />
        ইউজার ড্যাশবোর্ডে Dark Mode সুইচ চালু রাখুন
      </label>

      <div className="pt-2">
        <button
          type="submit"
          disabled={saving}
          className="cyber-cta px-5 py-2.5 rounded-xl font-bold disabled:opacity-60"
        >
          {saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সেভ করুন'}
        </button>
      </div>
    </form>
  );
};
