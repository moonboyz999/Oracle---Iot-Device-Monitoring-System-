import { useState } from "react";
import { signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { useApp, UserRole } from "../lib/AppContext";
import { Language } from "../lib/translations";
import { Building2, Mail, RefreshCw, ArrowLeft, Key } from "lucide-react";

interface LoginScreenProps {
  onLogin: (role: UserRole) => void;
  onRegister: () => void;
}

export function LoginScreen({ onLogin, onRegister }: LoginScreenProps) {
  const { t, language, setLanguage } = useApp();
  const [email, setEmail] = useState(""); // Back to using email
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [verificationEmailSent, setVerificationEmailSent] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetEmailSent, setResetEmailSent] = useState(false);

  const determineUserRole = (email: string): UserRole => {
    const emailLower = email.toLowerCase();
    let role: UserRole;
    
    if (emailLower.includes('admin')) {
      role = 'admin';
    } else if (emailLower.includes('hr')) {
      role = 'hr';
    } else if (emailLower.includes('warden')) {
      role = 'warden';
    } else {
      // Default role if no specific pattern matches
      role = 'warden';
    }
    
    console.log('🎯 Role determined for email:', email, '→', role);
    return role;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    console.log('🚀 Starting authentication for email:', email);
    
    if (!email || email.trim() === '') {
      setError('Email is required');
      setIsLoading(false);
      return;
    }

    try {
      // Direct Firebase authentication using email
      console.log('🔐 Authenticating with Firebase using email...');
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;
      
      console.log('✅ Firebase authentication successful');
      console.log('👤 User authenticated:', user.email);
      console.log('📧 Email verified:', user.emailVerified);
      
      // Check if email is verified
      if (!user.emailVerified) {
        console.log('⚠️ Email not verified, showing verification prompt');
        setShowEmailVerification(true);
        setIsLoading(false);
        return;
      }
      
      // Determine role based on email
      const role = determineUserRole(email);
      console.log('🎯 User role:', role);
      
      // Save/update user profile
      try {
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          role: role,
          emailVerified: true,
          lastLogin: new Date(),
          createdAt: new Date()
        }, { merge: true });
        
        console.log('✅ User profile updated');
      } catch (updateError) {
        console.warn('⚠️ Could not update user profile:', updateError);
        // Don't fail the login for this
      }

      console.log('📞 Login successful for email:', email, 'role:', role);
      onLogin(role);
      
    } catch (error: any) {
      console.error('❌ Login error:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      if (error.code === 'auth/wrong-password') {
        setError('Incorrect password. Please try again.');
      } else if (error.code === 'auth/user-not-found') {
        setError('User account not found. Please contact administrator.');
      } else if (error.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please try again later.');
      } else if (error.code === 'auth/invalid-email') {
        setError('Invalid email address.');
      } else {
        setError(error.message || 'Login failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    
    try {
      setIsLoading(true);
      await sendEmailVerification(auth.currentUser);
      setVerificationEmailSent(true);
      console.log('✅ Verification email sent');
    } catch (error) {
      console.error('❌ Error sending verification email:', error);
      setError('Failed to send verification email. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!auth.currentUser) return;
    
    try {
      setIsLoading(true);
      
      // Reload user to get latest emailVerified status
      await auth.currentUser.reload();
      const user = auth.currentUser;
      
      if (user.emailVerified) {
        console.log('✅ Email verification confirmed');
        
        // Determine role and proceed with login
        const role = determineUserRole(email);
        
        // Update user profile with verification status
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          role: role,
          emailVerified: true,
          lastLogin: new Date(),
          createdAt: new Date()
        }, { merge: true });
        
        setShowEmailVerification(false);
        onLogin(role);
      } else {
        setError('Email not yet verified. Please check your email and click the verification link.');
      }
    } catch (error) {
      console.error('❌ Error checking verification:', error);
      setError('Failed to check verification status. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!resetEmail.trim()) {
      setError('Please enter your email address');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(resetEmail.trim())) {
      setError('Please enter a valid email address');
      return;
    }
    
    try {
      setIsLoading(true);
      setError('');
      
      await sendPasswordResetEmail(auth, resetEmail.trim());
      setResetEmailSent(true);
      console.log('✅ Password reset email sent to:', resetEmail);
    } catch (error: any) {
      console.error('❌ Error sending password reset email:', error);
      
      if (error.code === 'auth/user-not-found') {
        setError('No account found with this email address.');
      } else if (error.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (error.code === 'auth/too-many-requests') {
        setError('Too many requests. Please wait before trying again.');
      } else {
        setError('Failed to send password reset email. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#08796B] to-[#065D52] flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-md">
        {/* Logo and branding */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center bg-white rounded-3xl mb-6 shadow-lg p-6">
            <Building2 className="h-32 w-32 text-[#08796B]" />
          </div>
          <h1 className="text-white text-3xl mb-2">{t('appName')}</h1>
          <h2 className="text-white text-xl mb-3">{t('appSubtitle')}</h2>
          <p className="text-white/80">{t('tagline')}</p>
        </div>

        {/* Email Verification Screen */}
        {showEmailVerification && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center bg-white/10 rounded-full p-4 mb-4">
                <Mail className="h-12 w-12 text-white" />
              </div>
              <h2 className="text-white text-2xl mb-2">Verify Your Email</h2>
              <p className="text-white/80 mb-6">
                Please verify your email address to continue. Check your inbox for a verification link.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <Button
                onClick={handleSendVerificationEmail}
                disabled={isLoading || verificationEmailSent}
                className="w-full bg-white text-[#08796B] hover:bg-white/90 h-12 text-base font-semibold shadow-lg"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : verificationEmailSent ? (
                  'Verification Email Sent ✓'
                ) : (
                  'Send Verification Email'
                )}
              </Button>

              <Button
                onClick={handleCheckVerification}
                disabled={isLoading}
                variant="outline"
                className="w-full bg-transparent border-white text-white hover:bg-white/10 h-12 text-base font-semibold"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Checking...
                  </>
                ) : (
                  'I\'ve Verified My Email'
                )}
              </Button>

              <Button
                onClick={() => {
                  setShowEmailVerification(false);
                  setVerificationEmailSent(false);
                  setError('');
                  auth.signOut();
                }}
                variant="ghost"
                className="w-full text-white/80 hover:text-white hover:bg-white/10 h-12"
              >
                Back to Login
              </Button>
            </div>

            {verificationEmailSent && (
              <div className="bg-green-100/20 border border-green-400/30 rounded-xl p-4">
                <p className="text-white text-sm">
                  ✅ Verification email sent to <strong>{email}</strong>
                  <br />
                  Check your inbox and spam folder, then click "I've Verified My Email" above.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Password Reset Screen */}
        {showPasswordReset && (
          <div className="space-y-6">
            <div className="text-center">
              <button
                onClick={() => {
                  setShowPasswordReset(false);
                  setResetEmailSent(false);
                  setResetEmail('');
                  setError('');
                }}
                className="flex items-center gap-2 text-white/80 hover:text-white mb-6 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Login</span>
              </button>
              
              <div className="inline-flex items-center justify-center bg-white/10 rounded-full p-4 mb-4">
                <Key className="h-12 w-12 text-white" />
              </div>
              <h2 className="text-white text-2xl mb-2">Reset Password</h2>
              <p className="text-white/80 mb-6">
                Enter your email address and we'll send you a link to reset your password.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                {error}
              </div>
            )}

            {!resetEmailSent ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="resetEmail" className="text-white/90">Email Address</Label>
                  <Input
                    id="resetEmail"
                    type="email"
                    placeholder="Enter your email address"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="bg-white/95 border-white/30 h-12 rounded-xl"
                    required
                    disabled={isLoading}
                  />
                </div>

                <Button
                  onClick={handleSendPasswordReset}
                  disabled={isLoading}
                  className="w-full bg-white text-[#08796B] hover:bg-white/90 h-12 text-base font-semibold shadow-lg"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    'Send Reset Email'
                  )}
                </Button>
              </div>
            ) : (
              <div className="bg-green-100/20 border border-green-400/30 rounded-xl p-6 text-center">
                <Mail className="h-12 w-12 text-white mx-auto mb-4" />
                <h3 className="text-white text-lg mb-2">Reset Email Sent!</h3>
                <p className="text-white/80 text-sm mb-4">
                  We've sent a password reset link to <strong>{resetEmail}</strong>
                </p>
                <p className="text-white/80 text-sm mb-4">
                  Check your inbox and spam folder, then click the link to reset your password.
                </p>
                <Button
                  onClick={() => {
                    setShowPasswordReset(false);
                    setResetEmailSent(false);
                    setResetEmail('');
                    setError('');
                  }}
                  variant="outline"
                  className="bg-transparent border-white text-white hover:bg-white/10"
                >
                  Back to Login
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Login Form */}
        {!showEmailVerification && !showPasswordReset && (
          <>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                  {error}
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white/90">{t('email')}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={t('emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/95 border-white/30 h-12 rounded-xl"
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white/90">{t('password')}</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder={t('passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/95 border-white/30 h-12 rounded-xl"
                  required
                  disabled={isLoading}
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-white text-[#08796B] hover:bg-white/90 h-12 text-base font-semibold shadow-lg"
                disabled={isLoading}
              >
                {isLoading ? 'Signing in...' : t('signIn')}
              </Button>
            </form>

            {/* Forgot Password Link */}
            <div className="text-center mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowPasswordReset(true);
                  setResetEmail(email); // Pre-fill with login email
                  setError('');
                }}
                className="text-white/80 hover:text-white underline text-sm transition-colors"
              >
                Forgot your password?
              </button>
            </div>

            {/* Language Selection */}
            <div className="mt-8">
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-6 py-2.5 rounded-lg transition-all ${
                    language === 'en'
                      ? 'bg-white text-[#08796B] shadow-lg'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('ms')}
                  className={`px-6 py-2.5 rounded-lg transition-all ${
                    language === 'ms'
                      ? 'bg-white text-[#08796B] shadow-lg'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  BM
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('zh')}
                  className={`px-6 py-2.5 rounded-lg transition-all ${
                    language === 'zh'
                      ? 'bg-white text-[#08796B] shadow-lg'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  中文
                </button>
              </div>
            </div>

            {/* Decorative wave pattern */}
            <div className="mt-8 text-center">
              <svg className="w-full h-24 opacity-20" viewBox="0 0 400 100" preserveAspectRatio="none">
                <path
                  d="M0,50 Q100,20 200,50 T400,50 L400,100 L0,100 Z"
                  fill="white"
                />
              </svg>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
