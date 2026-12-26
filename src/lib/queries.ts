import {
  queryOptions,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useSpace, useStore } from "./space";
import { StoreError, type Store } from "./store";
import type { Assessment, Class, Passage, Profile, Space, Student } from "./types";

/** The only place with query keys and mutations. Every key starts with the space. */
export const keys = {
  profile: (space: Space) => [space, "profile"] as const,
  classes: (space: Space) => [space, "classes"] as const,
  students: (space: Space) => [space, "students"] as const,
  student: (space: Space) => [space, "student"] as const,
  texts: (space: Space) => [space, "texts"] as const,
  latest: (space: Space) => [space, "latest"] as const,
  assessments: (space: Space) => [space, "assessments"] as const,
  assessment: (space: Space) => [space, "assessment"] as const,
};

// Retry, staleTime, network mode and the trip to /login are QueryClient defaults in router.tsx.

export function queries(store: Store, space: Space) {
  return {
    profile: () =>
      queryOptions({
        queryKey: keys.profile(space),
        queryFn: () => store.getProfile(),
      }),
    classes: (archived = false) =>
      queryOptions({
        queryKey: [...keys.classes(space), { archived }],
        queryFn: () => store.listClasses({ archived }),
      }),
    students: (classId: string | undefined, archived = false) =>
      queryOptions({
        queryKey: [...keys.students(space), classId, { archived }],
        queryFn: classId ? () => store.listStudents(classId, { archived }) : skipToken,
      }),
    student: (id: string) =>
      queryOptions({
        queryKey: [...keys.student(space), id],
        queryFn: () => store.getStudent(id),
      }),
    texts: () => queryOptions({ queryKey: keys.texts(space), queryFn: () => store.listTexts() }),
    latest: (classId: string | undefined) =>
      queryOptions({
        queryKey: [...keys.latest(space), classId],
        queryFn: classId ? () => store.listLatestAssessments(classId) : skipToken,
      }),
    assessments: (studentId: string) =>
      queryOptions({
        queryKey: [...keys.assessments(space), studentId],
        queryFn: () => store.listAssessments(studentId),
      }),
    assessment: (id: string) =>
      queryOptions({
        queryKey: [...keys.assessment(space), id],
        queryFn: () => store.getAssessment(id),
      }),
  };
}

/**
 * Each write: the returned row goes into its single-row key, then the lists are invalidated by
 * prefix. No optimistic updates. The refetch is not awaited, so a save resolves once saved.
 */
export function mutations(store: Store, space: Space, client: QueryClient) {
  const invalidate = (...prefixes: ((space: Space) => readonly string[])[]) => {
    for (const prefix of prefixes) void client.invalidateQueries({ queryKey: prefix(space) });
  };
  const drop = (prefix: readonly string[], id: string) =>
    client.removeQueries({ queryKey: [...prefix, id] });
  // Results that went with a deleted class or pupil must not be read from the cache.
  const forgetResults = () => invalidate(keys.assessments, keys.assessment, keys.latest);

  return {
    saveProfile: {
      mutationFn: (profile: Profile) => store.saveProfile(profile),
      onSuccess: (saved: Profile) => client.setQueryData(keys.profile(space), saved),
    },
    saveClass: {
      mutationFn: (value: Omit<Class, "createdAt">) => store.saveClass(value),
      onSuccess: () => invalidate(keys.classes),
    },
    deleteClass: {
      mutationFn: (id: string) => store.deleteClass(id),
      onSuccess: () => {
        invalidate(keys.classes, keys.students, keys.student);
        forgetResults();
      },
    },
    saveStudents: {
      mutationFn: (values: Omit<Student, "createdAt">[]) => store.saveStudents(values),
      onSuccess: (saved: Student[]) => {
        for (const s of saved) client.setQueryData([...keys.student(space), s.id], s);
        invalidate(keys.students, keys.latest);
      },
    },
    deleteStudent: {
      mutationFn: (id: string) => store.deleteStudent(id),
      onSuccess: (_: void, id: string) => {
        drop(keys.student(space), id);
        invalidate(keys.students);
        forgetResults();
      },
    },
    saveText: {
      mutationFn: (value: Passage) => store.saveText(value),
      onSuccess: () => invalidate(keys.texts),
    },
    deleteText: {
      mutationFn: (id: string) => store.deleteText(id),
      onSuccess: () => invalidate(keys.texts),
    },
    saveAssessment: {
      mutationFn: (value: Assessment) => store.saveAssessment(value),
      onSuccess: (saved: Assessment) => {
        client.setQueryData([...keys.assessment(space), saved.id], saved);
        invalidate(keys.latest, keys.assessments);
      },
    },
    deleteAssessment: {
      mutationFn: (id: string) => store.deleteAssessment(id),
      onSuccess: (_: void, id: string) => {
        drop(keys.assessment(space), id);
        invalidate(keys.latest, keys.assessments);
      },
    },
    exportAll: { mutationFn: () => store.exportAll() },
    deleteAccount: {
      mutationFn: () => store.deleteAccount(),
      onSuccess: () => client.clear(),
    },
  };
}

// ---------------------------------------------------------------- hooks

function useSpaceQueries() {
  return queries(useStore(), useSpace());
}
function useSpaceMutations() {
  return mutations(useStore(), useSpace(), useQueryClient());
}

export const useProfile = () => useQuery(useSpaceQueries().profile());
export const useClasses = (archived?: boolean) => useQuery(useSpaceQueries().classes(archived));
export const useStudents = (classId: string | undefined, archived?: boolean) =>
  useQuery(useSpaceQueries().students(classId, archived));
export const useStudent = (id: string) => useQuery(useSpaceQueries().student(id));
export const useTexts = () => useQuery(useSpaceQueries().texts());
export const useLatestAssessments = (classId: string | undefined) =>
  useQuery(useSpaceQueries().latest(classId));
export const useAssessments = (studentId: string) =>
  useQuery(useSpaceQueries().assessments(studentId));
export const useAssessment = (id: string) => useQuery(useSpaceQueries().assessment(id));

export const useSaveProfile = () => useMutation(useSpaceMutations().saveProfile);
export const useSaveClass = () => useMutation(useSpaceMutations().saveClass);
export const useDeleteClass = () => useMutation(useSpaceMutations().deleteClass);
export const useSaveStudents = () => useMutation(useSpaceMutations().saveStudents);
export const useDeleteStudent = () => useMutation(useSpaceMutations().deleteStudent);
export const useSaveText = () => useMutation(useSpaceMutations().saveText);
export const useDeleteText = () => useMutation(useSpaceMutations().deleteText);
export const useSaveAssessment = () => useMutation(useSpaceMutations().saveAssessment);
export const useDeleteAssessment = () => useMutation(useSpaceMutations().deleteAssessment);
export const useExportAll = () => useMutation(useSpaceMutations().exportAll);
export const useDeleteAccount = () => useMutation(useSpaceMutations().deleteAccount);
