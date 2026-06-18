import { useEffect, useState, useMemo } from "react";
import {
  Calendar,
  CalendarDays,
  Clock,
  Filter,
  Users,
  DollarSign,
  CheckCircle,
  TrendingUp,
  Lock,
  FileText,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  AreaChart,
  Area,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { showToast } from "@/components/ui/Toast";
import { useAppStore } from "@/store";
import type { ThemeDistribution, Statistics, ActivityWithStats, ActivityStatus } from "@/types";
import { cn } from "@/lib/utils";

const PIE_COLORS = [
  "#8B6914",
  "#4A7C59",
  "#A0522D",
  "#C9A97F",
  "#5E9F76",
  "#D18D6F",
];

type DateRangeType = "all" | "month" | "quarter" | "custom";

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  growth?: number;
  gradient: string;
  iconBg: string;
  delay: number;
  showProgress?: boolean;
}

function useCountUp(target: number, duration: number = 1200, delay: number = 0): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let animationFrame: number;
    let startTime: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(easeOut * target));
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setCount(target);
      }
    };

    const timer = setTimeout(() => {
      animationFrame = requestAnimationFrame(animate);
    }, delay);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(animationFrame);
    };
  }, [target, duration, delay]);

  return count;
}

function StatCard({
  icon: Icon,
  label,
  value,
  prefix = "",
  suffix = "",
  growth,
  gradient,
  iconBg,
  delay,
  showProgress = false,
}: StatCardProps) {
  const animatedValue = useCountUp(value, 1500, delay);

  return (
    <div
      className={`${gradient} rounded-2xl p-6 shadow-warm-md card-hover relative overflow-hidden`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className={`${iconBg} w-12 h-12 rounded-xl flex items-center justify-center`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          {growth !== undefined && (
            <div className="flex items-center gap-1 px-2 py-1 bg-white/20 rounded-md backdrop-blur-sm">
              <TrendingUp className="w-3.5 h-3.5 text-white" />
              <span className="text-sm font-medium text-white">{growth}%</span>
            </div>
          )}
        </div>
        <div className="text-white/80 text-sm font-medium mb-1">{label}</div>
        <div className="text-3xl font-bold text-white tracking-tight">
          {prefix}
          {animatedValue.toLocaleString()}
          {suffix}
        </div>
        {showProgress && (
          <div className="mt-4">
            <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${Math.min(animatedValue, 100)}%`, transitionDelay: `${delay + 300}ms` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface PieTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ThemeDistribution }>;
}

function ThemePieTooltip({ active, payload }: PieTooltipProps) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const total = payload.reduce((sum, p) => sum + p.payload.count, 0);
    const pct = ((data.count / total) * 100).toFixed(1);
    return (
      <div className="bg-white rounded-lg shadow-warm-lg border border-warm-brown-100 p-3">
        <p className="text-sm font-medium text-warm-brown-800">{data.theme}</p>
        <p className="text-sm text-warm-brown-600">活动数: {data.count}</p>
        <p className="text-sm text-warm-brown-600">占比: {pct}%</p>
      </div>
    );
  }
  return null;
}

function renderCustomLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
}: {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  percent: number;
}) {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={500}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

function getMonthRange(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

function getQuarterRange(): { start: string; end: string } {
  const now = new Date();
  const quarter = Math.floor(now.getMonth() / 3);
  const start = new Date(now.getFullYear(), quarter * 3, 1);
  const end = new Date(now.getFullYear(), quarter * 3 + 3, 0);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

const statusText: Record<ActivityStatus, string> = {
  upcoming: "未开始",
  ongoing: "进行中",
  ended: "已结束",
};

export default function Dashboard() {
  const currentRole = useAppStore((state) => state.currentRole);
  const computeStatisticsByDateRange = useAppStore((state) => state.computeStatisticsByDateRange);
  const getActivitiesWithStats = useAppStore((state) => state.getActivitiesWithStats);

  const [dateRangeType, setDateRangeType] = useState<DateRangeType>("all");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [exporting, setExporting] = useState(false);

  const statistics: Statistics = useMemo(() => {
    switch (dateRangeType) {
      case "all":
        return computeStatisticsByDateRange();
      case "month": {
        const { start, end } = getMonthRange();
        return computeStatisticsByDateRange(start, end);
      }
      case "quarter": {
        const { start, end } = getQuarterRange();
        return computeStatisticsByDateRange(start, end);
      }
      case "custom":
        if (customStartDate || customEndDate) {
          return computeStatisticsByDateRange(customStartDate, customEndDate);
        }
        return computeStatisticsByDateRange();
      default:
        return computeStatisticsByDateRange();
    }
  }, [dateRangeType, customStartDate, customEndDate, computeStatisticsByDateRange]);

  const getDateRange = (): { startDate: string; endDate: string; displayStart: string; displayEnd: string } => {
    let startDate = "";
    let endDate = "";
    let displayStart = "全部";
    let displayEnd = "全部";

    switch (dateRangeType) {
      case "month": {
        const range = getMonthRange();
        startDate = range.start;
        endDate = range.end;
        displayStart = range.start;
        displayEnd = range.end;
        break;
      }
      case "quarter": {
        const range = getQuarterRange();
        startDate = range.start;
        endDate = range.end;
        displayStart = range.start;
        displayEnd = range.end;
        break;
      }
      case "custom": {
        startDate = customStartDate;
        endDate = customEndDate;
        displayStart = customStartDate || "全部";
        displayEnd = customEndDate || "全部";
        break;
      }
    }

    return { startDate, endDate, displayStart, displayEnd };
  };

  const getFileName = (ext: string): string => {
    const { displayStart, displayEnd } = getDateRange();
    const rangeStr = displayStart === "全部" && displayEnd === "全部" ? "全部" : `${displayStart}_${displayEnd}`;
    return `活动数据统计_${rangeStr}.${ext}`;
  };

  const exportCSV = async () => {
    const { startDate, endDate } = getDateRange();
    const activities = getActivitiesWithStats(startDate, endDate);

    if (activities.length === 0) {
      showToast({ message: "当前筛选条件下没有数据可导出", type: "info" });
      return;
    }

    setExporting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));

      const headers = ['活动ID','活动标题','活动主题','活动日期','活动时间','活动地点',
        '容量上限','报名人数','候补人数','已签到人数','到场率(%)','收入金额(元)',
        '是否免费','活动价格','主持人','活动状态'];
      
      const rows = activities.map(a => [
        a.id, a.title, a.theme, a.date, a.time, a.location,
        a.capacity, a.registrationCount, a.waitlistCount, a.checkedInCount,
        a.attendanceRate, a.revenue, a.isFree ? '免费' : '收费',
        a.price || '', a.host, statusText[a.status]
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => {
          const str = String(cell);
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        }).join(','))
      ].join('\n');

      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = getFileName('csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast({ message: `导出成功，共 ${activities.length} 条活动数据`, type: "success" });
    } catch (error) {
      showToast({ message: "导出失败，请重试", type: "error" });
    } finally {
      setExporting(false);
    }
  };

  const exportExcel = async () => {
    const { startDate, endDate } = getDateRange();
    const activities = getActivitiesWithStats(startDate, endDate);

    if (activities.length === 0) {
      showToast({ message: "当前筛选条件下没有数据可导出", type: "info" });
      return;
    }

    setExporting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));

      const headers = ['活动ID','活动标题','活动主题','活动日期','活动时间','活动地点',
        '容量上限','报名人数','候补人数','已签到人数','到场率(%)','收入金额(元)',
        '是否免费','活动价格','主持人','活动状态'];
      
      const rows = activities.map(a => [
        a.id, a.title, a.theme, a.date, a.time, a.location,
        a.capacity, a.registrationCount, a.waitlistCount, a.checkedInCount,
        a.attendanceRate, a.revenue, a.isFree ? '免费' : '收费',
        a.price || '', a.host, statusText[a.status]
      ]);

      const tableHtml = `
        <table xmlns:x="urn:schemas-microsoft-com:office:excel">
          <tr>
            ${headers.map(h => `<th style="background-color: #8B6914; color: white; padding: 8px; text-align: left;">${h}</th>`).join('')}
          </tr>
          ${rows.map((row, idx) => `
            <tr style="${idx % 2 === 0 ? 'background-color: #FAF0D4;' : 'background-color: white;'}">
              ${row.map(cell => `<td style="padding: 8px; border: 1px solid #E8B13C;">${cell}</td>`).join('')}
            </tr>
          `).join('')}
        </table>
      `;

      const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
          <head>
            <meta charset="UTF-8">
            <!--[if gte mso 9]>
            <xml>
              <x:ExcelWorkbook>
                <x:ExcelWorksheets>
                  <x:ExcelWorksheet>
                    <x:Name>活动数据</x:Name>
                    <x:WorksheetOptions>
                      <x:DisplayGridlines/>
                    </x:WorksheetOptions>
                  </x:ExcelWorksheet>
                </x:ExcelWorksheets>
              </x:ExcelWorkbook>
            </xml>
            <![endif]-->
          </head>
          <body>
            ${tableHtml}
          </body>
        </html>
      `;

      const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = getFileName('xls');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast({ message: `导出成功，共 ${activities.length} 条活动数据`, type: "success" });
    } catch (error) {
      showToast({ message: "导出失败，请重试", type: "error" });
    } finally {
      setExporting(false);
    }
  };

  const hasData = useMemo(() => {
    const { startDate, endDate } = getDateRange();
    return getActivitiesWithStats(startDate, endDate).length > 0;
  }, [dateRangeType, customStartDate, customEndDate, getActivitiesWithStats]);

  if (currentRole !== "staff") {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center animate-fade-in">
        <div className="w-20 h-20 rounded-full bg-warm-brown-100 flex items-center justify-center mb-6">
          <Lock className="w-10 h-10 text-warm-brown-500" />
        </div>
        <h2 className="text-2xl font-serif font-semibold text-warm-brown-800 mb-2">权限不足</h2>
        <p className="text-warm-brown-600 max-w-md">
          数据看板仅对店员角色开放，请切换到店员身份后访问此页面。
        </p>
      </div>
    );
  }

  const last6MonthsRevenue = statistics.monthlyRevenue.slice(-6);

  const dateRangeOptions: { key: DateRangeType; label: string; icon: React.ElementType }[] = [
    { key: "all", label: "全部", icon: Filter },
    { key: "month", label: "本月", icon: CalendarDays },
    { key: "quarter", label: "本季度", icon: Calendar },
    { key: "custom", label: "自定义", icon: Clock },
  ];

  return (
    <div className="space-y-6 page-enter">
      <div className="animate-fade-in-down">
        <h1 className="text-2xl font-serif font-bold text-warm-brown-800 mb-1">数据看板</h1>
        <p className="text-warm-brown-600">书店活动运营数据概览</p>
      </div>

      <Card className="animate-fade-in-up">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
              <div className="flex items-center gap-2 text-warm-brown-700">
                <Filter className="w-5 h-5 text-warm-brown-500" />
                <span className="font-medium">日期筛选：</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {dateRangeOptions.map((option) => {
                  const Icon = option.icon;
                  const isActive = dateRangeType === option.key;
                  return (
                    <button
                      key={option.key}
                      onClick={() => setDateRangeType(option.key)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                        isActive
                          ? "bg-warm-brown text-white shadow-warm-sm"
                          : "bg-cream-50 text-warm-brown-700 hover:bg-cream-100 border border-warm-brown-100"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {option.label}
                    </button>
                  );
                })}
              </div>
              {dateRangeType === "custom" && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-warm-brown-500" />
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="px-3 py-1.5 text-sm rounded-lg border border-warm-brown-200 bg-white text-warm-brown-700 focus:outline-none focus:ring-2 focus:ring-warm-brown-300 focus:border-warm-brown-400 transition-colors"
                    />
                  </div>
                  <span className="text-warm-brown-500">至</span>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-warm-brown-500" />
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="px-3 py-1.5 text-sm rounded-lg border border-warm-brown-200 bg-white text-warm-brown-700 focus:outline-none focus:ring-2 focus:ring-warm-brown-300 focus:border-warm-brown-400 transition-colors"
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 lg:ml-auto">
              <Button
                variant="secondary"
                size="sm"
                onClick={exportCSV}
                disabled={!hasData || exporting}
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                导出 CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={exportExcel}
                disabled={!hasData || exporting}
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4" />
                )}
                导出 Excel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <StatCard
          icon={Calendar}
          label="活动总数"
          value={statistics.totalActivities}
          growth={12}
          gradient="bg-gradient-to-br from-warm-brown-500 to-warm-brown-700"
          iconBg="bg-white/20"
          delay={100}
        />
        <StatCard
          icon={Users}
          label="报名总人次"
          value={statistics.totalRegistrations}
          growth={18}
          gradient="bg-gradient-to-br from-forest-green-500 to-forest-green-700"
          iconBg="bg-white/20"
          delay={200}
        />
        <StatCard
          icon={DollarSign}
          label="总收入"
          value={statistics.totalRevenue}
          prefix="¥"
          growth={23}
          gradient="bg-gradient-to-br from-burnt-sienna-500 to-burnt-sienna-700"
          iconBg="bg-white/20"
          delay={300}
        />
        <StatCard
          icon={CheckCircle}
          label="平均到场率"
          value={statistics.avgAttendanceRate}
          suffix="%"
          gradient="bg-gradient-to-br from-warm-brown-400 to-burnt-sienna-500"
          iconBg="bg-white/20"
          delay={400}
          showProgress
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="animate-fade-in-up" style={{ animationDelay: "200ms" }}>
          <CardHeader>
            <CardTitle>热门活动类型</CardTitle>
            <CardDescription>各主题的活动数量占比分布</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statistics.themeDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={3}
                  dataKey="count"
                  nameKey="theme"
                  label={renderCustomLabel}
                  labelLine={false}
                >
                  {statistics.themeDistribution.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ThemePieTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: "12px", color: "#5A450D" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="animate-fade-in-up" style={{ animationDelay: "300ms" }}>
          <CardHeader>
            <CardTitle>会员参与排行</CardTitle>
            <CardDescription>参与次数最多的TOP10会员</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={statistics.memberRanking} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B6914" />
                    <stop offset="100%" stopColor="#C9A97F" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F5E0A8" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#5A450D", fontSize: 12 }}
                  axisLine={{ stroke: "#E8B13C" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#5A450D", fontSize: 12 }}
                  axisLine={{ stroke: "#E8B13C" }}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(139, 105, 20, 0.05)" }}
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #FAF0D4",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px rgba(139, 105, 20, 0.1)",
                  }}
                  labelStyle={{ color: "#42320A", fontWeight: 600 }}
                  itemStyle={{ color: "#5A450D" }}
                  formatter={(value: number) => [`${value} 次`, "参与次数"]}
                />
                <Bar dataKey="count" fill="url(#barGradient)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="animate-fade-in-up" style={{ animationDelay: "400ms" }}>
          <CardHeader>
            <CardTitle>活动收入趋势</CardTitle>
            <CardDescription>近6个月的活动收入数据</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={last6MonthsRevenue} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4A7C59" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#4A7C59" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#D6E7DC" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#2C4A35", fontSize: 12 }}
                  axisLine={{ stroke: "#86B798" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#2C4A35", fontSize: 12 }}
                  axisLine={{ stroke: "#86B798" }}
                  tickLine={false}
                  tickFormatter={(value: number) => `¥${(value / 1000).toFixed(1)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #D6E7DC",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px rgba(74, 124, 89, 0.1)",
                  }}
                  labelStyle={{ color: "#1D3224", fontWeight: 600 }}
                  itemStyle={{ color: "#2C4A35" }}
                  formatter={(value: number) => [`¥${value.toLocaleString()}`, "收入"]}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4A7C59"
                  strokeWidth={3}
                  dot={{ r: 5, fill: "#4A7C59", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 7, fill: "#4A7C59", strokeWidth: 2, stroke: "#fff" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="animate-fade-in-up" style={{ animationDelay: "500ms" }}>
          <CardHeader>
            <CardTitle>到场率趋势</CardTitle>
            <CardDescription>近8场活动的实际到场率</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={statistics.attendanceTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A0522D" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#A0522D" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0D9CF" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#61311B", fontSize: 12 }}
                  axisLine={{ stroke: "#D18D6F" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#61311B", fontSize: 12 }}
                  axisLine={{ stroke: "#D18D6F" }}
                  tickLine={false}
                  domain={[0, 100]}
                  tickFormatter={(value: number) => `${value}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #F0D9CF",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px rgba(160, 82, 45, 0.1)",
                  }}
                  labelStyle={{ color: "#412112", fontWeight: 600 }}
                  itemStyle={{ color: "#61311B" }}
                  formatter={(value: number) => [`${value}%`, "到场率"]}
                />
                <Area
                  type="monotone"
                  dataKey="rate"
                  stroke="#A0522D"
                  strokeWidth={2.5}
                  fill="url(#areaGradient)"
                  dot={{ r: 4, fill: "#A0522D", strokeWidth: 2, stroke: "#fff" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
