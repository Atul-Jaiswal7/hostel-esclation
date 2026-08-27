import { eq, and } from 'drizzle-orm';
import { getDb } from '@/db';
import { settingsItems } from '@/db/schema';

export class SettingsRepository {
  private db = getDb();

  async getByCategory(category: string): Promise<string[]> {
    const result = await this.db
      .select()
      .from(settingsItems)
      .where(eq(settingsItems.category, category))
      .orderBy(settingsItems.value);
    return result.map(item => item.value);
  }

  async getAll(): Promise<Record<string, string[]>> {
    const result = await this.db.select().from(settingsItems).orderBy(settingsItems.category, settingsItems.value);
    const grouped: Record<string, string[]> = {};
    for (const item of result) {
      if (!grouped[item.category]) {
        grouped[item.category] = [];
      }
      grouped[item.category].push(item.value);
    }
    return grouped;
  }

  async add(category: string, value: string): Promise<void> {
    await this.db.insert(settingsItems).values({ category, value });
  }

  async remove(category: string, value: string): Promise<void> {
    await this.db
      .delete(settingsItems)
      .where(and(eq(settingsItems.category, category), eq(settingsItems.value, value)));
  }

  async exists(category: string, value: string): Promise<boolean> {
    const result = await this.db
      .select()
      .from(settingsItems)
      .where(and(eq(settingsItems.category, category), eq(settingsItems.value, value)))
      .limit(1);
    return result.length > 0;
  }

  async getDepartments(): Promise<string[]> {
    return this.getByCategory('departments');
  }

  async getStatuses(): Promise<string[]> {
    return this.getByCategory('statuses');
  }

  async getRoles(): Promise<string[]> {
    return this.getByCategory('roles');
  }

  async getHostels(): Promise<string[]> {
    return this.getByCategory('hostels');
  }

  async getPriorities(): Promise<string[]> {
    return this.getByCategory('priorities');
  }

  async initializeDefaults(): Promise<void> {
    const defaults = [
      { category: 'departments', values: ['Maintenance', 'Mess', 'Water', 'Electricity', 'Security', 'Cleaning', 'Internet', 'Other'] },
      { category: 'statuses', values: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'CANNOT_RESOLVE', 'ESCALATED', 'RESOLVED', 'CLOSED'] },
      { category: 'roles', values: ['student', 'team_member', 'supervisor', 'hostel_office', 'admin'] },
      { category: 'hostels', values: ['Hostel A', 'Hostel B', 'Hostel C', 'Hostel D'] },
      { category: 'priorities', values: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
    ];

    for (const { category, values } of defaults) {
      for (const value of values) {
        const exists = await this.exists(category, value);
        if (!exists) {
          await this.add(category, value);
        }
      }
    }
  }
}

export const settingsRepository = new SettingsRepository();
