import { useState, useEffect } from "react";
import {
  useGetMe,
  getGetMeQueryKey,
  useUpdateMe,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Settings2, Globe2, User, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";

const REGIONS = [
  { value: "IN", label: "India" },
  { value: "US", label: "United States" },
  { value: "EU", label: "European Union" },
  { value: "AU", label: "Australia" },
];

export default function SettingsPage() {
  const { user: authUser, setUser: setAuthUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: me, isLoading } = useGetMe({
    query: { queryKey: getGetMeQueryKey() },
  });

  const updateMe = useUpdateMe();

  const [displayName, setDisplayName] = useState("");
  const [region, setRegion] = useState("IN");
  const [weeklyBudgetKg, setWeeklyBudgetKg] = useState("100");

  useEffect(() => {
    if (me) {
      setDisplayName(me.displayName ?? "");
      setRegion(me.region ?? "IN");
      setWeeklyBudgetKg(String(me.weeklyBudgetKg ?? 100));
    }
  }, [me]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMe.mutate(
      {
        data: {
          displayName: displayName || undefined,
          region,
          weeklyBudgetKg: parseFloat(weeklyBudgetKg),
        },
      },
      {
        onSuccess: (updated) => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          // Update auth context so header reflects changes
          if (authUser) setAuthUser({ ...authUser, ...updated });
          toast({ title: "Settings saved" });
        },
        onError: () => {
          toast({ title: "Error saving settings", variant: "destructive" });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-xl mx-auto space-y-8"
    >
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your profile and carbon targets.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="w-4 h-4" />
              Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={me?.email ?? ""}
                disabled
                className="opacity-60"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                placeholder="Your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                data-testid="input-display-name"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Globe2 className="w-4 h-4" />
              Carbon Settings
            </CardTitle>
            <CardDescription>Used to calculate emission factors and benchmarks.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="region">Region</Label>
              <Select value={region} onValueChange={setRegion}>
                <SelectTrigger id="region" data-testid="select-region">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REGIONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="budget">
                Weekly Budget{" "}
                <span className="text-muted-foreground font-normal">(kg CO2e)</span>
              </Label>
              <Input
                id="budget"
                type="number"
                min="1"
                step="0.5"
                value={weeklyBudgetKg}
                onChange={(e) => setWeeklyBudgetKg(e.target.value)}
                data-testid="input-weekly-budget"
              />
              <p className="text-xs text-muted-foreground">
                India average: ~120 kg/week · Global target (1.5°C): ~38 kg/week
              </p>
            </div>
          </CardContent>
        </Card>

        <Button
          type="submit"
          size="lg"
          className="w-full gap-2 h-12"
          disabled={updateMe.isPending}
          data-testid="button-save-settings"
        >
          <Save className="w-4 h-4" />
          {updateMe.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </form>

      <Card className="border-border/30 bg-muted/20">
        <CardContent className="pt-5">
          <div className="text-xs text-muted-foreground space-y-1">
            <p className="font-medium text-muted-foreground">Account</p>
            <p>ID: {me?.id}</p>
            <p>Member since: {me?.createdAt ? new Date(me.createdAt).toLocaleDateString() : "—"}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
