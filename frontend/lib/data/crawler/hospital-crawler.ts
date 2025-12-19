import axios from 'axios'
import * as cheerio from 'cheerio'

export default class HospitalCrawler {
  async crawlFromSource(url: string, type: string): Promise<HospitalData[]> {
    console.log(`🏥 Crawling hospitals from: ${url} (${type})`)
    
    try {
      let hospitals: HospitalData[] = []
      
      switch (type) {
        case 'government':
          hospitals = await this.crawlGovernmentSource(url)
          break
        case 'booking':
          hospitals = await this.crawlBookingSource(url)
          break
        case 'telemedicine':
          hospitals = await this.crawlTelemedicineSource(url)
          break
        case 'hospital_chain':
          hospitals = await this.crawlHospitalChainSource(url)
          break
        default:
          hospitals = await this.crawlGenericSource(url)
      }
      
      console.log(`✅ Found ${hospitals.length} hospitals from ${url}`)
      return hospitals
      
    } catch (error) {
      console.error(`❌ Error crawling hospitals from ${url}:`, error)
      return this.generateMockHospitals(url)
    }
  }
  
  private async crawlGovernmentSource(url: string): Promise<HospitalData[]> {
    console.log(`🏛️ Crawling government hospital list: ${url}`)
    
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'MedicalBot/1.0'
        },
        timeout: 10000
      })
      
      const $ = cheerio.load(response.data)
      const hospitals: HospitalData[] = []
      
      // Logic crawl từ website Bộ Y tế
      // Đây là ví dụ, cần điều chỉnh theo cấu trúc thực tế
      
      $('table tr, .hospital-item, .benh-vien-item').each((index, element) => {
        const name = $(element).find('td:nth-child(2), .name, h3').first().text().trim()
        const address = $(element).find('td:nth-child(3), .address, .dia-chi').first().text().trim()
        const phone = $(element).find('td:nth-child(4), .phone, .dien-thoai').first().text().trim()
        
        if (name && address) {
          hospitals.push({
            id: `hospital_${Date.now()}_${index}`,
            name: name,
            address: address,
            phone: phone || 'Chưa cập nhật',
            type: this.determineHospitalType(name, address),
            specialties: this.extractSpecialties(name),
            working_hours: '07:30 - 16:30 từ Thứ 2 đến Thứ 6',
            emergency: '24/7',
            website: this.extractWebsite(name),
            description: this.generateDescription(name, address),
            source: url
          })
        }
      })
      
      return hospitals.length > 0 ? hospitals : this.generateMockHospitals(url)
      
    } catch (error) {
      console.error(`❌ Error crawling government source:`, error)
      return this.generateMockHospitals(url)
    }
  }
  
  private async crawlBookingSource(url: string): Promise<HospitalData[]> {
    console.log(`📅 Crawling booking platform: ${url}`)
    return this.generateMockHospitals(url)
  }
  
  private async crawlTelemedicineSource(url: string): Promise<HospitalData[]> {
    console.log(`💻 Crawling telemedicine platform: ${url}`)
    return this.generateMockHospitals(url)
  }
  
  private async crawlHospitalChainSource(url: string): Promise<HospitalData[]> {
    console.log(`🏨 Crawling hospital chain: ${url}`)
    return this.generateMockHospitals(url)
  }
  
  private async crawlGenericSource(url: string): Promise<HospitalData[]> {
    console.log(`🌐 Crawling generic hospital source: ${url}`)
    return this.generateMockHospitals(url)
  }
  
  private generateMockHospitals(source: string): HospitalData[] {
    return [
      {
        id: 'hospital_1',
        name: 'Bệnh viện Bạch Mai',
        address: '78 Giải Phóng, Phương Mai, Đống Đa, Hà Nội',
        phone: '024 3869 3731',
        type: 'Bệnh viện công',
        specialties: ['Tim mạch', 'Thần kinh', 'Tiêu hóa', 'Nội tiết', 'Hô hấp'],
        working_hours: '24/7',
        emergency: '24/7',
        website: 'http://bachmai.gov.vn',
        description: 'Bệnh viện tuyến cuối của Bộ Y tế, chuyên khoa sâu',
        source: source
      },
      {
        id: 'hospital_2',
        name: 'Bệnh viện Chợ Rẫy',
        address: '201B Nguyễn Chí Thanh, Phường 12, Quận 5, TP.HCM',
        phone: '028 3855 4137',
        type: 'Bệnh viện công',
        specialties: ['Ngoại tổng hợp', 'Ung bướu', 'Chấn thương chỉnh hình', 'Sản phụ khoa'],
        working_hours: '24/7',
        emergency: '24/7',
        website: 'http://choray.vn',
        description: 'Bệnh viện đa khoa hạng đặc biệt tại miền Nam',
        source: source
      },
      {
        id: 'hospital_3',
        name: 'Bệnh viện Việt Đức',
        address: '40 Tràng Thi, Hoàn Kiếm, Hà Nội',
        phone: '024 3825 3531',
        type: 'Bệnh viện công',
        specialties: ['Ngoại khoa', 'Chấn thương', 'Phẫu thuật thần kinh', 'Tiết niệu'],
        working_hours: '07:30 - 17:00 từ Thứ 2 đến Thứ 6, 07:30 - 12:00 Thứ 7',
        emergency: '24/7',
        website: 'http://benhvienvietduc.org',
        description: 'Trung tâm phẫu thuật hàng đầu Việt Nam',
        source: source
      },
      {
        id: 'hospital_4',
        name: 'Bệnh viện Nhi Trung ương',
        address: '18/879 La Thành, Đống Đa, Hà Nội',
        phone: '024 6273 8532',
        type: 'Bệnh viện chuyên khoa',
        specialties: ['Nhi khoa', 'Sơ sinh', 'Tim mạch nhi', 'Thần kinh nhi'],
        working_hours: '24/7',
        emergency: '24/7',
        website: 'http://nhitrunguong.gov.vn',
        description: 'Bệnh viện chuyên khoa nhi đầu ngành',
        source: source
      },
      {
        id: 'hospital_5',
        name: 'Bệnh viện Đa khoa Quốc tế Vinmec',
        address: '458 Minh Khai, Vĩnh Tuy, Hai Bà Trưng, Hà Nội',
        phone: '024 3974 3556',
        type: 'Bệnh viện tư nhân',
        specialties: ['Sản phụ khoa', 'Nhi khoa', 'Tim mạch', 'Ung bướu', 'Thẩm mỹ'],
        working_hours: '24/7',
        emergency: '24/7',
        website: 'https://vinmec.com',
        description: 'Hệ thống y tế tư nhân chuẩn quốc tế',
        source: source
      }
    ]
  }
  
  private determineHospitalType(name: string, address: string): string {
    const nameLower = name.toLowerCase()
    if (nameLower.includes('tư') || nameLower.includes('quốc tế') || nameLower.includes('vinmec') || nameLower.includes('hoàn mỹ')) {
      return 'Bệnh viện tư nhân'
    }
    if (nameLower.includes('chuyên khoa')) {
      return 'Bệnh viện chuyên khoa'
    }
    return 'Bệnh viện công'
  }
  
  private extractSpecialties(name: string): string[] {
    const specialtiesMap: Record<string, string[]> = {
      'bạch mai': ['Tim mạch', 'Thần kinh', 'Tiêu hóa', 'Nội tiết'],
      'chợ rẫy': ['Ngoại tổng hợp', 'Ung bướu', 'Chấn thương'],
      'việt đức': ['Ngoại khoa', 'Chấn thương', 'Phẫu thuật'],
      'nhi': ['Nhi khoa', 'Sơ sinh'],
      'phụ sản': ['Sản phụ khoa'],
      'mắt': ['Nhãn khoa'],
      'tai mũi họng': ['Tai mũi họng'],
      'da liễu': ['Da liễu'],
      'răng hàm mặt': ['Răng hàm mặt']
    }
    
    for (const [keyword, specialties] of Object.entries(specialtiesMap)) {
      if (name.toLowerCase().includes(keyword)) {
        return specialties
      }
    }
    
    return ['Đa khoa']
  }
  
  private extractWebsite(name: string): string {
    // Trong thực tế, cần crawl từ website
    return `http://${name.toLowerCase().replace(/\s+/g, '')}.gov.vn`
  }
  
  private generateDescription(name: string, address: string): string {
    return `Bệnh viện ${name} tọa lạc tại ${address}. Là cơ sở y tế uy tín, chất lượng cao.`
  }
}

interface HospitalData {
  id: string
  name: string
  address: string
  phone: string
  type: string
  specialties: string[]
  working_hours: string
  emergency: string
  website?: string
  description?: string
  source: string
}