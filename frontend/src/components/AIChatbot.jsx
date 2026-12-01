
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../services/api";

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm MediFlow AI Assistant. I can help you understand MediFlow features, appointments, doctor search and queue management.",
      welcome: true,
    },
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(event) {
    event.preventDefault();

    const text = question.trim();
    if (!text || loading) return;

    const token = localStorage.getItem("mediflow_token");

    if (!token) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Please log in again to use the AI assistant.",
        },
      ]);
      return;
    }

    const history = messages
      .filter((message) => !message.welcome)
      .slice(-6)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [
      ...prev,
      { role: "user", content: text },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await apiRequest("/ai/chat", {
        method: "POST",
        token,
        body: JSON.stringify({
          question: text,
          history,
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.answer,
          sources: response.sources || [],
          flowchart: response.flowchart || [],
          grounded: response.grounded,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error.message || "Sorry, the AI assistant is unavailable right now.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Floating chatbot button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open MediFlow AI Assistant"
          className="fixed bottom-6 right-6 z-50 flex h-16 w-16 items-center justify-center rounded-full bg-teal-700 text-3xl text-white shadow-xl transition hover:scale-105 hover:bg-teal-800"
        >
          ✨
        </button>
      )}

      {/* Chat window */}
      {isOpen && (
        <section className="fixed bottom-5 right-5 z-50 flex h-[min(620px,85vh)] w-[min(400px,calc(100vw-40px))] flex-col overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-2xl">
          {/* Header */}
          <header className="flex items-center justify-between bg-gradient-to-r from-teal-700 to-teal-600 px-4 py-4 text-white">
            <div>
              <h2 className="font-bold">MediFlow AI Assistant</h2>
              <p className="mt-1 text-xs text-teal-50">
                Ask me about MediFlow
              </p>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
              className="rounded-lg px-3 py-1 text-xl hover:bg-white/15"
            >
              ×
            </button>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "rounded-br-sm bg-teal-700 text-white"
                      : "rounded-bl-sm border border-slate-100 bg-white text-slate-700 shadow-sm"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.content}</p>

                  {message.sources?.length > 0 && (
                    <div className="mt-3 border-t border-slate-100 pt-2">
                      <p className="mb-2 text-xs font-bold text-teal-800">
                        Sources
                      </p>

                      {message.sources.map((source, sourceIndex) => (
                        <p
                          key={sourceIndex}
                          className="mb-1 text-xs text-slate-500"
                        >
                          • {source.heading} ({source.source})
                        </p>
                      ))}
                    </div>
                  )}

                  {message.flowchart?.length > 0 && (
                    <div className="mt-3 border-t border-slate-100 pt-2">
                      <p className="mb-2 text-xs font-bold text-teal-800">
                        Steps
                      </p>

                      <ol className="list-inside list-decimal space-y-1 text-xs text-slate-600">
                        {message.flowchart.map((step, stepIndex) => (
                          <li key={stepIndex}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {message.grounded === true && (
                    <p className="mt-2 text-[10px] font-semibold text-emerald-700">
                      ✓ Based on MediFlow documentation
                    </p>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="w-fit rounded-xl bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                MediFlow AI is thinking...
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={sendMessage}
            className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
          >
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask something about MediFlow..."
              maxLength={1000}
              disabled={loading}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>

          <p className="bg-white pb-2 text-center text-[10px] text-slate-400">
            MediFlow assistant · Not for medical advice
          </p>
        </section>
      )}
    </>
  );
}
