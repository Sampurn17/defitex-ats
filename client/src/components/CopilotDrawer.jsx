import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Send,
  ShieldAlert,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import apiClient from '../api/client';

const STARTER_QUESTIONS = [
  'Who has the shortest notice period?',
  'Summarize our hiring policy',
  'Who is currently in Interview?',
  'Which candidates have React skills?',
];

const CITATION_REGEX = /(\[(?:Candidate|Policy):\s*[^\]]+\])/g;

function MessageWithCitations({ text }) {
  const parts = String(text || '').split(CITATION_REGEX);

  return (
    <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
      {parts.map((part, idx) => {
        if (/^\[(?:Candidate|Policy):\s*[^\]]+\]$/.test(part)) {
          return (
            <span
              key={idx}
              className="mx-0.5 inline-flex items-center rounded border border-blue-700 bg-[#0c1322] px-1.5 py-0.5 text-[11px] font-semibold text-blue-300"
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

export default function CopilotDrawer({ role = 'Recruiter', onActionExecuted }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Ask me about candidates, open roles, or your uploaded hiring policy. As a Recruiter, you can also ask me to update a candidate stage or notice period.',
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

  return (
    <aside className="flex h-[calc(100vh-4.25rem)] w-full shrink-0 flex-col border-t border-blue-950 bg-[#070b14] lg:sticky lg:top-[4.25rem] lg:w-96 lg:border-t-0 lg:border-l">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-blue-950 bg-black px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-blue-700 bg-blue-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-white">ATS Copilot</h2>
            <p className="text-[11px] text-blue-400">
              Grounded in MongoDB &amp; Policy
            </p>
          </div>
        </div>
        <span className="rounded border border-blue-900 bg-[#0c1322] px-2 py-0.5 text-[10px] font-semibold text-blue-300">
          {role}
        </span>
      </div>

      {/* Starter Question Chips */}
      <div className="border-b border-blue-950 bg-[#070b14] px-3 py-2.5">
        <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
          Quick Prompts
        </p>
        <div className="flex flex-wrap gap-1.5">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(q)}
              className="rounded-md border border-blue-900 bg-[#0c1322] px-2 py-1 text-left text-[11px] font-medium text-blue-200 transition-colors hover:border-blue-600 hover:bg-blue-950 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div
              key={msg.id}
              className={`flex flex-col gap-1.5 ${
                isUser ? 'items-end' : 'items-start'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                {isUser ? (
                  <>
                    <span>You</span>
                    <User className="h-3 w-3 text-blue-400" />
                  </>
                ) : (
                  <>
                    <Bot className="h-3 w-3 text-blue-400" />
                    <span>Copilot</span>
                  </>
                )}
              </div>

              <div
                className={`max-w-[92%] rounded-xl border px-3.5 py-2.5 ${
                  isUser
                    ? 'border-blue-600 bg-blue-600 text-xs text-white'
                    : msg.isError
                      ? 'border-blue-800 bg-[#0c1322] text-blue-200'
                      : 'border-blue-950 bg-black text-slate-200'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap text-xs leading-relaxed">
                    {msg.text}
                  </p>
                ) : msg.isError ? (
                  <div className="flex items-start gap-2 text-xs text-blue-200">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
                    <span>{msg.text}</span>
                  </div>
                ) : (
                  <MessageWithCitations text={msg.text} />
                )}

                {/* Action Proposal Confirmation Card */}
                {msg.actionProposal && (
                  <div className="mt-3 rounded-lg border border-blue-600 bg-[#0c1322] p-3">
                    <div className="mb-1 text-[10px] font-bold tracking-wide text-blue-400 uppercase">
                      Pending Action Approval
                    </div>
                    <p className="text-xs font-medium text-white">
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
                          className="inline-flex items-center gap-1 rounded-md border border-blue-500 bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {executingId === msg.id ? 'Applying...' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          disabled={executingId === msg.id}
                          onClick={() => handleCancelProposal(msg.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-blue-900 bg-black px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-blue-700 hover:text-white disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 text-[11px] font-semibold text-blue-300">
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
          <div className="flex items-center gap-2 text-xs text-blue-400">
            <Bot className="h-3.5 w-3.5 animate-pulse" />
            <span>Thinking...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-blue-950 bg-black p-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about candidates, policy, or updates..."
            className="flex-1 rounded-lg border border-blue-950 bg-[#070b14] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </aside>
  );
}
