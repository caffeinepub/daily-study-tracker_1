import { Button } from "@/components/ui/button";
import { BarChart3, BookOpen, Clock, Loader2, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

const features = [
  { icon: Clock, label: "Live session timer" },
  { icon: BookOpen, label: "Multi-subject tracking" },
  { icon: BarChart3, label: "Daily progress overview" },
];

export default function LoginPage() {
  const { login, isLoggingIn } = useInternetIdentity();

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      {/* Background decoration */}
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute top-1/4 -left-32 w-96 h-96 rounded-full opacity-20"
          style={{
            background:
              "radial-gradient(circle, oklch(0.78 0.155 65 / 0.3), transparent 70%)",
          }}
        />
        <div
          className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full opacity-15"
          style={{
            background:
              "radial-gradient(circle, oklch(0.6 0.19 220 / 0.3), transparent 70%)",
          }}
        />
      </div>

      <div className="relative w-full max-w-sm">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-8"
        >
          {/* Logo */}
          <div className="text-center space-y-3">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.5, ease: "backOut" }}
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mx-auto"
              style={{
                background: "oklch(0.78 0.155 65 / 0.12)",
                border: "1.5px solid oklch(0.78 0.155 65 / 0.4)",
                boxShadow: "0 0 30px oklch(0.78 0.155 65 / 0.2)",
              }}
            >
              <BookOpen className="w-8 h-8 text-primary" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <h1 className="font-display font-bold text-3xl text-foreground tracking-tight">
                StudyTrack
              </h1>
              <p className="text-muted-foreground text-sm mt-1.5">
                Your focused study companion
              </p>
            </motion.div>
          </div>

          {/* Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="rounded-2xl p-6 space-y-6"
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px solid oklch(0.28 0.03 250)",
              boxShadow: "0 8px 40px oklch(0.1 0.02 250 / 0.6)",
            }}
          >
            <div className="space-y-2">
              <h2 className="font-display font-semibold text-lg text-foreground">
                Sign in to continue
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Track your daily study sessions, manage subjects, and review
                your learning history.
              </p>
            </div>

            {/* Features */}
            <ul className="space-y-2.5">
              {features.map(({ icon: Icon, label }, i) => (
                <motion.li
                  key={label}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.08 }}
                  className="flex items-center gap-2.5 text-sm text-muted-foreground"
                >
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
                    style={{
                      background: "oklch(0.78 0.155 65 / 0.1)",
                      border: "1px solid oklch(0.78 0.155 65 / 0.2)",
                    }}
                  >
                    <Icon className="w-3.5 h-3.5 text-primary" />
                  </div>
                  {label}
                </motion.li>
              ))}
            </ul>

            {/* Login button */}
            <Button
              className="w-full font-semibold gap-2 h-11"
              onClick={login}
              disabled={isLoggingIn}
              data-ocid="login.primary_button"
              style={{
                background: isLoggingIn ? undefined : "oklch(0.78 0.155 65)",
                color: "oklch(0.12 0.02 250)",
              }}
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Sign in with Internet Identity
                </>
              )}
            </Button>
          </motion.div>

          {/* Footer */}
          <p className="text-center text-xs text-muted-foreground">
            Secured by Internet Identity · No passwords needed
          </p>
        </motion.div>
      </div>
    </div>
  );
}
