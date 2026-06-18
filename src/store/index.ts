import { create } from 'zustand';
import type {
  Activity,
  AppStore,
  Statistics,
  Registration,
  WaitlistItem,
  ReminderType,
  ReminderGroup,
} from '@/types';
import { mockActivities, mockMembers, mockRegistrations } from '@/data/mockData';

const STORAGE_KEY = 'bookstore-activity-data';

const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

interface PersistedData {
  activities: Activity[];
  registrations: Registration[];
  waitlist: WaitlistItem[];
  members: typeof mockMembers;
  currentMemberId: string | null;
  currentRole: 'member' | 'staff';
  activityReminderSettings: Record<string, ReminderType>;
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
const initialWaitlist = persistedData?.waitlist ?? [];
const initialMembers = persistedData?.members ?? mockMembers;
const initialCurrentRole = persistedData?.currentRole ?? 'member';
const initialActivityReminderSettings = persistedData?.activityReminderSettings ?? {};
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

const syncMemberRegisteredActivities = (
  members: typeof mockMembers,
  registrations: Registration[]
): typeof mockMembers => {
  return members.map((member) => {
    const registered = registrations
      .filter((r) => r.memberId === member.id)
      .map((r) => r.activityId);
    return { ...member, registeredActivities: registered };
  });
};

const computeStatisticsBase = (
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

const filterActivitiesByDateRange = (
  activities: Activity[],
  startDate?: string,
  endDate?: string
): Activity[] => {
  return activities.filter((activity) => {
    const activityDate = new Date(activity.date).getTime();
    if (startDate && activityDate < new Date(startDate).getTime()) return false;
    if (endDate && activityDate > new Date(endDate).getTime()) return false;
    return true;
  });
};

const computeStatistics = (
  activities: Activity[],
  registrations: Registration[],
  members: typeof mockMembers
): Statistics => {
  return computeStatisticsBase(activities, registrations, members);
};

const computeStatisticsByDateRange = (
  activities: Activity[],
  registrations: Registration[],
  members: typeof mockMembers,
  startDate?: string,
  endDate?: string
): Statistics => {
  if (!startDate && !endDate) {
    return computeStatisticsBase(activities, registrations, members);
  }
  const filteredActivities = filterActivitiesByDateRange(activities, startDate, endDate);
  const filteredActivityIds = new Set(filteredActivities.map((a) => a.id));
  const filteredRegistrations = registrations.filter((r) => filteredActivityIds.has(r.activityId));
  return computeStatisticsBase(filteredActivities, filteredRegistrations, members);
};

const syncedInitialActivities = syncActivitiesRegisteredCount(initialActivities, initialRegistrations);
const syncedInitialMembers = syncMemberRegisteredActivities(initialMembers, initialRegistrations);
const initialStatistics = computeStatistics(
  syncedInitialActivities,
  initialRegistrations,
  syncedInitialMembers
);
const syncedInitialCurrentMember =
  syncedInitialMembers.find((m) => m.id === initialCurrentMemberId) ?? syncedInitialMembers[0] ?? null;

export const useAppStore = create<AppStore>((set, get) => ({
  activities: syncedInitialActivities,
  members: syncedInitialMembers,
  currentMember: syncedInitialCurrentMember,
  registrations: initialRegistrations,
  waitlist: initialWaitlist,
  currentRole: initialCurrentRole,
  statistics: initialStatistics,
  activityReminderSettings: initialActivityReminderSettings,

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

  computeStatisticsByDateRange: (startDate?: string, endDate?: string) => {
    const { activities, registrations, members } = get();
    return computeStatisticsByDateRange(activities, registrations, members, startDate, endDate);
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

  getActivityWaitlist: (activityId: string) => {
    return get()
      .waitlist.filter((w) => w.activityId === activityId)
      .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());
  },

  isOnWaitlist: (memberId: string, activityId: string) => {
    return get().waitlist.some(
      (w) => w.memberId === memberId && w.activityId === activityId && !w.convertedToRegistration
    );
  },

  getWaitlistPosition: (activityId: string, memberId: string) => {
    const activityWaitlist = get()
      .waitlist.filter((w) => w.activityId === activityId && !w.convertedToRegistration)
      .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());
    const idx = activityWaitlist.findIndex((w) => w.memberId === memberId);
    return idx >= 0 ? idx + 1 : -1;
  },

  getReminderType: (activityId: string) => {
    return get().activityReminderSettings[activityId] ?? 'none';
  },

  getMemberReminders: (memberId: string) => {
    const { activities, registrations, activityReminderSettings } = get();
    const registeredActivityIds = new Set(
      registrations.filter((r) => r.memberId === memberId).map((r) => r.activityId)
    );
    const now = new Date();
    const oneDayLater = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    const result: ReminderGroup = {
      '1day': [],
      '1hour': [],
    };

    activities.forEach((activity) => {
      if (!registeredActivityIds.has(activity.id)) return;
      const reminderType = activityReminderSettings[activity.id];
      if (!reminderType || reminderType === 'none') return;

      const activityDate = new Date(`${activity.date}T${activity.time.split('-')[0]}`);
      if (reminderType === '1day' && activityDate <= oneDayLater && activityDate > now) {
        result['1day'].push(activity);
      }
      if (reminderType === '1hour' && activityDate <= oneHourLater && activityDate > now) {
        result['1hour'].push(activity);
      }
    });

    return result;
  },

  searchRegistrations: (activityId: string, query: string) => {
    if (!query.trim()) return [];
    const lowerQuery = query.toLowerCase();
    return get().registrations.filter(
      (r) =>
        r.activityId === activityId &&
        (r.memberName.toLowerCase().includes(lowerQuery) ||
          r.memberPhone.toLowerCase().includes(lowerQuery))
    );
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
    const { currentMember, activities, registrations, members } = get();
    if (!currentMember) return;

    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;

    const isAlreadyRegistered = registrations.some(
      (r) => r.activityId === activityId && r.memberId === currentMember.id
    );
    if (isAlreadyRegistered) return;

    const currentRegisteredCount = computeActivityRegisteredCount(registrations, activityId);
    if (currentRegisteredCount >= activity.capacity) return;

    const newRegistration: Registration = {
      id: genId(),
      activityId,
      memberId: currentMember.id,
      memberName: currentMember.name,
      memberPhone: currentMember.phone,
      registeredAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      isCheckedIn: false,
    };

    const newRegistrations = [...registrations, newRegistration];
    const newActivities = syncActivitiesRegisteredCount(activities, newRegistrations);
    const newMembers = syncMemberRegisteredActivities(members, newRegistrations);
    const updatedCurrentMember =
      newMembers.find((m) => m.id === currentMember.id) ?? currentMember;
    const newStatistics = computeStatistics(newActivities, newRegistrations, newMembers);

    set({
      registrations: newRegistrations,
      activities: newActivities,
      members: newMembers,
      currentMember: updatedCurrentMember,
      statistics: newStatistics,
    });
  },

  cancelRegistration: (activityId: string) => {
    const { currentMember, activities, registrations, members, waitlist } = get();
    if (!currentMember) return;

    const isRegistered = registrations.some(
      (r) => r.activityId === activityId && r.memberId === currentMember.id
    );
    if (!isRegistered) return;

    const activity = activities.find((a) => a.id === activityId);
    if (activity && activity.status === 'ended') return;

    let newRegistrations = registrations.filter(
      (r) => !(r.activityId === activityId && r.memberId === currentMember.id)
    );
    let newWaitlist = waitlist;
    let newMembers = members;

    const unconvertedWaitlistItems = waitlist
      .filter((w) => w.activityId === activityId && !w.convertedToRegistration)
      .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());

    if (unconvertedWaitlistItems.length > 0) {
      const nextItem = unconvertedWaitlistItems[0];
      const convertedRegistration: Registration = {
        id: genId(),
        activityId,
        memberId: nextItem.memberId,
        memberName: nextItem.memberName,
        memberPhone: nextItem.memberPhone,
        registeredAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
        isCheckedIn: false,
      };
      newRegistrations = [...newRegistrations, convertedRegistration];

      newWaitlist = waitlist.map((w) =>
        w.id === nextItem.id
          ? {
              ...w,
              convertedToRegistration: true,
              convertedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
            }
          : w
      );
    }

    newMembers = syncMemberRegisteredActivities(newMembers, newRegistrations);
    const newActivities = syncActivitiesRegisteredCount(activities, newRegistrations);
    const updatedCurrentMember =
      newMembers.find((m) => m.id === currentMember.id) ?? currentMember;
    const newStatistics = computeStatistics(newActivities, newRegistrations, newMembers);

    set({
      registrations: newRegistrations,
      waitlist: newWaitlist,
      activities: newActivities,
      members: newMembers,
      currentMember: updatedCurrentMember,
      statistics: newStatistics,
    });
  },

  joinWaitlist: (activityId: string) => {
    const { currentMember, activities, registrations, waitlist } = get();
    if (!currentMember) return;

    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;

    const currentRegisteredCount = computeActivityRegisteredCount(registrations, activityId);
    if (currentRegisteredCount < activity.capacity) return;

    const isAlreadyRegistered = registrations.some(
      (r) => r.activityId === activityId && r.memberId === currentMember.id
    );
    if (isAlreadyRegistered) return;

    const isAlreadyOnWaitlist = waitlist.some(
      (w) =>
        w.memberId === currentMember.id &&
        w.activityId === activityId &&
        !w.convertedToRegistration
    );
    if (isAlreadyOnWaitlist) return;

    const newWaitlistItem: WaitlistItem = {
      id: genId(),
      activityId,
      memberId: currentMember.id,
      memberName: currentMember.name,
      memberPhone: currentMember.phone,
      joinedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      convertedToRegistration: false,
    };

    set({
      waitlist: [...waitlist, newWaitlistItem],
    });
  },

  leaveWaitlist: (activityId: string) => {
    const { currentMember, waitlist } = get();
    if (!currentMember) return;

    set({
      waitlist: waitlist.filter(
        (w) => !(w.memberId === currentMember.id && w.activityId === activityId)
      ),
    });
  },

  promoteNextWaitlist: (activityId: string) => {
    const { waitlist, registrations, activities, members } = get();

    const unconvertedWaitlistItems = waitlist
      .filter((w) => w.activityId === activityId && !w.convertedToRegistration)
      .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());

    if (unconvertedWaitlistItems.length === 0) return;

    const nextItem = unconvertedWaitlistItems[0];
    const convertedRegistration: Registration = {
      id: genId(),
      activityId,
      memberId: nextItem.memberId,
      memberName: nextItem.memberName,
      memberPhone: nextItem.memberPhone,
      registeredAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      isCheckedIn: false,
    };

    const newRegistrations = [...registrations, convertedRegistration];
    const newWaitlist = waitlist.map((w) =>
      w.id === nextItem.id
        ? {
            ...w,
            convertedToRegistration: true,
            convertedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
          }
        : w
    );
    const newActivities = syncActivitiesRegisteredCount(activities, newRegistrations);
    const newMembers = syncMemberRegisteredActivities(members, newRegistrations);
    const updatedCurrentMember =
      newMembers.find((m) => m.id === get().currentMember?.id) ?? get().currentMember;
    const newStatistics = computeStatistics(newActivities, newRegistrations, newMembers);

    set({
      registrations: newRegistrations,
      waitlist: newWaitlist,
      activities: newActivities,
      members: newMembers,
      currentMember: updatedCurrentMember,
      statistics: newStatistics,
    });
  },

  promoteWaitlistToRegistration: (waitlistId: string): boolean => {
    const { waitlist, activities, registrations, members } = get();
    const entry = waitlist.find((w) => w.id === waitlistId);
    if (!entry || entry.convertedToRegistration) return false;

    const activity = activities.find((a) => a.id === entry.activityId);
    if (!activity) return false;

    const currentRegistered = registrations.filter((r) => r.activityId === entry.activityId).length;
    if (currentRegistered >= activity.capacity) return false;

    const newRegistration: Registration = {
      id: genId(),
      activityId: entry.activityId,
      memberId: entry.memberId,
      memberName: entry.memberName,
      memberPhone: entry.memberPhone,
      registeredAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      isCheckedIn: false,
    };

    const newWaitlist = waitlist.map((w) =>
      w.id === waitlistId
        ? {
            ...w,
            convertedToRegistration: true,
            convertedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
          }
        : w
    );

    const targetMember = members.find((m) => m.id === entry.memberId);
    let newMembers = members;
    if (targetMember && !targetMember.registeredActivities.includes(entry.activityId)) {
      newMembers = members.map((m) =>
        m.id === entry.memberId
          ? { ...m, registeredActivities: [...m.registeredActivities, entry.activityId] }
          : m
      );
    }

    const newRegistrations = [...registrations, newRegistration];
    const newActivities = syncActivitiesRegisteredCount(activities, newRegistrations);
    const newStatistics = computeStatistics(newActivities, newRegistrations, newMembers);

    set({
      waitlist: newWaitlist,
      registrations: newRegistrations,
      activities: newActivities,
      members: newMembers,
      statistics: newStatistics,
      currentMember:
        get().currentMember?.id === entry.memberId
          ? {
              ...get().currentMember!,
              registeredActivities: [...get().currentMember!.registeredActivities, entry.activityId],
            }
          : get().currentMember,
    });

    return true;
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

  checkInByPhone: (activityId: string, phone: string) => {
    const { activities, registrations, members } = get();

    const registration = registrations.find(
      (r) => r.activityId === activityId && r.memberPhone === phone
    );
    if (!registration) return null;
    if (registration.isCheckedIn) return registration;

    const newRegistrations = registrations.map((r) =>
      r.id === registration.id
        ? {
            ...r,
            isCheckedIn: true,
            checkedInAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
          }
        : r
    );

    const newActivities = syncActivitiesRegisteredCount(activities, newRegistrations);
    const newStatistics = computeStatistics(newActivities, newRegistrations, members);

    set({
      registrations: newRegistrations,
      activities: newActivities,
      statistics: newStatistics,
    });

    return newRegistrations.find((r) => r.id === registration.id) ?? null;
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
    const { activities, registrations, members, waitlist, activityReminderSettings } = get();

    const newActivities = activities.filter((a) => a.id !== id);
    const newRegistrations = registrations.filter((r) => r.activityId !== id);
    const newWaitlist = waitlist.filter((w) => w.activityId !== id);
    const newReminderSettings = { ...activityReminderSettings };
    delete newReminderSettings[id];
    const newStatistics = computeStatistics(newActivities, newRegistrations, members);

    set({
      activities: newActivities,
      registrations: newRegistrations,
      waitlist: newWaitlist,
      activityReminderSettings: newReminderSettings,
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
    set((state) => {
      const current = state.activityReminderSettings[activityId] ?? 'none';
      const next: ReminderType = current === 'none' ? '1day' : current === '1day' ? '1hour' : 'none';
      return {
        activityReminderSettings: {
          ...state.activityReminderSettings,
          [activityId]: next,
        },
      };
    });
  },

  setReminder: (activityId: string, type: ReminderType) => {
    set((state) => ({
      activityReminderSettings: {
        ...state.activityReminderSettings,
        [activityId]: type,
      },
    }));
  },
}));

useAppStore.subscribe((state) => {
  const data: PersistedData = {
    activities: state.activities,
    registrations: state.registrations,
    waitlist: state.waitlist,
    members: state.members,
    currentMemberId: state.currentMember?.id ?? null,
    currentRole: state.currentRole,
    activityReminderSettings: state.activityReminderSettings,
  };
  saveToStorage(data);
});
