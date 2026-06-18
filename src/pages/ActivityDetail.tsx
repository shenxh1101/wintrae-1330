import { useParams, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Bell,
  BookOpen,
  User,
  Heart,
  ArrowLeft,
  Check,
  ChevronDown,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { Card, CardContent } from '@/components/ui/Card';
import { Tag } from '@/components/ui/Tag';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { showToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';
import type { ReminderType } from '@/types';

function ReminderSelect({
  value,
  onChange,
  disabled,
}: {
  value: ReminderType;
  onChange: (value: ReminderType) => void;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const options: { value: ReminderType; label: string }[] = [
    { value: 'none', label: '不提醒' },
    { value: '1day', label: '提前1天' },
    { value: '1hour', label: '提前1小时' },
  ];

  const currentLabel = options.find((o) => o.value === value)?.label || '不提醒';

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors duration-200',
          disabled
            ? 'bg-cream-100 border-warm-brown-200 text-warm-brown-400 cursor-not-allowed'
            : 'bg-white border-warm-brown-300 text-warm-brown-700 hover:border-warm-brown-400 hover:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:ring-offset-2'
        )}
      >
        {currentLabel}
        <ChevronDown className={cn('w-4 h-4 transition-transform duration-200', isOpen && 'rotate-180')} />
      </button>
      {isOpen && !disabled && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full mt-1.5 z-20 w-32 bg-white rounded-lg border border-warm-brown-200 shadow-warm-md overflow-hidden">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={cn(
                  'w-full px-3 py-2 text-left text-sm transition-colors duration-150',
                  value === option.value
                    ? 'bg-warm-brown-50 text-warm-brown-700 font-medium'
                    : 'text-warm-brown-600 hover:bg-cream-50'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function ActivityDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const activity = useAppStore((state) =>
    state.activities.find((a) => a.id === id)
  );
  const currentMember = useAppStore((state) => state.currentMember);
  const registrations = useAppStore((state) => state.registrations);
  const activityReminderSettings = useAppStore((state) => state.activityReminderSettings);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const registerActivity = useAppStore((state) => state.registerActivity);
  const cancelRegistration = useAppStore((state) => state.cancelRegistration);
  const setReminder = useAppStore((state) => state.setReminder);
  const joinWaitlist = useAppStore((state) => state.joinWaitlist);
  const leaveWaitlist = useAppStore((state) => state.leaveWaitlist);
  const isOnWaitlist = useAppStore((state) => state.isOnWaitlist);
  const getWaitlistPosition = useAppStore((state) => state.getWaitlistPosition);

  if (!activity) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="text-8xl font-serif text-warm-brown-300 mb-4">404</div>
        <h1 className="text-2xl font-serif text-warm-brown-700 mb-2">活动不存在</h1>
        <p className="text-warm-brown-500 mb-6">您访问的活动可能已被删除或不存在</p>
        <Button onClick={() => navigate('/')} variant="secondary">
          <ArrowLeft className="w-4 h-4" />
          返回活动列表
        </Button>
      </div>
    );
  }

  const isFavorited = currentMember?.favoriteActivities.includes(activity.id) || false;
  const isRegistered = currentMember
    ? registrations.some(
        (r) => r.activityId === activity.id && r.memberId === currentMember.id
      )
    : false;
  const onWaitlist = currentMember ? isOnWaitlist(currentMember.id, activity.id) : false;
  const waitlistPosition = currentMember ? getWaitlistPosition(activity.id, currentMember.id) : -1;
  const reminderType: ReminderType = activityReminderSettings[activity.id] || 'none';
  const isFull = activity.registeredCount >= activity.capacity;
  const isEnded = activity.status === 'ended';
  const remaining = activity.capacity - activity.registeredCount;
  const canSetReminder = isRegistered || onWaitlist;

  const handleToggleFavorite = () => {
    toggleFavorite(activity.id);
    showToast({
      message: isFavorited ? '已取消收藏' : '收藏成功',
      type: 'success',
    });
  };

  const handleRegister = () => {
    if (!currentMember) return;
    if (isEnded) {
      showToast({ message: '活动已结束，无法报名', type: 'error' });
      return;
    }
    if (isRegistered) {
      showToast({ message: '您已报名该活动', type: 'error' });
      return;
    }
    if (isFull) {
      showToast({ message: '名额已满，无法报名', type: 'error' });
      return;
    }
    registerActivity(activity.id);
    showToast({ message: '报名成功！期待您的参与', type: 'success' });
  };

  const handleCancel = () => {
    if (!currentMember) return;
    if (!isRegistered) {
      showToast({ message: '您尚未报名该活动', type: 'error' });
      return;
    }
    if (isEnded) {
      showToast({ message: '活动已结束，无法取消报名', type: 'error' });
      return;
    }
    cancelRegistration(activity.id);
    showToast({ message: '已取消报名', type: 'info' });
  };

  const handleJoinWaitlist = () => {
    if (!currentMember) return;
    if (isEnded) {
      showToast({ message: '活动已结束，无法加入候补', type: 'error' });
      return;
    }
    if (!isFull) {
      showToast({ message: '活动尚未满员，可直接报名', type: 'error' });
      return;
    }
    if (isRegistered) {
      showToast({ message: '您已报名该活动', type: 'error' });
      return;
    }
    if (onWaitlist) {
      showToast({ message: '您已在候补队列中', type: 'error' });
      return;
    }
    joinWaitlist(activity.id);
    showToast({ message: '已加入候补队列', type: 'success' });
  };

  const handleLeaveWaitlist = () => {
    if (!currentMember) return;
    if (!onWaitlist) {
      showToast({ message: '您不在候补队列中', type: 'error' });
      return;
    }
    leaveWaitlist(activity.id);
    showToast({ message: '已退出候补', type: 'info' });
  };

  const handleSetReminder = (type: ReminderType) => {
    if (!canSetReminder) {
      showToast({ message: '报名后可设置提醒', type: 'error' });
      return;
    }
    setReminder(activity.id, type);
    const messages: Record<ReminderType, string> = {
      none: '已关闭开场提醒',
      '1day': '已设置提前1天提醒',
      '1hour': '已设置提前1小时提醒',
    };
    showToast({ message: messages[type], type: 'info' });
  };

  const progressPercent = Math.round((activity.registeredCount / activity.capacity) * 100);

  return (
    <div className="page-enter -mx-6 -mt-6">
      <div
        className="relative w-full h-[320px] bg-cover bg-center overflow-hidden"
        style={{ backgroundImage: `url(${activity.posterUrl})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-warm-brown-900/80 via-warm-brown-900/30 to-transparent" />

        <button
          onClick={() => navigate('/')}
          className="absolute top-6 right-6 p-2.5 rounded-full bg-white/20 backdrop-blur-sm text-white hover:bg-white/30 transition-colors duration-200"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <button
          onClick={handleToggleFavorite}
          className={cn(
            'absolute top-6 right-16 p-2.5 rounded-full backdrop-blur-sm transition-all duration-200',
            isFavorited
              ? 'bg-burnt-sienna text-white hover:bg-burnt-sienna-600'
              : 'bg-white/20 text-white hover:bg-white/30'
          )}
        >
          <Heart className={cn('w-5 h-5', isFavorited && 'fill-current')} />
        </button>

        <div className="absolute bottom-0 left-0 right-0 p-8">
          <div className="max-w-7xl mx-auto">
            <Tag className="mb-3 bg-white/20 text-white border-white/30 backdrop-blur-sm">
              {activity.theme}
            </Tag>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
              {activity.title}
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-8">
            <section>
              <h2 className="font-serif text-xl font-semibold text-warm-brown-800 mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-warm-brown rounded-full" />
                活动介绍
              </h2>
              <div className="bg-white rounded-xl border border-warm-brown-100 p-6 shadow-warm-sm">
                <p className="text-warm-brown-700 leading-relaxed text-[15px] whitespace-pre-line">
                  {activity.description}
                </p>
              </div>
            </section>

            <section>
              <h2 className="font-serif text-xl font-semibold text-warm-brown-800 mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-warm-brown rounded-full" />
                <BookOpen className="w-5 h-5" />
                推荐书目
              </h2>
              <div className="bg-white rounded-xl border border-warm-brown-100 p-6 shadow-warm-sm">
                <ul className="space-y-3">
                  {activity.books.map((book, index) => (
                    <li
                      key={index}
                      className="flex items-center gap-3 p-3 rounded-lg bg-cream-50 hover:bg-cream-100 transition-colors duration-200"
                    >
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-warm-brown-100 text-warm-brown-600 font-serif text-sm font-medium">
                        {index + 1}
                      </span>
                      <span className="text-warm-brown-800 font-medium">{book}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section>
              <h2 className="font-serif text-xl font-semibold text-warm-brown-800 mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-warm-brown rounded-full" />
                <User className="w-5 h-5" />
                活动主持人
              </h2>
              <div className="bg-white rounded-xl border border-warm-brown-100 p-6 shadow-warm-sm">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-warm-brown-100 flex items-center justify-center">
                    <User className="w-7 h-7 text-warm-brown-500" />
                  </div>
                  <div>
                    <p className="text-warm-brown-800 font-medium text-lg">{activity.host}</p>
                    <p className="text-warm-brown-500 text-sm">本次活动主讲人</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="w-full lg:w-80 lg:sticky lg:top-24 lg:self-start">
            <Card>
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center gap-3 text-warm-brown-700">
                  <CalendarDays className="w-5 h-5 text-warm-brown-500 shrink-0" />
                  <span>{activity.date}</span>
                </div>

                <div className="flex items-center gap-3 text-warm-brown-700">
                  <Clock className="w-5 h-5 text-warm-brown-500 shrink-0" />
                  <span>{activity.time}</span>
                </div>

                <div className="flex items-center gap-3 text-warm-brown-700">
                  <MapPin className="w-5 h-5 text-warm-brown-500 shrink-0" />
                  <span>{activity.location}</span>
                </div>

                <div className="pt-2 border-t border-warm-brown-100">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3 text-warm-brown-700">
                      <Users className="w-5 h-5 text-warm-brown-500 shrink-0" />
                      <span className="text-sm">
                        {activity.registeredCount}/{activity.capacity} 已报名
                      </span>
                    </div>
                    <span
                      className={cn(
                        'text-sm font-medium',
                        remaining <= 3 && !isEnded && !isFull
                          ? 'text-burnt-sienna'
                          : 'text-warm-brown-500'
                      )}
                    >
                      {isFull ? '名额已满' : isEnded ? '已结束' : `剩 ${remaining} 名`}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-cream-200 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        isFull ? 'bg-burnt-sienna' : 'bg-warm-brown'
                      )}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-warm-brown-600">费用</span>
                  {activity.isFree ? (
                    <Badge variant="free">免费</Badge>
                  ) : (
                    <Badge variant="paid">¥{activity.price}</Badge>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-warm-brown-100">
                  <div className="flex items-center gap-3 text-warm-brown-700">
                    <Bell className="w-5 h-5 text-warm-brown-500 shrink-0" />
                    <span className="text-sm">开场提醒</span>
                  </div>
                  {canSetReminder ? (
                    <ReminderSelect
                      value={reminderType}
                      onChange={handleSetReminder}
                      disabled={isEnded}
                    />
                  ) : (
                    <span className="text-xs text-warm-brown-400">报名后可设置提醒</span>
                  )}
                </div>

                <div className="pt-2 space-y-3 border-t border-warm-brown-100">
                  {isRegistered ? (
                    <>
                      <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-forest-green-50 border border-forest-green-200 text-forest-green-700 text-sm">
                        <Check className="w-4 h-4" />
                        <span>已成功报名</span>
                      </div>
                      <Button
                        variant="danger"
                        size="lg"
                        className="w-full"
                        onClick={handleCancel}
                        disabled={isEnded}
                      >
                        取消报名
                      </Button>
                    </>
                  ) : isEnded ? (
                    <Button
                      size="lg"
                      className="w-full"
                      disabled
                    >
                      活动已结束
                    </Button>
                  ) : isFull ? (
                    onWaitlist ? (
                      <>
                        <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-forest-green-50 border border-forest-green-200 text-forest-green-700 text-sm">
                          <Check className="w-4 h-4" />
                          <span>已加入候补，排名第{waitlistPosition}位</span>
                        </div>
                        <Button
                          variant="secondary"
                          size="lg"
                          className="w-full"
                          onClick={handleLeaveWaitlist}
                        >
                          退出候补
                        </Button>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-burnt-sienna-50 border border-burnt-sienna-200 text-burnt-sienna-700 text-sm">
                          <span>活动已满员</span>
                        </div>
                        <Button
                          size="lg"
                          className="w-full bg-warm-brown text-white hover:bg-warm-brown-600"
                          onClick={handleJoinWaitlist}
                        >
                          加入候补
                        </Button>
                        <p className="text-center text-xs text-warm-brown-500">
                          有人取消报名时，将按候补顺序自动转正
                        </p>
                      </>
                    )
                  ) : (
                    <Button
                      size="lg"
                      className="w-full"
                      onClick={handleRegister}
                    >
                      立即报名
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
