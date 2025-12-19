import { GoogleGenerativeAI } from '@google/generative-ai'

export class SymptomTriageAgent {
  private genAI: GoogleGenerativeAI
  private model: any

  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
    this.model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest", generationConfig: { responseMimeType: "application/json" } });
  }

  async analyzeSymptoms(
    symptoms: string[],
    age?: number,
    existingConditions?: string[]
  ): Promise<TriageResult> {

    try {
      console.log(`🔍 Analyzing symptoms: ${symptoms.join(', ')}`)

      const prompt = this.buildTriagePrompt(symptoms, age, existingConditions)

      const result = await this.model.generateContent(prompt)
      let text = result.response.text()

      // Clean up markdown code blocks if present
      text = text.replace(/```json/g, '').replace(/```/g, '').trim()

      const parsedResult = JSON.parse(text)

      return this.validateTriageResult(parsedResult)

    } catch (error) {
      console.error('❌ Symptom triage error:', error)
      return this.getDefaultTriageResult()
    }
  }

  private buildTriagePrompt(
    symptoms: string[],
    age?: number,
    existingConditions?: string[]
  ): string {

    let prompt = `PHÂN TÍCH TRIỆU CHỨNG:\n\n`
    prompt += `TRIỆU CHỨNG: ${symptoms.join(', ')}\n\n`

    if (age) {
      prompt += `TUỔI: ${age}\n`
    }

    if (existingConditions && existingConditions.length > 0) {
      prompt += `BỆNH NỀN: ${existingConditions.join(', ')}\n\n`
    }

    prompt += `\nYÊU CẦU PHÂN TÍCH:\n`
    prompt += `1. Xác định mức độ ưu tiên (emergency, urgent, moderate, mild)\n`
    prompt += `2. Đề xuất hành động cụ thể\n`
    prompt += `3. Liệt kê dấu hiệu cảnh báo cần đi viện ngay\n`
    prompt += `4. Gợi ý chuyên khoa cần khám\n`
    prompt += `5. Biện pháp sơ cứu/sơ chế tại nhà (nếu có)\n\n`
    prompt += `LƯU Ý: KHÔNG CHẨN ĐOÁN BỆNH, chỉ phân loại triệu chứng.`

    return prompt
  }

  private validateTriageResult(result: any): TriageResult {
    // Ensure all required fields exist
    const validatedResult: TriageResult = {
      urgency: result.urgency || 'moderate',
      recommendations: result.recommendations || ['Nên đến cơ sở y tế để được thăm khám'],
      warningSigns: result.warningSigns || ['Sốt cao > 39°C', 'Khó thở', 'Đau dữ dội'],
      suggestedSpecialty: result.suggestedSpecialty || 'Đa khoa',
      triageScore: result.triageScore || 50,
      estimatedWaitTime: result.estimatedWaitTime || '24-48 giờ',
      homeCareTips: result.homeCareTips || [],
      emergencyActions: result.emergencyActions || [],
      timestamp: result.timestamp || new Date().toISOString()
    }

    return validatedResult
  }

  private getDefaultTriageResult(): TriageResult {
    return {
      urgency: 'moderate',
      recommendations: [
        'Theo dõi triệu chứng',
        'Nếu nặng hơn, đến cơ sở y tế gần nhất'
      ],
      warningSigns: [
        'Sốt cao không hạ',
        'Đau dữ dội',
        'Khó thở',
        'Nôn liên tục'
      ],
      suggestedSpecialty: 'Đa khoa',
      triageScore: 50,
      estimatedWaitTime: '24-48 giờ',
      homeCareTips: [
        'Nghỉ ngơi đầy đủ',
        'Uống nhiều nước',
        'Theo dõi nhiệt độ'
      ],
      emergencyActions: [
        'Nếu có dấu hiệu nguy hiểm, gọi 115 ngay'
      ],
      timestamp: new Date().toISOString()
    }
  }

  async getEmergencyGuidelines(symptom: string): Promise<EmergencyGuideline> {
    const guidelines: Record<string, EmergencyGuideline> = {
      'sốt cao': {
        symptom: 'Sốt cao',
        emergencyLevel: 'high',
        immediateActions: [
          'Đặt nằm ở nơi thoáng mát',
          'Lau người bằng nước ấm',
          'Uống thuốc hạ sốt (nếu có chỉ định)',
          'Theo dõi nhiệt độ mỗi 30 phút'
        ],
        whenToCall115: [
          'Sốt trên 40°C',
          'Co giật',
          'Mất ý thức',
          'Khó thở'
        ],
        donts: [
          'Không chườm đá trực tiếp',
          'Không tắm nước lạnh',
          'Không tự ý dùng kháng sinh'
        ]
      },
      'đau ngực': {
        symptom: 'Đau ngực',
        emergencyLevel: 'critical',
        immediateActions: [
          'Ngồi yên, hạn chế vận động',
          'Thở chậm và sâu',
          'Nới lỏng quần áo'
        ],
        whenToCall115: [
          'Đau dữ dội không giảm',
          'Kèm khó thở, vã mồ hôi',
          'Đau lan lên cổ, hàm, tay trái'
        ],
        donts: [
          'Không tự lái xe đến viện',
          'Không ăn uống bất cứ gì'
        ]
      },
      'khó thở': {
        symptom: 'Khó thở',
        emergencyLevel: 'critical',
        immediateActions: [
          'Ngồi thẳng, tựa lưng',
          'Thở chậm và sâu',
          'Mở cửa sổ để không khí lưu thông'
        ],
        whenToCall115: [
          'Khó thở tăng nhanh',
          'Môi, mặt tím tái',
          'Không thể nói được',
          'Lơ mơ, lú lẫn'
        ],
        donts: [
          'Không nằm xuống',
          'Không tự ý dùng thuốc hen suyễn của người khác'
        ]
      }
    }

    return guidelines[symptom.toLowerCase()] || {
      symptom,
      emergencyLevel: 'moderate',
      immediateActions: ['Đến cơ sở y tế gần nhất'],
      whenToCall115: ['Triệu chứng nặng lên nhanh'],
      donts: ['Không tự ý dùng thuốc']
    }
  }
}

// System prompt definition (instead of importing from separate file)
const SYMPTOM_TRIAGE_PROMPT = `
Bạn là một trợ lý y tế AI chuyên phân loại triệu chứng. 
Nhiệm vụ của bạn là PHÂN TÍCH và PHÂN LOẠI triệu chứng, KHÔNG CHẨN ĐOÁN bệnh.

QUY TẮC:
1. Luôn trả lời bằng JSON theo định dạng sau:
{
  "urgency": "emergency|urgent|moderate|mild",
  "recommendations": ["mảng các đề xuất"],
  "warningSigns": ["mảng dấu hiệu cảnh báo"],
  "suggestedSpecialty": "chuyên khoa đề xuất",
  "triageScore": 0-100,
  "estimatedWaitTime": "thời gian chờ ước tính",
  "homeCareTips": ["mảng biện pháp tại nhà"],
  "emergencyActions": ["mảng hành động khẩn cấp"]
}

2. Mức độ ưu tiên:
- emergency: Cần cấp cứu ngay (nguy hiểm tính mạng)
- urgent: Cần khám trong vòng 2-6 giờ
- moderate: Cần khám trong vòng 24-48 giờ
- mild: Có thể theo dõi tại nhà

3. KHÔNG BAO GIỜ:
- Đưa ra chẩn đoán bệnh cụ thể
- Kê đơn thuốc
- Khuyến nghị liệu pháp điều trị
- Thay thế bác sĩ thực thụ

4. Luôn nhấn mạnh: "Đây là phân tích triệu chứng, không phải chẩn đoán. Vui lòng đến cơ sở y tế để được khám chính xác."
`

// Type Definitions
interface TriageResult {
  urgency: 'emergency' | 'urgent' | 'moderate' | 'mild'
  recommendations: string[]
  warningSigns: string[]
  suggestedSpecialty: string
  triageScore: number
  estimatedWaitTime: string
  homeCareTips: string[]
  emergencyActions: string[]
  timestamp: string
}

interface EmergencyGuideline {
  symptom: string
  emergencyLevel: 'critical' | 'high' | 'moderate' | 'low'
  immediateActions: string[]
  whenToCall115: string[]
  donts: string[]
}

// Export the prompt in case other files need it
export { SYMPTOM_TRIAGE_PROMPT }