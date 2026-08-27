import { userRepository } from '@/repositories';
import { hashSecret, compareSecret, randomId, sha256 } from '@/lib/postgres';
import type { SessionUser } from '@/lib/backend';
import type { NewUser } from '@/db/schema';

const SESSION_DAYS = 7;

export class AuthService {
  async register(data: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<{ userId: string; otp: string; isNew: boolean }> {
    const existing = await userRepository.findByEmail(data.email);
    const passwordHash = await hashSecret(data.password);
    const otp = this.generateEmailOtp();
    const otpHash = sha256(otp);
    const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    if (existing && existing.emailVerifiedAt) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    if (existing) {
      await userRepository.update(existing.id, {
        name: data.fullName,
        passwordHash,
        role: 'student',
        department: 'General',
        hostel: null,
        verificationTokenHash: otpHash,
        verificationTokenExpiresAt: otpExpiresAt,
      });
      return { userId: existing.id, otp, isNew: false };
    }

    const userId = randomId('user_');
    const newUser: NewUser = {
      id: userId,
      email: data.email.toLowerCase(),
      name: data.fullName,
      passwordHash,
      role: 'student',
      department: 'General',
      hostel: null,
      isAdmin: false,
      isActive: true,
      verificationTokenHash: otpHash,
      verificationTokenExpiresAt: otpExpiresAt,
    };

    await userRepository.create(newUser);
    return { userId, otp, isNew: true };
  }

  async verifyEmail(email: string, otp: string): Promise<boolean> {
    const user = await userRepository.findByEmail(email);
    if (!user) return false;

    const otpHash = sha256(otp);
    if (user.verificationTokenHash !== otpHash) return false;
    if (!user.verificationTokenExpiresAt || user.verificationTokenExpiresAt < new Date()) return false;

    await userRepository.update(user.id, {
      emailVerifiedAt: new Date(),
      verificationTokenHash: null,
      verificationTokenExpiresAt: null,
    });

    return true;
  }

  async login(email: string, password: string): Promise<SessionUser | null> {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.isActive) return null;

    const valid = await compareSecret(password, user.passwordHash);
    if (!valid) return null;

    if (!user.emailVerifiedAt) {
      throw new Error('Please verify your email with the OTP sent to your inbox before signing in.');
    }

    return this.toSessionUser(user);
  }

  async createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
    const token = randomId('sess_') + randomId();
    const tokenHash = sha256(token);
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    const sessionId = randomId('session_');

    await userRepository.createSession({
      id: sessionId,
      userId,
      tokenHash,
      expiresAt,
      createdAt: new Date(),
    });

    return { token, expiresAt };
  }

  async validateSession(token: string): Promise<SessionUser | null> {
    const tokenHash = sha256(token);
    const session = await userRepository.findSessionByTokenHash(tokenHash);
    
    if (!session) return null;
    if (session.expiresAt < new Date()) {
      await userRepository.deleteSessionByTokenHash(tokenHash);
      return null;
    }

    const user = await userRepository.findById(session.userId);
    if (!user || !user.isActive) return null;

    return this.toSessionUser(user);
  }

  async destroySession(token: string): Promise<void> {
    const tokenHash = sha256(token);
    await userRepository.deleteSessionByTokenHash(tokenHash);
  }

  async destroyAllUserSessions(userId: string): Promise<void> {
    await userRepository.deleteAllUserSessions(userId);
  }

  async requestPasswordReset(email: string): Promise<string> {
    const user = await userRepository.findByEmail(email);
    if (!user) throw new Error('No account found with this email.');

    const resetToken = this.generateResetToken();
    const resetTokenHash = sha256(resetToken);
    const resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await userRepository.update(user.id, {
      resetTokenHash,
      resetTokenExpiresAt,
    });

    return resetToken;
  }

  async resetPasswordWithToken(token: string, newPassword: string): Promise<boolean> {
    const tokenHash = sha256(token);
    const users = await userRepository.listAll();
    const user = users.find(u => u.resetTokenHash === tokenHash);
    
    if (!user) return false;
    if (!user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) return false;

    const passwordHash = await hashSecret(newPassword);
    await userRepository.update(user.id, {
      passwordHash,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });

    return true;
  }

  private generateEmailOtp(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  private generateResetToken(): string {
    return require('crypto').randomBytes(32).toString('hex');
  }

  private toSessionUser(user: any): SessionUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: this.normalizeRole(user.role) as any,
      department: user.department,
      hostel: user.hostel,
      isAdmin: user.isAdmin,
      isActive: user.isActive,
      emailVerifiedAt: user.emailVerifiedAt,
    };
  }

  private normalizeRole(role: string): string {
    const value = (role || 'student').toLowerCase().replace(/\s+/g, '_');
    if (value === 'cow') return 'hostel_office';
    if (value === 'team_member') return 'team_member';
    if (value === 'supervisor') return 'supervisor';
    if (value === 'hostel_office') return 'hostel_office';
    if (value === 'admin') return 'admin';
    return 'student';
  }
}

export const authService = new AuthService();
