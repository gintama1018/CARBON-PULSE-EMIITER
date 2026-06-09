import {
  useGetCommunityBenchmark,
  getGetCommunityBenchmarkQueryKey,
  useGetCommunityTrends,
  getGetCommunityTrendsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Globe2, Users, Award } from "lucide-react";

const REGION_LABELS: Record<string, string> = {
  IN: "India",
  US: "United States",
  EU: "European Union",
  AU: "Australia",
};

function PercentileGauge({ percentile }: { percentile: number }) {
  const angle = (percentile / 100) * 180 - 90; // -90 = left, 90 = right

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative w-64 h-32 overflow-hidden">
        {/* Background arc */}
        <svg viewBox="0 0 200 100" className="w-full h-full">
          {/* Grey track */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="18"
            strokeLinecap="round"
          />
          {/* Color fill based on percentile */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={percentile >= 75 ? "hsl(var(--chart-2))" : percentile >= 50 ? "hsl(var(--chart-1))" : "hsl(var(--destructive))"}
            strokeWidth="18"
            strokeLinecap="round"
            strokeDasharray={`${(percentile / 100) * 251} 251`}
          />
          {/* Needle */}
          <g transform={`rotate(${angle}, 100, 100)`}>
            <line x1="100" y1="100" x2="100" y2="25" stroke="hsl(var(--foreground))" strokeWidth="2" strokeLinecap="round" />
            <circle cx="100" cy="100" r="5" fill="hsl(var(--foreground))" />
          </g>
          {/* Labels */}
          <text x="15" y="118" fontSize="9" fill="hsl(var(--muted-foreground))">High</text>
          <text x="165" y="118" fontSize="9" fill="hsl(var(--muted-foreground))">Low</text>
        </svg>
      </div>
      <div className="text-center -mt-2">
        <div className="text-4xl font-bold text-foreground">{percentile}th</div>
        <div className="text-sm text-muted-foreground mt-1">percentile (lower carbon)</div>
      </div>
    </div>
  );
}

export default function CommunityPage() {
  const { data: benchmark, isLoading: loadingBenchmark } = useGetCommunityBenchmark({
    query: { queryKey: getGetCommunityBenchmarkQueryKey() },
  });

  const { data: trends, isLoading: loadingTrends } = useGetCommunityTrends({
    query: { queryKey: getGetCommunityTrendsQueryKey() },
  });

  const trendData = trends?.map((t) => ({
    date: t.date?.slice(5) ?? "",
    avg: t.avgCo2Kg,
  })) ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Community</h1>
        <p className="text-muted-foreground mt-1">See how you compare to other CarbonPulse users.</p>
      </div>

      {loadingBenchmark ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : benchmark ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* Percentile gauge */}
          <Card className="border-border/50 bg-card/50 col-span-full md:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                Your Ranking
              </CardTitle>
              <CardDescription>
                {REGION_LABELS[benchmark.region] ?? benchmark.region} · {benchmark.totalUsers} active users
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center pb-6">
              <PercentileGauge percentile={benchmark.percentile} />
              {benchmark.badge && (
                <div className="mt-4 px-4 py-2 rounded-full bg-primary/10 border border-primary/30 text-primary text-sm font-medium">
                  {benchmark.badge}
                </div>
              )}
              <p className="text-muted-foreground text-sm mt-3 text-center max-w-xs">
                You emit less CO2 than{" "}
                <span className="text-foreground font-medium">{benchmark.percentile}%</span> of users in your region.
              </p>
            </CardContent>
          </Card>

          {/* Stats */}
          <div className="space-y-4">
            <Card className="border-border/50 bg-card/50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-secondary/50">
                    <Globe2 className="w-6 h-6 text-secondary-foreground" />
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">Your This Week</div>
                    <div className="text-2xl font-bold text-foreground">
                      {benchmark.userWeeklyKg.toFixed(1)}{" "}
                      <span className="text-base font-normal text-muted-foreground">kg</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-muted">
                    <Users className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">Region Average</div>
                    <div className="text-2xl font-bold text-foreground">
                      {benchmark.regionAvgKg.toFixed(1)}{" "}
                      <span className="text-base font-normal text-muted-foreground">kg</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Savings vs average */}
            <Card className={`border-border/50 ${benchmark.userWeeklyKg < benchmark.regionAvgKg ? "bg-primary/5 border-primary/20" : "bg-card/50"}`}>
              <CardContent className="pt-6">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                  {benchmark.userWeeklyKg < benchmark.regionAvgKg ? "Saving vs average" : "Over average"}
                </div>
                <div className={`text-2xl font-bold ${benchmark.userWeeklyKg < benchmark.regionAvgKg ? "text-primary" : "text-destructive"}`}>
                  {Math.abs(benchmark.userWeeklyKg - benchmark.regionAvgKg).toFixed(1)} kg/week
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {Math.abs((benchmark.userWeeklyKg - benchmark.regionAvgKg) * 52).toFixed(0)} kg/year potential
                </div>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      ) : (
        <Card className="border-border/50 bg-card/50">
          <CardContent className="py-12 text-center text-muted-foreground">
            Log activities to see your community ranking.
          </CardContent>
        </Card>
      )}

      {/* Community trend */}
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Community Trend</CardTitle>
          <CardDescription>30-day average CO2e across all users</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingTrends ? (
            <Skeleton className="h-52 w-full" />
          ) : trendData.length > 0 ? (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "0.5rem",
                      color: "hsl(var(--foreground))",
                      fontSize: "13px",
                    }}
                    formatter={(v: number) => [`${v.toFixed(2)} kg`, "Avg CO2e"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="avg"
                    stroke="hsl(var(--chart-3))"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">
              Not enough community data yet.
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
