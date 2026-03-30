const ChatSession = require("./models/ChatSession");

// Cấu hình cửa sổ ngữ cảnh (Sliding Window Limit)
// Ví dụ: Chỉ lấy 10 tin nhắn gần nhất để tránh vượt quá số lượng Token của máy tính.
const MAX_CONTEXT_MESSAGES = 10;

/**
 * Lưu tin nhắn mới vào MongoDB
 * @param {string} sessionId - ID của phiên chat
 * @param {string} userId - ID của người dùng
 * @param {string} role - "user" hoặc "assistant"
 * @param {string} content - Nội dung tin nhắn
 */
const saveMessage = async (sessionId, userId, role, content) => {
  try {
    // Tìm session hiện tại hoặc tạo mới nếu chưa có
    let session = await ChatSession.findOne({ session_id: sessionId });

    if (!session) {
      session = new ChatSession({
        session_id: sessionId,
        user_id: userId,
        messages: [],
      });
    }

    // Thêm tin nhắn mới vào kho
    session.messages.push({ role, content });

    await session.save();
    return session;
  } catch (error) {
    console.error("Lỗi khi lưu tin nhắn:", error);
    throw error;
  }
};

/**
 * Lấy lịch sử chat (Có giới hạn số lượng tin nhắn)
 * @param {string} sessionId - ID của phiên chat
 * @returns {Array} Mảng các tin nhắn đã được cắt đúng giới hạn
 */
const getHistoryWithLimit = async (sessionId) => {
  try {
    const session = await ChatSession.findOne({ session_id: sessionId });

    if (!session || session.messages.length === 0) {
      return [];
    }

    // Cắt lấy N tin nhắn mới nhất (Sliding Window)
    // Ví dụ: có 20 tin nhắn, giới hạn là 10, thì lấy từ index 10 đến 19.
    let messages = session.messages.slice(-MAX_CONTEXT_MESSAGES);

    // Chỉ cần trả về role và content cho Prompt
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  } catch (error) {
    console.error("Lỗi khi lấy lịch sử:", error);
    throw error;
  }
};

module.exports = { saveMessage, getHistoryWithLimit };
