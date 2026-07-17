import { NextResponse } from 'next/server';

function formatAnthropicMessages(messages: any[]) {
  let systemPrompt = '';
  const filteredMessages: any[] = [];

  for (const msg of messages) {
    if (msg.role === 'system') {
      systemPrompt += (systemPrompt ? '\n' : '') + msg.content;
    } else {
      filteredMessages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      });
    }
  }

  // Anthropic messages must alternate: user, assistant, user, assistant...
  // Merge consecutive messages with the same role.
  const collapsedMessages: any[] = [];
  for (const msg of filteredMessages) {
    if (collapsedMessages.length === 0) {
      collapsedMessages.push(msg);
    } else {
      const lastMsg = collapsedMessages[collapsedMessages.length - 1];
      if (lastMsg.role === msg.role) {
        lastMsg.content += '\n' + msg.content;
      } else {
        collapsedMessages.push(msg);
      }
    }
  }

  // Anthropic requires the first message to be from 'user'.
  if (collapsedMessages.length > 0 && collapsedMessages[0].role === 'assistant') {
    collapsedMessages.unshift({ role: 'user', content: 'Hello' });
  }

  // Anthropic requires at least one message.
  if (collapsedMessages.length === 0) {
    collapsedMessages.push({ role: 'user', content: 'Hello' });
  }

  return {
    system: systemPrompt || undefined,
    messages: collapsedMessages,
  };
}

export async function POST(request: Request) {
  try {
    let { baseURL, apiKey, model, messages, temperature, maxTokens } = await request.json();

    if (!baseURL) {
      return NextResponse.json({ error: 'Base URL is required' }, { status: 400 });
    }
    if (!model) {
      return NextResponse.json({ error: 'Model is required' }, { status: 400 });
    }
    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages array is required' }, { status: 400 });
    }

    // Ensure URL has a protocol prefix (http:// or https://)
    baseURL = baseURL.trim();
    if (!/^https?:\/\//i.test(baseURL)) {
      baseURL = `http://${baseURL}`;
    }

    const urlLower = baseURL.toLowerCase();
    const isAnthropicUrl = urlLower.includes('anthropic.com') || urlLower.endsWith('/messages') || urlLower.includes('/v1/messages');
    const isClaudeModel = model.toLowerCase().startsWith('claude');
    const isAnthropicBroker = urlLower.includes('openai.com') || urlLower.includes('apishop.ai') || urlLower.includes('openrouter.ai') || urlLower.includes('deepseek.com');
    const isAnthropicStyle = isAnthropicUrl || (isClaudeModel && !isAnthropicBroker);

    let targetUrl = baseURL;
    if (targetUrl.endsWith('/')) {
      targetUrl = targetUrl.slice(0, -1);
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    let body: any = {};

    if (isAnthropicStyle) {
      // Format URL for Anthropic if it's just the base domain
      if (!targetUrl.endsWith('/messages') && !targetUrl.endsWith('/v1/messages')) {
        targetUrl = `${targetUrl}/messages`;
      }

      if (apiKey && apiKey.trim()) {
        headers['x-api-key'] = apiKey.trim();
      }
      headers['anthropic-version'] = '2023-06-01';

      const formatted = formatAnthropicMessages(messages);
      body = {
        model: model,
        messages: formatted.messages,
        system: formatted.system,
        max_tokens: maxTokens || 4096,
        stream: true,
      };

      if (temperature !== undefined) {
        body.temperature = temperature;
      }

      // Automatically enable thinking/reasoning for modern Claude 3.7 models if requested or by default
      if (model.includes('claude-3-7')) {
        // If maxTokens is large enough, allocate thinking budget
        const tokensLimit = maxTokens || 4096;
        const budget = Math.min(1024, Math.floor(tokensLimit * 0.25) || 1024);
        body.thinking = {
          type: 'enabled',
          budget_tokens: budget
        };
        // For Anthropic, if thinking is enabled, max_tokens must be larger than budget_tokens
        body.max_tokens = Math.max(tokensLimit, budget + 1024);
      }
    } else {
      // Default to OpenAI compatibility
      const isOllamaUrl = urlLower.includes('ollama') || urlLower.includes('11434');

      if (isOllamaUrl) {
        // Ensure Ollama requests go to the /v1 compatibility endpoint
        if (!targetUrl.endsWith('/v1/chat/completions')) {
          if (targetUrl.endsWith('/v1')) {
            targetUrl = `${targetUrl}/chat/completions`;
          } else if (targetUrl.endsWith('/chat/completions')) {
            if (!targetUrl.includes('/v1/')) {
              targetUrl = targetUrl.replace(/\/chat\/completions$/, '/v1/chat/completions');
            }
          } else {
            targetUrl = `${targetUrl}/v1/chat/completions`;
          }
        }
      } else {
        if (!targetUrl.endsWith('/chat/completions') && !targetUrl.endsWith('/v1/chat/completions')) {
          targetUrl = `${targetUrl}/chat/completions`;
        }
      }

      if (apiKey && apiKey.trim()) {
        headers['Authorization'] = `Bearer ${apiKey.trim()}`;
      }

      body = {
        model: model,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        stream: true,
      };

      if (temperature !== undefined) {
        body.temperature = temperature;
      }
      if (maxTokens !== undefined) {
        body.max_tokens = maxTokens;
      }
    }

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    if (!res.ok) {
      const errorText = await res.text();
      return NextResponse.json(
        { error: `Provider API error: ${res.statusText}. Details: ${errorText.substring(0, 500)}` },
        { status: res.status }
      );
    }

    const reader = res.body?.getReader();
    if (!reader) {
      return NextResponse.json({ error: 'Response body is not readable' }, { status: 500 });
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        let buffer = '';
        let currentEvent = '';
        let insideThinkTag = false; // Used to handle local models streaming inline <think> tags

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;

              if (isAnthropicStyle) {
                if (trimmed.startsWith('event: ')) {
                  currentEvent = trimmed.slice(7);
                } else if (trimmed.startsWith('data: ')) {
                  const dataStr = trimmed.slice(6);
                  try {
                    const parsed = JSON.parse(dataStr);
                    if (currentEvent === 'content_block_delta' && parsed.delta) {
                      if (parsed.delta.type === 'thinking_delta' && parsed.delta.thinking) {
                        const payload = JSON.stringify({ type: 'thinking', text: parsed.delta.thinking });
                        controller.enqueue(encoder.encode(payload + '\n'));
                      } else if (parsed.delta.type === 'text_delta' && parsed.delta.text) {
                        const payload = JSON.stringify({ type: 'content', text: parsed.delta.text });
                        controller.enqueue(encoder.encode(payload + '\n'));
                      }
                    }
                  } catch (e) {
                    // Ignore parse errors on partial streams
                  }
                }
              } else {
                // OpenAI Style
                if (trimmed.startsWith('data: ')) {
                  const dataStr = trimmed.slice(6);
                  if (dataStr === '[DONE]') continue;
                  try {
                    const parsed = JSON.parse(dataStr);
                    
                    // Support native choices[0].delta.reasoning_content (DeepSeek-R1 style)
                    const reasoning = parsed.choices?.[0]?.delta?.reasoning_content || '';
                    const content = parsed.choices?.[0]?.delta?.content || '';

                    if (reasoning) {
                      const payload = JSON.stringify({ type: 'thinking', text: reasoning });
                      controller.enqueue(encoder.encode(payload + '\n'));
                    } else if (content) {
                      let text = content;
                      
                      // Also parse inline <think> and </think> tags if reasoning_content is not used
                      if (text.includes('<think>')) {
                        insideThinkTag = true;
                        text = text.replace('<think>', '');
                      }
                      
                      if (text.includes('</think>')) {
                        insideThinkTag = false;
                        const parts = text.split('</think>');
                        if (parts[0]) {
                          const payload = JSON.stringify({ type: 'thinking', text: parts[0] });
                          controller.enqueue(encoder.encode(payload + '\n'));
                        }
                        if (parts[1]) {
                          const payload = JSON.stringify({ type: 'content', text: parts[1] });
                          controller.enqueue(encoder.encode(payload + '\n'));
                        }
                      } else {
                        const payload = JSON.stringify({ 
                          type: insideThinkTag ? 'thinking' : 'content', 
                          text 
                        });
                        controller.enqueue(encoder.encode(payload + '\n'));
                      }
                    }
                  } catch (e) {
                    // Ignore parse errors
                  }
                }
              }
            }
          }
        } catch (streamError) {
          console.error('Error during streaming:', streamError);
        } finally {
          controller.close();
          reader.releaseLock();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('Error in chat proxy:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
