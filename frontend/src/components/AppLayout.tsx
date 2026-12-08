'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import CreateProjectModal from '@/components/CreateProjectModal';
import { useAuth } from '@/lib/auth-context';
import { projects as projectsApi, Project } from '@/lib/api';

interface AppLayoutProps {
  children: React.ReactNode;
  activeProjectId?: string;
  onProjectCreated?: (newProject: Project) => void;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  activeProjectId,
  onProjectCreated,
}) => {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [projectList, setProjectList] = useState<Project[]>([]);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      loadProjects();
    }
  }, [user]);

  const loadProjects = async () => {
    try {
      const data = await projectsApi.list();
      setProjectList(data);
    } catch (err) {
      console.error('Failed to load projects for sidebar:', err);
    }
  };

  const handleProjectSuccess = (newProj: Project) => {
    setProjectList((prev) => [...prev, newProj]);
    setIsCreateProjectOpen(false);
    if (onProjectCreated) {
      onProjectCreated(newProj);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#0d1117]">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="h-screen flex overflow-hidden font-sans bg-[#0d1117] text-slate-200">
      <Sidebar
        user={user}
        projects={projectList}
        activeProjectId={activeProjectId}
        onAddProjectClick={() => setIsCreateProjectOpen(true)}
        onLogout={logout}
      />
      <main className="flex-1 overflow-y-auto bg-[#0d1117] p-8 lg:p-10">
        <div className="max-w-6xl mx-auto flex flex-col gap-6">
          {children}
        </div>
      </main>

      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
        onSuccess={handleProjectSuccess}
      />
    </div>
  );
};

export default AppLayout;
