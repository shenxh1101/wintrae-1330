import { useParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Bell,
  BookOpen,
  User,
  Heart,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { Card, CardContent } from '@/components/ui/Card';
import { Tag } from '@/components/ui/Tag';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';

function Toggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:ring-offset-2',
        checked ? 'bg-warm-brown' : 'bg-warm-brown-200',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  );
}

export default function ActivityDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const activity = useAppStore((state) =>
    state.activities.find((a) => a.id === id)
  );
  const currentMember = useAppStore((state) => state.currentMember);
  const activityReminders = useAppStore((state) => state.activityReminders);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const registerActivity = useAppStore((state) => state.registerActivity);
  const cancelRegistration = useAppStore((state) => state.cancelRegistration);
  const toggleReminder = useAppStore((state) => state.toggleReminder);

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
  const isRegistered = currentMember?.registeredActivities.includes(activity.id) || false;
  const reminderEnabled = activityReminders[activity.id] || false;
  const isFull = activity.registeredCount >= activity.capacity;
  const isEnded = activity.status === 'ended';
  const remaining = activity.capacity - activity.registeredCount;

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
                  <Calendar className="w-5 h-5 text-warm-brown-500 shrink-0" />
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
                    <span className="badge-free">免费</span>
                  ) : (
                    <span className="badge-paid">¥{activity.price}</span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-warm-brown-100">
                  <div className="flex items-center gap-3 text-warm-brown-700">
                    <Bell className="w-5 h-5 text-warm-brown-500 shrink-0" />
                    <span className="text-sm">开场提醒</span>
                  </div>
                  <Toggle
                    checked={reminderEnabled}
                    onChange={() => {
                      toggleReminder(activity.id);
                      showToast({
                        message: reminderEnabled ? '已关闭开场提醒' : '已开启开场提醒',
                        type: 'info',
                      });
                    }}
                    disabled={isEnded}
                  />
                </div>

                <div className="pt-2 space-y-3">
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
                  ) : (
                    <Button
                      size="lg"
                      className="w-full"
                      onClick={handleRegister}
                      disabled={isFull || isEnded}
                    >
                      {isEnded ? '活动已结束' : isFull ? '名额已满' : '立即报名'}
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
