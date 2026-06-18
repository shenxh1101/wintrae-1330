export type ActivityTheme = '文学阅读' | '人文历史' | '艺术美学' | '生活方式' | '亲子共读' | '商业思维';

export type ActivityStatus = 'upcoming' | 'ongoing' | 'ended';

export type MemberLevel = '普通会员' | '银卡会员' | '金卡会员';

export type UserRole = 'member' | 'staff';

export type ReminderType = 'none' | '1day' | '1hour';

export type PointTransactionType = 'register' | 'checkin' | 'cancel' | 'waitlist_convert' | 'manual_add' | 'manual_deduct' | 'other';

export interface PointTransaction {
  id: string;
  memberId: string;
  activityId: string;
  activityTitle: string;
  type: PointTransactionType;
  points: number;
  balance: number;
  description?: string;
  createdAt: string;
}

export interface Activity {
  id: string;
  title: string;
  theme: ActivityTheme;
  description: string;
  date: string;
  time: string;
  location: string;
  capacity: number;
  registeredCount: number;
  isFree: boolean;
  price?: number;
  posterUrl: string;
  host: string;
  books: string[];
  createdAt: string;
  status: ActivityStatus;
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  avatar: string;
  level: MemberLevel;
  totalParticipations: number;
  points: number;
  favoriteActivities: string[];
  registeredActivities: string[];
}

export interface Registration {
  id: string;
  activityId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  registeredAt: string;
  isCheckedIn: boolean;
  checkedInAt?: string;
  notes?: string;
}

export interface WaitlistItem {
  id: string;
  activityId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  joinedAt: string;
  convertedToRegistration: boolean;
  convertedAt?: string;
}

export interface ThemeDistribution {
  theme: string;
  count: number;
}

export interface MemberRanking {
  name: string;
  count: number;
}

export interface MonthlyRevenue {
  month: string;
  revenue: number;
}

export interface AttendanceTrend {
  date: string;
  rate: number;
}

export interface ActivityWithStats extends Activity {
  registrationCount: number;
  waitlistCount: number;
  checkedInCount: number;
  attendanceRate: number;
  revenue: number;
}

export interface Statistics {
  totalActivities: number;
  totalRegistrations: number;
  totalRevenue: number;
  avgAttendanceRate: number;
  themeDistribution: ThemeDistribution[];
  memberRanking: MemberRanking[];
  monthlyRevenue: MonthlyRevenue[];
  attendanceTrend: AttendanceTrend[];
}

export interface ReminderGroup {
  '1day': Activity[];
  '1hour': Activity[];
}

export interface AppState {
  activities: Activity[];
  members: Member[];
  currentMember: Member | null;
  registrations: Registration[];
  waitlist: WaitlistItem[];
  pointTransactions: PointTransaction[];
  currentRole: UserRole;
  statistics: Statistics;
  activityReminderSettings: Record<string, ReminderType>;
}

export interface AppActions {
  toggleFavorite: (activityId: string) => void;
  registerActivity: (activityId: string) => void;
  cancelRegistration: (activityId: string) => void;
  toggleCheckIn: (registrationId: string) => void;
  createActivity: (activity: Omit<Activity, 'id' | 'createdAt' | 'registeredCount' | 'status'>) => void;
  updateActivity: (id: string, data: Partial<Omit<Activity, 'id' | 'createdAt' | 'registeredCount'>>) => void;
  deleteActivity: (id: string) => void;
  setCurrentRole: (role: UserRole) => void;
  setCurrentMember: (memberId: string) => void;
  toggleReminder: (activityId: string) => void;
  setReminder: (activityId: string, type: ReminderType) => void;
  joinWaitlist: (activityId: string) => void;
  leaveWaitlist: (activityId: string) => void;
  promoteNextWaitlist: (activityId: string) => void;
  promoteWaitlistToRegistration: (waitlistId: string) => boolean;
  checkInByPhone: (activityId: string, phone: string) => Registration | null;
  updateRegistration: (registrationId: string, data: Partial<{ memberName: string; memberPhone: string; notes: string }>) => boolean;
  duplicateActivity: (activityId: string) => string | null;
  addPointTransaction: (memberId: string, type: PointTransactionType, activityId: string, activityTitle: string, points: number, description: string) => void;
}

export interface AppSelectors {
  getActivityRegistrations: (activityId: string) => Registration[];
  getActivityRegisteredCount: (activityId: string) => number;
  computeStatistics: () => Statistics;
  computeStatisticsByDateRange: (startDate?: string, endDate?: string) => Statistics;
  getThemeDistribution: () => ThemeDistribution[];
  getMemberRanking: () => MemberRanking[];
  getTotalRevenue: () => number;
  getAvgAttendanceRate: () => number;
  getMonthlyRevenue: () => MonthlyRevenue[];
  getAttendanceTrend: () => AttendanceTrend[];
  getActivityWaitlist: (activityId: string) => WaitlistItem[];
  isOnWaitlist: (memberId: string, activityId: string) => boolean;
  getWaitlistPosition: (activityId: string, memberId: string) => number;
  getReminderType: (activityId: string) => ReminderType;
  getMemberReminders: (memberId: string) => ReminderGroup;
  searchRegistrations: (activityId: string, query: string) => Registration[];
  getActivitiesWithStats: (startDate?: string, endDate?: string) => ActivityWithStats[];
  getMemberPointTransactions: (memberId: string) => PointTransaction[];
  getActivityById: (activityId: string) => Activity | undefined;
}

export type AppStore = AppState & AppActions & AppSelectors;
