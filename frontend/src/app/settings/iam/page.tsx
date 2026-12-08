'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import IamUserModal from '@/components/IamUserModal';
import { useAuth } from '@/lib/auth-context';
import { iam, projects, IamUser, Project } from '@/lib/api';
import {
  Plus,
  Copy,
  Check,
  Search,
  MoreVertical,
  CheckCircle,
  XCircle,
  Edit2,
  Trash2,
  Shield,
  Layers,
  Key,
} from 'lucide-react';

export default function IamUsersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [iamUsers, setIamUsers] = useState<IamUser[]>([]);
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'VIEWER' | 'EDITOR' | 'ADMIN' | 'CUSTOM'>('ALL');

  // Modals & Actions
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<IamUser | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [activeMenuUserId, setActiveMenuUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && !user.isRoot) {
      router.replace('/dashboard');
    } else if (user) {
      loadData();
    }
  }, [user, authLoading, router]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, projData] = await Promise.all([
        iam.list(),
        projects.list().catch(() => []),
      ]);
      setIamUsers(usersData);
      setProjectsList(projData);
    } catch (err) {
      console.error('Error loading IAM data:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyAccountId = () => {
    const accId = user?.accountId || '5171-8492-9731';
    navigator.clipboard.writeText(accId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleDelete = async (targetUser: IamUser) => {
    if (confirm(`Are you sure you want to delete IAM user "${targetUser.username}"?`)) {
      try {
        await iam.delete(targetUser.id);
        setActiveMenuUserId(null);
        await loadData();
      } catch (err: any) {
        alert(err?.message || 'Failed to delete IAM user');
      }
    }
  };

  // Filter users
  const filteredUsers = iamUsers.filter((u) => {
    const matchesSearch =
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.name && u.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const userRole = (u.role || 'CUSTOM').toUpperCase();
    const matchesRole = roleFilter === 'ALL' || userRole === roleFilter;

    return matchesSearch && matchesRole;
  });

  const totalUsers = iamUsers.length;
  const activeUsers = iamUsers.filter((u) => (u.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length;

  // Calculate distinct shared projects
  const sharedProjectIds = new Set<string>();
  iamUsers.forEach((u) => {
    u.assignedProjectIds?.forEach((pid) => sharedProjectIds.add(pid));
  });

  const formattedAccountId = user?.accountId
    ? user.accountId.length >= 8
      ? `${user.accountId.slice(0, 4)} •••• ${user.accountId.slice(-4)}`
      : user.accountId
    : '5171 •••• 9731';

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* HeaderSection */}
        <header className="flex items-center justify-between flex-wrap gap-4" data-purpose="page-header">
          <div>
            <div className="text-xs font-medium text-neutral-400 mb-1">
              Access control <span className="mx-1 text-neutral-600">/</span>{' '}
              <span className="text-neutral-300">IAM users</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white mb-0.5">IAM users</h1>
            <p className="text-xs text-neutral-400">
              Give teammates access to specific projects with exact permissions.
            </p>
          </div>

          <button
            onClick={() => {
              setUserToEdit(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 hover:text-white transition shadow-sm"
            type="button"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add IAM user</span>
          </button>
        </header>

        {/* InfoAlertBanner */}
        <section
          className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-[#0d2139]/50 border border-blue-900/40 rounded-xl"
          data-purpose="account-id-banner"
        >
          <div className="flex items-center gap-3">
            <div className="text-blue-400 flex-shrink-0">
              <Key className="w-5 h-5" />
            </div>
            <p className="text-xs text-blue-200/90 leading-relaxed max-w-xl">
              Sub-users sign in with the root account ID and their own username and password.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1 bg-black/40 border border-neutral-800 rounded-md font-mono text-xs text-neutral-200 tracking-wider">
              {formattedAccountId}
            </div>
            <button
              onClick={copyAccountId}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-black/30 hover:bg-black/50 border border-neutral-700/80 rounded-md text-xs font-medium text-neutral-300 hover:text-white transition"
              type="button"
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
            </button>
          </div>
        </section>

        {/* StatMetrics */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" data-purpose="stat-metrics">
          <div className="bg-[#1a1c1e] border border-[#27292d] rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-normal text-neutral-400">Users</span>
            <span className="text-2xl font-bold text-white tracking-tight">{totalUsers}</span>
          </div>

          <div className="bg-[#1a1c1e] border border-[#27292d] rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-normal text-neutral-400">Active</span>
            <span className="text-2xl font-bold text-white tracking-tight">{activeUsers}</span>
          </div>

          <div className="bg-[#1a1c1e] border border-[#27292d] rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-normal text-neutral-400">Projects shared</span>
            <span className="text-2xl font-bold text-white tracking-tight">
              {sharedProjectIds.size || projectsList.length}
            </span>
          </div>
        </section>

        {/* SearchAndFilters */}
        <section
          className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-1"
          data-purpose="search-and-filters"
        >
          {/* Search bar */}
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by username"
              className="w-full bg-[#1a1c1e]/80 border border-[#27292d] text-neutral-200 placeholder-neutral-500 rounded-lg text-xs py-2 pl-9 pr-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto text-xs font-medium flex-wrap" data-purpose="role-filters">
            {(['ALL', 'VIEWER', 'EDITOR', 'ADMIN', 'CUSTOM'] as const).map((r) => {
              const label = r === 'ALL' ? 'All' : r.charAt(0) + r.slice(1).toLowerCase();
              const isSelected = roleFilter === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1 rounded-full transition ${
                    isSelected
                      ? 'bg-blue-600/25 border border-blue-500/40 text-blue-400 font-medium'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* UserList */}
        <section className="flex flex-col gap-4" data-purpose="user-card-list">
          {loading ? (
            <div className="py-12 flex justify-center">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-16 text-center text-neutral-500 text-xs bg-[#1a1c1e] border border-[#27292d] rounded-xl">
              {searchQuery || roleFilter !== 'ALL'
                ? 'No IAM users match the specified search or role filter.'
                : 'No IAM sub-users created yet. Click "Add IAM user" above to invite teammates.'}
            </div>
          ) : (
            filteredUsers.map((iamUser, idx) => {
              const perms = iamUser.permissionList || (iamUser.permissions ? iamUser.permissions.split(',').map(p => p.trim()) : []);
              const hasRead = perms.includes('READ');
              const hasCreate = perms.includes('CREATE');
              const hasUpdate = perms.includes('UPDATE');
              const hasDelete = perms.includes('DELETE');

              const initial = (iamUser.username.charAt(0) || 'U').toUpperCase();
              const avatarColors = [
                'bg-[#3b1d5c] border-purple-500/30 text-purple-300',
                'bg-[#142d4a] border-blue-500/30 text-blue-300',
                'bg-[#18392b] border-emerald-500/30 text-emerald-300',
                'bg-[#3c2a16] border-amber-500/30 text-amber-300',
              ];
              const colorClass = avatarColors[idx % avatarColors.length];

              // Assigned project names
              const assignedProjects = (iamUser.assignedProjectIds || [])
                .map((pid) => projectsList.find((p) => p.id === pid)?.name)
                .filter(Boolean);

              return (
                <article
                  key={iamUser.id}
                  className="bg-[#1a1c1e] border border-[#27292d] rounded-xl p-5 flex flex-col gap-4 hover:border-neutral-700/70 transition-colors"
                  data-purpose="user-card"
                >
                  {/* Top Row: Avatar, Identity, Status & Actions */}
                  <div className="flex items-start justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-full border font-semibold flex items-center justify-center text-sm ${colorClass}`}
                      >
                        {initial}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">{iamUser.username}</span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#1e233d] text-blue-400 border border-blue-500/30">
                            {iamUser.role || 'Custom'}
                          </span>
                        </div>
                        <span className="text-xs text-neutral-400">
                          {iamUser.name ? `${iamUser.name} • ` : ''}Signs in as {iamUser.username}
                        </span>
                      </div>
                    </div>

                    {/* Active Pill & Actions */}
                    <div className="flex items-center gap-3 relative">
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                          (iamUser.status || 'ACTIVE').toUpperCase() === 'ACTIVE'
                            ? 'text-emerald-400 bg-emerald-950/40 border-emerald-500/30'
                            : 'text-rose-400 bg-rose-950/40 border-rose-500/30'
                        }`}
                      >
                        {iamUser.status || 'Active'}
                      </span>

                      <button
                        onClick={() => {
                          setUserToEdit(iamUser);
                          setIsModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                        title="Edit IAM User"
                        type="button"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDelete(iamUser)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-neutral-800 transition"
                        title="Delete IAM User"
                        type="button"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="h-px bg-neutral-800/60 w-full" />

                  {/* Bottom Row: Assigned Projects & Permissions */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Projects Assigned */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-neutral-400 font-normal">Projects</span>
                      <div className="flex flex-wrap items-center gap-2">
                        {assignedProjects.length === 0 ? (
                          <span className="text-neutral-500 italic">No specific projects assigned (All)</span>
                        ) : (
                          assignedProjects.map((pName, pIdx) => (
                            <div
                              key={pIdx}
                              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-neutral-900/90 border border-[#27292d] text-neutral-300 font-medium"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
                              <span>{pName}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Permissions Checklist */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-neutral-400 font-normal">Permissions</span>
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Read */}
                        <div
                          className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium ${
                            hasRead
                              ? 'bg-emerald-950/20 border border-emerald-500/20 text-emerald-400'
                              : 'bg-neutral-900/80 border border-[#27292d] text-neutral-500'
                          }`}
                        >
                          {hasRead ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3" />}
                          <span>Read</span>
                        </div>

                        {/* Create */}
                        <div
                          className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium ${
                            hasCreate
                              ? 'bg-emerald-950/20 border border-emerald-500/20 text-emerald-400'
                              : 'bg-neutral-900/80 border border-[#27292d] text-neutral-500'
                          }`}
                        >
                          {hasCreate ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3" />}
                          <span>Create</span>
                        </div>

                        {/* Update */}
                        <div
                          className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium ${
                            hasUpdate
                              ? 'bg-emerald-950/20 border border-emerald-500/20 text-emerald-400'
                              : 'bg-neutral-900/80 border border-[#27292d] text-neutral-500'
                          }`}
                        >
                          {hasUpdate ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3" />}
                          <span>Update</span>
                        </div>

                        {/* Delete */}
                        <div
                          className={`flex items-center gap-1 px-2.5 py-1 rounded font-medium ${
                            hasDelete
                              ? 'bg-emerald-950/20 border border-emerald-500/20 text-emerald-400'
                              : 'bg-neutral-900/80 border border-[#27292d] text-neutral-500'
                          }`}
                        >
                          {hasDelete ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3" />}
                          <span>Delete</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>

      {/* IAM User Modal */}
      {isModalOpen && (
        <IamUserModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            loadData();
          }}
          userToEdit={userToEdit}
          projectsList={projectsList}
        />
      )}
    </AppLayout>
  );
}
