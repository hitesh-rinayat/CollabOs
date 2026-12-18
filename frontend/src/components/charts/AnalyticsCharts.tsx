import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const PIE_COLORS = ['#7657FF', '#35C8E8', '#35C98A', '#F5B544', '#F0586B'];

const TOOLTIP_STYLE = {
  backgroundColor: '#11172A',
  border: '1px solid rgba(255,255,255,0.16)',
  borderRadius: '12px',
  color: '#F5F6FC',
};

const LABEL_STYLE = { color: '#35C8E8', fontWeight: 700 };
const ITEM_STYLE = { color: '#F5F6FC' };

export function ViewsEngagementLineChart({ data }: { data: any[] }) {
  if (!data?.length) {
    return <p className="text-sm text-muted pt-16 text-center">No metrics recorded yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
        <XAxis dataKey="date" stroke="#9299AE" fontSize={12} tick={{ fill: '#9299AE' }} />
        <YAxis stroke="#9299AE" fontSize={12} tick={{ fill: '#9299AE' }} />
        <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={LABEL_STYLE} itemStyle={ITEM_STYLE} />
        <Legend wrapperStyle={{ color: '#F5F6FC', fontSize: 12 }} />
        <Line type="monotone" dataKey="views" stroke="#35C8E8" strokeWidth={2.5} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="engagement" stroke="#7657FF" strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CampaignComparisonBarChart({ data }: { data: any[] }) {
  if (!data?.length) {
    return <p className="text-sm text-muted pt-16 text-center">No campaign comparison data yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
        <XAxis dataKey="title" stroke="#9299AE" fontSize={11} hide />
        <YAxis stroke="#9299AE" fontSize={12} tick={{ fill: '#9299AE' }} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={LABEL_STYLE}
          itemStyle={ITEM_STYLE}
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
        />
        <Legend wrapperStyle={{ color: '#F5F6FC', fontSize: 12 }} />
        <Bar dataKey="views" fill="#7657FF" radius={[6, 6, 0, 0]} />
        <Bar dataKey="engagement" fill="#35C8E8" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function StatusMixDonutChart({ data, emptyText = 'No collaborations yet.' }: { data: any[]; emptyText?: string }) {
  if (!data?.length) {
    return <p className="text-sm text-muted pt-16 text-center">{emptyText}</p>;
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>
          {data.map((_: any, idx: number) => (
            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={LABEL_STYLE} itemStyle={ITEM_STYLE} />
        <Legend wrapperStyle={{ color: '#F5F6FC', fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
