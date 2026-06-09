import { useState } from "react";
import {
  useListGoals,
  getListGoalsQueryKey,
  useCreateGoal,
  useUpdateGoal,
  useDeleteGoal,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { Target, Plus, Trash2, CheckCircle2, Circle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = [
  { value: "ALL", label: "All Categories" },
  { value: "TRANSPORT", label: "Transport" },
  { value: "FOOD", label: "Food" },
  { value: "ENERGY", label: "Energy" },
  { value: "SHOPPING", label: "Shopping" },
  { value: "WASTE", label: "Waste" },
];

export default function GoalsPage() {
  const [showForm, setShowForm] = useState(false);
  const [targetKg, setTargetKg] = useState("");
  const [category, setCategory] = useState("ALL");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: goals, isLoading } = useListGoals({
    query: { queryKey: getListGoalsQueryKey() },
  });

  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();

  const today = new Date().toISOString().split("T")[0]!;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetKg) return;
    createGoal.mutate(
      {
        data: {
          targetKgPerWeek: parseFloat(targetKg),
          category: category === "ALL" ? undefined : category,
          startDate: today,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
          setShowForm(false);
          setTargetKg("");
          setCategory("ALL");
          toast({ title: "Goal created" });
        },
        onError: () => {
          toast({ title: "Error creating goal", variant: "destructive" });
        },
      }
    );
  };

  const handleToggle = (id: string, isActive: boolean) => {
    updateGoal.mutate(
      { id, data: { isActive: !isActive } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
        },
      }
    );
  };

  const handleDelete = (id: string) => {
    deleteGoal.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGoalsQueryKey() });
          toast({ title: "Goal removed" });
        },
      }
    );
  };

  const active = goals?.filter((g) => g.isActive) ?? [];
  const archived = goals?.filter((g) => !g.isActive) ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8 max-w-2xl mx-auto"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Goals</h1>
          <p className="text-muted-foreground mt-1">Set weekly carbon reduction targets.</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)} className="gap-2" data-testid="button-new-goal">
          <Plus className="w-4 h-4" />
          New Goal
        </Button>
      </div>

      {/* Create form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border-primary/30 bg-primary/5">
              <CardHeader>
                <CardTitle className="text-base">New Goal</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreate} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="targetKg">Weekly Target (kg CO2e)</Label>
                      <Input
                        id="targetKg"
                        type="number"
                        min="1"
                        step="0.5"
                        placeholder="e.g. 80"
                        value={targetKg}
                        onChange={(e) => setTargetKg(e.target.value)}
                        required
                        data-testid="input-goal-target"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="goalCategory">Category</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger id="goalCategory" data-testid="select-goal-category">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map((c) => (
                            <SelectItem key={c.value} value={c.value}>
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Button type="submit" disabled={createGoal.isPending} data-testid="button-create-goal">
                      {createGoal.isPending ? "Creating..." : "Create Goal"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active goals */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : active.length > 0 ? (
        <div className="space-y-4">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Active Goals</div>
          <AnimatePresence>
            {active.map((goal) => {
              const progress = (goal as any).progress as number | null ?? 0;
              const isOver = progress > 100;
              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  data-testid={`goal-card-${goal.id}`}
                >
                  <Card className="border-border/50 bg-card/50">
                    <CardContent className="pt-5 space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-medium text-foreground">
                            {goal.targetKgPerWeek} kg/week
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {goal.category ? `${goal.category} only` : "All categories"} · since {goal.startDate}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggle(goal.id, goal.isActive)}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                            data-testid={`button-toggle-goal-${goal.id}`}
                          >
                            <CheckCircle2 className="w-5 h-5 text-primary" />
                          </button>
                          <button
                            onClick={() => handleDelete(goal.id)}
                            className="text-muted-foreground hover:text-destructive transition-colors"
                            data-testid={`button-delete-goal-${goal.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>This week</span>
                          <span className={isOver ? "text-destructive" : "text-foreground"}>
                            {Math.round(progress)}%
                          </span>
                        </div>
                        <Progress
                          value={Math.min(progress, 100)}
                          className={isOver ? "[&>div]:bg-destructive" : "[&>div]:bg-primary"}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <Card className="border-border/50 bg-card/50">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Target className="w-10 h-10 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">No active goals yet.</p>
            <Button variant="link" className="text-primary mt-2" onClick={() => setShowForm(true)}>
              Create your first goal
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Archived goals */}
      {archived.length > 0 && (
        <div className="space-y-4">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Archived</div>
          {archived.map((goal) => (
            <Card key={goal.id} className="border-border/30 bg-muted/20 opacity-60">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-foreground">{goal.targetKgPerWeek} kg/week</div>
                    <div className="text-xs text-muted-foreground">
                      {goal.category ?? "All"} · {goal.startDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggle(goal.id, goal.isActive)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Circle className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </motion.div>
  );
}
