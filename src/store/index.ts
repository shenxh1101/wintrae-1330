import { create } from 'zustand';
import type { Activity, AppStore, Statistics, Registration } from '@/types';
import { mockActivities, mockMembers, mockRegistrations } from '@/data/mockData';

const STORAGE_KEY = 'bookstore-activity-data';

const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

interface PersistedData {
  activities: Activity[];
  registrations: Registration[];
  members: typeof mockMembers;
  currentMemberId: string | null;
  currentRole: 'member' | 'staff';
  activityReminders: Record<string, boolean>;
}

const loadPersistedData = (): PersistedData | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load persisted data:', e);
  }
  return null;
};

const saveToStorage = (data: PersistedData) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
};

const persistedData = loadPersistedData();

const initialActivities = persistedData?.activities ?? mockActivities;
const initialRegistrations = persistedData?.registrations ?? mockRegistrations;
const initialMembers = persistedData?.members ?? mockMembers;
const initialCurrentRole = persistedData?.currentRole ?? 'member';
const initialActivityReminders = persistedData?.activityReminders ?? {};
const initialCurrentMemberId = persistedData?.currentMemberId ?? mockMembers[0]?.id ?? null;
const initialCurrentMember = initialMembers.find((m) => m.id === initialCurrentMemberId) ?? initialMembers[0] ?? null;

const computeActivityRegisteredCount = (registrations: Registration[], activityId: string): number => {
  return registrations.filter((r) => r.activityId === activityId).length;
};

const syncActivitiesRegisteredCount = (activities: Activity[], registrations: Registration[]): Activity[] => {
  return activities.map((activity) => ({
    ...activity,
    registeredCount: computeActivityRegisteredCount(registrations, activity.id),
  }));
};

const computeStatistics = (
  activities: Activity[],
  registrations: Registration[],
  members: typeof mockMembers
): Statistics => {
  const totalActivities = activities.length;
  const totalRegistrations = registrations.length;

  let totalRevenue = 0;
  const activityMap = new Map(activities.map((a) => [a.id, a]));
  const checkedInPerActivity = new Map<string, number>();
  const registeredPerActivity = new Map<string, number>();

  registrations.forEach((reg) => {
    const activity = activityMap.get(reg.activityId);
    if (activity && !activity.isFree && reg.isCheckedIn) {
      totalRevenue += activity.price || 0;
    }
    if (reg.isCheckedIn) {
      checkedInPerActivity.set(
        reg.activityId,
        (checkedInPerActivity.get(reg.activityId) || 0) + 1
      );
    }
    registeredPerActivity.set(
      reg.activityId,
      (registeredPerActivity.get(reg.activityId) || 0) + 1
    );
  });

  let totalAttendanceRate = 0;
  let activitiesWithRegistrations = 0;
  activities.forEach((activity) => {
    const registered = registeredPerActivity.get(activity.id) || 0;
    if (registered > 0) {
      const checked = checkedInPerActivity.get(activity.id) || 0;
      totalAttendanceRate += (checked / registered) * 100;
      activitiesWithRegistrations++;
    }
  });
  const avgAttendanceRate = activitiesWithRegistrations > 0
    ? Math.round((totalAttendanceRate / activitiesWithRegistrations) * 10) / 10
    : 0;

  const themeCount = new Map<string, number>();
  activities.forEach((activity) => {
    themeCount.set(activity.theme, (themeCount.get(activity.theme) || 0) + 1);
  });
  const themeDistribution = Array.from(themeCount.entries()).map(([theme, count]) => ({
    theme,
    count,
  }));

  const memberCheckInCount = new Map<string, { name: string; count: number }>();
  registrations.forEach((reg) => {
    if (reg.isCheckedIn) {
      const existing = memberCheckInCount.get(reg.memberId);
      if (existing) {
        existing.count++;
      } else {
        memberCheckInCount.set(reg.memberId, { name: reg.memberName, count: 1 });
      }
    }
  });
  const memberRanking = Array.from(memberCheckInCount.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  if (memberRanking.length === 0) {
    members.forEach((m) => {
      memberRanking.push({ name: m.name, count: m.totalParticipations });
    });
    memberRanking.sort((a, b) => b.count - a.count).splice(10);
  }

  const monthlyRevenueMap = new Map<string, number>();
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${date.getMonth() + 1}月`;
    monthlyRevenueMap.set(monthKey, 0);
  }

  activities.forEach((activity) => {
    if (activity.isFree) return;
    const activityDate = new Date(activity.date);
    const monthKey = `${activityDate.getMonth() + 1}月`;
    if (monthlyRevenueMap.has(monthKey)) {
      const checkedIn = checkedInPerActivity.get(activity.id) || 0;
      const revenue = checkedIn * (activity.price || 0);
      monthlyRevenueMap.set(monthKey, (monthlyRevenueMap.get(monthKey) || 0) + revenue);
    }
  });

  const monthlyRevenue = Array.from(monthlyRevenueMap.entries()).map(([month, revenue]) => ({
    month,
    revenue,
  }));

  const sortedActivities = [...activities]
    .filter((a) => registeredPerActivity.has(a.id) || a.status === 'ended')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8);

  const attendanceTrend = sortedActivities
    .map((activity) => {
      const registered = registeredPerActivity.get(activity.id) || 0;
      const checked = checkedInPerActivity.get(activity.id) || 0;
      const rate = registered > 0 ? Math.round((checked / registered) * 100) : 0;
      return {
        date: activity.date.slice(5),
        rate,
      };
    })
    .reverse();

  return {
    totalActivities,
    totalRegistrations,
    totalRevenue,
    avgAttendanceRate,
    themeDistribution,
    memberRanking,
    monthlyRevenue,
    attendanceTrend,
  };
};

const initialStatistics = computeStatistics(
  syncActivitiesRegisteredCount(initialActivities, initialRegistrations),
  initialRegistrations,
  initialMembers
);

const syncedInitialActivities = syncActivitiesRegisteredCount(initialActivities, initialRegistrations);

export const useAppStore = create<AppStore>((set, get) => ({
  activities: syncedInitialActivities,
  members: initialMembers,
  currentMember: initialCurrentMember,
  registrations: initialRegistrations,
  currentRole: initialCurrentRole,
  statistics: initialStatistics,
  activityReminders: initialActivityReminders,

  getActivityRegistrations: (activityId: string) => {
    return get().registrations.filter((r) => r.activityId === activityId);
  },

  getActivityRegisteredCount: (activityId: string) => {
    return get().registrations.filter((r) => r.activityId === activityId).length;
  },

  computeStatistics: () => {
    const { activities, registrations, members } = get();
    return computeStatistics(activities, registrations, members);
  },

  getThemeDistribution: () => {
    const { activities } = get();
    const themeCount = new Map<string, number>();
    activities.forEach((activity) => {
      themeCount.set(activity.theme, (themeCount.get(activity.theme) || 0) + 1);
    });
    return Array.from(themeCount.entries()).map(([theme, count]) => ({ theme, count }));
  },

  getMemberRanking: () => {
    const { registrations, members } = get();
    const memberCheckInCount = new Map<string, { name: string; count: number }>();
    registrations.forEach((reg) => {
      if (reg.isCheckedIn) {
        const existing = memberCheckInCount.get(reg.memberId);
        if (existing) {
          existing.count++;
        } else {
          memberCheckInCount.set(reg.memberId, { name: reg.memberName, count: 1 });
        }
      }
    });
    let ranking = Array.from(memberCheckInCount.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    if (ranking.length === 0) {
      ranking = members
        .map((m) => ({ name: m.name, count: m.totalParticipations }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    }
    return ranking;
  },

  getTotalRevenue: () => {
    const { activities, registrations } = get();
    const activityMap = new Map(activities.map((a) => [a.id, a]));
    let total = 0;
    registrations.forEach((reg) => {
      const activity = activityMap.get(reg.activityId);
      if (activity && !activity.isFree && reg.isCheckedIn) {
        total += activity.price || 0;
      }
    });
    return total;
  },

  getAvgAttendanceRate: () => {
    const { activities, registrations } = get();
    const registeredPerActivity = new Map<string, number>();
    const checkedInPerActivity = new Map<string, number>();

    registrations.forEach((reg) => {
      registeredPerActivity.set(
        reg.activityId,
        (registeredPerActivity.get(reg.activityId) || 0) + 1
      );
      if (reg.isCheckedIn) {
        checkedInPerActivity.set(
          reg.activityId,
          (checkedInPerActivity.get(reg.activityId) || 0) + 1
        );
      }
    });

    let totalRate = 0;
    let count = 0;
    activities.forEach((activity) => {
      const registered = registeredPerActivity.get(activity.id) || 0;
      if (registered > 0) {
        const checked = checkedInPerActivity.get(activity.id) || 0;
        totalRate += (checked / registered) * 100;
        count++;
      }
    });

    return count > 0 ? Math.round((totalRate / count) * 10) / 10 : 0;
  },

  getMonthlyRevenue: () => {
    const { activities, registrations } = get();
    const activityMap = new Map(activities.map((a) => [a.id, a]));
    const checkedInPerActivity = new Map<string, number>();

    registrations.forEach((reg) => {
      if (reg.isCheckedIn) {
        checkedInPerActivity.set(
          reg.activityId,
          (checkedInPerActivity.get(reg.activityId) || 0) + 1
        );
      }
    });

    const monthlyRevenueMap = new Map<string, number>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${date.getMonth() + 1}月`;
      monthlyRevenueMap.set(monthKey, 0);
    }

    activities.forEach((activity) => {
      if (activity.isFree) return;
      const activityDate = new Date(activity.date);
      const monthKey = `${activityDate.getMonth() + 1}月`;
      if (monthlyRevenueMap.has(monthKey)) {
        const checkedIn = checkedInPerActivity.get(activity.id) || 0;
        const revenue = checkedIn * (activity.price || 0);
        monthlyRevenueMap.set(monthKey, (monthlyRevenueMap.get(monthKey) || 0) + revenue);
      }
    });

    return Array.from(monthlyRevenueMap.entries()).map(([month, revenue]) => ({
      month,
      revenue,
    }));
  },

  getAttendanceTrend: () => {
    const { activities, registrations } = get();
    const registeredPerActivity = new Map<string, number>();
    const checkedInPerActivity = new Map<string, number>();

    registrations.forEach((reg) => {
      registeredPerActivity.set(
        reg.activityId,
        (registeredPerActivity.get(reg.activityId) || 0) + 1
      );
      if (reg.isCheckedIn) {
        checkedInPerActivity.set(
          reg.activityId,
          (checkedInPerActivity.get(reg.activityId) || 0) + 1
        );
      }
    });

    const sortedActivities = [...activities]
      .filter((a) => registeredPerActivity.has(a.id) || a.status === 'ended')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 8);

    return sortedActivities
      .map((activity) => {
        const registered = registeredPerActivity.get(activity.id) || 0;
        const checked = checkedInPerActivity.get(activity.id) || 0;
        const rate = registered > 0 ? Math.round((checked / registered) * 100) : 0;
        return {
          date: activity.date.slice(5),
          rate,
        };
      })
      .reverse();
  },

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

    const currentRegisteredCount = registrations.filter((r) => r.activityId === activityId).length;
    if (currentRegisteredCount >= activity.capacity) return;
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

    const newRegistrations = [...registrations, newRegistration];
    const newActivities = syncActivitiesRegisteredCount(activities, newRegistrations);
    const newStatistics = computeStatistics(newActivities, newRegistrations, get().members);

    set((state) => ({
      registrations: newRegistrations,
      activities: newActivities,
      members: state.members.map((m) => (m.id === currentMember.id ? updatedMember : m)),
      currentMember: updatedMember,
      statistics: newStatistics,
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

    const newRegistrations = registrations.filter(
      (r) => !(r.activityId === activityId && r.memberId === currentMember.id)
    );
    const newActivities = syncActivitiesRegisteredCount(activities, newRegistrations);
    const newStatistics = computeStatistics(newActivities, newRegistrations, get().members);

    set((state) => ({
      registrations: newRegistrations,
      activities: newActivities,
      members: state.members.map((m) => (m.id === currentMember.id ? updatedMember : m)),
      currentMember: updatedMember,
      statistics: newStatistics,
    }));
  },

  toggleCheckIn: (registrationId: string) => {
    const { activities, registrations, members } = get();

    const newRegistrations = registrations.map((r) => {
      if (r.id !== registrationId) return r;
      const isCheckedIn = !r.isCheckedIn;
      return {
        ...r,
        isCheckedIn,
        checkedInAt: isCheckedIn
          ? new Date().toISOString().replace('T', ' ').slice(0, 19)
          : undefined,
      };
    });

    const newActivities = syncActivitiesRegisteredCount(activities, newRegistrations);
    const newStatistics = computeStatistics(newActivities, newRegistrations, members);

    set({
      registrations: newRegistrations,
      activities: newActivities,
      statistics: newStatistics,
    });
  },

  createActivity: (
    activityData: Omit<Activity, 'id' | 'createdAt' | 'registeredCount' | 'status'>
  ) => {
    const { activities, registrations, members } = get();

    const newActivity: Activity = {
      ...activityData,
      id: `act-${genId()}`,
      registeredCount: 0,
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'upcoming',
    };

    const newActivities = [...activities, newActivity];
    const newStatistics = computeStatistics(newActivities, registrations, members);

    set({
      activities: newActivities,
      statistics: newStatistics,
    });
  },

  updateActivity: (id: string, data: Partial<Omit<Activity, 'id' | 'createdAt' | 'registeredCount'>>) => {
    const { activities, registrations, members } = get();

    const newActivities = activities.map((a) =>
      a.id === id ? { ...a, ...data } : a
    );
    const syncedActivities = syncActivitiesRegisteredCount(newActivities, registrations);
    const newStatistics = computeStatistics(syncedActivities, registrations, members);

    set({
      activities: syncedActivities,
      statistics: newStatistics,
    });
  },

  deleteActivity: (id: string) => {
    const { activities, registrations, members } = get();

    const newActivities = activities.filter((a) => a.id !== id);
    const newRegistrations = registrations.filter((r) => r.activityId !== id);
    const newStatistics = computeStatistics(newActivities, newRegistrations, members);

    set({
      activities: newActivities,
      registrations: newRegistrations,
      statistics: newStatistics,
    });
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

useAppStore.subscribe((state) => {
  const data: PersistedData = {
    activities: state.activities,
    registrations: state.registrations,
    members: state.members,
    currentMemberId: state.currentMember?.id ?? null,
    currentRole: state.currentRole,
    activityReminders: state.activityReminders,
  };
  saveToStorage(data);
});
