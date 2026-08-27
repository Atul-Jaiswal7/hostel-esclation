import { GoogleGenerativeAI } from '@google/generative-ai';

const DEPARTMENT_MAPPING: Record<string, string> = {
  'electrical': 'Electricity',
  'electricity': 'Electricity',
  'fan': 'Electricity',
  'light': 'Electricity',
  'switch': 'Electricity',
  'socket': 'Electricity',
  'ac': 'Electricity',
  'plumbing': 'Water',
  'water': 'Water',
  'leakage': 'Water',
  'tap': 'Water',
  'pipe': 'Water',
  'drainage': 'Water',
  'toilet': 'Water',
  'bathroom': 'Water',
  'washroom': 'Water',
  'network': 'Internet',
  'internet': 'Internet',
  'wifi': 'Internet',
  'lan': 'Internet',
  'connection': 'Internet',
  'cleaning': 'Cleaning',
  'housekeeping': 'Cleaning',
  'dust': 'Cleaning',
  'garbage': 'Cleaning',
  'mess': 'Mess',
  'food': 'Mess',
  'canteen': 'Mess',
  'security': 'Security',
  'guard': 'Security',
  'safety': 'Security',
  'cctv': 'Security',
  'maintenance': 'Maintenance',
  'repair': 'Maintenance',
  'furniture': 'Maintenance',
  'bed': 'Maintenance',
  'chair': 'Maintenance',
  'table': 'Maintenance',
  'cupboard': 'Maintenance',
  'door': 'Maintenance',
  'window': 'Maintenance',
  'lift': 'Maintenance',
  'elevator': 'Maintenance',
  'generator': 'Maintenance',
  'other': 'Other',
};

export class AIService {
  private genAI: GoogleGenerativeAI | null = null;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
    }
  }

  async predictDepartment(title: string, description: string): Promise<string> {
    // First try keyword-based mapping for faster results
    const keywordResult = this.predictByKeywords(title, description);
    if (keywordResult) {
      return keywordResult;
    }

    // Fall back to AI if available
    if (this.genAI) {
      try {
        return await this.predictWithAI(title, description);
      } catch (error) {
        console.error('AI prediction failed, using keyword fallback:', error);
      }
    }

    // Default fallback
    return 'Maintenance';
  }

  private predictByKeywords(title: string, description: string): string | null {
    const text = `${title} ${description}`.toLowerCase();
    
    for (const [keyword, department] of Object.entries(DEPARTMENT_MAPPING)) {
      if (text.includes(keyword)) {
        return department;
      }
    }

    return null;
  }

  private async predictWithAI(title: string, description: string): Promise<string> {
    if (!this.genAI) throw new Error('Gemini AI not configured');

    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are a hostel complaint classification system. Given a complaint title and description, predict the appropriate department from these options:
- Electricity
- Water
- Internet
- Cleaning
- Mess
- Security
- Maintenance
- Other

Complaint Title: ${title}
Complaint Description: ${description}

Respond with ONLY the department name, nothing else.`;

    const result = await model.generateContent(prompt);
    const response = result.response.text().trim();

    // Validate response
    const validDepartments = ['Electricity', 'Water', 'Internet', 'Cleaning', 'Mess', 'Security', 'Maintenance', 'Other'];
    if (validDepartments.includes(response)) {
      return response;
    }

    // Fallback to keyword matching if AI returns invalid response
    const keywordResult = this.predictByKeywords(title, description);
    return keywordResult || 'Maintenance';
  }

  async detectDuplicates(title: string, description: string, existingComplaints: Array<{ title: string; description: string }>): Promise<number[]> {
    if (!this.genAI || existingComplaints.length === 0) {
      return [];
    }

    try {
      const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

      const prompt = `You are a duplicate complaint detection system. Compare the new complaint with existing complaints and return similarity scores (0-100).

New Complaint:
Title: ${title}
Description: ${description}

Existing Complaints:
${existingComplaints.map((c, i) => `${i + 1}. Title: ${c.title}, Description: ${c.description}`).join('\n')}

Return ONLY a JSON array of similarity scores in the same order as the existing complaints. Format: [85, 20, 45]`;

      const result = await model.generateContent(prompt);
      const response = result.response.text();
      
      // Parse the response
      const scores = JSON.parse(response);
      return scores.map((score: number, index: number) => score > 70 ? index : -1).filter((i: number) => i >= 0);
    } catch (error) {
      console.error('AI duplicate detection failed:', error);
      return [];
    }
  }
}

export const aiService = new AIService();
