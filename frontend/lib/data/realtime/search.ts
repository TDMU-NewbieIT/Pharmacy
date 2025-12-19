import axios from 'axios'
import { CacheManager } from '@/lib/database/redis'

export async function searchRealTimeData(
  query: string, 
  category: 'drug' | 'hospital' | 'disease' | 'news' | 'procedure',
  limit: number = 5
): Promise<any[]> {
  
  try {
    console.log(`🔍 Real-time search: ${query} (${category})`)
    
    const cacheKey = `search:${category}:${query}:${limit}`
    const cached = await CacheManager.get<any[]>(cacheKey)
    
    if (cached) {
      console.log('📦 Using cached search results')
      return cached
    }
    
    // Route to appropriate search function
    let results: any[] = []
    
    switch (category) {
      case 'drug':
        results = await searchDrugData(query, limit)
        break
      case 'hospital':
        results = await searchHospitalData(query, limit)
        break
      case 'disease':
        results = await searchDiseaseData(query, limit)
        break
      case 'news':
        results = await searchMedicalNews(query, limit)
        break
      case 'procedure':
        results = await searchMedicalProcedures(query, limit)
        break
    }
    
    // Cache results
    await CacheManager.set(cacheKey, results, 300) // 5 minutes
    
    return results
    
  } catch (error) {
    console.error(`❌ Search error (${category}):`, error)
    return []
  }
}

export async function searchDrugPrices(
  drugName: string, 
  location?: string
): Promise<DrugPrice[]> {
  
  try {
    console.log(`💰 Searching prices for: ${drugName}`)
    
    const cacheKey = `prices:${drugName}:${location || 'all'}`
    const cached = await CacheManager.get<DrugPrice[]>(cacheKey)
    
    if (cached) return cached
    
    // In production, this would call actual pharmacy APIs
    const mockPrices = generateMockPrices(drugName, location)
    
    await CacheManager.set(cacheKey, mockPrices, 900) // 15 minutes
    
    return mockPrices
    
  } catch (error) {
    console.error('❌ Price search error:', error)
    return []
  }
}

export async function searchHospitalInfo(
  query: string,
  specialty?: string
): Promise<HospitalInfo[]> {
  
  try {
    console.log(`🏥 Searching hospital: ${query}${specialty ? ` (${specialty})` : ''}`)
    
    const cacheKey = `hospital:${query}:${specialty || 'all'}`
    const cached = await CacheManager.get<HospitalInfo[]>(cacheKey)
    
    if (cached) return cached
    
    const hospitals = await searchHospitalData(query, 10)
    
    // Filter by specialty if specified
    let filteredHospitals = hospitals
    if (specialty) {
      filteredHospitals = hospitals.filter(h => 
        h.specialties?.some(s => 
          s.toLowerCase().includes(specialty.toLowerCase())
        )
      )
    }
    
    await CacheManager.set(cacheKey, filteredHospitals, 1800) // 30 minutes
    
    return filteredHospitals
    
  } catch (error) {
    console.error('❌ Hospital search error:', error)
    return []
  }
}

// Individual search functions
async function searchDrugData(query: string, limit: number): Promise<DrugInfo[]> {
  try {
    // Mock drug data - in production, connect to actual APIs
    const mockDrugs: DrugInfo[] = [
      {
        id: '1',
        name: 'Paracetamol 500mg',
        genericName: 'Paracetamol',
        brandNames: ['Panadol', 'Efferalgan', 'Hapacol'],
        category: 'Thuốc hạ sốt, giảm đau',
        indications: ['Hạ sốt', 'Giảm đau nhẹ đến vừa'],
        dosage: {
          adult: '500-1000mg mỗi 4-6 giờ khi cần',
          child: '10-15mg/kg mỗi 4-6 giờ khi cần',
          maxDaily: '4000mg'
        },
        contraindications: ['Quá mẫn với paracetamol', 'Suy gan nặng'],
        sideEffects: ['Hiếm gặp: Phản ứng da', 'Quá liều: Tổn thương gan'],
        warnings: [
          'Không dùng quá 5 ngày cho trẻ em mà không hỏi ý kiến bác sĩ',
          'Thận trọng ở bệnh nhân suy gan'
        ],
        bhyCoverage: true,
        prescriptionRequired: false,
        source: 'Danh mục thuốc thiết yếu Việt Nam',
        lastUpdated: new Date().toISOString()
      },
      {
        id: '2',
        name: 'Amoxicillin 500mg',
        genericName: 'Amoxicillin',
        brandNames: ['Amoxicillin', 'Clamoxyl'],
        category: 'Kháng sinh Beta-lactam',
        indications: ['Nhiễm khuẩn đường hô hấp', 'Nhiễm khuẩn đường tiết niệu'],
        dosage: {
          adult: '250-500mg mỗi 8 giờ',
          child: '20-40mg/kg/ngày chia 3 lần',
          maxDaily: '3000mg'
        },
        contraindications: ['Quá mẫn với penicillin'],
        sideEffects: ['Tiêu chảy', 'Buồn nôn', 'Phát ban'],
        warnings: [
          'CẦN ĐƠN THUỐC CỦA BÁC SĨ',
          'Uống đủ liều, đủ thời gian kể cả khi thấy đỡ'
        ],
        bhyCoverage: true,
        prescriptionRequired: true,
        source: 'Bộ Y tế - Danh mục kháng sinh',
        lastUpdated: new Date().toISOString()
      }
    ]
    
    // Filter by query
    const filteredDrugs = mockDrugs.filter(drug => 
      drug.name.toLowerCase().includes(query.toLowerCase()) ||
      drug.genericName.toLowerCase().includes(query.toLowerCase()) ||
      drug.brandNames.some(brand => brand.toLowerCase().includes(query.toLowerCase()))
    )
    
    return filteredDrugs.slice(0, limit)
    
  } catch (error) {
    console.error('❌ Drug search error:', error)
    return []
  }
}

async function searchHospitalData(query: string, limit: number): Promise<HospitalInfo[]> {
  try {
    // Mock hospital data
    const mockHospitals: HospitalInfo[] = [
      {
        id: '1',
        name: 'Bệnh viện Bạch Mai',
        address: '78 Đường Giải Phóng, Đống Đa, Hà Nội',
        phone: '024 3869 3731',
        type: 'Bệnh viện công tuyến Trung ương',
        specialties: ['Tim mạch', 'Thần kinh', 'Tiêu hóa', 'Hô hấp', 'Cấp cứu'],
        workingHours: 'Thứ 2-6: 7:00-17:00, Thứ 7: 7:00-12:00',
        emergency: '24/7',
        website: 'http://bachmai.gov.vn',
        description: 'Bệnh viện đa khoa hàng đầu Việt Nam',
        hasEmergency: true,
        coordinates: { lat: 21.001, lng: 105.842 }
      },
      {
        id: '2',
        name: 'Bệnh viện Chợ Rẫy',
        address: '201B Nguyễn Chí Thanh, Quận 5, TP.HCM',
        phone: '028 3855 4137',
        type: 'Bệnh viện công tuyến Trung ương',
        specialties: ['Ngoại tổng quát', 'Nội tiết', 'Ung bướu', 'Gan mật'],
        workingHours: 'Thứ 2-6: 7:00-16:00, Thứ 7: 7:00-12:00',
        emergency: '24/7',
        website: 'http://choray.vn',
        description: 'Bệnh viện lớn nhất miền Nam',
        hasEmergency: true,
        coordinates: { lat: 10.762, lng: 106.66 }
      }
    ]
    
    // Filter by query
    const filteredHospitals = mockHospitals.filter(hospital => 
      hospital.name.toLowerCase().includes(query.toLowerCase()) ||
      hospital.address.toLowerCase().includes(query.toLowerCase()) ||
      hospital.specialties.some(spec => spec.toLowerCase().includes(query.toLowerCase()))
    )
    
    return filteredHospitals.slice(0, limit)
    
  } catch (error) {
    console.error('❌ Hospital search error:', error)
    return []
  }
}

// Added missing functions:
async function searchDiseaseData(query: string, limit: number): Promise<DiseaseInfo[]> {
  try {
    // Mock disease data
    const mockDiseases: DiseaseInfo[] = [
      {
        id: '1',
        name: 'Viêm phổi cộng đồng',
        medicalTerm: 'Community Acquired Pneumonia',
        symptoms: ['Sốt cao', 'Ho có đờm', 'Khó thở', 'Đau ngực'],
        causes: ['Vi khuẩn (phổ biến: Streptococcus pneumoniae)', 'Virus', 'Nấm'],
        diagnosis: ['X-quang phổi', 'Xét nghiệm máu', 'Cấy đờm'],
        treatment: ['Kháng sinh', 'Thuốc hạ sốt', 'Thở oxy nếu cần'],
        prevention: ['Tiêm vắc xin phế cầu', 'Vệ sinh tay', 'Không hút thuốc'],
        riskFactors: ['Người già', 'Trẻ nhỏ', 'Người suy giảm miễn dịch'],
        complications: ['Tràn dịch màng phổi', 'Áp xe phổi', 'Suy hô hấp'],
        source: 'Hướng dẫn điều trị Bộ Y tế 2023',
        lastUpdated: new Date().toISOString()
      },
      {
        id: '2',
        name: 'Tiểu đường type 2',
        medicalTerm: 'Diabetes Mellitus Type 2',
        symptoms: ['Khát nước nhiều', 'Đi tiểu thường xuyên', 'Mệt mỏi', 'Nhìn mờ'],
        causes: ['Kháng insulin', 'Di truyền', 'Béo phì', 'Ít vận động'],
        diagnosis: ['Xét nghiệm đường huyết đói', 'HbA1c', 'Nghiệm pháp dung nạp glucose'],
        treatment: ['Metformin', 'Chế độ ăn', 'Tập thể dục', 'Insulin khi cần'],
        prevention: ['Giảm cân', 'Ăn lành mạnh', 'Tập thể dục đều đặn'],
        riskFactors: ['Béo phì', 'Tiền sử gia đình', 'Tuổi > 45', 'Tiền tiểu đường'],
        complications: ['Bệnh tim mạch', 'Suy thận', 'Tổn thương mắt', 'Loét bàn chân'],
        source: 'Hiệp hội Đái tháo đường Việt Nam',
        lastUpdated: new Date().toISOString()
      }
    ]
    
    // Filter by query
    const filteredDiseases = mockDiseases.filter(disease => 
      disease.name.toLowerCase().includes(query.toLowerCase()) ||
      disease.medicalTerm.toLowerCase().includes(query.toLowerCase()) ||
      disease.symptoms.some(symptom => symptom.toLowerCase().includes(query.toLowerCase()))
    )
    
    return filteredDiseases.slice(0, limit)
    
  } catch (error) {
    console.error('❌ Disease search error:', error)
    return []
  }
}

async function searchMedicalNews(query: string, limit: number): Promise<MedicalNews[]> {
  try {
    // Mock medical news data
    const mockNews: MedicalNews[] = [
      {
        id: '1',
        title: 'Bộ Y tế cập nhật hướng dẫn điều trị sốt xuất huyết mới',
        summary: 'Bộ Y tế vừa ban hành hướng dẫn mới về chẩn đoán và điều trị sốt xuất huyết Dengue...',
        content: 'Theo hướng dẫn mới, việc phân loại bệnh nhân sốt xuất huyết được cập nhật thành 3 mức độ...',
        source: 'Bộ Y tế Việt Nam',
        publishDate: new Date().toISOString(),
        category: 'Bệnh truyền nhiễm',
        tags: ['sốt xuất huyết', 'dengue', 'hướng dẫn điều trị'],
        url: 'https://moh.gov.vn/news',
        author: 'Trung tâm Kiểm soát Bệnh tật'
      },
      {
        id: '2',
        title: 'Việt Nam sản xuất thành công vắc xin phòng bệnh tay chân miệng',
        summary: 'Viện Vắc xin và Sinh phẩm Y tế (IVAC) công bố sản xuất thành công vắc xin EV71...',
        content: 'Vắc xin đã hoàn thành thử nghiệm lâm sàng giai đoạn 3 với hiệu quả bảo vệ trên 90%...',
        source: 'Viện Vắc xin và Sinh phẩm Y tế',
        publishDate: new Date(Date.now() - 86400000).toISOString(),
        category: 'Vắc xin',
        tags: ['vắc xin', 'tay chân miệng', 'IVAC', 'EV71'],
        url: 'https://ivac.com.vn/news',
        author: 'PGS.TS. Nguyễn Thị Lan'
      }
    ]
    
    // Filter by query
    const filteredNews = mockNews.filter(news => 
      news.title.toLowerCase().includes(query.toLowerCase()) ||
      news.summary.toLowerCase().includes(query.toLowerCase()) ||
      news.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
    )
    
    return filteredNews.slice(0, limit)
    
  } catch (error) {
    console.error('❌ Medical news search error:', error)
    return []
  }
}

async function searchMedicalProcedures(query: string, limit: number): Promise<MedicalProcedure[]> {
  try {
    // Mock medical procedures data
    const mockProcedures: MedicalProcedure[] = [
      {
        id: '1',
        name: 'Nội soi dạ dày',
        medicalTerm: 'Esophagogastroduodenoscopy (EGD)',
        description: 'Quy trình sử dụng ống nội soi có camera để quan sát niêm mạc thực quản, dạ dày và tá tràng',
        indications: ['Đau thượng vị', 'Nuốt khó', 'Nôn ra máu', 'Theo dõi viêm loét dạ dày'],
        preparation: ['Nhịn ăn 6-8 giờ trước', 'Ngưng thuốc chống đông nếu có', 'Ký cam kết thủ thuật'],
        procedureSteps: ['Gây tê họng', 'Đưa ống nội soi qua miệng', 'Quan sát và sinh thiết nếu cần'],
        duration: '15-30 phút',
        recovery: '1-2 giờ nghỉ ngơi, có thể về nhà cùng ngày',
        risks: 'Chảy máu, Thủng (hiếm gặp), Phản ứng với thuốc tê', // Đã sửa thành string
        costEstimate: '1.500.000 - 3.000.000 VND',
        bhyCoverage: true,
        source: 'Hướng dẫn nội soi tiêu hóa',
        lastUpdated: new Date().toISOString()
      },
      {
        id: '2',
        name: 'Siêu âm ổ bụng',
        medicalTerm: 'Abdominal Ultrasound',
        description: 'Phương pháp chẩn đoán hình ảnh không xâm lấn sử dụng sóng siêu âm để quan sát các cơ quan trong ổ bụng',
        indications: ['Đau bụng', 'Vàng da', 'Theo dõi gan, thận, túi mật', 'Sàng lọc bệnh lý ổ bụng'],
        preparation: ['Nhịn ăn 4-6 giờ (siêu âm gan mật)', 'Uống nước làm đầy bàng quang (siêu âm tiểu khung)'],
        procedureSteps: ['Bôi gel lên da bụng', 'Di chuyển đầu dò', 'Ghi hình và đo đạc'],
        duration: '15-20 phút',
        recovery: 'Không cần nghỉ ngơi, có thể hoạt động bình thường ngay',
        risks: 'Không có (phương pháp an toàn)',
        costEstimate: '300.000 - 800.000 VND',
        bhyCoverage: true,
        source: 'Hướng dẫn siêu âm Bộ Y tế',
        lastUpdated: new Date().toISOString()
      }
    ]
    
    // Filter by query
    const filteredProcedures = mockProcedures.filter(procedure => 
      procedure.name.toLowerCase().includes(query.toLowerCase()) ||
      procedure.medicalTerm.toLowerCase().includes(query.toLowerCase()) ||
      procedure.indications.some(indication => indication.toLowerCase().includes(query.toLowerCase()))
    )
    
    return filteredProcedures.slice(0, limit)
    
  } catch (error) {
    console.error('❌ Medical procedures search error:', error)
    return []
  }
}

// Helper functions
function generateMockPrices(drugName: string, location?: string): DrugPrice[] {
  const pharmacies = [
    { name: 'Nhà thuốc Long Châu', base: 50000 },
    { name: 'Pharmacity', base: 55000 },
    { name: 'Nhà thuốc An Khang', base: 48000 },
    { name: 'Medigo', base: 52000 }
  ]
  
  return pharmacies.map(pharmacy => {
    const variance = Math.random() * 0.2 - 0.1 // -10% to +10%
    const price = pharmacy.base * (1 + variance)
    
    return {
      drugName,
      pharmacy: pharmacy.name,
      price: `${Math.round(price).toLocaleString('vi-VN')} VND`,
      location: location || 'Hà Nội',
      lastUpdated: new Date().toISOString(),
      inStock: Math.random() > 0.2,
      deliveryAvailable: Math.random() > 0.4,
      source: 'Hệ thống giá thuốc'
    }
  })
}

// Type Definitions
interface DrugInfo {
  id: string
  name: string
  genericName: string
  brandNames: string[]
  category: string
  indications: string[]
  dosage: {
    adult: string
    child: string
    maxDaily: string
  }
  contraindications: string[]
  sideEffects: string[]
  warnings: string[]
  bhyCoverage: boolean
  prescriptionRequired: boolean
  source: string
  lastUpdated: string
}

interface DrugPrice {
  drugName: string
  pharmacy: string
  price: string
  location: string
  lastUpdated: string
  inStock: boolean
  deliveryAvailable: boolean
  source: string
}

interface HospitalInfo {
  id: string
  name: string
  address: string
  phone: string
  type: string
  specialties: string[]
  workingHours: string
  emergency: string
  website: string
  description: string
  hasEmergency: boolean
  coordinates?: {
    lat: number
    lng: number
  }
}

// Added missing type definitions:
interface DiseaseInfo {
  id: string
  name: string
  medicalTerm: string
  symptoms: string[]
  causes: string[]
  diagnosis: string[]
  treatment: string[]
  prevention: string[]
  riskFactors: string[]
  complications: string[]
  source: string
  lastUpdated: string
}

interface MedicalNews {
  id: string
  title: string
  summary: string
  content: string
  source: string
  publishDate: string
  category: string
  tags: string[]
  url: string
  author: string
}

interface MedicalProcedure {
  id: string
  name: string
  medicalTerm: string
  description: string
  indications: string[]
  preparation: string[]
  procedureSteps: string[]
  duration: string
  recovery: string
  risks: string // Đây là string, không phải string[]
  costEstimate: string
  bhyCoverage: boolean
  source: string
  lastUpdated: string
}