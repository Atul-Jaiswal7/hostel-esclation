import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(request: NextRequest) {
  try {
    // Check if API key is available
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY environment variable is not set');
      return NextResponse.json(
        { error: 'AI service not configured' },
        { status: 500 }
      );
    }

    const { description } = await request.json();

    if (!description) {
      return NextResponse.json(
        { error: 'Description is required' },
        { status: 400 }
      );
    }

    // Initialize Google AI
    const genAI = new GoogleGenerativeAI(apiKey);

    // Use a more stable model name
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `Given the following escalation description, suggest both the most appropriate department and priority level.

Possible departments: Maintenance, Mess, Water, Security, Cleaning, Internet, Other
Possible priorities: LOW, MEDIUM, HIGH, CRITICAL

Respond in JSON format with exactly this structure:
{
  "department": "Maintenance",
  "priority": "MEDIUM"
}

Priority guidelines:
- CRITICAL: Immediate safety hazards, complete system failures, health emergencies, situations requiring urgent intervention
- HIGH: Significant issues affecting many students, major disruptions, problems that worsen quickly
- MEDIUM: Standard complaints, moderate issues, routine problems
- LOW: Minor inconveniences, cosmetic issues, non-urgent requests

Description: ${description}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    // Try to parse JSON response
    let suggestion;
    try {
      // Extract JSON from response if it contains extra text
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const jsonText = jsonMatch ? jsonMatch[0] : text;
      suggestion = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('Failed to parse AI response as JSON:', text);
      // Fallback: try to extract department and priority from text
      const validDepartments = ['Maintenance', 'Mess', 'Water', 'Security', 'Cleaning', 'Internet', 'Other'];
      const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
      
      const suggestedDepartment = validDepartments.find(dept => 
        text.toLowerCase().includes(dept.toLowerCase())
      ) || 'Other';
      
      const suggestedPriority = validPriorities.find(prio => 
        text.toLowerCase().includes(prio.toLowerCase())
      ) || 'MEDIUM';
      
      suggestion = { department: suggestedDepartment, priority: suggestedPriority };
    }

    // Validate the response
    const validDepartments = ['Maintenance', 'Mess', 'Water', 'Security', 'Cleaning', 'Internet', 'Other'];
    const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    
    const department = validDepartments.includes(suggestion.department) 
      ? suggestion.department 
      : 'Other';
    const priority = validPriorities.includes(suggestion.priority) 
      ? suggestion.priority 
      : 'MEDIUM';

    return NextResponse.json({ department, priority });
  } catch (error) {
    console.error('Error in suggest department API:', error);
    
    // Return a more specific error message
    if (error instanceof Error) {
      console.error('Error details:', error.message);
    }
    
    return NextResponse.json(
      { error: 'Failed to suggest department and priority' },
      { status: 500 }
    );
  }
}
