
const express = require("express");
const authenticateToken = require("../middleware/auth.middleware");

const router = express.Router();

const RAG_SERVICE_URL =
  process.env.RAG_SERVICE_URL || "http://127.0.0.1:8000";

router.post("/chat", authenticateToken, async (req, res) => {
  try {
    const { question, history = [] } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid question (maximum 1000 characters).",
      });
    }

    if (
      !Array.isArray(history) ||
      history.length > 6 ||
      history.some(
        (item) =>
          !item ||
          typeof item !== "object" ||
          !["user", "assistant"].includes(item.role) ||
          typeof item.content !== "string"
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation history.",
      });
    }

    const serviceToken = process.env.RAG_SERVICE_TOKEN;

    if (!serviceToken) {
      console.error("RAG_SERVICE_TOKEN is not configured.");

      return res.status(503).json({
        success: false,
        message: "AI assistant service is not configured.",
      });
    }

    const response = await fetch(`${RAG_SERVICE_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RAG-Service-Token": serviceToken,
      },
      body: JSON.stringify({
        question: question.trim(),
        history,
      }),
      signal: AbortSignal.timeout(60000),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("RAG service returned status:", response.status);

      return res.status(502).json({
        success: false,
        message: "AI assistant service returned an error.",
      });
    }

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.error("AI assistant error:", error.message);

    return res.status(503).json({
      success: false,
      message: "AI assistant is temporarily unavailable.",
    });
  }
});

module.exports = router;
