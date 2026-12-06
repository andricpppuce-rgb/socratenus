import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileText,
  GraduationCap,
  HardDrive,
  Layers,
  LayoutGrid,
  Library,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  adminSetUserRole,
  adminSetUserStatus,
  subscribeAllUsersForAdmin,
} from '../services/firestoreSync';
import { formatBytes } from '../services/storageService';
import { AdminUserRecord } from '../types/study';

function formatRelativeOrDate(ms: number): string {
  if (!ms) return '—';
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function AdminDashboardView() {
  const { user, isAdmin, isRootAdmin } = useAuth();
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  useEffect(() => {
    if (!isAdmin || !isRootAdmin) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    const unsub = subscribeAllUsersForAdmin(
      (records) => {
        setUsers(records);
        setLoading(false);
      },
      (err) => {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to load platform directory. Ensure you are signed in as an authorized administrator.';
        setErrorMsg(msg);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [isAdmin, isRootAdmin]);

  const metrics = useMemo(() => {
    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.accountStatus === 'active').length;
    const suspendedUsers = users.filter((u) => u.accountStatus === 'suspended').length;
    const adminUsers = users.filter((u) => u.role === 'admin').length;

    const totals = users.reduce(
      (acc, u) => {
        acc.subjects += u.stats.subjects;
        acc.exams += u.stats.exams;
        acc.tasks += u.stats.tasks;
        acc.books += u.stats.books;
        acc.documents += u.stats.documents;
        acc.flashcards += u.stats.flashcards;
        acc.tiles += u.stats.tiles;
        acc.storageBytes += u.storageUsedBytes;
        return acc;
      },
      {
        subjects: 0,
        exams: 0,
        tasks: 0,
        books: 0,
        documents: 0,
        flashcards: 0,
        tiles: 0,
        storageBytes: 0,
      }
    );

    const totalPlatformItems =
      totals.subjects +
      totals.exams +
      totals.tasks +
      totals.books +
      totals.documents +
      totals.flashcards +
      totals.tiles;

    const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const activeLast7Days = users.filter((u) => u.lastActiveAtMs >= weekAgoMs).length;
    const avgStreak =
      totalUsers > 0
        ? (users.reduce((s, u) => s + u.studyStreakDays, 0) / totalUsers).toFixed(1)
        : '0.0';

    return {
      totalUsers,
      activeUsers,
      suspendedUsers,
      adminUsers,
      activeLast7Days,
      avgStreak,
      totalPlatformItems,
      totals,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchesStatus = statusFilter === 'all' || u.accountStatus === statusFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.university.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [users, searchQuery, statusFilter]);

  if (!isAdmin) {
    return (
      <div className="max-w-[760px] mx-auto px-6 py-16">
        <div className="card-surface rounded-2xl p-8 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-rose-500/10 text-rose-600 mx-auto flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h1 className="font-display text-[22px] font-semibold text-[var(--ink-primary)]">
            Administrator access required
          </h1>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-md mx-auto">
            This dashboard is restricted to authorized platform owners. Student accounts can only
            access their own private workspace.
          </p>
        </div>
      </div>
    );
  }

  const handleToggleStatus = async (target: AdminUserRecord) => {
    if (!user || target.uid === user.uid) return;
    const nextStatus = target.accountStatus === 'active' ? 'suspended' : 'active';
    setBusyUid(target.uid);
    setActionNotice('');
    setErrorMsg('');
    try {
      await adminSetUserStatus(target.uid, nextStatus);
      setActionNotice(
        `${target.name || target.email} has been ${
          nextStatus === 'suspended' ? 'suspended' : 'reactivated'
        }.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update account status.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleRole = async (target: AdminUserRecord) => {
    if (!user || !isRootAdmin || target.uid === user.uid) return;
    const nextRole = target.role === 'admin' ? 'student' : 'admin';
    setBusyUid(target.uid);
    setActionNotice('');
    setErrorMsg('');
    try {
      await adminSetUserRole(user.uid, target, nextRole);
      setActionNotice(
        `${target.name || target.email} role updated to ${nextRole}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update user role.');
    } finally {
      setBusyUid(null);
    }
  };

  const breakdownRows = [
    {
      label: 'Study Tasks & Events',
      count: metrics.totals.tasks,
      icon: CheckCircle2,
      color: 'bg-[var(--accent-lavender)]',
    },
    {
      label: 'Documents & Notes',
      count: metrics.totals.documents,
      icon: FileText,
      color: 'bg-[var(--accent-blue)]',
    },
    {
      label: 'Exams',
      count: metrics.totals.exams,
      icon: GraduationCap,
      color: 'bg-[var(--accent-lavender)]',
    },
    {
      label: 'Subjects',
      count: metrics.totals.subjects,
      icon: BookOpen,
      color: 'bg-emerald-500',
    },
    {
      label: 'Library & Reading Books',
      count: metrics.totals.books,
      icon: Library,
      color: 'bg-amber-500',
    },
    {
      label: 'Flashcard Decks',
      count: metrics.totals.flashcards,
      icon: Layers,
      color: 'bg-sky-500',
    },
    {
      label: 'Workspace Tiles',
      count: metrics.totals.tiles,
      icon: LayoutGrid,
      color: 'bg-slate-500',
    },
  ];
  const maxCategoryCount = Math.max(1, ...breakdownRows.map((r) => r.count));

  return (
    <div className="max-w-[1220px] mx-auto px-6 py-7 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent-lavender)] mb-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Owner Administration</span>
          </div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
            Administrator Dashboard
          </h1>
          <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
            Monitor registered student accounts, platform activity, cloud storage usage, and access controls.
          </p>
        </div>

        <div className="card-surface rounded-xl px-4 py-2.5 text-[12.5px] flex items-center gap-2.5 self-start">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <div>
            <p className="font-medium text-[var(--ink-primary)]">{user?.email}</p>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {isRootAdmin ? 'Root Platform Owner' : 'Authorized Administrator'}
            </p>
          </div>
        </div>
      </div>

      {!isRootAdmin && (
        <div className="card-surface rounded-2xl p-5 border-amber-500/30 bg-amber-500/5 text-[13.5px] text-[var(--ink-secondary)]">
          Full student directory listing is restricted to the root platform owner account.
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-600">
          {errorMsg}
        </div>
      )}

      {actionNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-700 dark:text-emerald-300">
          {actionNotice}
        </div>
      )}

      {/* Top Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface rounded-2xl p-5">
          <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)]">
            <span>REGISTERED USERS</span>
            <Users className="w-4 h-4 text-[var(--accent-lavender)]" />
          </div>
          <p className="font-mono-tabular text-[30px] font-semibold text-[var(--ink-primary)] mt-2 leading-none">
            {loading ? '—' : metrics.totalUsers}
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] mt-2">
            {metrics.activeUsers} active · {metrics.suspendedUsers} suspended
          </p>
        </div>

        <div className="card-surface rounded-2xl p-5">
          <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)]">
            <span>PLATFORM ACTIVITY</span>
            <Activity className="w-4 h-4 text-[var(--accent-blue)]" />
          </div>
          <p className="font-mono-tabular text-[30px] font-semibold text-[var(--ink-primary)] mt-2 leading-none">
            {loading ? '—' : metrics.totalPlatformItems}
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] mt-2">
            Total study records created
          </p>
        </div>

        <div className="card-surface rounded-2xl p-5">
          <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)]">
            <span>CLOUD STORAGE USED</span>
            <HardDrive className="w-4 h-4 text-[var(--accent-lavender)]" />
          </div>
          <p className="font-mono-tabular text-[30px] font-semibold text-[var(--ink-primary)] mt-2 leading-none">
            {loading ? '—' : formatBytes(metrics.totals.storageBytes)}
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] mt-2">
            Across {metrics.totals.documents} stored notes & files
          </p>
        </div>

        <div className="card-surface rounded-2xl p-5">
          <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)]">
            <span>7-DAY ENGAGEMENT</span>
            <BarChart3 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-mono-tabular text-[30px] font-semibold text-[var(--ink-primary)] mt-2 leading-none">
            {loading ? '—' : metrics.activeLast7Days}
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] mt-2">
            Active this week · Avg {metrics.avgStreak}d streak
          </p>
        </div>
      </section>

      {/* Basic Analytics Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 card-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                Platform Content Analytics
              </h2>
              <p className="text-[12.5px] text-[var(--ink-muted)]">
                Aggregate distribution across all registered workspaces
              </p>
            </div>
            <span className="text-[12px] font-mono-tabular text-[var(--ink-muted)]">
              {metrics.adminUsers} admin{metrics.adminUsers === 1 ? '' : 's'}
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {breakdownRows.map((row) => {
              const Icon = row.icon;
              const pct = Math.max(
                row.count > 0 ? 6 : 0,
                Math.round((row.count / maxCategoryCount) * 100)
              );
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-2 text-[var(--ink-primary)] font-medium">
                      <Icon className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                      {row.label}
                    </span>
                    <span className="font-mono-tabular text-[var(--ink-secondary)]">
                      {row.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 card-surface rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              Top Storage Consumers
            </h2>
            <p className="text-[12.5px] text-[var(--ink-muted)]">
              Accounts ranked by uploaded file storage
            </p>
          </div>

          {users.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[var(--ink-muted)]">
              No registered accounts to display yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {[...users]
                .sort((a, b) => b.storageUsedBytes - a.storageUsedBytes)
                .slice(0, 5)
                .map((u) => (
                  <div
                    key={u.uid}
                    className="p-3 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-[var(--ink-primary)] truncate">
                        {u.name || 'Unnamed Student'}
                      </p>
                      <p className="text-[11.5px] text-[var(--ink-muted)] truncate">
                        {u.email}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[13px] font-mono-tabular font-semibold text-[var(--ink-primary)]">
                        {formatBytes(u.storageUsedBytes)}
                      </p>
                      <p className="text-[11px] font-mono-tabular text-[var(--ink-muted)]">
                        {u.stats.documents} docs
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </section>

      {/* User Management Directory */}
      <section className="card-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              User Management
            </h2>
            <p className="text-[12.5px] text-[var(--ink-muted)]">
              Manage account access, status, and activity across all students
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, school..."
                className="h-9 pl-9 pr-3 w-56 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
            </div>

            <div className="flex rounded-lg border border-[var(--border-hairline)] overflow-hidden text-[12px]">
              {(['all', 'active', 'suspended'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 h-9 font-medium capitalize transition-colors ${
                    statusFilter === status
                      ? 'bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[11.5px] text-[var(--ink-muted)] uppercase tracking-wider">
                <th className="py-3 pr-4 font-medium">Student</th>
                <th className="py-3 px-3 font-medium">Role & Status</th>
                <th className="py-3 px-3 font-medium">Workspace Activity</th>
                <th className="py-3 px-3 font-medium">Storage</th>
                <th className="py-3 px-3 font-medium">Last Active</th>
                <th className="py-3 pl-3 text-right font-medium">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[var(--ink-muted)]">
                    Loading user directory...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[var(--ink-muted)]">
                    No users match your search filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((record) => {
                  const isSelf = user?.uid === record.uid;
                  const totalItems =
                    record.stats.exams +
                    record.stats.subjects +
                    record.stats.tasks +
                    record.stats.books +
                    record.stats.documents +
                    record.stats.flashcards;
                  return (
                    <tr key={record.uid} className="hover:bg-[var(--bg-subtle)]/50">
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-[var(--ink-primary)]">
                          {record.name || 'Unnamed Student'}
                        </p>
                        <p className="text-[12px] text-[var(--ink-muted)]">{record.email}</p>
                        {record.university && (
                          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                            {record.university}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`text-[11.5px] font-medium px-2 py-0.5 rounded-md ${
                              record.role === 'admin'
                                ? 'bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]'
                                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                            }`}
                          >
                            {record.role === 'admin' ? 'Admin' : 'Student'}
                          </span>
                          <span
                            className={`text-[11.5px] font-medium ${
                              record.accountStatus === 'active'
                                ? 'text-emerald-600'
                                : 'text-rose-600'
                            }`}
                          >
                            {record.accountStatus === 'active' ? 'Active' : 'Suspended'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 font-mono-tabular text-[12px] text-[var(--ink-secondary)]">
                        <div>{totalItems} items total</div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          {record.stats.exams}ex · {record.stats.subjects}subj ·{' '}
                          {record.stats.books}bk · {record.stats.documents}doc
                        </div>
                      </td>

                      <td className="py-3.5 px-3 font-mono-tabular text-[12.5px] text-[var(--ink-primary)]">
                        {formatBytes(record.storageUsedBytes)}
                      </td>

                      <td className="py-3.5 px-3 text-[12px] text-[var(--ink-muted)] whitespace-nowrap">
                        {formatRelativeOrDate(record.lastActiveAtMs)}
                      </td>

                      <td className="py-3.5 pl-3 text-right">
                        {isSelf ? (
                          <span className="text-[11.5px] text-[var(--ink-muted)]">
                            Current owner
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyUid === record.uid}
                              onClick={() => handleToggleStatus(record)}
                              className={`h-8 px-2.5 rounded-lg border text-[12px] font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                                record.accountStatus === 'active'
                                  ? 'border-[var(--border-hairline)] text-rose-600 hover:bg-rose-500/10'
                                  : 'border-[var(--border-hairline)] text-emerald-600 hover:bg-emerald-500/10'
                              }`}
                            >
                              {record.accountStatus === 'active' ? (
                                <>
                                  <UserMinus className="w-3.5 h-3.5" />
                                  Suspend
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Activate
                                </>
                              )}
                            </button>

                            {isRootAdmin && (
                              <button
                                type="button"
                                disabled={busyUid === record.uid}
                                onClick={() => handleToggleRole(record)}
                                className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors disabled:opacity-50"
                              >
                                {record.role === 'admin' ? 'Revoke admin' : 'Make admin'}
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
