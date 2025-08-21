
"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  MoreHorizontal,
  PlusCircle,
  Archive,
  FilePenLine,
  Trash2,
  FolderKanban,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Project, ProjectUser, UserRole } from "@/lib/types";
import { useTranslation } from "@/contexts/language-context";
import { useRouter } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getProjects, addProject, updateProject, deleteProject } from "@/lib/mock-project-db";
import { getCompanyById } from "@/lib/mock-company-db";
import { useToast } from "@/hooks/use-toast";

export function ProjectList() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectUsers, setProjectUsers] = useState<ProjectUser[]>([]);
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const router = useRouter();

  // Mocking the current company ID. In a real app this would come from auth context.
  const MOCK_COMPANY_ID = "1";

  const refreshProjects = () => {
    // In a real app, you would fetch projects for the current company
    setProjects(getProjects());
  };

  useEffect(() => {
    refreshProjects();

    const handleDataChange = () => refreshProjects();
    window.addEventListener('storage', handleDataChange);
    window.addEventListener('focus', handleDataChange);
    
    return () => {
        window.removeEventListener('storage', handleDataChange);
        window.removeEventListener('focus', handleDataChange);
    };
  }, []);
  
  const departments = useMemo(() => {
    const allDepartments = projects.map(p => p.department);
    return ['all', ...Array.from(new Set(allDepartments))];
  }, [projects]);

  const filteredProjects = useMemo(() => {
      return projects.filter(p => departmentFilter === 'all' || p.department === departmentFilter);
  }, [projects, departmentFilter]);

  const handleSaveProject = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const projectData = {
      name: formData.get("projectName") as string,
      department: formData.get("projectDepartment") as string,
      address: formData.get("projectAddress") as string,
    };

    if (editingProject) {
      updateProject({ ...editingProject, ...projectData, users: projectUsers });
    } else {
      const newProject: Project = {
        id: `proj-${Date.now()}`,
        companyId: MOCK_COMPANY_ID,
        ...projectData,
        users: projectUsers,
        archived: false,
      };
      addProject(newProject);
    }
    
    refreshProjects();
    setIsFormOpen(false);
    setEditingProject(null);
  };
  
  const handleNewProjectClick = () => {
    const company = getCompanyById(MOCK_COMPANY_ID);
    const companyProjects = getProjects().filter(
      p => p.companyId === MOCK_COMPANY_ID && !p.archived
    );

    if (company?.projectLimit && companyProjects.length >= company.projectLimit) {
      toast({
        title: "Project Limit Reached",
        description: t('projectLimitWarning'),
        variant: "destructive",
      });
      return;
    }

    setEditingProject(null);
    setProjectUsers([]);
    setIsFormOpen(true);
  };
  
  const handleEditProjectClick = (project: Project) => {
    setEditingProject(project);
    setProjectUsers(project.users || []);
    setIsFormOpen(true);
  };

  const handleFormOpenChange = (open: boolean) => {
    setIsFormOpen(open);
    if (!open) {
      setEditingProject(null);
      setProjectUsers([]);
    }
  };

  const handleViewProject = (id: string) => {
    router.push(`/dashboard/projects/${id}`);
  };

  const handleArchiveProject = (project: Project) => {
    updateProject({ ...project, archived: !project.archived });
    refreshProjects();
  }

  const handleDeleteProject = (projectId: string) => {
    deleteProject(projectId);
    refreshProjects();
  }

  const handleUserChange = (index: number, field: keyof ProjectUser, value: string) => {
    const updatedUsers = [...projectUsers];
    updatedUsers[index] = { ...updatedUsers[index], [field]: value };
    setProjectUsers(updatedUsers);
  };
  
  const handleAddUser = () => {
    setProjectUsers(prev => [...prev, { email: '', role: 'external', password: '' }]);
  };

  const handleRemoveUser = (index: number) => {
    setProjectUsers(prev => prev.filter((_, i) => i !== index));
  };


  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight font-headline">{t('projectBank')}</h2>
          <p className="text-muted-foreground">{t('manageYourProjects')}</p>
        </div>
        <div className="flex gap-2">
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="w-full sm:w-auto md:w-[200px]">
                    <SelectValue placeholder={t('filterByDepartment')} />
                </SelectTrigger>
                <SelectContent>
                    {departments.map(dept => (
                        <SelectItem key={dept} value={dept}>
                            {dept === 'all' ? t('allDepartments') : dept}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Button onClick={handleNewProjectClick}>
              <PlusCircle className="mr-2 h-4 w-4" />
              {t('newProject')}
            </Button>
        </div>
      </div>

      {projects.length > 0 ? (
        <ScrollArea className="h-96 rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('projectName')}</TableHead>
                <TableHead>{t('department')}</TableHead>
                <TableHead>{t('projectAddress')}</TableHead>
                <TableHead>{t('status')}</TableHead>
                <TableHead className="text-right">{t('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProjects.map((project) => (
                <TableRow key={project.id} className="cursor-pointer" onClick={() => handleViewProject(project.id)}>
                  <TableCell className="font-medium">{project.name}</TableCell>
                  <TableCell>{project.department}</TableCell>
                  <TableCell>{project.address}</TableCell>
                  <TableCell>
                    <Badge variant={project.archived ? "secondary" : "default"}>
                      {project.archived ? t('archive') : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                        <DropdownMenuItem onSelect={() => handleViewProject(project.id)}>
                          <FolderKanban className="mr-2 h-4 w-4" /> Open Project
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => handleEditProjectClick(project)}>
                          <FilePenLine className="mr-2 h-4 w-4" /> {t('edit')}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                               <Archive className="mr-2 h-4 w-4" /> {project.archived ? 'Unarchive' : t('archive')}
                            </DropdownMenuItem>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                              <AlertDialogHeader>
                                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                  <AlertDialogDescription>This will {project.archived ? 'unarchive' : 'archive'} the project.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleArchiveProject(project)}>Confirm</AlertDialogAction>
                              </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                        <AlertDialog>
                           <AlertDialogTrigger asChild>
                            <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                <Trash2 className="mr-2 h-4 w-4" /> {t('delete')}
                            </DropdownMenuItem>
                           </AlertDialogTrigger>
                           <AlertDialogContent>
                              <AlertDialogHeader>
                                  <AlertDialogTitle className="text-destructive">Delete Project?</AlertDialogTitle>
                                  <AlertDialogDescription>This action cannot be undone. This will permanently delete the project and all its associated data.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-destructive-foreground" onClick={() => handleDeleteProject(project.id)}>Delete</AlertDialogAction>
                              </AlertDialogFooter>
                           </AlertDialogContent>
                        </AlertDialog>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {filteredProjects.length === 0 && departmentFilter !== 'all' && (
                <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                        {t('noProjectsFoundForDepartment')}
                    </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      ) : (
        <div className="text-center py-20 border-2 border-dashed rounded-lg">
          <FolderKanban className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">{t('noProjects')}</h3>
          <p className="mt-1 text-sm text-muted-foreground">Get started by creating a new project.</p>
          <div className="mt-6">
            <Button onClick={handleNewProjectClick}>
              <PlusCircle className="mr-2 h-4 w-4" />
              {t('newProject')}
            </Button>
          </div>
        </div>
      )}

      <Dialog open={isFormOpen} onOpenChange={handleFormOpenChange}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingProject ? `${t('edit')} ${t('project')}` : t('newProject')}</DialogTitle>
            <DialogDescription>{editingProject ? `Update details for ${editingProject.name}` : t('manageYourProjects')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProject} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="projectName">{t('projectName')}</Label>
                <Input id="projectName" name="projectName" defaultValue={editingProject?.name} required />
              </div>
              <div>
                <Label htmlFor="projectAddress">{t('projectAddress')}</Label>
                <Input id="projectAddress" name="projectAddress" defaultValue={editingProject?.address} required />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="projectDepartment">{t('department')}</Label>
                <Input id="projectDepartment" name="projectDepartment" defaultValue={editingProject?.department} required />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-lg font-medium">{t('userManagement')}</h3>
              <ScrollArea className="h-48 pr-4">
                <div className="space-y-4">
                  {projectUsers.map((user, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-center p-2 border rounded-md">
                      <div className="col-span-5 space-y-1">
                        <Label htmlFor={`user-email-${index}`} className="text-xs">{t('userEmail')}</Label>
                        <Input
                          id={`user-email-${index}`}
                          type="email"
                          placeholder="user@example.com"
                          value={user.email}
                          onChange={(e) => handleUserChange(index, 'email', e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-span-3 space-y-1">
                        <Label htmlFor={`user-password-${index}`} className="text-xs">{t('password')}</Label>
                        <Input
                          id={`user-password-${index}`}
                          type="password"
                          placeholder={t('passwordPlaceholder')}
                          value={user.password || ''}
                          onChange={(e) => handleUserChange(index, 'password', e.target.value)}
                          required={!editingProject}
                        />
                      </div>
                      <div className="col-span-3 space-y-1">
                        <Label htmlFor={`user-role-${index}`} className="text-xs">{t('role')}</Label>
                        <Select
                          value={user.role}
                          onValueChange={(value: UserRole) => handleUserChange(index, 'role', value)}
                        >
                          <SelectTrigger id={`user-role-${index}`}>
                            <SelectValue placeholder={t('role')} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="director">{t('director')}</SelectItem>
                            <SelectItem value="financial_operator">{t('financialOperator')}</SelectItem>
                            <SelectItem value="operational_operator">{t('operationalOperator')}</SelectItem>
                            <SelectItem value="external">{t('externalUser')}</SelectItem>
                            <SelectItem value="validator">{t('validator')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-1 flex items-end h-full">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title={t('removeUser')}
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleRemoveUser(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <Button
                type="button"
                variant="outline"
                onClick={handleAddUser}
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                {t('addUser')}
              </Button>
            </div>


            <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => handleFormOpenChange(false)}>{t('close')}</Button>
                <Button type="submit">{editingProject ? t('save') : t('create')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
