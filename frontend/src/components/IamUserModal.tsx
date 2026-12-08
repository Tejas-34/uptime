'use client';

import React, { useState, useEffect } from 'react';
import { IamUser, CreateIamUserRequest, UpdateIamUserRequest, Project, iam } from '@/lib/api';
import { X, Shield, Lock, User, Check, AlertCircle } from 'lucide-react';

interface IamUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userToEdit?: IamUser | null;
  projectsList: Project[];
}

export const IamUserModal: React.FC<IamUserModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  userToEdit,
  projectsList,
}) => {
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'VIEWER' | 'EDITOR' | 'ADMIN' | 'CUSTOM'>('CUSTOM');
  const [permissions, setPermissions] = useState<string[]>(['READ']);
  const [assignedProjectIds, setAssignedProjectIds] = useState<string[]>([]);
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userToEdit) {
      setUsername(userToEdit.username);
      setName(userToEdit.name || '');
      setPassword('');
      setRole((userToEdit.role?.toUpperCase() as any) || 'CUSTOM');
      setPermissions(userToEdit.permissionList || (userToEdit.permissions ? userToEdit.permissions.split(',').map(p => p.trim()) : ['READ']));
      setAssignedProjectIds(userToEdit.assignedProjectIds || []);
      setStatus((userToEdit.status?.toUpperCase() as any) || 'ACTIVE');
    } else {
      setUsername('');
      setName('');
      setPassword('');
      setRole('VIEWER');
      setPermissions(['READ']);
      setAssignedProjectIds(projectsList.map((p) => p.id));
      setStatus('ACTIVE');
    }
    setError(null);
  }, [userToEdit, isOpen, projectsList]);

  if (!isOpen) return null;

  const handleRoleChange = (newRole: 'VIEWER' | 'EDITOR' | 'ADMIN' | 'CUSTOM') => {
    setRole(newRole);
    if (newRole === 'VIEWER') {
      setPermissions(['READ']);
    } else if (newRole === 'EDITOR') {
      setPermissions(['READ', 'CREATE', 'UPDATE']);
    } else if (newRole === 'ADMIN') {
      setPermissions(['READ', 'CREATE', 'UPDATE', 'DELETE']);
    }
  };

  const togglePermission = (perm: string) => {
    setRole('CUSTOM');
    if (permissions.includes(perm)) {
      setPermissions(permissions.filter((p) => p !== perm));
    } else {
      setPermissions([...permissions, perm]);
    }
  };

  const toggleProject = (projectId: string) => {
    if (assignedProjectIds.includes(projectId)) {
      setAssignedProjectIds(assignedProjectIds.filter((id) => id !== projectId));
    } else {
      setAssignedProjectIds([...assignedProjectIds, projectId]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (userToEdit) {
        const updatePayload: UpdateIamUserRequest = {
          name: name.trim() || undefined,
          role,
          permissions: permissions.join(','),
          status,
          assignedProjectIds,
        };
        if (password.trim()) {
          updatePayload.password = password.trim();
        }
        await iam.update(userToEdit.id, updatePayload);
      } else {
        if (!username.trim()) {
          throw new Error('Username is required');
        }
        if (!password.trim()) {
          throw new Error('Password is required');
        }
        const createPayload: CreateIamUserRequest = {
          username: username.trim(),
          name: name.trim() || undefined,
          password: password.trim(),
          role,
          permissions: permissions.join(','),
          assignedProjectIds,
        };
        await iam.create(createPayload);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save IAM user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-[#16171b] border border-[#23252a] shadow-2xl overflow-hidden text-neutral-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#23252a] bg-[#111215]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-950/50 border border-blue-800/50 text-blue-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                {userToEdit ? `Edit IAM User: ${userToEdit.username}` : 'Add New IAM User'}
              </h2>
              <p className="text-xs text-neutral-400">
                Configure role, credentials, and project-level permissions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-[#1f2026] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/40 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Username & Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Username <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={!!userToEdit}
                required
                placeholder="e.g. jdoe"
                className="w-full bg-[#111215] border border-[#23252a] rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John Doe"
                className="w-full bg-[#111215] border border-[#23252a] rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              {userToEdit ? 'New Password (leave blank to keep unchanged)' : 'Password *'}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!userToEdit}
              placeholder={userToEdit ? '••••••••' : 'Min 6 characters'}
              className="w-full bg-[#111215] border border-[#23252a] rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Role Preset Tabs */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">Role Preset</label>
            <div className="grid grid-cols-4 gap-2">
              {(['VIEWER', 'EDITOR', 'ADMIN', 'CUSTOM'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRoleChange(r)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-all ${
                    role === r
                      ? 'bg-blue-600/20 border-blue-500/50 text-blue-400'
                      : 'bg-[#111215] border-[#23252a] text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {r.charAt(0) + r.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Permissions Matrix */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Permissions Granted
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['READ', 'CREATE', 'UPDATE', 'DELETE'] as const).map((perm) => {
                const isSelected = permissions.includes(perm);
                return (
                  <button
                    key={perm}
                    type="button"
                    onClick={() => togglePermission(perm)}
                    className={`flex items-center justify-between p-2 rounded-lg text-xs font-medium border transition-colors ${
                      isSelected
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-400'
                        : 'bg-[#111215] border-[#23252a] text-neutral-400 hover:text-neutral-300'
                    }`}
                  >
                    <span>{perm}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assigned Projects */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Project Access ({assignedProjectIds.length} of {projectsList.length} assigned)
            </label>
            {projectsList.length === 0 ? (
              <p className="text-xs text-neutral-500 italic">No projects created yet.</p>
            ) : (
              <div className="max-h-32 overflow-y-auto p-2 rounded-xl bg-[#111215] border border-[#23252a] space-y-1.5 scrollbar-thin">
                {projectsList.map((p) => {
                  const isAssigned = assignedProjectIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[#1a1c22] cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={isAssigned}
                        onChange={() => toggleProject(p.id)}
                        className="rounded border-[#23252a] bg-[#16171b] text-blue-600 focus:ring-0"
                      />
                      <span className="text-neutral-200 font-medium">{p.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Status Toggle (if editing) */}
          {userToEdit && (
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Account Status</label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStatus('ACTIVE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    status === 'ACTIVE'
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
                      : 'bg-[#111215] border-[#23252a] text-neutral-400'
                  }`}
                >
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('INACTIVE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    status === 'INACTIVE'
                      ? 'bg-rose-950/40 border-rose-500/40 text-rose-400'
                      : 'bg-[#111215] border-[#23252a] text-neutral-400'
                  }`}
                >
                  Inactive
                </button>
              </div>
            </div>
          )}

          {/* Footer buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#23252a]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#1f2026] hover:bg-[#272932] text-neutral-300 text-xs font-medium border border-neutral-700/60 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 shadow-md shadow-blue-600/20"
            >
              {loading ? 'Saving...' : userToEdit ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default IamUserModal;
