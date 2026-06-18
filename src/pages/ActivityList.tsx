import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, RefreshCw } from 'lucide-react';
import type { ActivityTheme } from '@/types';
import { ActivityCard } from '@/components/ActivityCard';
import { Card, CardContent } from '@/components/ui/Card';
import { Tag } from '@/components/ui/Tag';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';

const ALL_THEMES: ActivityTheme[] = [
  '文学阅读',
  '人文历史',
  '艺术美学',
  '生活方式',
  '亲子共读',
  '商业思维',
];

export default function ActivityList() {
  const navigate = useNavigate();
  const { activities, currentRole } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedThemes, setSelectedThemes] = useState<ActivityTheme[]>([]);

  const filteredActivities = useMemo(() => {
    return activities.filter((activity) => {
      if (searchQuery && !activity.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }

      if (startDate && activity.date < startDate) {
        return false;
      }
      if (endDate && activity.date > endDate) {
        return false;
      }

      if (selectedThemes.length > 0 && !selectedThemes.includes(activity.theme)) {
        return false;
      }

      return true;
    });
  }, [activities, searchQuery, startDate, endDate, selectedThemes]);

  const handleThemeToggle = (theme: ActivityTheme) => {
    setSelectedThemes((prev) =>
      prev.includes(theme) ? prev.filter((t) => t !== theme) : [...prev, theme]
    );
  };

  const handleReset = () => {
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setSelectedThemes([]);
  };

  const isStaff = currentRole === 'staff';

  return (
    <div className="min-h-screen bg-cream">
      <div className="max-w-7xl mx-auto px-4 py-8 page-enter">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-warm-brown-800 mb-2">活动列表</h1>
          <p className="text-warm-brown-600">发现精彩活动，开启文艺之旅</p>
        </div>

        <Card className="mb-8 animate-fade-in-down">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-brown-400" />
                <input
                  type="text"
                  placeholder="搜索活动标题..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={cn(
                    'w-full pl-10 pr-4 py-2.5 rounded-lg border border-warm-brown-200',
                    'bg-white text-warm-brown-800 placeholder-warm-brown-400',
                    'focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400',
                    'transition-all duration-200'
                  )}
                />
              </div>

              <div className="flex gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  placeholder="开始日期"
                  className={cn(
                    'flex-1 px-3 py-2.5 rounded-lg border border-warm-brown-200',
                    'bg-white text-warm-brown-800',
                    'focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400',
                    'transition-all duration-200 text-sm'
                  )}
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  placeholder="结束日期"
                  className={cn(
                    'flex-1 px-3 py-2.5 rounded-lg border border-warm-brown-200',
                    'bg-white text-warm-brown-800',
                    'focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400',
                    'transition-all duration-200 text-sm'
                  )}
                />
              </div>

              <div className="flex items-center gap-2 lg:col-span-1">
                <Button variant="secondary" onClick={handleReset} size="sm" className="h-[42px]">
                  <RefreshCw className="w-4 h-4" />
                  重置
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-warm-brown-600 self-center mr-1">主题筛选：</span>
              {ALL_THEMES.map((theme) => (
                <Tag
                  key={theme}
                  active={selectedThemes.includes(theme)}
                  onClick={() => handleThemeToggle(theme)}
                >
                  {theme}
                </Tag>
              ))}
            </div>
          </CardContent>
        </Card>

        {filteredActivities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredActivities.map((activity, index) => (
              <ActivityCard key={activity.id} activity={activity} delay={index * 80} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
            <div className="w-24 h-24 rounded-full bg-cream-200 flex items-center justify-center mb-4">
              <Search className="w-10 h-10 text-warm-brown-400" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-warm-brown-700 mb-2">
              没有找到匹配的活动
            </h3>
            <p className="text-warm-brown-500 text-sm mb-4">试试调整筛选条件</p>
            <Button variant="secondary" size="sm" onClick={handleReset}>
              <RefreshCw className="w-4 h-4" />
              清除筛选
            </Button>
          </div>
        )}
      </div>

      {isStaff && (
        <button
          onClick={() => navigate('/management')}
          className={cn(
            'fixed bottom-8 right-8 w-14 h-14 rounded-full',
            'bg-warm-brown text-white shadow-warm-xl',
            'flex items-center justify-center',
            'transition-all duration-300 ease-out',
            'hover:bg-warm-brown-600 hover:scale-110 hover:shadow-warm-2xl',
            'active:scale-95',
            'animate-fade-in-up'
          )}
        >
          <Plus className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}
