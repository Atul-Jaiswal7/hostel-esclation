import { z } from 'zod';

export const createUserSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email address'),
  role: z.enum(['student', 'team_member', 'supervisor', 'hostel_office', 'admin']),
  department: z.string().min(1, 'Department is required'),
  hostel: z.string().optional(),
  isAdmin: z.boolean().default(false),
});

export const updateUserSchema = z.object({
  id: z.string().min(1, 'User ID is required'),
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters').optional(),
  email: z.string().email('Invalid email address').optional(),
  role: z.enum(['student', 'team_member', 'supervisor', 'hostel_office', 'admin']).optional(),
  department: z.string().min(1, 'Department is required').optional(),
  hostel: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const deleteUserSchema = z.object({
  id: z.string().min(1, 'User ID is required'),
});

export const listUsersSchema = z.object({
  role: z.enum(['student', 'team_member', 'supervisor', 'hostel_office', 'admin']).optional(),
  department: z.string().optional(),
  isActive: z.boolean().optional(),
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
export type ListUsersInput = z.infer<typeof listUsersSchema>;
