import {
  useGetLatestInsight,
  getGetLatestInsightQueryKey,
  useGetWeeklySummary,
  getGetWeeklySummaryQueryKey,
  useGenerateInsight,
  getListInsightsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  ReferenceLine,
} from "recharts";
import { Sparkles, TrendingDown, TrendingUp, Lightbulb, Target, TreePine } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";

export default function InsightsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: latestInsight, isLoading: loadingInsight } = useGetLatestInsight({
    query: { queryKey: getGetLatestInsightQueryKey() },
  });

  const { data: weeklySummary, isLoading: loadingWeekly } = useGetWeeklySummary({
    query: { queryKey: getGetWeeklySummaryQueryKey() },
  });

  const generateInsight = useGenerateInsight();

  const handleGenerate = () => {
    generateInsight.mutate(undefined,
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetLatestInsightQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListInsightsQueryKey() });
          toast({ title: "AI Insight Generated", description: "Your personalized carbon analysis is ready." });
        },
        onError: () => {
          toast({ title: "Error", description: "Could not generate insight.", variant: "destructive" });
        },
      }
    );
  };

  const chartData = weeklySummary?.map((w) => ({
    week: w.weekStartDate.slice(5), // MM-DD
    co2: w.totalCo2Kg,
  })) ?? [];

  const budgetLine = user?.weeklyBudgetKg ?? 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">AI Insights</h1>
          <p className="text-muted-foreground mt-1">Personalized analysis powered by Gemini.</p>
        </div>
        <Button
          onClick={handleGenerate}
          disabled={generateInsight.isPending}
          data-testid="button-generate-insight"
          className="gap-2"
        >
          <Sparkles className="w-4 h-4" />
          {generateInsight.isPending ? "Analyzing..." : "Generate Insight"}
        </Button>
      </div>

      {/* Latest Insight Card */}
      {loadingInsight ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : latestInsight ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-card/50 backdrop-blur-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 opacity-5 p-8 pointer-events-none">
              <Sparkles className="w-32 h-32" />
            </div>
            <CardHeader>
              <div className="flex items-center gap-2 text-primary text-sm font-medium uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                AI Analysis — Week of {latestInsight.weekStartDate}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-foreground text-lg leading-relaxed">{latestInsight.insightText}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/30 border border-border/50">
                  <Target className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Primary Driver</div>
                    <div className="text-sm font-medium text-foreground">{latestInsight.primaryDriver}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/30 border border-border/50">
                  <Lightbulb className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Suggested Action</div>
                    <div className="text-sm font-medium text-foreground">{latestInsight.suggestedAction}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/30 border border-border/50">
                  <TreePine className="w-5 h-5 text-green-500 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Annual Potential</div>
                    <div className="text-sm font-medium text-foreground">
                      -{latestInsight.projectedSavingKgYear.toFixed(0)} kg/year
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 pt-2 border-t border-border/30">
                <div className="text-sm text-muted-foreground">
                  This week: <span className="text-foreground font-medium">{latestInsight.totalCo2KgForWeek?.toFixed(1)} kg</span>
                </div>
                {latestInsight.deltaFromPrevWeek != null && (
                  <div className={`flex items-center gap-1 text-sm font-medium ${latestInsight.deltaFromPrevWeek > 0 ? "text-destructive" : "text-primary"}`}>
                    {latestInsight.deltaFromPrevWeek > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    {Math.abs(latestInsight.deltaFromPrevWeek).toFixed(1)}% vs last week
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <Card className="border-border/50 bg-card/50">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Sparkles className="w-12 h-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">No insights yet. Generate your first AI analysis.</p>
            <Button onClick={handleGenerate} className="mt-4 gap-2" disabled={generateInsight.isPending}>
              <Sparkles className="w-4 h-4" />
              Generate Now
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Weekly Trend Chart */}
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Weekly Trend</CardTitle>
          <CardDescription>8-week CO2e history vs your budget</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingWeekly ? (
            <Skeleton className="h-56 w-full" />
          ) : chartData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "0.5rem",
                      color: "hsl(var(--foreground))",
                      fontSize: "13px",
                    }}
                    formatter={(v: number) => [`${v.toFixed(2)} kg`, "CO2e"]}
                  />
                  <ReferenceLine y={budgetLine} stroke="hsl(var(--primary))" strokeDasharray="4 4" strokeOpacity={0.6} label={{ value: `Budget: ${budgetLine}kg`, fill: "hsl(var(--primary))", fontSize: 11, position: "right" }} />
                  <Line
                    type="monotone"
                    dataKey="co2"
                    stroke="hsl(var(--chart-2))"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "hsl(var(--chart-2))", strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-muted-foreground text-sm">
              Log activities to see your weekly trend.
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
