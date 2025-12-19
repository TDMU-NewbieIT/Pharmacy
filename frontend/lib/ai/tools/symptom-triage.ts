// frontend/lib/ai/tools/symptom-triage.ts
import { z } from 'zod'
import { DynamicStructuredTool } from '@langchain/core/tools'

// Helper functions outside the tool
function assessUrgency(symptoms: string, hasFever: boolean, duration: number) {
  const lowerSymptoms = symptoms.toLowerCase()
  
  // Emergency symptoms
  const emergencySymptoms = [
    'đau ngực', 'khó thở', 'chóng mặt', 'ngất xỉu', 'liệt', 'co giật',
    'chảy máu', 'nôn ra máu', 'phân đen', 'suy kiệt'
  ]
  
  for (const symptom of emergencySymptoms) {
    if (lowerSymptoms.includes(symptom)) {
      return {
        level: 'emergency',
        description: 'Cần cấp cứu ngay lập tức',
        seekCare: true
      }
    }
  }
  
  // Urgent symptoms
  const urgentSymptoms = [
    'sốt cao', 'đau bụng dữ dội', 'nôn liên tục', 'tiêu chảy',
    'phát ban', 'sưng mặt', 'khó nuốt'
  ]
  
  for (const symptom of urgentSymptoms) {
    if (lowerSymptoms.includes(symptom)) {
      return {
        level: 'urgent',
        description: 'Cần khám trong vòng 24 giờ',
        seekCare: true
      }
    }
  }
  
  // Non-urgent symptoms
  if (hasFever && duration > 72) {
    return {
      level: 'routine',
      description: 'Cần khám trong vòng 48-72 giờ',
      seekCare: true
    }
  }
  
  return {
    level: 'self-care',
    description: 'Có thể tự chăm sóc tại nhà',
    seekCare: false
  }
}

function generateRecommendations(
  symptoms: string, 
  age: number, 
  gender: string, 
  hasFever: boolean, 
  urgency: { level: string; description: string; seekCare: boolean }
) {
  const recommendations: Array<{
    category: string;
    suggestions: string[];
  }> = []
  
  // Basic recommendations
  if (hasFever) {
    recommendations.push({
      category: 'Fever Management',
      suggestions: [
        'Uống nhiều nước để tránh mất nước',
        'Nghỉ ngơi đầy đủ',
        'Mặc quần áo thoáng mát',
        'Có thể dùng Paracetamol nếu không có chống chỉ định'
      ]
    })
  }
  
  if (symptoms.toLowerCase().includes('ho')) {
    recommendations.push({
      category: 'Cough Management',
      suggestions: [
        'Uống nước ấm với mật ong',
        'Súc miệng bằng nước muối',
        'Tránh khói thuốc và không khí khô'
      ]
    })
  }
  
  if (symptoms.toLowerCase().includes('đau họng')) {
    recommendations.push({
      category: 'Sore Throat',
      suggestions: [
        'Uống nước ấm',
        'Súc miệng bằng nước muối sinh lý',
        'Tránh thức ăn cay nóng'
      ]
    })
  }
  
  // Add urgency-specific recommendations
  if (urgency.seekCare) {
    recommendations.push({
      category: 'Medical Care',
      suggestions: [
        `Mức độ: ${urgency.description}`,
        'Đến cơ sở y tế gần nhất',
        'Mang theo thông tin y tế cá nhân',
        'Gọi 115 nếu tình trạng xấu đi'
      ]
    })
  } else {
    recommendations.push({
      category: 'Self-Care',
      suggestions: [
        'Theo dõi triệu chứng',
        'Quay lại nếu triệu chứng không cải thiện sau 2-3 ngày',
        'Gọi bác sĩ nếu có bất kỳ thay đổi nào'
      ]
    })
  }
  
  return recommendations
}

export const symptomTriageTool = new DynamicStructuredTool({
  name: 'symptom_triage',
  description: 'Analyze symptoms and provide medical advice and triage recommendations',
  schema: z.object({
    symptoms: z.string().describe('Symptoms described by the user'),
    age: z.number().optional().describe('Age of the patient'),
    gender: z.enum(['male', 'female', 'other', 'unknown']).optional().describe('Gender of the patient'),
    hasFever: z.boolean().optional().describe('Whether the patient has fever'),
    duration: z.number().optional().describe('Duration of symptoms in hours')
  }),
  func: async ({ 
    symptoms, 
    age = 30, 
    gender = 'unknown', 
    hasFever = false, 
    duration = 24 
  }) => {
    try {
      // This would normally call a medical API or use a medical knowledge base
      // For now, we'll provide a basic response
      
      const urgency = assessUrgency(symptoms, hasFever, duration)
      const recommendations = generateRecommendations(symptoms, age, gender, hasFever, urgency)
      
      const response = {
        symptoms: symptoms,
        patientInfo: {
          age,
          gender,
          hasFever
        },
        assessment: {
          urgencyLevel: urgency.level,
          urgencyDescription: urgency.description,
          shouldSeekCare: urgency.seekCare
        },
        recommendations: recommendations,
        disclaimer: 'This is not medical advice. Please consult a healthcare professional.',
        timestamp: new Date().toISOString()
      }
      
      return JSON.stringify(response, null, 2)
    } catch (error) {
      console.error('Symptom triage error:', error)
      return JSON.stringify({ error: 'Failed to analyze symptoms' })
    }
  }
})