import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useVerifyToken } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Globe2 } from "lucide-react";
import { motion } from "framer-motion";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const { setUser } = useAuth();
  const [, setLocation] = useLocation();
  
  const verifyToken = useVerifyToken();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    verifyToken.mutate(
      {
        data: {
          firebaseToken: "mock-token-for-design-task",
          email,
          displayName: email.split("@")[0],
        },
      },
      {
        onSuccess: (user) => {
          setUser(user);
          setLocation("/");
        },
      }
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Abstract background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/30 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-16 h-16 bg-card rounded-2xl flex items-center justify-center mb-6 shadow-xl border border-border">
            <Globe2 className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-foreground mb-2 tracking-tight">
            CarbonPulse
          </h1>
          <p className="text-muted-foreground">
            Precision carbon intelligence for your daily life.
          </p>
        </div>

        <div className="bg-card/50 backdrop-blur-xl border border-border/50 rounded-xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-background/50"
              />
            </div>
            
            <Button
              type="submit"
              className="w-full h-11 text-base font-medium"
              disabled={verifyToken.isPending}
            >
              {verifyToken.isPending ? "Connecting..." : "Enter Cockpit"}
            </Button>
          </form>
          
          <p className="mt-6 text-xs text-center text-muted-foreground/70">
            For this preview, any email address will work.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
