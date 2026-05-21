import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, ReferenceLine, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { Plus, Trash2, X, TrendingUp, TrendingDown, Download, Upload, RotateCcw, Save, Pin } from 'lucide-react';

const STORAGE_KEY = 'ing-allocation:projects-v1';
const ING_ORANGE = '#FD6200';
const ING_LIGHT = '#FFD1B0';
const ING_TINT = '#FFF4EC';

const INITIAL_PROJECTS = [
  { name: 'One CDWH', currentEffort: 4675, currentFTE: 22.30 },
  { name: 'Evolutive Change', currentEffort: 4589, currentFTE: 21.89 },
  { name: 'Run', currentEffort: 4585, currentFTE: 21.87 },
  { name: 'FRIDA', currentEffort: 1830, currentFTE: 8.73 },
  { name: 'CBA BB', currentEffort: 1401, currentFTE: 6.68 },
  { name: 'Regulatory Reporting', currentEffort: 1089, currentFTE: 5.19 },
  { name: 'CL Cockpit', currentEffort: 914, currentFTE: 4.36 },
  { name: 'CRC', currentEffort: 765, currentFTE: 3.65 },
  { name: 'CDM', currentEffort: 604, currentFTE: 2.88 },
  { name: 'BuBa', currentEffort: 479, currentFTE: 2.28 },
  { name: 'R&D', currentEffort: 340, currentFTE: 1.62 },
  { name: 'FCRM', currentEffort: 266, currentFTE: 1.27 },
  { name: 'GBS Decomm', currentEffort: 251, currentFTE: 1.20 },
  { name: 'Commissions', currentEffort: 227, currentFTE: 1.08 },
  { name: 'GTA', currentEffort: 202, currentFTE: 0.96 },
  { name: 'IFRS9', currentEffort: 166, currentFTE: 0.79 },
  { name: 'Finance', currentEffort: 133, currentFTE: 0.64 },
  { name: 'Other Tribes', currentEffort: 97, currentFTE: 0.46 },
  { name: 'Unica BuBa', currentEffort: 94, currentFTE: 0.45 },
  { name: 'Vista', currentEffort: 83, currentFTE: 0.39 },
  { name: 'SIRA', currentEffort: 76, currentFTE: 0.36 },
  { name: 'CBA PI', currentEffort: 62, currentFTE: 0.29 },
  { name: 'Cards Cockpit', currentEffort: 60, currentFTE: 0.29 },
  { name: 'CESOP', currentEffort: 41, currentFTE: 0.20 },
  { name: 'DGS', currentEffort: 37, currentFTE: 0.18 },
];

const TOTAL_FTE_TARGET = 110;

function makeInitialState() {
  return INITIAL_PROJECTS.map((p, i) => ({
    id: i + 1,
    name: p.name,
    currentEffort: p.currentEffort,
    currentFTE: p.currentFTE,
    forecastEffort: p.currentEffort,
    forecastFTE: p.currentFTE,
    pinned: false,
  }));
}

export default function Dashboard() {
  const [projects, setProjects] = useState(makeInitialState());
  const [nextId, setNextId] = useState(26);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProj, setNewProj] = useState({ name: '', currentEffort: '', forecastEffort: '' });
  const [storageStatus, setStorageStatus] = useState('loading');
  const hasLoadedRef = useRef(false);
  const dragStateRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.projects && Array.isArray(parsed.projects)) {
          setProjects(parsed.projects);
          if (parsed.nextId) setNextId(parsed.nextId);
        }
      }
      setStorageStatus('saved');
    } catch {
      setStorageStatus('saved');
    } finally {
      hasLoadedRef.current = true;
    }
  }, []);

  // Save to localStorage on every change (debounced)
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    setStorageStatus('saving');
    const timeout = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ projects, nextId }));
        setStorageStatus('saved');
      } catch {
        setStorageStatus('error');
      }
    }, 400);
    return () => clearTimeout(timeout);
  }, [projects, nextId]);

  const totalCurrentEffort = useMemo(
    () => projects.reduce((s, p) => s + (Number(p.currentEffort) || 0), 0),
    [projects]
  );
  const totalForecastEffort = useMemo(
    () => projects.reduce((s, p) => s + (Number(p.forecastEffort) || 0), 0),
    [projects]
  );
  const totalCurrentFTE = useMemo(
    () => projects.reduce((s, p) => s + (Number(p.currentFTE) || 0), 0),
    [projects]
  );
  const totalForecastFTE = useMemo(
    () => projects.reduce((s, p) => s + (Number(p.forecastFTE) || 0), 0),
    [projects]
  );

  // Top 10 ranking: pinned first, then by max(current, forecast)
  const top10Ids = useMemo(() => {
    const pinned = projects.filter(p => p.pinned);
    const unpinned = projects.filter(p => !p.pinned);
    const sorted = [...unpinned].sort((a, b) => {
      const aScore = Math.max(a.currentEffort, a.forecastEffort);
      const bScore = Math.max(b.currentEffort, b.forecastEffort);
      return bScore - aScore;
    });
    const remainingSlots = Math.max(0, 10 - pinned.length);
    const top = [...pinned, ...sorted.slice(0, remainingSlots)];
    return new Set(top.map(p => p.id));
  }, [projects]);

  const top10 = useMemo(
    () => projects
      .filter(p => top10Ids.has(p.id))
      .sort((a, b) => Math.max(b.currentEffort, b.forecastEffort) - Math.max(a.currentEffort, a.forecastEffort)),
    [projects, top10Ids]
  );
  const others = useMemo(
    () => projects.filter(p => !top10Ids.has(p.id)),
    [projects, top10Ids]
  );

  const otherCurrentEffort = others.reduce((s, p) => s + p.currentEffort, 0);
  const otherForecastEffort = others.reduce((s, p) => s + p.forecastEffort, 0);
  const otherCurrentFTE = others.reduce((s, p) => s + p.currentFTE, 0);
  const otherForecastFTE = others.reduce((s, p) => s + p.forecastFTE, 0);

  const chartData = useMemo(() => {
    const top10Data = top10.map(p => ({
      name: p.name,
      current: totalCurrentEffort > 0 ? (p.currentEffort / totalCurrentEffort) * 100 : 0,
      forecast: totalForecastEffort > 0 ? (p.forecastEffort / totalForecastEffort) * 100 : 0,
      fte: p.currentFTE,
      forecastFte: p.forecastFTE,
      isOther: false,
    }));
    const otherData = {
      name: `Other (${others.length})`,
      current: totalCurrentEffort > 0 ? (otherCurrentEffort / totalCurrentEffort) * 100 : 0,
      forecast: totalForecastEffort > 0 ? (otherForecastEffort / totalForecastEffort) * 100 : 0,
      fte: otherCurrentFTE,
      forecastFte: otherForecastFTE,
      isOther: true,
    };
    return [...top10Data, otherData];
  }, [top10, others, totalCurrentEffort, totalForecastEffort, otherCurrentEffort, otherForecastEffort, otherCurrentFTE, otherForecastFTE]);

  const maxBarValue = Math.max(...chartData.map(d => Math.max(d.current, d.forecast))) * 1.25;

  function updateProject(id, field, value) {
    setProjects(prev => {
      const updated = prev.map(p => p.id === id ? { ...p, [field]: value } : p);
      const newCurrentTotal = updated.reduce((s, p) => s + (Number(p.currentEffort) || 0), 0);
      const newForecastTotal = updated.reduce((s, p) => s + (Number(p.forecastEffort) || 0), 0);
      return updated.map(p => ({
        ...p,
        currentFTE: newCurrentTotal > 0 ? Number((((Number(p.currentEffort) || 0) / newCurrentTotal) * TOTAL_FTE_TARGET).toFixed(2)) : 0,
        forecastFTE: newForecastTotal > 0 ? Number((((Number(p.forecastEffort) || 0) / newForecastTotal) * TOTAL_FTE_TARGET).toFixed(2)) : 0,
      }));
    });
  }

  function togglePin(id) {
    setProjects(prev => {
      const target = prev.find(p => p.id === id);
      if (!target) return prev;
      if (!target.pinned) {
        const pinnedCount = prev.filter(p => p.pinned).length;
        if (pinnedCount >= 10) {
          alert('You can pin at most 10 projects (the chart shows 10 columns + Other).');
          return prev;
        }
      }
      return prev.map(p => p.id === id ? { ...p, pinned: !p.pinned } : p);
    });
  }

  function deleteProject(id) {
    setProjects(prev => prev.filter(p => p.id !== id));
  }

  function copyCurrentToForecast() {
    setProjects(prev => prev.map(p => ({
      ...p,
      forecastEffort: p.currentEffort,
      forecastFTE: p.currentFTE,
    })));
  }

  function resetToOriginal() {
    if (!confirm('Reset all projects to the original 25 and clear saved data?')) return;
    setProjects(makeInitialState());
    setNextId(26);
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
  }

  function addProject() {
    const ce = Number(newProj.currentEffort) || 0;
    const fe = Number(newProj.forecastEffort) || 0;
    if (!newProj.name.trim()) return;
    const newTotal = totalCurrentEffort + ce;
    const newForecastTotal = totalForecastEffort + fe;
    const newCurrentFTE = newTotal > 0 ? Number(((ce / newTotal) * TOTAL_FTE_TARGET).toFixed(2)) : 0;
    const newForecastFTE = newForecastTotal > 0 ? Number(((fe / newForecastTotal) * TOTAL_FTE_TARGET).toFixed(2)) : 0;
    setProjects(prev => [...prev, {
      id: nextId,
      name: newProj.name,
      currentEffort: ce,
      currentFTE: newCurrentFTE,
      forecastEffort: fe,
      forecastFTE: newForecastFTE,
      pinned: false,
    }]);
    setNextId(n => n + 1);
    setNewProj({ name: '', currentEffort: '', forecastEffort: '' });
    setShowAddModal(false);
  }

  function handleForecastDrag(targetName, newPct) {
    setProjects(prev => {
      const isOtherCol = targetName.startsWith('Other (');
      const targetProjects = isOtherCol
        ? prev.filter(p => !top10Ids.has(p.id))
        : prev.filter(p => p.name === targetName);
      const restProjects = isOtherCol
        ? prev.filter(p => top10Ids.has(p.id))
        : prev.filter(p => p.name !== targetName);

      const clamped = Math.max(0.1, Math.min(99.9, newPct));
      const totalForecast = prev.reduce((s, p) => s + p.forecastEffort, 0);
      if (totalForecast <= 0) return prev;

      const targetCurrent = targetProjects.reduce((s, p) => s + p.forecastEffort, 0);
      const restCurrent = restProjects.reduce((s, p) => s + p.forecastEffort, 0);

      const newTargetTotal = (clamped / 100) * totalForecast;
      const newRestTotal = totalForecast - newTargetTotal;

      const targetScale = targetCurrent > 0 ? newTargetTotal / targetCurrent : 0;
      const restScale = restCurrent > 0 ? newRestTotal / restCurrent : 0;

      const updated = prev.map(p => {
        const inTarget = isOtherCol ? !top10Ids.has(p.id) : p.name === targetName;
        const scale = inTarget ? targetScale : restScale;
        const newEffort = targetCurrent > 0 && restCurrent > 0
          ? p.forecastEffort * scale
          : inTarget
            ? (targetProjects.length > 0 ? newTargetTotal / targetProjects.length : 0)
            : (restProjects.length > 0 ? newRestTotal / restProjects.length : 0);
        return { ...p, forecastEffort: Math.max(0, newEffort) };
      });

      const newForecastTotal = updated.reduce((s, p) => s + p.forecastEffort, 0);
      return updated.map(p => ({
        ...p,
        forecastFTE: newForecastTotal > 0
          ? Number(((p.forecastEffort / newForecastTotal) * TOTAL_FTE_TARGET).toFixed(2))
          : 0,
      }));
    });
  }

  function exportJSON() {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      totals: {
        currentEffort: Math.round(totalCurrentEffort),
        forecastEffort: Math.round(totalForecastEffort),
        currentFTE: Number(totalCurrentFTE.toFixed(2)),
        forecastFTE: Number(totalForecastFTE.toFixed(2)),
        projectCount: projects.length,
      },
      projects: projects.map(p => {
        const wt = totalCurrentEffort > 0 ? (p.currentEffort / totalCurrentEffort) * 100 : 0;
        const fwt = totalForecastEffort > 0 ? (p.forecastEffort / totalForecastEffort) * 100 : 0;
        return {
          name: p.name,
          currentEffort: Math.round(p.currentEffort),
          currentWeightPct: Number(wt.toFixed(2)),
          currentFTE: Number(p.currentFTE.toFixed(2)),
          forecastEffort: Math.round(p.forecastEffort),
          forecastWeightPct: Number(fwt.toFixed(2)),
          forecastFTE: Number(p.forecastFTE.toFixed(2)),
          isTop10: top10Ids.has(p.id),
          pinned: p.pinned,
        };
      }),
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    a.download = `ing-allocation-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function importJSON(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed.projects || !Array.isArray(parsed.projects)) {
          alert('Invalid file: missing "projects" array.');
          return;
        }
        const imported = parsed.projects.map((p, i) => ({
          id: i + 1,
          name: String(p.name || `Project ${i + 1}`),
          currentEffort: Number(p.currentEffort) || 0,
          currentFTE: Number(p.currentFTE) || 0,
          forecastEffort: Number(p.forecastEffort) || 0,
          forecastFTE: Number(p.forecastFTE) || 0,
          pinned: Boolean(p.pinned),
        }));
        setProjects(imported);
        setNextId(imported.length + 1);
      } catch (err) {
        alert('Failed to parse JSON file: ' + err.message);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  const fteDelta = totalForecastFTE - totalCurrentFTE;

  // Forecast bar shape with draggable top edge
  const ForecastBarShape = (props) => {
    const { x, y, width, height, payload, background } = props;
    const extraWidth = 10;
    const newX = x - extraWidth / 2;
    const newWidth = width + extraWidth;
    if (!payload) return null;

    const handleMouseDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const chartHeight = background?.height ?? 1;
      const pxPerPct = chartHeight / maxBarValue;
      dragStateRef.current = {
        targetName: payload.name,
        startY: e.clientY,
        startPct: payload.forecast,
        pxPerPct,
      };
      const onMove = (ev) => {
        const s = dragStateRef.current;
        if (!s) return;
        const deltaPx = s.startY - ev.clientY;
        const deltaPct = deltaPx / s.pxPerPct;
        handleForecastDrag(s.targetName, s.startPct + deltaPct);
      };
      const onUp = () => {
        dragStateRef.current = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    };

    return (
      <g>
        <rect
          x={newX}
          y={y}
          width={newWidth}
          height={Math.max(height, 0)}
          fill="none"
          stroke={payload.isOther ? '#C99878' : ING_ORANGE}
          strokeWidth={1.5}
          strokeDasharray="4 3"
          style={{ pointerEvents: 'none' }}
        />
        <rect
          x={newX - 4}
          y={y - 6}
          width={newWidth + 8}
          height={12}
          fill="transparent"
          style={{ cursor: 'ns-resize' }}
          onMouseDown={handleMouseDown}
        />
        <line
          x1={newX + 4}
          y1={y}
          x2={newX + newWidth - 4}
          y2={y}
          stroke={payload.isOther ? '#C99878' : ING_ORANGE}
          strokeWidth={3}
          strokeLinecap="round"
          style={{ pointerEvents: 'none' }}
        />
      </g>
    );
  };

  const FteLabel = (props) => {
    const { x, y, width, value } = props;
    if (value === undefined || value === null) return null;
    const cx = x + width / 2;
    return (
      <g>
        <circle cx={cx} cy={y} r={3.5} fill="#000" />
        <text x={cx} y={y - 8} textAnchor="middle" fontSize={11} fontWeight={600} fill="#111">
          {Number(value).toFixed(2)}
        </text>
      </g>
    );
  };

  const ForecastFteLabel = (props) => {
    const { x, y, width, value, index } = props;
    if (value === undefined || value === null) return null;
    const cx = x + width / 2;
    const current = chartData[index]?.current ?? 0;
    const forecast = chartData[index]?.forecast ?? 0;
    const isClose = Math.abs(current - forecast) < maxBarValue * 0.04;
    const offsetY = isClose ? -22 : 0;
    return (
      <g>
        <circle cx={cx} cy={y} r={3.5} fill={ING_ORANGE} stroke="#fff" strokeWidth={1.5} />
        <text
          x={cx}
          y={y - 8 + offsetY}
          textAnchor="middle"
          fontSize={11}
          fontWeight={600}
          fill={ING_ORANGE}
        >
          {Number(value).toFixed(2)}
        </text>
      </g>
    );
  };

  return (
    <div className="min-h-screen bg-white p-6 font-sans">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-semibold mb-6 tracking-tight">
          <span className="text-gray-900">Operating model </span>
          <span style={{ color: ING_ORANGE }}>| current vs forecast allocation</span>
        </h1>

        <div className="grid grid-cols-4 gap-4 mb-8">
          <MetricCard label="Total effort" value={Math.round(totalCurrentEffort).toLocaleString()} sublabel="man-days" />
          <MetricCard label="Total FTE (current)" value={totalCurrentFTE.toFixed(2)} sublabel="people" />
          <MetricCard
            label="Total FTE (forecast)"
            value={totalForecastFTE.toFixed(2)}
            sublabel="people"
            delta={Math.abs(fteDelta) > 0.01 ? fteDelta : null}
          />
          <MetricCard label="Project count" value={projects.length} sublabel="active projects" />
        </div>

        <div className="border border-gray-200 rounded-lg p-5 mb-8 bg-white">
          <div className="flex justify-between items-baseline mb-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Effort weight % — current vs forecast
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Drag the top edge of any dashed bar to reallocate forecast weight. Projects auto-promote into the top 10 if their forecast grows; use the pin in the table to force any project into the chart.
              </p>
            </div>
            <div className="flex gap-4 text-xs text-gray-600">
              <LegendItem color={ING_ORANGE} label="Current (top 10)" />
              <LegendItem color={ING_LIGHT} label="Current (Other)" />
              <LegendItem dashed label="Forecast (drag)" />
              <LegendItem dot label="Current FTE" />
              <LegendItem orangeDot label="Forecast FTE" />
            </div>
          </div>
          <div style={{ height: 420 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 30, right: 20, left: 10, bottom: 70 }}
                barCategoryGap="18%"
              >
                <XAxis
                  dataKey="name"
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                  height={80}
                  tick={{ fontSize: 11, fill: '#374151' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, Math.ceil(maxBarValue)]}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <ReferenceLine
                  x={chartData[chartData.length - 2]?.name}
                  stroke="#9ca3af"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                  ifOverflow="visible"
                  position="end"
                />
                <Bar
                  dataKey="forecast"
                  shape={<ForecastBarShape />}
                  background={{ fill: 'transparent' }}
                  isAnimationActive={false}
                >
                  <LabelList dataKey="forecastFte" content={<ForecastFteLabel />} />
                </Bar>
                <Bar dataKey="current" isAnimationActive={false} maxBarSize={50}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.isOther ? ING_LIGHT : ING_ORANGE} />
                  ))}
                  <LabelList dataKey="fte" content={<FteLabel />} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-gray-200 rounded-lg p-5 mb-8" style={{ backgroundColor: '#FAFAFA' }}>
          <h2 className="text-base font-semibold text-gray-900 mb-1">
            What's inside <span style={{ color: ING_ORANGE }}>Other ({others.length})</span>
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            Aggregated weight: {totalCurrentEffort > 0 ? ((otherCurrentEffort / totalCurrentEffort) * 100).toFixed(2) : '0.00'}% · {otherCurrentFTE.toFixed(2)} FTE
          </p>
          <div className="flex flex-wrap gap-2">
            {others.length === 0 && (
              <span className="text-sm text-gray-400 italic">No projects in Other.</span>
            )}
            {others.map(p => {
              const wt = totalCurrentEffort > 0 ? (p.currentEffort / totalCurrentEffort) * 100 : 0;
              return (
                <div
                  key={p.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border"
                  style={{ borderColor: ING_LIGHT, backgroundColor: '#fff' }}
                >
                  <span className="font-medium text-gray-900">{p.name}</span>
                  <span className="text-gray-500">·</span>
                  <span style={{ color: ING_ORANGE }} className="font-semibold">{wt.toFixed(2)}%</span>
                  <span className="text-gray-500">·</span>
                  <span className="text-gray-600">{p.currentFTE.toFixed(2)} FTE</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-4 items-center">
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-md transition-colors"
            style={{ backgroundColor: ING_ORANGE }}
          >
            <Plus size={16} /> Add project
          </button>
          <button
            onClick={copyCurrentToForecast}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border transition-colors hover:bg-gray-50"
            style={{ borderColor: ING_ORANGE, color: ING_ORANGE }}
          >
            Copy current → forecast
          </button>
          <button
            onClick={exportJSON}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border transition-colors hover:bg-gray-50"
            style={{ borderColor: ING_ORANGE, color: ING_ORANGE }}
          >
            <Download size={16} /> Download JSON
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-gray-300 text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Upload size={16} /> Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={importJSON}
            className="hidden"
          />
          <button
            onClick={resetToOriginal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-gray-300 text-gray-700 transition-colors hover:bg-gray-50"
          >
            <RotateCcw size={14} /> Reset to original
          </button>
          <div className="ml-auto flex items-center gap-1.5 text-xs text-gray-500">
            <Save size={12} />
            {storageStatus === 'loading' && 'Loading…'}
            {storageStatus === 'saving' && 'Saving…'}
            {storageStatus === 'saved' && 'Saved locally'}
            {storageStatus === 'error' && <span className="text-red-600">Save failed</span>}
          </div>
        </div>

        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead style={{ backgroundColor: '#F9FAFB' }}>
              <tr className="text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">
                <th className="px-3 py-3">Project</th>
                <th className="px-3 py-3 text-right">Current effort</th>
                <th className="px-3 py-3 text-right">Weight %</th>
                <th className="px-3 py-3 text-right">FTE</th>
                <th className="px-3 py-3 text-right">Forecast effort</th>
                <th className="px-3 py-3 text-right">Forecast weight %</th>
                <th className="px-3 py-3 text-right">Forecast FTE</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {projects.map(p => {
                const isTop10 = top10Ids.has(p.id);
                const wt = totalCurrentEffort > 0 ? (p.currentEffort / totalCurrentEffort) * 100 : 0;
                const fwt = totalForecastEffort > 0 ? (p.forecastEffort / totalForecastEffort) * 100 : 0;
                const wtDelta = fwt - wt;
                return (
                  <tr
                    key={p.id}
                    className="border-t border-gray-100"
                    style={{ backgroundColor: isTop10 ? ING_TINT : '#fff' }}
                  >
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded"
                          style={{
                            backgroundColor: isTop10 ? ING_ORANGE : '#E5E7EB',
                            color: isTop10 ? '#fff' : '#4B5563',
                          }}
                        >
                          {p.pinned && <Pin size={9} fill="currentColor" />}
                          {isTop10 ? 'TOP 10' : 'OTHER'}
                        </span>
                        <span className="font-medium text-gray-900">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        value={p.currentEffort}
                        onChange={(e) => updateProject(p.id, 'currentEffort', Number(e.target.value))}
                        className="w-24 text-right px-2 py-1 border border-gray-200 rounded text-sm focus:outline-none focus:border-orange-400"
                      />
                    </td>
                    <td className="px-3 py-2 text-right text-gray-600">{wt.toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right text-gray-700 font-medium">{p.currentFTE.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        value={p.forecastEffort}
                        onChange={(e) => updateProject(p.id, 'forecastEffort', Number(e.target.value))}
                        className="w-24 text-right px-2 py-1 border rounded text-sm focus:outline-none"
                        style={{ borderColor: '#FCA5A5', backgroundColor: '#FEF2F2', color: '#991B1B' }}
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span className="text-gray-700">{fwt.toFixed(2)}%</span>
                      {Math.abs(wtDelta) > 0.01 && (
                        <span
                          className="ml-1 text-[10px] font-semibold"
                          style={{ color: wtDelta > 0 ? '#059669' : '#DC2626' }}
                        >
                          {wtDelta > 0 ? '▲' : '▼'}{Math.abs(wtDelta).toFixed(2)}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-medium" style={{ color: '#991B1B' }}>
                      {p.forecastFTE.toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => togglePin(p.id)}
                          className="transition-colors"
                          style={{ color: p.pinned ? ING_ORANGE : '#9CA3AF' }}
                          title={p.pinned ? 'Unpin from chart' : 'Pin to chart top 10'}
                        >
                          {p.pinned ? <Pin size={15} fill={ING_ORANGE} /> : <Pin size={15} />}
                        </button>
                        <button
                          onClick={() => deleteProject(p.id)}
                          className="text-gray-400 hover:text-red-600 transition-colors"
                          title="Delete project"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-gray-300 font-semibold" style={{ backgroundColor: '#F9FAFB' }}>
                <td className="px-3 py-2 text-gray-900">Total</td>
                <td className="px-3 py-2 text-right">{Math.round(totalCurrentEffort).toLocaleString()}</td>
                <td className="px-3 py-2 text-right">100.00%</td>
                <td className="px-3 py-2 text-right">{totalCurrentFTE.toFixed(2)}</td>
                <td className="px-3 py-2 text-right">{Math.round(totalForecastEffort).toLocaleString()}</td>
                <td className="px-3 py-2 text-right">100.00%</td>
                <td className="px-3 py-2 text-right">{totalForecastFTE.toFixed(2)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Add project</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Project name</label>
                <input
                  type="text"
                  value={newProj.name}
                  onChange={(e) => setNewProj({ ...newProj, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-orange-400"
                  placeholder="e.g. New Initiative"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Current effort (man-days)</label>
                <input
                  type="number"
                  value={newProj.currentEffort}
                  onChange={(e) => setNewProj({ ...newProj, currentEffort: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-orange-400"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Forecast effort (man-days)</label>
                <input
                  type="number"
                  value={newProj.forecastEffort}
                  onChange={(e) => setNewProj({ ...newProj, forecastEffort: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-orange-400"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={addProject}
                className="px-4 py-2 text-sm font-medium text-white rounded"
                style={{ backgroundColor: ING_ORANGE }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value, sublabel, delta }) {
  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white">
      <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</div>
      <div className="flex items-baseline gap-2 mt-1">
        <div className="text-2xl font-semibold text-gray-900">{value}</div>
        {delta !== null && delta !== undefined && (
          <div
            className="flex items-center gap-0.5 text-xs font-semibold"
            style={{ color: delta > 0 ? '#059669' : '#DC2626' }}
          >
            {delta > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(delta).toFixed(2)}
          </div>
        )}
      </div>
      <div className="text-xs text-gray-400 mt-0.5">{sublabel}</div>
    </div>
  );
}

function LegendItem({ color, label, dashed, dot, orangeDot }) {
  return (
    <div className="flex items-center gap-1.5">
      {dot ? (
        <div className="w-2 h-2 rounded-full bg-black" />
      ) : orangeDot ? (
        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#FD6200', boxShadow: '0 0 0 1px #fff, 0 0 0 2px #FD6200' }} />
      ) : dashed ? (
        <div
          className="w-4 h-3 border"
          style={{ borderColor: '#FD6200', borderStyle: 'dashed', borderWidth: 1.5 }}
        />
      ) : (
        <div className="w-4 h-3 rounded-sm" style={{ backgroundColor: color }} />
      )}
      <span>{label}</span>
    </div>
  );
}
