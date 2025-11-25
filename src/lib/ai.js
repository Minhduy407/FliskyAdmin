const apiKey = ""; // Để trống, hệ thống sẽ tự động inject key khi chạy

// Cấu hình Model mới nhất hỗ trợ trong môi trường này
const MODEL_NAME = "gemini-2.5-flash-preview-09-2025";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`;

/**
 * Hàm gọi Gemini API chung
 */
async function callGemini(prompt, responseJson = false) {
  const delays = [1000, 2000, 4000, 8000, 16000];
  let lastError;

  for (let i = 0; i <= 5; i++) {
    try {
      const payload = {
        contents: [{ parts: [{ text: prompt }] }]
      };
      
      if (responseJson) {
        payload.generationConfig = { 
          responseMimeType: "application/json" 
        };
      }

      const response = await fetch(`${API_URL}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini API Error: ${response.status} - ${errText}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!text) throw new Error("No response text from Gemini");

      return responseJson ? JSON.parse(text) : text;

    } catch (error) {
      lastError = error;
      if (i < 5) {
        await new Promise(resolve => setTimeout(resolve, delays[i]));
      }
    }
  }
  throw lastError;
}

/**
 * Phân tích nội dung (Text)
 */
export async function analyzeContent(text, imageUrl = null) {
  const prompt = `
    Bạn là một trợ lý kiểm duyệt nội dung cho Admin.
    Hãy phân tích nội dung sau và cho biết nó có vi phạm tiêu chuẩn cộng đồng không (Bạo lực, 18+, Ngôn từ thù ghét, Lừa đảo).
    
    Nội dung văn bản: "${text || 'Không có văn bản'}"
    
    Hãy trả về kết quả dưới dạng JSON thuần túy với cấu trúc:
    {
      "isSafe": boolean,
      "reason": "Giải thích ngắn gọn bằng tiếng Việt",
      "riskScore": number // thang 1-10
    }
  `;

  try {
    return await callGemini(prompt, true);
  } catch (error) {
    console.error("AI Analyze Error:", error);
    return { isSafe: true, reason: "Lỗi kết nối AI, vui lòng kiểm tra thủ công", riskScore: 0 };
  }
}

/**
 * Phân tích số liệu Dashboard (CẬP NHẬT MỚI CHO 2 BIỂU ĐỒ)
 */
export async function generateDashboardInsights(stats, userTrend, postsTrend) {
  try {
    // Biến dữ liệu thành chuỗi để AI đọc
    const dataString = JSON.stringify({
      totalUsers: stats.users,
      totalPosts: stats.posts,
      totalMessages: stats.messages,
      userGrowthLast7Days: userTrend, // Dữ liệu biểu đồ người dùng mới
      postActivityLast7Days: postsTrend // Dữ liệu biểu đồ bài đăng
    });

    const prompt = `
      Bạn là chuyên gia phân tích dữ liệu (Data Analyst) cho mạng xã hội Flicksy.
      Dưới đây là dữ liệu hoạt động 7 ngày qua: ${dataString}
      
      Nhiệm vụ:
      1. Nhận xét xu hướng tăng trưởng người dùng mới (Tăng/Giảm/Ổn định?).
      2. Đánh giá mức độ sôi nổi của cộng đồng qua số lượng bài đăng mới theo ngày.
      3. Đưa ra 1 lời khuyên ngắn gọn để cải thiện tương tác dựa trên các xu hướng này.
      
      Yêu cầu: Trả lời ngắn gọn khoảng 3-4 câu, văn phong chuyên nghiệp, tích cực. Không dùng markdown đậm/nghiêng.
    `;

    return await callGemini(prompt, false);
  } catch (error) {
    console.error("AI Insight Error:", error);
    return "Hiện tại không thể phân tích dữ liệu. Vui lòng thử lại sau.";
  }
}