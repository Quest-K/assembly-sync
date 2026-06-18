const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');

// ==========================================
// ⚠️ 본인의 정보로 반드시 변경해 주세요!
// ==========================================
const NATIONAL_ASSEMBLY_API_KEY = 'c04dde6da6844ae1a6ac7fc483a0d654'; 
const SUPABASE_URL = 'https://lnjduracoqurhlbzxefb.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxuamR1cmFjb3F1cmhsYnp4ZWZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3MDMwNjgsImV4cCI6MjA5NzI3OTA2OH0.9FM8_VhfEusohvG6JGvss36m10BRj3nCP5qtJk0SWM8';
// ==========================================

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function fetchAndSync() {
    try {
        console.log('🔄 국회 API로부터 의원 데이터 수집 시작...');
        
        // 국회 오픈 API 호출
        const response = await axios.get(`https://open.assembly.go.kr/portal/openapi/nwvrqwxyaytdsfvhu`, {
            params: {
                KEY: NATIONAL_ASSEMBLY_API_KEY,
                Type: 'json',
                pIndex: 1,
                pSize: 500 // 300명이 넘으므로 넉넉하게 세팅
            }
        });

        // API 응답 구조 검증 및 데이터 추출
        if (!response.data || !response.data.nwvrqwxyaytdsfvhu) {
            throw new Error('API 응답 형식이 올바르지 않거나 키가 만료되었습니다. 인증키를 다시 확인해 주세요.');
        }

        const rawData = response.data.nwvrqwxyaytdsfvhu[1].row;
        console.log(`📊 국회포털에서 수집된 의원 수: ${rawData.length}명`);

        // 우리 Supabase DB 구조(politicians 테이블)에 맞게 데이터 매핑
        const insertData = rawData.map(item => ({
            name: item.HG_NM,                    // 이름
            party: item.POLY_NM,                 // 정당명
            district: item.ORIG_NM,              // 지역구
            committee: item.CMIT_NM || '미정',    // 소속 상임위 (없을 경우 분기 처리)
            email: item.E_MAIL,                  // 이메일
            attendance_rate: null,               // 초기 출석률 (추후 업데이트)
            total_asset: null,                   // 초기 자산 (추후 업데이트)
            bills_count: 0                       // 초기 법안 수
        }));

        console.log('💾 Supabase DB에 일괄 적재(Bulk Insert) 중...');
        
        // Supabase DB에 300명 데이터 한 번에 밀어넣기
        const { data, error } = await supabase
            .from('politicians')
            .insert(insertData);

        if (error) throw error;

        console.log('🎉 성공! 국회의원 데이터가 내 데이터베이스에 완벽히 저장되었습니다.');

    } catch (error) {
        console.error('❌ 데이터 동기화 실패:', error.message);
    }
}

fetchAndSync();