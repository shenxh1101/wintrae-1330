import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import ActivityCard from "@/components/ActivityCard";
import { useAppStore } from "@/store";
import { showToast } from "@/components/ui/Toast";
import {
  User,
  Star,
  Calendar,
  CalendarDays,
  MapPin,
  Heart,
  Ticket,
  Trophy,
  Clock,
  ChevronRight,
  UserCircle,
  Bell,
  Wallet,
  CheckCircle,
  XCircle,
  ArrowRightCircle,
  Coins,
  TrendingUp,
} from "lucide-react";
import type { ActivityStatus, MemberLevel, Activity, ReminderType, PointTransaction, PointTransactionType } from "@/types";
import { cn } from "@/lib/utils";

type TabType = "registrations" | "favorites" | "reminders" | "points";
type StatusFilter = "all" | ActivityStatus;

const statusText: Record<ActivityStatus, string> = {
  upcoming: "未开始",
  ongoing: "进行中",
  ended: "已结束",
};

const levelConfig: Record<
  MemberLevel,
  { bg: string; text: string; border: string; iconColor: string; nextLevel: MemberLevel | null; pointsNeeded: number }
> = {
  普通会员: {
    bg: "bg-gray-100",
    text: "text-gray-700",
    border: "border-gray-300",
    iconColor: "text-gray-500",
    nextLevel: "银卡会员",
    pointsNeeded: 3000,
  },
  银卡会员: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    iconColor: "text-blue-500",
    nextLevel: "金卡会员",
    pointsNeeded: 8000,
  },
  金卡会员: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    iconColor: "text-amber-500",
    nextLevel: null,
    pointsNeeded: 0,
  },
};

function MemberProfileCard() {
  const currentMember = useAppStore((s) => s.currentMember);

  if (!currentMember) {
    return (
      <Card className="mb-6">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center text-warm-brown-500">
            <UserCircle className="w-16 h-16 mx-auto mb-3 opacity-50" />
            <p>请先登录</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const config = levelConfig[currentMember.level];
  const progress = config.nextLevel
    ? Math.min(100, (currentMember.points / config.pointsNeeded) * 100)
    : 100;
  const pointsToNext = config.nextLevel
    ? Math.max(0, config.pointsNeeded - currentMember.points)
    : 0;

  return (
    <Card className="mb-6 overflow-hidden">
      <CardContent className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 flex-1">
            <div className="relative flex-shrink-0">
              <img
                src={currentMember.avatar}
                alt={currentMember.name}
                className="w-24 h-24 rounded-full border-4 border-cream-200 shadow-warm-md object-cover bg-cream-100"
              />
              <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-warm-brown text-white flex items-center justify-center shadow-warm-sm border-2 border-white">
                <User className="w-4 h-4" />
              </div>
            </div>

            <div className="text-center sm:text-left flex flex-col justify-center gap-2">
              <h1 className="font-serif text-2xl font-bold text-warm-brown-800">
                {currentMember.name}
              </h1>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border",
                    config.bg,
                    config.text,
                    config.border
                  )}
                >
                  <Trophy className={cn("w-4 h-4", config.iconColor)} />
                  {currentMember.level}
                </span>
              </div>
              <p className="text-sm text-warm-brown-500">{currentMember.phone}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 lg:gap-8 lg:border-l lg:border-warm-brown-100 lg:pl-8">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Ticket className="w-4 h-4 text-warm-brown-500" />
                <span className="text-xs text-warm-brown-500">累计参与</span>
              </div>
              <p className="font-serif text-2xl font-bold text-warm-brown-800">
                {currentMember.totalParticipations}
              </p>
              <p className="text-xs text-warm-brown-400">次</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Heart className="w-4 h-4 text-burnt-sienna-500" />
                <span className="text-xs text-warm-brown-500">收藏活动</span>
              </div>
              <p className="font-serif text-2xl font-bold text-warm-brown-800">
                {currentMember.favoriteActivities.length}
              </p>
              <p className="text-xs text-warm-brown-400">个</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Star className="w-4 h-4 text-amber-500" />
                <span className="text-xs text-warm-brown-500">当前积分</span>
              </div>
              <p className="font-serif text-2xl font-bold text-warm-brown-800">
                {currentMember.points}
              </p>
              <p className="text-xs text-warm-brown-400">分</p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-warm-brown-50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-warm-brown-600 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              成长进度
            </span>
            {config.nextLevel ? (
              <span className="text-sm text-warm-brown-500">
                距离 <span className="font-medium text-warm-brown-700">{config.nextLevel}</span> 还差{" "}
                <span className="font-bold text-amber-600">{pointsToNext}</span> 积分
              </span>
            ) : (
              <span className="text-sm text-amber-600 font-medium">已达最高等级</span>
            )}
          </div>
          <div className="h-3 bg-cream-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          {config.nextLevel && (
            <div className="flex justify-between mt-1.5 text-xs text-warm-brown-400">
              <span>{currentMember.level}</span>
              <span>{config.pointsNeeded} 积分</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function RegistrationItem({
  activity,
  registration,
}: {
  activity: {
    id: string;
    title: string;
    theme: string;
    date: string;
    time: string;
    location: string;
    posterUrl: string;
    status: ActivityStatus;
  };
  registration: {
    id: string;
    registeredAt: string;
    isCheckedIn: boolean;
  };
}) {
  const navigate = useNavigate();
  const cancelRegistration = useAppStore((s) => s.cancelRegistration);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleCancel = () => {
    cancelRegistration(activity.id);
    setShowConfirm(false);
  };

  const handleDetail = () => {
    navigate(`/activity/${activity.id}`);
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <div className="sm:w-40 flex-shrink-0">
          <img
            src={activity.posterUrl}
            alt={activity.title}
            className="w-full h-32 sm:h-full object-cover"
          />
        </div>
        <div className="flex-1 p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="font-serif text-lg font-semibold text-warm-brown-800 leading-snug mb-2 truncate">
              {activity.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Tag>{activity.theme}</Tag>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-warm-brown-600">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-warm-brown-500 flex-shrink-0" />
                <span>{activity.date} {activity.time}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-warm-brown-500 flex-shrink-0" />
                <span className="truncate">{activity.location}</span>
              </div>
              <div className="flex items-center gap-1.5 sm:col-span-2">
                <Clock className="w-3.5 h-3.5 text-warm-brown-500 flex-shrink-0" />
                <span>报名时间：{registration.registeredAt}</span>
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-2 sm:pl-4 sm:border-l sm:border-warm-brown-100">
            <div className="flex flex-wrap gap-2">
              <Badge variant={activity.status}>
                {statusText[activity.status]}
              </Badge>
              {(activity.status === "ongoing" || activity.status === "ended") && (
                <Badge
                  variant={registration.isCheckedIn ? "ongoing" : "ended"}
                  className={registration.isCheckedIn ? "" : ""}
                >
                  {registration.isCheckedIn ? "已签到" : "未签到"}
                </Badge>
              )}
            </div>
            <div className="flex gap-2">
              {activity.status === "upcoming" && !showConfirm && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setShowConfirm(true)}
                >
                  取消报名
                </Button>
              )}
              {activity.status === "upcoming" && showConfirm && (
                <div className="flex gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleCancel}
                  >
                    确认取消
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowConfirm(false)}
                  >
                    再想想
                  </Button>
                </div>
              )}
              <Button variant="secondary" size="sm" onClick={handleDetail}>
                详情
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function RegistrationsTab() {
  const currentMember = useAppStore((s) => s.currentMember);
  const activities = useAppStore((s) => s.activities);
  const registrations = useAppStore((s) => s.registrations);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const filteredData = useMemo(() => {
    if (!currentMember) return [];

    const myRegistrations = registrations.filter(
      (r) => r.memberId === currentMember.id
    );

    const data = myRegistrations
      .map((reg) => {
        const activity = activities.find((a) => a.id === reg.activityId);
        if (!activity) return null;
        return { activity, registration: reg };
      })
      .filter(
        (item): item is { activity: typeof activities[number]; registration: typeof registrations[number] } =>
          item !== null
      );

    if (statusFilter === "all") {
      return data;
    }
    return data.filter((item) => item.activity.status === statusFilter);
  }, [currentMember, activities, registrations, statusFilter]);

  if (!currentMember) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold text-warm-brown-800">
          我的报名
          <span className="ml-2 text-sm font-normal text-warm-brown-500">
            共 {filteredData.length} 条记录
          </span>
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-warm-brown-600">活动状态：</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="px-3 py-2 text-sm rounded-lg border border-warm-brown-200 bg-white text-warm-brown-700 focus:outline-none focus:ring-2 focus:ring-warm-brown-300 focus:border-warm-brown-400 transition-colors"
          >
            <option value="all">全部</option>
            <option value="upcoming">未开始</option>
            <option value="ongoing">进行中</option>
            <option value="ended">已结束</option>
          </select>
        </div>
      </div>

      {filteredData.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Ticket className="w-16 h-16 mx-auto text-warm-brown-300 mb-4" />
            <p className="text-warm-brown-600 font-medium">暂无报名记录</p>
            <p className="text-sm text-warm-brown-400 mt-1">快去报名感兴趣的活动吧</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredData.map(({ activity, registration }) => (
            <RegistrationItem
              key={registration.id}
              activity={activity}
              registration={registration}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FavoritesTab() {
  const currentMember = useAppStore((s) => s.currentMember);
  const activities = useAppStore((s) => s.activities);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const favoriteActivities = useMemo(() => {
    if (!currentMember) return [];
    return activities.filter((a) =>
      currentMember.favoriteActivities.includes(a.id)
    );
  }, [currentMember, activities]);

  if (!currentMember) return null;

  return (
    <div className="space-y-4">
      <h2 className="font-serif text-xl font-semibold text-warm-brown-800">
        我的收藏
        <span className="ml-2 text-sm font-normal text-warm-brown-500">
          共 {favoriteActivities.length} 个活动
        </span>
      </h2>

      {favoriteActivities.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Heart className="w-16 h-16 mx-auto text-warm-brown-300 mb-4" />
            <p className="text-warm-brown-600 font-medium">暂无收藏活动</p>
            <p className="text-sm text-warm-brown-400 mt-1">收藏你感兴趣的活动，随时查看</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteActivities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              showFavoriteButton={true}
              isFavorited={true}
              onToggleFavorite={() => toggleFavorite(activity.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ReminderActivityItem({
  activity,
  onCancel,
}: {
  activity: Activity;
  onCancel: () => void;
}) {
  const navigate = useNavigate();

  const handleDetail = () => {
    navigate(`/activity/${activity.id}`);
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <div className="sm:w-40 flex-shrink-0">
          <img
            src={activity.posterUrl}
            alt={activity.title}
            className="w-full h-32 sm:h-full object-cover"
          />
        </div>
        <div className="flex-1 p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="font-serif text-lg font-semibold text-warm-brown-800 leading-snug mb-2 truncate">
              {activity.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Tag>{activity.theme}</Tag>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-warm-brown-600">
              <Calendar className="w-3.5 h-3.5 text-warm-brown-500 flex-shrink-0" />
              <span>{activity.date} {activity.time}</span>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-2 sm:pl-4 sm:border-l sm:border-warm-brown-100">
            <Badge variant={activity.status}>
              {statusText[activity.status]}
            </Badge>
            <div className="flex gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={onCancel}
              >
                取消提醒
              </Button>
              <Button variant="secondary" size="sm" onClick={handleDetail}>
                详情
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function ReminderGroup({
  title,
  subtitle,
  icon,
  activities,
  emptyText,
  onCancelReminder,
}: {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  activities: Activity[];
  emptyText: string;
  onCancelReminder: (activityId: string) => void;
}) {
  const Icon = icon;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-warm-brown-100 flex items-center justify-center">
          <Icon className="w-4 h-4 text-warm-brown-600" />
        </div>
        <div>
          <h3 className="font-serif text-lg font-semibold text-warm-brown-800">{title}</h3>
          <p className="text-xs text-warm-brown-500">{subtitle}</p>
        </div>
        <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-cream-100 text-warm-brown-600">
          {activities.length} 个
        </span>
      </div>

      {activities.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-warm-brown-500 text-sm">{emptyText}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {activities.map((activity) => (
            <ReminderActivityItem
              key={activity.id}
              activity={activity}
              onCancel={() => onCancelReminder(activity.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function RemindersTab() {
  const navigate = useNavigate();
  const activities = useAppStore((s) => s.activities);
  const activityReminderSettings = useAppStore((s) => s.activityReminderSettings);
  const setReminder = useAppStore((s) => s.setReminder);
  const currentMember = useAppStore((s) => s.currentMember);
  const registrations = useAppStore((s) => s.registrations);

  const { dayReminders, hourReminders } = useMemo(() => {
    const dayList: Activity[] = [];
    const hourList: Activity[] = [];

    if (!currentMember) {
      return { dayReminders: dayList, hourReminders: hourList };
    }

    const registeredActivityIds = new Set(
      registrations
        .filter((r) => r.memberId === currentMember.id)
        .map((r) => r.activityId)
    );

    activities.forEach((activity) => {
      if (!registeredActivityIds.has(activity.id)) return;
      const reminderType = activityReminderSettings[activity.id];
      if (reminderType === "1day") {
        dayList.push(activity);
      } else if (reminderType === "1hour") {
        hourList.push(activity);
      }
    });

    return { dayReminders: dayList, hourReminders: hourList };
  }, [activities, activityReminderSettings, currentMember, registrations]);

  const handleCancelReminder = (activityId: string) => {
    setReminder(activityId, "none");
    showToast({
      message: "已取消提醒",
      type: "info",
    });
  };

  const totalReminders = dayReminders.length + hourReminders.length;

  if (totalReminders === 0) {
    return (
      <div className="space-y-4">
        <h2 className="font-serif text-xl font-semibold text-warm-brown-800">
          我的提醒
          <span className="ml-2 text-sm font-normal text-warm-brown-500">
            共 0 个活动
          </span>
        </h2>
        <Card>
          <CardContent className="py-16 text-center">
            <Bell className="w-16 h-16 mx-auto text-warm-brown-300 mb-4" />
            <p className="text-warm-brown-600 font-medium">暂无提醒活动</p>
            <p className="text-sm text-warm-brown-400 mt-1">开启活动提醒，不错过精彩活动</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="font-serif text-xl font-semibold text-warm-brown-800">
        我的提醒
        <span className="ml-2 text-sm font-normal text-warm-brown-500">
          共 {totalReminders} 个活动
        </span>
      </h2>

      <div className="space-y-6">
        <ReminderGroup
          title="提前1天提醒"
          subtitle="活动开始前24小时提醒"
          icon={CalendarDays}
          activities={dayReminders}
          emptyText="暂无提前1天提醒"
          onCancelReminder={handleCancelReminder}
        />

        <ReminderGroup
          title="提前1小时提醒"
          subtitle="活动开始前60分钟提醒"
          icon={Clock}
          activities={hourReminders}
          emptyText="暂无提前1小时提醒"
          onCancelReminder={handleCancelReminder}
        />
      </div>
    </div>
  );
}

const typeFilterMap: Record<string, PointTransactionType[]> = {
  all: [],
  register: ['register'],
  checkin: ['checkin'],
  cancel: ['cancel'],
  waitlist: ['waitlist_convert'],
};

const typeConfig: Record<PointTransactionType, { icon: typeof Ticket; label: string; filterKey: string }> = {
  register: { icon: Ticket, label: '报名成功', filterKey: 'register' },
  checkin: { icon: CheckCircle, label: '签到成功', filterKey: 'checkin' },
  cancel: { icon: XCircle, label: '取消报名', filterKey: 'cancel' },
  waitlist_convert: { icon: ArrowRightCircle, label: '候补转正', filterKey: 'waitlist' },
  manual_add: { icon: Coins, label: '系统赠送', filterKey: 'other' },
  manual_deduct: { icon: Coins, label: '系统扣除', filterKey: 'other' },
  other: { icon: Coins, label: '其他', filterKey: 'other' },
};

function PointsTab() {
  const currentMember = useAppStore((s) => s.currentMember);
  const getMemberPointTransactions = useAppStore((s) => s.getMemberPointTransactions);
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const transactions = useMemo(() => {
    if (!currentMember) return [];
    return getMemberPointTransactions(currentMember.id);
  }, [currentMember, getMemberPointTransactions]);

  const filteredTransactions = useMemo(() => {
    const filterTypes = typeFilterMap[typeFilter];
    if (filterTypes.length === 0) return transactions;
    return transactions.filter((t) => filterTypes.includes(t.type));
  }, [transactions, typeFilter]);

  const { currentPoints, todayPoints, totalPoints } = useMemo(() => {
    if (!currentMember) return { currentPoints: 0, todayPoints: 0, totalPoints: 0 };
    
    const today = new Date().toISOString().slice(0, 10);
    const todayTxns = transactions.filter((t) => t.createdAt.slice(0, 10) === today);
    const todayPoints = todayTxns.reduce((sum, t) => sum + t.points, 0);
    const totalPoints = transactions.filter((t) => t.points > 0).reduce((sum, t) => sum + t.points, 0);
    
    return {
      currentPoints: currentMember.points,
      todayPoints,
      totalPoints,
    };
  }, [currentMember, transactions]);

  if (!currentMember) return null;

  const filterButtons = [
    { key: 'all', label: '全部' },
    { key: 'register', label: '报名(+10)' },
    { key: 'checkin', label: '签到(+50)' },
    { key: 'cancel', label: '取消报名(-10)' },
    { key: 'waitlist', label: '候补转正(+10)' },
  ];

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
                <Coins className="w-5 h-5 text-amber-500" />
                <span className="text-sm text-warm-brown-600">当前积分</span>
              </div>
              <p className="font-serif text-4xl font-bold text-amber-600">
                {currentPoints.toLocaleString()}
              </p>
              <p className="text-xs text-warm-brown-500 mt-1">可用积分</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <TrendingUp className={`w-5 h-5 ${todayPoints >= 0 ? 'text-green-500' : 'text-red-500'}`} />
                <span className="text-sm text-warm-brown-600">今日获得</span>
              </div>
              <p className={`font-serif text-3xl font-bold ${todayPoints >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {todayPoints >= 0 ? '+' : ''}{todayPoints}
              </p>
              <p className="text-xs text-warm-brown-500 mt-1">今日积分变化</p>
            </div>
            <div className="text-center sm:text-right">
              <div className="flex items-center justify-center sm:justify-end gap-2 mb-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span className="text-sm text-warm-brown-600">累计获得</span>
              </div>
              <p className="font-serif text-3xl font-bold text-warm-brown-800">
                {totalPoints.toLocaleString()}
              </p>
              <p className="text-xs text-warm-brown-500 mt-1">历史总积分</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold text-warm-brown-800">
            积分流水
            <span className="ml-2 text-sm font-normal text-warm-brown-500">
              共 {filteredTransactions.length} 条记录
            </span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {filterButtons.map((btn) => (
              <button
                key={btn.key}
                onClick={() => setTypeFilter(btn.key)}
                className={cn(
                  'px-3 py-1.5 text-sm rounded-full transition-all duration-200',
                  typeFilter === btn.key
                    ? 'bg-warm-brown text-white shadow-warm-sm'
                    : 'bg-cream-100 text-warm-brown-600 hover:bg-cream-200'
                )}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Coins className="w-16 h-16 mx-auto text-warm-brown-300 mb-4" />
              <p className="text-warm-brown-600 font-medium">暂无积分流水</p>
              <p className="text-sm text-warm-brown-400 mt-1">报名参与活动即可获得积分奖励</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredTransactions.map((txn) => {
              const config = typeConfig[txn.type] || typeConfig.other;
              const Icon = config.icon;
              const isPositive = txn.points > 0;

              return (
                <Card
                  key={txn.id}
                  className="overflow-hidden hover:shadow-warm-md transition-all duration-200 cursor-pointer group"
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0',
                        isPositive ? 'bg-green-50' : 'bg-red-50'
                      )}>
                        <Icon className={cn(
                          'w-6 h-6',
                          isPositive ? 'text-green-500' : 'text-red-500'
                        )} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-warm-brown-600">
                            {config.label}
                          </span>
                        </div>
                        <h3 className="font-serif text-lg font-semibold text-warm-brown-800 truncate mb-1">
                          {txn.activityTitle}
                        </h3>
                        <p className="text-xs text-warm-brown-500">
                          {txn.createdAt.replace('T', ' ').slice(0, 16)}
                        </p>
                        {txn.description && (
                          <p className="text-xs text-warm-brown-400 mt-1">
                            {txn.description}
                          </p>
                        )}
                      </div>

                      <div className="text-right flex-shrink-0">
                        <p className={cn(
                          'font-serif text-2xl font-bold',
                          isPositive ? 'text-green-600' : 'text-red-600'
                        )}>
                          {isPositive ? '+' : ''}{txn.points}
                        </p>
                        <p className="text-xs text-warm-brown-500 mt-1">
                          余额 {txn.balance}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MemberCenter() {
  const [activeTab, setActiveTab] = useState<TabType>("registrations");

  const tabs: { key: TabType; label: string; icon: typeof Ticket }[] = [
    { key: "registrations", label: "我的报名", icon: Ticket },
    { key: "favorites", label: "我的收藏", icon: Heart },
    { key: "reminders", label: "我的提醒", icon: Bell },
    { key: "points", label: "积分流水", icon: Wallet },
  ];

  return (
    <div className="page-enter">
      <MemberProfileCard />

      <div className="mb-6 border-b border-warm-brown-100">
        <div className="flex gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "relative px-5 py-3 text-sm font-medium flex items-center gap-2 transition-colors duration-200",
                  isActive
                    ? "text-warm-brown-800"
                    : "text-warm-brown-500 hover:text-warm-brown-700"
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-warm-brown rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === "registrations" && <RegistrationsTab />}
      {activeTab === "favorites" && <FavoritesTab />}
      {activeTab === "reminders" && <RemindersTab />}
      {activeTab === "points" && <PointsTab />}
    </div>
  );
}
