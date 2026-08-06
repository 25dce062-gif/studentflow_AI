import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useDocumentStore = create(
  persist(
    (set) => ({
      activeDocument: null, // { id, name, summary }
      setActiveDocument: (doc) => set({ activeDocument: doc }),
      clearActiveDocument: () => set({ activeDocument: null }),
    }),
    {
      name: 'studyflow-document-storage',
    }
  )
);
