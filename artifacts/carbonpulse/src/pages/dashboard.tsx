import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { 
  useGetDashboardSummary, 
  getGetDashboardSummaryQueryKey,
  useGetStreak,
  getGetStreakQueryKey 
} from "@workspace/api-client-react";
import { Activity, Flame, TrendingDown, TrendingUp, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const CATEGORY_COLORS = {
  TRANSPORT: "hsl(var(--chart-1))",
  FOOD: "hsl(var(--chart-2))",
  ENERGY: "hsl(var(--chart-3))",
  SHOPPING: "hsl(var(--chart-4))",
  WASTE: "hsl(var(--chart-5))",
};

export default function DashboardPage() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() }
  });

  const { data: streak, isLoading: isLoadingStreak } = useGetStreak({
    query: { queryKey: getGetStreakQueryKey() }
  });

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  if (isLoadingSummary || isLoadingStreak) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!summary || !streak) return null;

  const budgetPercentage = Math.min(100, Math.round((summary.thisWeekCo2Kg / summary.weeklyBudgetKg) * 100));
  const budgetColor = budgetPercentage > 100 ? "hsl(var(--destructive))" : "hsl(var(--primary))";

  const budgetData = [{
    name: "Budget",
    value: budgetPercentage,
    fill: budgetColor,
  }];

  return (
    <motion.div 
      className="space-y-8"
      variants={container}
      initial="hidden"
      animate="show"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <motion.h1 variants={item} className="text-3xl font-serif font-bold text-foreground">
            Cockpit
          </motion.h1>
          <motion.p variants={item} className="text-muted-foreground mt-1">
            Your real-time environmental impact dashboard.
          </motion.p>
        </div>
        <motion.div variants={item}>
          <Button asChild size="lg" className="w-full md:w-auto font-medium">
            <Link href="/log">Log Activity</Link>
          </Button>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Pulse */}
        <motion.div variants={item}>
          <Card className="h-full border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
              <Activity className="w-24 h-24" />
            </div>
            <CardHeader>
              <CardTitle className="text-lg">Today's Pulse</CardTitle>
              <CardDescription>CO2 emissions for today</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-bold tracking-tighter text-foreground">
                  {summary.todayCo2Kg.toFixed(1)}
                </span>
                <span className="text-muted-foreground font-medium">kg</span>
              </div>
              
              {summary.trendVsLastWeek !== undefined && (
                <div className={`mt-4 flex items-center gap-1.5 text-sm font-medium ${summary.trendVsLastWeek > 0 ? "text-destructive" : "text-primary"}`}>
                  {summary.trendVsLastWeek > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  <span>{Math.abs(summary.trendVsLastWeek)}% vs last week</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Weekly Budget */}
        <motion.div variants={item}>
          <Card className="h-full border-border/50 bg-card/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex justify-between items-center">
                <span>Weekly Budget</span>
                {budgetPercentage > 100 && <AlertTriangle className="w-5 h-5 text-destructive" />}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center">
              <div className="h-[140px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart 
                    cx="50%" 
                    cy="50%" 
                    innerRadius="70%" 
                    outerRadius="100%" 
                    barSize={15} 
                    data={budgetData} 
                    startAngle={90} 
                    endAngle={-270}
                  >
                    <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                    <RadialBar
                      background={{ fill: 'var(--muted)' }}
                      dataKey="value"
                      cornerRadius={10}
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-bold text-foreground">{budgetPercentage}%</span>
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">Used</span>
                </div>
              </div>
              <div className="text-center mt-2 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{summary.thisWeekCo2Kg.toFixed(1)}</span> / {summary.weeklyBudgetKg} kg
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Streak & Badges */}
        <motion.div variants={item}>
          <Card className="h-full border-border/50 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg">Momentum</CardTitle>
              <CardDescription>Stay under budget</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-6">
                <div className={`p-4 rounded-xl ${streak.currentStreak > 0 ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                  <Flame className="w-8 h-8" />
                </div>
                <div>
                  <div className="text-3xl font-bold text-foreground flex items-baseline gap-1">
                    {streak.currentStreak} <span className="text-base font-normal text-muted-foreground">days</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Longest: {streak.longestStreak} days
                  </div>
                </div>
              </div>
              
              {streak.badges && streak.badges.length > 0 && (
                <div>
                  <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">Recent Badges</div>
                  <div className="flex flex-wrap gap-2">
                    {streak.badges.map(badge => (
                      <span key={badge} className="px-2.5 py-1 rounded-md text-xs font-medium bg-secondary/50 border border-secondary text-secondary-foreground">
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Category Breakdown */}
        <motion.div variants={item} className="md:col-span-1">
          <Card className="h-full border-border/50 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg">Category Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {summary.categoryBreakdown && summary.categoryBreakdown.length > 0 ? (
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={summary.categoryBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="totalCo2Kg"
                        stroke="none"
                      >
                        {summary.categoryBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.category as keyof typeof CATEGORY_COLORS] || "hsl(var(--muted))"} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-4 space-y-2">
                    {summary.categoryBreakdown.slice(0, 4).map(cat => (
                      <div key={cat.category} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat.category as keyof typeof CATEGORY_COLORS] || "hsl(var(--muted))" }} />
                          <span className="capitalize">{cat.category.toLowerCase()}</span>
                        </div>
                        <span className="font-medium">{cat.totalCo2Kg.toFixed(1)} kg</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm py-12">
                  No data for this period
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Activities */}
        <motion.div variants={item} className="md:col-span-2">
          <Card className="h-full border-border/50 bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Recent Activities</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/log">View All</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {summary.recentActivities.length > 0 ? (
                <div className="space-y-4">
                  {summary.recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center">
                          <Activity className="w-5 h-5 text-secondary-foreground" />
                        </div>
                        <div>
                          <div className="font-medium text-foreground capitalize">{activity.subcategory.replace(/_/g, ' ').toLowerCase()}</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(activity.loggedAt).toLocaleDateString()} • {activity.quantity} {activity.unit}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-foreground">
                          {(activity.co2Grams / 1000).toFixed(2)} kg
                        </div>
                        <div className="text-xs text-muted-foreground uppercase">{activity.category}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Activity className="w-12 h-12 mx-auto opacity-20 mb-4" />
                  <p>No recent activities.</p>
                  <Button variant="link" className="mt-2 text-primary" asChild>
                    <Link href="/log">Log your first activity</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
