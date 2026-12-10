import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Send,
  AlertCircle,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import apiClient from '../api/client';

const CITATION_REGEX = /(\[(?:Candidate|Policy):\s*[^\]]+\])/g;

const cleanReplyText = (text) =>
  String(text || '')
    .replace(/\$\\le\$/g, '<=')
    .replace(/\$\\ge\$/g, '>=')
    .replace(/\\le\b/g, '<=')
    .replace(/\\ge\b/g, '>=')
    .replace(/\$([^$\n]{1,30})\$/g, '$1');

function MessageWithCitations({ text }) {
  const parts = cleanReplyText(text).split(CITATION_REGEX);

  return (
    <div className="whitespace-pre-wrap text-xs leading-relaxed text-[#1C1917]">
      {parts.map((part, idx) => {
        if (/^\[(?:Candidate|Policy):\s*[^\]]+\]$/.test(part)) {
          return (
            <span
              key={idx}
              className="mx-0.5 inline-flex items-center rounded-md border border-indigo-200 bg-[#EEF2FF] px-1.5 py-0.5 text-[11px] font-medium text-[#4F46E5]"
            >
              {part}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </div>
  );
}

export default function CopilotDrawer({ onActionExecuted }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Ask me about candidates, open roles, or your uploaded hiring policy. You can also ask me to update a stage, notice period, or reject & delete a candidate.',
      actionProposal: null,
      proposalStatus: null,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [executingId, setExecutingId] = useState(null);
  const bottomRef = useRef(null);
  const nextIdRef = useRef(1);

  const createId = (prefix) => {
    nextIdRef.current += 1;
    return `${prefix}-${nextIdRef.current}`;
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: createId('user'),
      sender: 'user',
      text: trimmed,
    };

    const history = messages
      .filter((m) => m.id !== 'welcome' && !m.isError && m.text)
      .slice(-6)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const { data } = await apiClient.post('/chat', {
        message: trimmed,
        history,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: createId('assistant'),
          sender: 'assistant',
          text: data.reply || 'No response received.',
          actionProposal: data.actionProposal || null,
          proposalStatus: data.actionProposal ? 'pending' : null,
        },
      ]);
    } catch (err) {
      const errMsg =
        err.response?.data?.error || 'Failed to get a response from Copilot.';
      setMessages((prev) => [
        ...prev,
        {
          id: createId('error'),
          sender: 'assistant',
          text: errMsg,
          isError: true,
          actionProposal: null,
          proposalStatus: null,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleApproveProposal = async (messageId, proposal) => {
    setExecutingId(messageId);
    try {
      const { data } = await apiClient.post('/chat/execute-action', proposal);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, proposalStatus: 'approved' } : m
        )
      );
      setMessages((prev) => [
        ...prev,
        {
          id: createId('executed'),
          sender: 'assistant',
          text: data.message || 'Action approved and applied.',
          actionProposal: null,
          proposalStatus: null,
        },
      ]);
      onActionExecuted?.();
    } catch (err) {
      const errMsg =
        err.response?.data?.error || 'Failed to execute approved action.';
      setMessages((prev) => [
        ...prev,
        {
          id: createId('exec-err'),
          sender: 'assistant',
          text: errMsg,
          isError: true,
          actionProposal: null,
          proposalStatus: null,
        },
      ]);
    } finally {
      setExecutingId(null);
    }
  };

  const handleCancelProposal = (messageId) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, proposalStatus: 'cancelled' } : m
      )
    );
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open ATS Copilot"
        className="fixed right-6 bottom-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-lg transition-colors hover:bg-indigo-700"
      >
        <Bot className="h-6 w-6" />
      </button>
    );
  }

  return (
    <aside className="fixed right-6 bottom-6 z-50 flex h-[500px] max-h-[82vh] w-[380px] max-w-[92vw] flex-col overflow-hidden rounded-xl border border-[#E7E5E4] bg-white shadow-xl transition-all duration-150">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E7E5E4] bg-[#FAF8F6] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#1C1917]">ATS Copilot</h2>
            <p className="text-[11px] text-[#57534E]">
              Grounded in MongoDB &amp; Policy
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Minimize ATS Copilot"
          className="rounded-md p-1 text-[#57534E] transition-colors hover:bg-stone-200/60 hover:text-[#1C1917]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF8F6] p-4">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div
              key={msg.id}
              className={`flex flex-col gap-1 ${
                isUser ? 'items-end' : 'items-start'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#57534E]">
                {isUser ? (
                  <>
                    <span>You</span>
                    <User className="h-3 w-3 text-[#4F46E5]" />
                  </>
                ) : (
                  <>
                    <Bot className="h-3 w-3 text-[#4F46E5]" />
                    <span>Copilot</span>
                  </>
                )}
              </div>

              <div
                className={`max-w-[92%] rounded-xl border px-3.5 py-2.5 shadow-xs ${
                  isUser
                    ? 'border-[#4F46E5] bg-[#4F46E5] text-xs text-white'
                    : msg.isError
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-[#E7E5E4] bg-white text-[#1C1917]'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap text-xs leading-relaxed">
                    {msg.text}
                  </p>
                ) : msg.isError ? (
                  <div className="flex items-start gap-2 text-xs text-rose-700">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                    <span>{msg.text}</span>
                  </div>
                ) : (
                  <MessageWithCitations text={msg.text} />
                )}

                {/* Action Proposal Confirmation Card */}
                {msg.actionProposal && (
                  <div className="mt-3 rounded-lg border border-indigo-200 bg-[#EEF2FF] p-3">
                    <div className="mb-1 text-[10px] font-semibold text-[#4F46E5]">
                      Pending Action Approval
                    </div>
                    <p className="text-xs font-medium text-[#1C1917]">
                      {msg.actionProposal.summary}
                    </p>

                    {msg.proposalStatus === 'pending' ? (
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={executingId === msg.id}
                          onClick={() =>
                            handleApproveProposal(msg.id, msg.actionProposal)
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-[#4F46E5] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {executingId === msg.id ? 'Applying...' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          disabled={executingId === msg.id}
                          onClick={() => handleCancelProposal(msg.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E7E5E4] bg-white px-2.5 py-1 text-xs font-medium text-[#57534E] transition-colors hover:bg-stone-50 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 text-[11px] font-medium text-[#4F46E5]">
                        {msg.proposalStatus === 'approved'
                          ? 'Approved & executed'
                          : 'Action cancelled'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-[#4F46E5]">
            <Bot className="h-3.5 w-3.5" />
            <span>Thinking...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#E7E5E4] bg-white p-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about candidates, policy, or updates..."
            className="flex-1 rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] px-3 py-2 text-xs text-[#1C1917] placeholder-[#57534E] focus:border-[#4F46E5] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </aside>
  );
}
