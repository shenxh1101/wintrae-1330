import { create } from 'zustand';
import type { Activity, AppStore } from '@/types';
import { mockActivities, mockMembers, mockRegistrations, mockStatistics } from '@/data/mockData';

const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const useAppStore = create<AppStore>((set, get) => ({
  activities: mockActivities,
  members: mockMembers,
  currentMember: mockMembers[0],
  registrations: mockRegistrations,
  currentRole: 'member',
  statistics: mockStatistics,
  activityReminders: {},

  toggleFavorite: (activityId: string) => {
    const { currentMember } = get();
    if (!currentMember) return;

    const isFavorited = currentMember.favoriteActivities.includes(activityId);
    const updatedFavorites = isFavorited
      ? currentMember.favoriteActivities.filter((id) => id !== activityId)
      : [...currentMember.favoriteActivities, activityId];

    const updatedMember = { ...currentMember, favoriteActivities: updatedFavorites };

    set((state) => ({
      members: state.members.map((m) => (m.id === currentMember.id ? updatedMember : m)),
      currentMember: updatedMember,
    }));
  },

  registerActivity: (activityId: string) => {
    const { currentMember, activities, registrations } = get();
    if (!currentMember) return;

    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;
    if (activity.registeredCount >= activity.capacity) return;
    if (currentMember.registeredActivities.includes(activityId)) return;

    const newRegistration = {
      id: genId(),
      activityId,
      memberId: currentMember.id,
      memberName: currentMember.name,
      memberPhone: currentMember.phone,
      registeredAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      isCheckedIn: false,
    };

    const updatedMember = {
      ...currentMember,
      registeredActivities: [...currentMember.registeredActivities, activityId],
    };

    set((state) => ({
      registrations: [...registrations, newRegistration],
      activities: state.activities.map((a) =>
        a.id === activityId ? { ...a, registeredCount: a.registeredCount + 1 } : a
      ),
      members: state.members.map((m) => (m.id === currentMember.id ? updatedMember : m)),
      currentMember: updatedMember,
    }));
  },

  cancelRegistration: (activityId: string) => {
    const { currentMember, activities, registrations } = get();
    if (!currentMember) return;
    if (!currentMember.registeredActivities.includes(activityId)) return;

    const activity = activities.find((a) => a.id === activityId);
    if (activity && activity.status === 'ended') return;

    const updatedMember = {
      ...currentMember,
      registeredActivities: currentMember.registeredActivities.filter((id) => id !== activityId),
    };

    set((state) => ({
      registrations: registrations.filter(
        (r) => !(r.activityId === activityId && r.memberId === currentMember.id)
      ),
      activities: state.activities.map((a) =>
        a.id === activityId
          ? { ...a, registeredCount: Math.max(0, a.registeredCount - 1) }
          : a
      ),
      members: state.members.map((m) => (m.id === currentMember.id ? updatedMember : m)),
      currentMember: updatedMember,
    }));
  },

  toggleCheckIn: (registrationId: string) => {
    set((state) => ({
      registrations: state.registrations.map((r) => {
        if (r.id !== registrationId) return r;
        const isCheckedIn = !r.isCheckedIn;
        return {
          ...r,
          isCheckedIn,
          checkedInAt: isCheckedIn
            ? new Date().toISOString().replace('T', ' ').slice(0, 19)
            : undefined,
        };
      }),
    }));
  },

  createActivity: (
    activityData: Omit<Activity, 'id' | 'createdAt' | 'registeredCount' | 'status'>
  ) => {
    const newActivity: Activity = {
      ...activityData,
      id: `act-${genId()}`,
      registeredCount: 0,
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'upcoming',
    };

    set((state) => ({
      activities: [...state.activities, newActivity],
    }));
  },

  setCurrentRole: (role) => {
    set({ currentRole: role });
  },

  setCurrentMember: (memberId: string) => {
    const { members } = get();
    const member = members.find((m) => m.id === memberId) || null;
    set({ currentMember: member });
  },

  toggleReminder: (activityId: string) => {
    set((state) => ({
      activityReminders: {
        ...state.activityReminders,
        [activityId]: !state.activityReminders[activityId],
      },
    }));
  },
}));
