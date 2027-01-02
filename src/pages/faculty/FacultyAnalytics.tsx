import React, { useEffect, useState } from 'react';
import { Award, BarChart3, Code2, RefreshCw } from 'lucide-react';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FacultyLayout } from '../../layouts/FacultyLayout';
import { facultyApi, type FacultyAnalytics as AnalyticsData } from '../../services/facultyApi';

const BAR_COLORS: Record<string, string> = {
  Easy: 'bg-[#8EE3C3]',
  Medium: 'bg-[#FFD13B]',
  Hard: 'bg-[#FFA033]',
};

export const FacultyAnalytics: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await facultyApi.getAnalytics();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, []);

  return (
    <FacultyLayout
      title="Cohort Analytics"
      subtitle="Insights across languages, topics, difficulty pass rates, and top performers"
      topbarActions={
        <SecondaryButton
          size="sm"
          icon={<RefreshCw className="w-4 h-4" />}
          onClick={() => void loadAnalytics()}
        >
          Refresh
        </SecondaryButton>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border-2 border-black bg-[#FFD13B] p-3.5 text-sm font-bold">
          {error}
        </div>
      )}

      {loading || !data ? (
        <div className="rounded-2xl border-2 border-black bg-white p-8 text-center text-sm font-bold neo-shadow">
          Calculating cohort analytics...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Difficulty & Language */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#FFD13B]">
                  <BarChart3 className="w-4 h-4 text-black" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold">Difficulty Pass Rates</h2>
                  <p className="text-xs font-medium text-black/65">
                    Acceptance rate by problem difficulty
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {data.byDifficulty.map((row) => (
                  <div key={row.difficulty} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>
                        {row.difficulty} ({row.questionCount} problems)
                      </span>
                      <span className="font-mono">
                        {row.passRate}% ({row.accepted}/{row.total})
                      </span>
                    </div>
                    <div className="h-4 w-full overflow-hidden rounded-full border-2 border-black bg-[#FFF9E8]">
                      <div
                        className={`h-full transition-all ${BAR_COLORS[row.difficulty] ?? 'bg-[#C8B6F0]'}`}
                        style={{ width: `${row.passRate}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#8EE3C3]">
                  <Code2 className="w-4 h-4 text-black" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold">Language Usage</h2>
                  <p className="text-xs font-medium text-black/65">
                    Submissions & pass rate across {data.totalSubmissions} runs
                  </p>
                </div>
              </div>

              {data.byLanguage.length === 0 ? (
                <p className="text-xs font-medium text-black/60">No submissions recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.byLanguage.map((row) => {
                    const share = Math.round(
                      (row.total / Math.max(1, data.totalSubmissions)) * 100
                    );
                    return (
                      <div
                        key={row.language}
                        className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3"
                      >
                        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                          <span>{row.language}</span>
                          <span className="font-mono">
                            {row.total} runs ({share}%) • {row.passRate}% pass
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full border-2 border-black bg-white">
                          <div
                            className="h-full bg-[#C8B6F0]"
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Topic Breakdown & Top Students */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
              <h2 className="font-display text-lg font-bold mb-1">Top Topics Performance</h2>
              <p className="text-xs font-medium text-black/65 mb-4">
                Most-attempted problem topics in your bank
              </p>

              {data.byTopic.length === 0 ? (
                <p className="text-xs font-medium text-black/60">No topic data yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.byTopic.map((t) => (
                    <div key={t.topic} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{t.topic}</span>
                        <span className="font-mono">
                          {t.passRate}% ({t.accepted}/{t.total})
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full border-2 border-black bg-[#FFF9E8]">
                        <div
                          className="h-full bg-[#8EE3C3]"
                          style={{ width: `${t.passRate}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {data.statusBreakdown.length > 0 && (
                <div className="mt-5 pt-4 border-t-2 border-black/15">
                  <p className="text-xs font-bold uppercase tracking-wider text-black/65 mb-2">
                    Submission Verdicts
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {data.statusBreakdown.map((st) => (
                      <div
                        key={st.status}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#FFF9E8] px-2.5 py-1 text-xs font-bold"
                      >
                        <StatusBadge status={st.status} />
                        <span className="font-mono">{st.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#FFA033]">
                  <Award className="w-4 h-4 text-black" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold">Top Performing Students</h2>
                  <p className="text-xs font-medium text-black/65">
                    Ranked by Arena Points
                  </p>
                </div>
              </div>

              {data.topStudents.length === 0 ? (
                <p className="text-xs font-medium text-black/60">No students found.</p>
              ) : (
                <div className="divide-y divide-black/15">
                  {data.topStudents.map((stu, idx) => (
                    <div
                      key={stu.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-lg border-2 border-black font-mono text-xs font-extrabold ${
                            idx === 0
                              ? 'bg-[#FFD13B]'
                              : idx === 1
                                ? 'bg-[#8EE3C3]'
                                : idx === 2
                                  ? 'bg-[#C8B6F0]'
                                  : 'bg-[#FFF9E8]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-bold">{stu.name}</p>
                          <p className="text-xs text-black/60">
                            {stu.grNumber} • {stu.department}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs font-extrabold">
                          {stu.totalScore} pts
                        </p>
                        <p className="text-[11px] font-semibold text-black/60">
                          {stu.solvedCount} solved • {stu.streakDays}d streak
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </FacultyLayout>
  );
};
