"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const BRAND = "#E85D5D";
const SAKURA = "#F4B6C2";
const GREEN = "#5FA87F";
const axis = { fontSize: 12, fill: "currentColor" } as const;

interface Point { label: string; value: number }

function Frame({ title, summary, children }: { title: string; summary: string; children: React.ReactElement }) {
  return (
    <figure className="rounded-[var(--radius-card)] border bg-card p-4">
      <figcaption className="mb-3 font-bold">{title}</figcaption>
      <p className="sr-only">{summary}</p>
      <div className="h-56 text-muted-foreground" aria-hidden="true"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
    </figure>
  );
}

export function BarCard({ title, data, unit, color = BRAND }: { title: string; data: Point[]; unit: string; color?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <Frame title={title} summary={`${title}: total ${total} ${unit} dalam ${data.length} periode.`}>
      <BarChart data={data} margin={{ left: -16, right: 4 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" opacity={0.15} />
        <XAxis dataKey="label" tick={axis} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip formatter={(v) => [`${v} ${unit}`, ""]} contentStyle={{ borderRadius: 12 }} />
        <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} />
      </BarChart>
    </Frame>
  );
}

export function LineCard({ title, data }: { title: string; data: Point[] }) {
  return (
    <Frame title={title} summary={`${title}: ${data.length ? `terakhir ${data[data.length - 1].value}%` : "belum ada data"}.`}>
      <LineChart data={data} margin={{ left: -16, right: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" opacity={0.15} />
        <XAxis dataKey="label" tick={axis} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={axis} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
        <Tooltip formatter={(v) => [`${v}%`, "Akurasi"]} contentStyle={{ borderRadius: 12 }} />
        <Line type="monotone" dataKey="value" stroke={GREEN} strokeWidth={3} dot={{ r: 3 }} />
      </LineChart>
    </Frame>
  );
}

export function HBarCard({ title, data }: { title: string; data: Point[] }) {
  return (
    <Frame title={title} summary={`${title}: ${data.map((d) => `${d.label} ${d.value}%`).join(", ") || "belum ada data"}.`}>
      <BarChart data={data} layout="vertical" margin={{ left: 24, right: 12 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="currentColor" opacity={0.15} />
        <XAxis type="number" domain={[0, 100]} tick={axis} unit="%" />
        <YAxis type="category" dataKey="label" tick={axis} width={110} />
        <Tooltip formatter={(v) => [`${v}%`, "Akurasi"]} contentStyle={{ borderRadius: 12 }} />
        <Bar dataKey="value" fill={SAKURA} stroke={BRAND} radius={[0, 6, 6, 0]} />
      </BarChart>
    </Frame>
  );
}
