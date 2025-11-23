// src/lib/ai.js
import { GoogleGenerativeAI } from "@google/generative-ai";

// Thay API KEY của bạn vào đây
const API_KEY = "AIzaSyDotBWTKowb0DiAtauuYcReMLosNgD4ZnE"; 

const genAI = new GoogleGenerativeAI(API_KEY);

export async function analyzeContent(text, imageUrl = null) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    let prompt = `Bạn là một trợ lý kiểm duyệt nội dung cho Admin.
    Hãy phân tích nội dung sau và cho biết nó có vi phạm tiêu chuẩn cộng đồng không (Bạo lực, 18+, Ngôn từ thù ghét, Lừa đảo).
    
    Nội dung văn bản: "${text || 'Không có văn bản'}"
    
    Hãy trả về kết quả dưới dạng JSON thuần túy (không markdown) với cấu trúc:
    {
      "isSafe": boolean,
      "reason": "Giải thích ngắn gọn tiếng Việt",
      "riskScore": number (thang 1-10)
    }`;

    // Nếu có ảnh, xử lý ảnh (logic này cần xử lý chuyển URL thành base64/blob nếu ảnh từ Supabase, 
    // nhưng để đơn giản ta bắt đầu với Text trước hoặc chỉ gửi URL để AI tự đọc nếu model hỗ trợ link public)
    // *Lưu ý: Gemini API trực tiếp từ client thường cần Base64 Part cho ảnh, ở demo này ta tập trung vào Text trước nhé*

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const textResponse = response.text();
    
    // Clean json string (đôi khi AI trả về ```json ... ```)
    const jsonStr = textResponse.replace(/```json|```/g, '').trim();
    console.log("AI Raw Response:", jsonStr);
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("AI Error:", error);
    return { isSafe: true, reason: "Lỗi AI, cần kiểm tra thủ công", riskScore: 0 };
  }
}

export async function generateDashboardInsights(stats, deviceData) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Biến dữ liệu thành chuỗi để AI đọc
    const dataString = JSON.stringify({
      totalUsers: stats.users,
      pendingReports: stats.reports,
      totalMoments: stats.moments,
      deviceDistribution: deviceData
    });

    const prompt = `
      Bạn là một chuyên gia phân tích dữ liệu cho ứng dụng mạng xã hội.
      Dưới đây là số liệu hiện tại của hệ thống: ${dataString}
      
      Hãy phân tích ngắn gọn (tối đa 3 câu) về tình hình sức khỏe của hệ thống.
      Đưa ra 1 lời khen và 1 cảnh báo hoặc lời khuyên cụ thể để Admin cải thiện.
      Văn phong chuyên nghiệp, ngắn gọn, đi thẳng vào vấn đề.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("AI Insight Error:", error);
    return "Không thể phân tích dữ liệu lúc này.";
  }
}