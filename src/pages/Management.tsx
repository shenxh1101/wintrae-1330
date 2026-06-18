import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Edit,
  Users,
  Download,
  Check,
  X,
  Calendar,
  MapPin,
  Upload,
  Trash2,
  Shield,
  QrCode,
  UserCheck,
  UserPlus,
  Pencil,
  Copy,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { showToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';
import type { ActivityTheme, Activity } from '@/types';

const THEMES: ActivityTheme[] = ['文学阅读', '人文历史', '艺术美学', '生活方式', '亲子共读', '商业思维'];

const DEFAULT_POSTER =
  'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E4%B9%A6%E5%BA%97%E6%96%87%E8%89%BA%E6%B4%BB%E5%8A%A8%E6%B5%B7%E6%8A%A5%20%E6%9A%96%E9%BB%84%E8%89%B2%E8%B0%83%20%E9%9B%86%E4%BC%9A%E9%98%85%E8%AF%BB&image_size=landscape_4_3';

type TabKey = 'activities' | 'registrations' | 'create';

interface ActivityFormData {
  title: string;
  theme: ActivityTheme;
  date: string;
  time: string;
  location: string;
  capacity: number;
  isFree: boolean;
  price: number;
  host: string;
  books: string[];
  posterUrl: string;
  description: string;
}

const initialFormData: ActivityFormData = {
  title: '',
  theme: '文学阅读',
  date: '',
  time: '',
  location: '',
  capacity: 20,
  isFree: true,
  price: 0,
  host: '',
  books: [],
  posterUrl: '',
  description: '',
};

export default function Management() {
  const navigate = useNavigate();
  const {
    currentRole,
    activities,
    registrations,
    toggleCheckIn,
    createActivity,
    searchRegistrations,
    checkInByPhone,
    getActivityWaitlist,
    promoteWaitlistToRegistration,
    updateRegistration,
    duplicateActivity,
    getActivityById,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<TabKey>('activities');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActivityId, setSelectedActivityId] = useState<string>(activities[0]?.id || '');
  const [selectedRegistrations, setSelectedRegistrations] = useState<Set<string>>(new Set());
  const [showSuccess, setShowSuccess] = useState(false);
  const [formData, setFormData] = useState<ActivityFormData>(initialFormData);
  const [newBook, setNewBook] = useState('');

  const [registrationSearchQuery, setRegistrationSearchQuery] = useState('');
  const [showScanModal, setShowScanModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualPhone, setManualPhone] = useState('');

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRegistration, setEditingRegistration] = useState<{
    id: string;
    memberName: string;
    memberPhone: string;
    notes: string;
  } | null>(null);

  const [duplicatedActivityId, setDuplicatedActivityId] = useState<string | null>(null);

  const isStaff = currentRole === 'staff';

  const filteredActivities = useMemo(() => {
    if (!searchQuery.trim()) return activities;
    const q = searchQuery.toLowerCase();
    return activities.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.theme.toLowerCase().includes(q)
    );
  }, [activities, searchQuery]);

  const currentActivity = useMemo(
    () => activities.find((a) => a.id === selectedActivityId),
    [activities, selectedActivityId]
  );

  const activityRegistrations = useMemo(
    () =>
      registrationSearchQuery.trim()
        ? searchRegistrations(selectedActivityId, registrationSearchQuery)
        : registrations.filter((r) => r.activityId === selectedActivityId),
    [registrations, selectedActivityId, registrationSearchQuery, searchRegistrations]
  );

  const activityWaitlist = useMemo(() => {
    return getActivityWaitlist(selectedActivityId).sort(
      (a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()
    );
  }, [selectedActivityId, getActivityWaitlist]);

  const checkedInCount = activityRegistrations.filter((r) => r.isCheckedIn).length;
  const attendanceRate =
    activityRegistrations.length > 0
      ? Math.round((checkedInCount / activityRegistrations.length) * 100)
      : 0;

  const revenue = currentActivity
    ? currentActivity.isFree
      ? 0
      : checkedInCount * (currentActivity.price || 0)
    : 0;

  const allSelected =
    activityRegistrations.length > 0 &&
    activityRegistrations.every((r) => selectedRegistrations.has(r.id));

  const handleToggleAll = () => {
    if (allSelected) {
      setSelectedRegistrations(new Set());
    } else {
      setSelectedRegistrations(new Set(activityRegistrations.map((r) => r.id)));
    }
  };

  const handleToggleSelect = (regId: string) => {
    setSelectedRegistrations((prev) => {
      const next = new Set(prev);
      if (next.has(regId)) {
        next.delete(regId);
      } else {
        next.add(regId);
      }
      return next;
    });
  };

  const handleBatchCheckIn = () => {
    selectedRegistrations.forEach((id) => {
      const reg = registrations.find((r) => r.id === id);
      if (reg && !reg.isCheckedIn) {
        toggleCheckIn(id);
      }
    });
    setSelectedRegistrations(new Set());
    showToast({ message: '批量签到成功', type: 'success' });
  };

  const handleExportCSV = () => {
    const headers = ['会员姓名', '手机号', '报名时间', '签到状态'];
    const rows = activityRegistrations.map((r) => [
      r.memberName,
      r.memberPhone,
      r.registeredAt,
      r.isCheckedIn ? '已签到' : '未签到',
    ]);
    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currentActivity?.title || '报名名单'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddBook = () => {
    if (newBook.trim()) {
      setFormData((prev) => ({ ...prev, books: [...prev.books, newBook.trim()] }));
      setNewBook('');
    }
  };

  const handleRemoveBook = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      books: prev.books.filter((_, i) => i !== index),
    }));
  };

  const handlePosterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFormData((prev) => ({ ...prev, posterUrl: (ev.target?.result as string) || '' }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newActivity: Omit<Activity, 'id' | 'createdAt' | 'registeredCount' | 'status'> = {
      title: formData.title,
      theme: formData.theme,
      description: formData.description,
      date: formData.date,
      time: formData.time,
      location: formData.location,
      capacity: formData.capacity,
      isFree: formData.isFree,
      price: formData.isFree ? undefined : formData.price,
      posterUrl: formData.posterUrl || DEFAULT_POSTER,
      host: formData.host,
      books: formData.books,
    };
    createActivity(newActivity);
    setShowSuccess(true);
    setFormData(initialFormData);
    setTimeout(() => {
      setShowSuccess(false);
      setActiveTab('activities');
    }, 1500);
  };

  const handleSimulateScan = () => {
    const uncheckedRegs = registrations.filter(
      (r) => r.activityId === selectedActivityId && !r.isCheckedIn
    );
    if (uncheckedRegs.length === 0) {
      showToast({ message: '没有待签到的会员', type: 'info' });
      return;
    }
    const randomReg = uncheckedRegs[Math.floor(Math.random() * uncheckedRegs.length)];
    toggleCheckIn(randomReg.id);
    setShowScanModal(false);
    showToast({ message: `${randomReg.memberName} 签到成功`, type: 'success' });
  };

  const handleManualCheckIn = () => {
    if (!manualPhone.trim()) {
      showToast({ message: '请输入手机号', type: 'error' });
      return;
    }
    const result = checkInByPhone(selectedActivityId, manualPhone);
    if (!result) {
      showToast({ message: '未找到该手机号的报名记录', type: 'error' });
      return;
    }
    if (result.isCheckedIn && !registrations.find((r) => r.id === result.id)?.isCheckedIn) {
      showToast({ message: `${result.memberName} 签到成功`, type: 'success' });
    } else if (result.isCheckedIn) {
      showToast({ message: `${result.memberName} 已签到`, type: 'info' });
    } else {
      showToast({ message: `${result.memberName} 签到成功`, type: 'success' });
    }
    setManualPhone('');
    setShowManualModal(false);
  };

  const handlePromoteWaitlist = (waitlistId: string) => {
    const success = promoteWaitlistToRegistration(waitlistId);
    if (success) {
      showToast({ message: '已成功转成正式报名', type: 'success' });
    } else {
      showToast({ message: '转正式报名失败，请检查活动名额', type: 'error' });
    }
  };

  const handleEditRegistration = (reg: typeof registrations[0]) => {
    setEditingRegistration({
      id: reg.id,
      memberName: reg.memberName,
      memberPhone: reg.memberPhone,
      notes: reg.notes || '',
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = () => {
    if (!editingRegistration) return;

    const success = updateRegistration(editingRegistration.id, {
      memberName: editingRegistration.memberName,
      memberPhone: editingRegistration.memberPhone,
      notes: editingRegistration.notes,
    });

    if (success) {
      showToast({ message: '更新成功', type: 'success' });
      setShowEditModal(false);
      setEditingRegistration(null);
    } else {
      showToast({ message: '更新失败，请重试', type: 'error' });
    }
  };

  const handleDuplicateActivity = (activityId: string) => {
    if (!confirm('确定要复制该活动吗？')) return;

    const newActivityId = duplicateActivity(activityId);
    if (newActivityId) {
      showToast({ message: '活动复制成功，已跳转到创建页可微调', type: 'success' });
      setDuplicatedActivityId(newActivityId);
      setActiveTab('create');
    } else {
      showToast({ message: '复制失败，请重试', type: 'error' });
    }
  };

  useEffect(() => {
    if (duplicatedActivityId && activeTab === 'create') {
      const activity = getActivityById(duplicatedActivityId);
      if (activity) {
        setFormData({
          title: activity.title,
          theme: activity.theme,
          date: activity.date,
          time: activity.time,
          location: activity.location,
          capacity: activity.capacity,
          isFree: activity.isFree,
          price: activity.price || 0,
          host: activity.host,
          books: [...activity.books],
          posterUrl: activity.posterUrl,
          description: activity.description,
        });
      }
      setDuplicatedActivityId(null);
    }
  }, [duplicatedActivityId, activeTab, getActivityById]);

  if (!isStaff) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
        <div className="w-20 h-20 rounded-full bg-warm-brown-100 flex items-center justify-center mb-6">
          <Shield className="w-10 h-10 text-warm-brown-500" />
        </div>
        <h2 className="text-2xl font-serif font-semibold text-warm-brown-800 mb-3">无权限访问</h2>
        <p className="text-warm-brown-600 text-center max-w-md">
          该页面仅限店员角色访问。如需使用报名管理功能，请切换至店员角色。
        </p>
      </div>
    );
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'activities', label: '活动管理' },
    { key: 'registrations', label: '报名名单' },
    { key: 'create', label: '创建活动' },
  ];

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-serif font-bold text-warm-brown-800 mb-1">报名管理</h1>
        <p className="text-warm-brown-600 text-sm">管理书店活动、报名名单及创建新活动</p>
      </div>

      <div className="flex gap-1 mb-6 border-b border-warm-brown-200">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'px-5 py-3 text-sm font-medium transition-all duration-200 border-b-2 -mb-px',
              activeTab === tab.key
                ? 'text-warm-brown-800 border-warm-brown-500'
                : 'text-warm-brown-500 border-transparent hover:text-warm-brown-700 hover:border-warm-brown-300'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'activities' && (
        <div className="animate-fade-in">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-brown-400" />
              <input
                type="text"
                placeholder="搜索活动名称或主题..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
              />
            </div>
            <Button onClick={() => setActiveTab('create')}>
              <Plus className="w-4 h-4" />
              创建活动
            </Button>
          </div>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-warm-brown-500 text-white">
                    <th className="text-left font-medium text-sm px-4 py-3.5">海报</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">活动名称</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">主题</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">日期</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">报名数/容量</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">到场率</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">收入</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredActivities.map((activity, idx) => {
                    const regs = registrations.filter((r) => r.activityId === activity.id);
                    const checked = regs.filter((r) => r.isCheckedIn).length;
                    const rate = regs.length > 0 ? Math.round((checked / regs.length) * 100) : 0;
                    const rev = activity.isFree ? 0 : checked * (activity.price || 0);

                    return (
                      <tr
                        key={activity.id}
                        className={cn(
                          'border-b border-warm-brown-100 transition-colors duration-150 hover:bg-cream-50',
                          idx % 2 === 1 && 'bg-cream-50'
                        )}
                      >
                        <td className="px-4 py-3">
                          <img
                            src={activity.posterUrl}
                            alt={activity.title}
                            className="w-16 h-12 object-cover rounded-md border border-warm-brown-100"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-warm-brown-800">{activity.title}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-warm-brown-600 text-sm">{activity.theme}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-warm-brown-600 text-sm">{activity.date}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-warm-brown-700 text-sm">
                            {activity.registeredCount}
                            <span className="text-warm-brown-400">/{activity.capacity}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-warm-brown-700 text-sm">{rate}%</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-warm-brown-700 text-sm font-medium">
                            {activity.isFree ? '免费' : `¥${rev}`}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedActivityId(activity.id);
                                setActiveTab('registrations');
                              }}
                            >
                              <Users className="w-3.5 h-3.5" />
                              查看报名
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDuplicateActivity(activity.id)}
                            >
                              <Copy className="w-3.5 h-3.5" />
                              复制
                            </Button>
                            <Button size="sm" variant="ghost">
                              <Edit className="w-3.5 h-3.5" />
                              编辑
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredActivities.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-warm-brown-500">
                        暂无活动数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'registrations' && (
        <div className="space-y-5 animate-fade-in">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-warm-brown-700 whitespace-nowrap">
              选择活动：
            </label>
            <select
              value={selectedActivityId}
              onChange={(e) => {
                setSelectedActivityId(e.target.value);
                setSelectedRegistrations(new Set());
                setRegistrationSearchQuery('');
              }}
              className="flex-1 max-w-md px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
            >
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-brown-400" />
              <input
                type="text"
                placeholder="搜索姓名或手机号快速定位..."
                value={registrationSearchQuery}
                onChange={(e) => setRegistrationSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
              />
            </div>

            <div className="flex items-center gap-3">
              <Button variant="secondary" onClick={() => setShowScanModal(true)}>
                <QrCode className="w-4 h-4" />
                扫码核销
              </Button>
              <Button variant="primary" onClick={() => setShowManualModal(true)}>
                <UserCheck className="w-4 h-4" />
                手动核销
              </Button>
            </div>
          </div>

          {currentActivity && (
            <Card>
              <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-warm-brown-100 flex items-center justify-center mb-2">
                    <Users className="w-6 h-6 text-warm-brown-600" />
                  </div>
                  <div className="text-2xl font-serif font-bold text-warm-brown-800">
                    {activityRegistrations.length}
                  </div>
                  <div className="text-sm text-warm-brown-500">报名人数</div>
                </div>
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-forest-green-100 flex items-center justify-center mb-2">
                    <Check className="w-6 h-6 text-forest-green-600" />
                  </div>
                  <div className="text-2xl font-serif font-bold text-warm-brown-800">
                    {checkedInCount}
                  </div>
                  <div className="text-sm text-warm-brown-500">已签到</div>
                </div>
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-burnt-sienna-100 flex items-center justify-center mb-2">
                    <Calendar className="w-6 h-6 text-burnt-sienna-600" />
                  </div>
                  <div className="text-2xl font-serif font-bold text-warm-brown-800">
                    {attendanceRate}%
                  </div>
                  <div className="text-sm text-warm-brown-500">到场率</div>
                </div>
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-cream-200 flex items-center justify-center mb-2">
                    <span className="text-xl font-bold text-warm-brown-600">¥</span>
                  </div>
                  <div className="text-2xl font-serif font-bold text-warm-brown-800">
                    {currentActivity.isFree ? '免费' : revenue}
                  </div>
                  <div className="text-sm text-warm-brown-500">收入金额</div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={handleToggleAll}
                  className="w-4 h-4 rounded border-warm-brown-300 text-warm-brown-600 focus:ring-warm-brown-400"
                />
                <span className="text-sm text-warm-brown-700">全选</span>
              </label>
              <Button variant="secondary" size="sm" onClick={handleBatchCheckIn}>
                <Check className="w-3.5 h-3.5" />
                批量签到
              </Button>
            </div>
            <Button variant="secondary" size="sm" onClick={handleExportCSV}>
              <Download className="w-3.5 h-3.5" />
              导出CSV
            </Button>
          </div>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-warm-brown-500 text-white">
                    <th className="text-left font-medium text-sm px-4 py-3.5 w-12">
                      <span className="sr-only">选择</span>
                    </th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">会员姓名</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">手机号</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">报名时间</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">签到状态</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">备注</th>
                    <th className="text-left font-medium text-sm px-4 py-3.5">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {activityRegistrations.map((reg, idx) => (
                    <tr
                      key={reg.id}
                      className={cn(
                        'border-b border-warm-brown-100 transition-colors duration-150 hover:bg-cream-50',
                        idx % 2 === 1 && 'bg-cream-50'
                      )}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedRegistrations.has(reg.id)}
                          onChange={() => handleToggleSelect(reg.id)}
                          className="w-4 h-4 rounded border-warm-brown-300 text-warm-brown-600 focus:ring-warm-brown-400"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-warm-brown-800">{reg.memberName}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-warm-brown-600 text-sm">{reg.memberPhone}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-warm-brown-600 text-sm">{reg.registeredAt}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          className={cn(
                            reg.isCheckedIn
                              ? 'bg-forest-green-100 text-forest-green-700 border-forest-green-200'
                              : 'bg-gray-100 text-gray-600 border-gray-200'
                          )}
                        >
                          {reg.isCheckedIn ? '已签到' : '未签到'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-warm-brown-600 text-sm line-clamp-3">
                          {reg.notes || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {reg.isCheckedIn ? (
                            <Button size="sm" variant="ghost" onClick={() => toggleCheckIn(reg.id)}>
                              <X className="w-3.5 h-3.5" />
                              取消签到
                            </Button>
                          ) : (
                            <Button size="sm" variant="primary" onClick={() => toggleCheckIn(reg.id)}>
                              <Check className="w-3.5 h-3.5" />
                              签到
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditRegistration(reg)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            编辑
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {activityRegistrations.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-warm-brown-500">
                        暂无报名数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {activityWaitlist.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-warm-brown-600" />
                  候补名单（{activityWaitlist.filter((w) => !w.convertedToRegistration).length}人）
                </CardTitle>
                <CardDescription>
                  有人取消报名时，系统将按候补顺序自动转成正式报名
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-warm-brown-500 text-white">
                        <th className="text-left font-medium text-sm px-4 py-3.5 w-16">候补序号</th>
                        <th className="text-left font-medium text-sm px-4 py-3.5">会员姓名</th>
                        <th className="text-left font-medium text-sm px-4 py-3.5">手机号</th>
                        <th className="text-left font-medium text-sm px-4 py-3.5">候补时间</th>
                        <th className="text-left font-medium text-sm px-4 py-3.5">状态</th>
                        <th className="text-left font-medium text-sm px-4 py-3.5">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activityWaitlist.map((entry, idx) => (
                        <tr
                          key={entry.id}
                          className={cn(
                            'border-b border-warm-brown-100 transition-colors duration-150 hover:bg-cream-50',
                            idx % 2 === 1 && 'bg-cream-50',
                            entry.convertedToRegistration && 'opacity-50'
                          )}
                        >
                          <td className="px-4 py-3">
                            <span className="font-medium text-warm-brown-800">{idx + 1}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                'font-medium',
                                entry.convertedToRegistration ? 'text-warm-brown-500 line-through' : 'text-warm-brown-800'
                              )}
                            >
                              {entry.memberName}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-warm-brown-600 text-sm">{entry.memberPhone}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-warm-brown-600 text-sm">{entry.joinedAt}</span>
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              className={cn(
                                entry.convertedToRegistration
                                  ? 'bg-warm-brown-100 text-warm-brown-600 border-warm-brown-200'
                                  : 'bg-burnt-sienna-100 text-burnt-sienna-700 border-burnt-sienna-200'
                              )}
                            >
                              {entry.convertedToRegistration ? '已转正式' : '等待中'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            {!entry.convertedToRegistration ? (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => handlePromoteWaitlist(entry.id)}
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                转正式
                              </Button>
                            ) : (
                              <span className="text-warm-brown-400 text-sm">
                                {entry.convertedAt}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'create' && (
        <div className="animate-fade-in">
          {showSuccess && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-forest-green-500 text-white px-6 py-3 rounded-lg shadow-warm-lg flex items-center gap-2 animate-fade-in-down">
              <Check className="w-5 h-5" />
              <span>活动创建成功！</span>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>创建新活动</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                    活动标题
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="请输入活动标题"
                    className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                      活动主题
                    </label>
                    <select
                      value={formData.theme}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, theme: e.target.value as ActivityTheme }))
                      }
                      className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                    >
                      {THEMES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                      主持人
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.host}
                      onChange={(e) => setFormData((prev) => ({ ...prev, host: e.target.value }))}
                      placeholder="请输入主持人姓名/简介"
                      className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                      <Calendar className="w-3.5 h-3.5 inline mr-1" />
                      活动日期
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.date}
                      onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                      活动时间
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.time}
                      onChange={(e) => setFormData((prev) => ({ ...prev, time: e.target.value }))}
                      placeholder="例如：19:00-21:00"
                      className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                    <MapPin className="w-3.5 h-3.5 inline mr-1" />
                    活动地点
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.location}
                    onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="请输入活动地点"
                    className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                      人数上限
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={formData.capacity}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, capacity: parseInt(e.target.value) || 1 }))
                      }
                      className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                      收费类型
                    </label>
                    <div className="flex items-center gap-5 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="feeType"
                          checked={formData.isFree}
                          onChange={() =>
                            setFormData((prev) => ({ ...prev, isFree: true, price: 0 }))
                          }
                          className="w-4 h-4 border-warm-brown-300 text-warm-brown-600 focus:ring-warm-brown-400"
                        />
                        <span className="text-warm-brown-700 text-sm">免费</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="feeType"
                          checked={!formData.isFree}
                          onChange={() => setFormData((prev) => ({ ...prev, isFree: false }))}
                          className="w-4 h-4 border-warm-brown-300 text-warm-brown-600 focus:ring-warm-brown-400"
                        />
                        <span className="text-warm-brown-700 text-sm">收费</span>
                      </label>
                    </div>
                  </div>
                </div>

                {!formData.isFree && (
                  <div>
                    <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                      金额（元）
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      required
                      value={formData.price}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))
                      }
                      placeholder="请输入活动金额"
                      className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                    推荐书目
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.books.map((book, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-warm-brown-50 border border-warm-brown-200 rounded-full text-sm text-warm-brown-700"
                      >
                        {book}
                        <button
                          type="button"
                          onClick={() => handleRemoveBook(idx)}
                          className="text-warm-brown-400 hover:text-burnt-sienna transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newBook}
                      onChange={(e) => setNewBook(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddBook();
                        }
                      }}
                      placeholder="输入书名后按回车或点击添加"
                      className="flex-1 px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
                    />
                    <Button type="button" variant="secondary" onClick={handleAddBook}>
                      <Plus className="w-4 h-4" />
                      添加
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                    海报图片
                  </label>
                  <div className="flex items-start gap-4">
                    <div className="w-40 h-28 rounded-lg border-2 border-dashed border-warm-brown-200 overflow-hidden bg-cream-50 flex-shrink-0">
                      <img
                        src={formData.posterUrl || DEFAULT_POSTER}
                        alt="海报预览"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <label className="inline-flex items-center gap-2 cursor-pointer px-4 py-2.5 rounded-lg border border-warm-brown-300 bg-white text-warm-brown-700 hover:bg-cream-200 hover:border-warm-brown-400 transition-all duration-200">
                        <Upload className="w-4 h-4" />
                        上传海报
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePosterUpload}
                          className="hidden"
                        />
                      </label>
                      <p className="mt-2 text-xs text-warm-brown-500">
                        支持 JPG、PNG 格式，如不上传将使用默认海报
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
                    活动详情
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="请输入活动详情描述..."
                    className="w-full px-4 py-3 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => navigate('/management')}
                  >
                    取消
                  </Button>
                  <Button type="submit">
                    <Check className="w-4 h-4" />
                    提交创建
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      <Modal open={showScanModal} onClose={() => setShowScanModal(false)} title="扫码核销">
        <div className="flex flex-col items-center gap-5">
          <div className="w-56 h-56 rounded-xl border-2 border-dashed border-warm-brown-300 bg-cream-50 flex items-center justify-center">
            <div className="text-center">
              <QrCode className="w-16 h-16 text-warm-brown-400 mx-auto mb-3" />
              <p className="text-sm text-warm-brown-500">将二维码对准扫码框</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => setShowScanModal(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={handleSimulateScan}>
              <Check className="w-4 h-4" />
              模拟扫码签到
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={showManualModal} onClose={() => setShowManualModal(false)} title="手动核销">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
              会员手机号
            </label>
            <input
              type="text"
              value={manualPhone}
              onChange={(e) => setManualPhone(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleManualCheckIn();
                }
              }}
              placeholder="请输入手机号"
              className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
              autoFocus
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setManualPhone('');
                setShowManualModal(false);
              }}
            >
              取消
            </Button>
            <Button variant="primary" onClick={handleManualCheckIn}>
              <UserCheck className="w-4 h-4" />
              确认签到
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingRegistration(null);
        }}
        title="编辑报名信息"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
              会员姓名
            </label>
            <input
              type="text"
              value={editingRegistration?.memberName || ''}
              onChange={(e) =>
                setEditingRegistration((prev) =>
                  prev ? { ...prev, memberName: e.target.value } : prev
                )
              }
              className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
              手机号
            </label>
            <input
              type="text"
              value={editingRegistration?.memberPhone || ''}
              onChange={(e) =>
                setEditingRegistration((prev) =>
                  prev ? { ...prev, memberPhone: e.target.value } : prev
                )
              }
              className="w-full px-4 py-2.5 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-warm-brown-700 mb-1.5">
              备注
            </label>
            <textarea
              rows={4}
              value={editingRegistration?.notes || ''}
              onChange={(e) =>
                setEditingRegistration((prev) =>
                  prev ? { ...prev, notes: e.target.value } : prev
                )
              }
              placeholder="请输入备注信息（可选）"
              className="w-full px-4 py-3 rounded-lg border border-warm-brown-200 bg-white text-warm-brown-800 placeholder:text-warm-brown-400 focus:outline-none focus:ring-2 focus:ring-warm-brown-400 focus:border-warm-brown-400 transition-all duration-200 resize-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setShowEditModal(false);
                setEditingRegistration(null);
              }}
            >
              取消
            </Button>
            <Button variant="primary" onClick={handleSaveEdit}>
              <Check className="w-4 h-4" />
              保存
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
