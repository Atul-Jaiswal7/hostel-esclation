"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

type AuthMode = "login" | "signup"

export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [mode, setMode] = useState<AuthMode>("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [otp, setOtp] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [isSendingReset, setIsSendingReset] = useState(false)

  useEffect(() => {
    const checkSession = async () => {
      const response = await fetch("/api/auth/me", { credentials: "include" })
      const result = await response.json().catch(() => ({ user: null }))
      if (result.user) {
        router.replace("/dashboard")
        return
      }
      setIsCheckingAuth(false)
    }

    void checkSession()
  }, [router])

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault()
    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || "Login failed")
      }
      toast({ title: "Login Successful", description: "Redirecting to your dashboard..." })
      router.replace("/dashboard")
    } catch (error) {
      toast({
        title: "Login Failed",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendOtp = async () => {
    if (!email) {
      toast({ title: "Email Required", description: "Please enter your email address first.", variant: "destructive" })
      return
    }
    if (!fullName) {
      toast({ title: "Name Required", description: "Please enter your full name first.", variant: "destructive" })
      return
    }
    if (!password) {
      toast({ title: "Password Required", description: "Please enter a password first.", variant: "destructive" })
      return
    }

    setIsSendingOtp(true)
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ fullName, email, password }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || "Failed to send verification code")
      }
      toast({
        title: "OTP Sent",
        description: "We sent an OTP to your email address. Please enter it to complete signup.",
      })
    } catch (error) {
      toast({
        title: "Failed to send OTP",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      })
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleSignupAndVerify = async (event: FormEvent) => {
    event.preventDefault()
    if (!otp) {
      toast({ title: "OTP Required", description: "Please click 'Send OTP' and enter the code to verify your email.", variant: "destructive" })
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, otp }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || "OTP verification failed")
      }
      toast({ title: "Email Verified", description: "Logging you in..." })
      
      // Auto login after verification
      const loginResponse = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      })
      const loginResult = await loginResponse.json()
      if (!loginResponse.ok) {
        throw new Error(loginResult.error || "Login failed")
      }
      router.replace("/dashboard")
    } catch (error) {
      toast({
        title: "Signup Failed",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    if (!email) {
      toast({ title: "Email Required", description: "Please enter your email address first.", variant: "destructive" })
      return
    }

    setIsSendingReset(true)
    try {
      const response = await fetch("/api/auth/request-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || "Failed to send reset email")
      }
      toast({ title: "Reset Email Sent", description: "Check your email for a password reset link." })
      setShowForgotPassword(false)
    } catch (error) {
      toast({
        title: "Reset Failed",
        description: error instanceof Error ? error.message : "Failed to send reset email",
        variant: "destructive",
      })
    } finally {
      setIsSendingReset(false)
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>Hostel Escalation System</CardTitle>
          <CardDescription>
            {mode === "login" 
              ? "Sign in to access your complaints dashboard." 
              : "Students can register, verify by OTP, and log complaints directly."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">Email</Label>
                <Input 
                  id="login-email" 
                  type="email" 
                  placeholder="your.email@example.com" 
                  required 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  disabled={isLoading} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password">Password</Label>
                <Input 
                  id="login-password" 
                  type="password" 
                  placeholder="password" 
                  required 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  disabled={isLoading} 
                />
              </div>
              
              {showForgotPassword && (
                <div className="p-3 bg-muted rounded-md space-y-2">
                  <p className="text-sm text-muted-foreground">Enter your email above and we’ll send a reset link.</p>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={handleForgotPassword} 
                    disabled={isSendingReset || !email} 
                    className="w-full"
                  >
                    {isSendingReset && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                    Send Reset Link
                  </Button>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign In
              </Button>

              <div className="flex justify-between items-center mt-4">
                <Button 
                  type="button" 
                  variant="link" 
                  className="p-0 h-auto text-sm" 
                  onClick={() => {
                    setMode("signup")
                    setShowForgotPassword(false)
                  }}
                >
                  Sign Up
                </Button>
                <Button 
                  type="button" 
                  variant="link" 
                  className="p-0 h-auto text-sm" 
                  onClick={() => setShowForgotPassword(!showForgotPassword)}
                >
                  Forgot Password?
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignupAndVerify} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full-name">Full Name</Label>
                <Input 
                  id="full-name" 
                  placeholder="Rahul Sharma" 
                  required 
                  value={fullName} 
                  onChange={(e) => setFullName(e.target.value)} 
                  disabled={isLoading} 
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <div className="flex gap-2">
                    <Input 
                      id="signup-email" 
                      type="email" 
                      placeholder="rahul.sharma@manit.ac.in" 
                      required 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)} 
                      disabled={isLoading} 
                      className="min-w-0 flex-1"
                    />
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={handleSendOtp} 
                      disabled={isLoading || isSendingOtp || !email} 
                      className="shrink-0 text-xs px-2"
                    >
                      {isSendingOtp ? <Loader2 className="h-3 w-3 animate-spin" /> : "Send OTP"}
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="otp">OTP</Label>
                  <Input 
                    id="otp" 
                    inputMode="numeric" 
                    placeholder="123456" 
                    required 
                    value={otp} 
                    onChange={(e) => setOtp(e.target.value)} 
                    disabled={isLoading} 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input 
                  id="signup-password" 
                  type="password" 
                  required 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  disabled={isLoading} 
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign Up
              </Button>

              <div className="flex justify-start mt-4">
                <Button 
                  type="button" 
                  variant="link" 
                  className="p-0 h-auto text-sm" 
                  onClick={() => setMode("login")}
                >
                  Already have an account? Sign In
                </Button>
              </div>
            </form>
          )}
        </CardContent>

        <CardFooter className="text-xs text-muted-foreground justify-center">
          Students can create accounts themselves. Staff and admins continue to sign in with existing credentials.
        </CardFooter>
      </Card>
    </div>
  )
}
