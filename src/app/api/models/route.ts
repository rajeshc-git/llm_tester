import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    let { baseURL, apiKey } = await request.json();

    if (!baseURL) {
      return NextResponse.json({ error: 'Base URL is required' }, { status: 400 });
    }

    // Ensure URL has a protocol prefix (http:// or https://)
    baseURL = baseURL.trim();
    if (!/^https?:\/\//i.test(baseURL)) {
      baseURL = `http://${baseURL}`;
    }

    const urlLower = baseURL.toLowerCase();
    const isAnthropicUrl = urlLower.includes('anthropic.com') || urlLower.endsWith('/messages') || urlLower.includes('/v1/messages');
    const isOllamaUrl = urlLower.includes('ollama') || urlLower.includes('11434') || urlLower.includes('/api/tags') || urlLower.endsWith('/tags');

    if (isAnthropicUrl) {
      // Anthropic doesn't have a standard public API for client-level model discovery
      // using all standard keys, so we supply a preset list of standard Claude models.
      const standardAnthropicModels = [
        { id: 'claude-3-5-sonnet-latest', name: 'Claude 3.5 Sonnet (Latest)' },
        { id: 'claude-3-5-haiku-latest', name: 'Claude 3.5 Haiku (Latest)' },
        { id: 'claude-3-opus-latest', name: 'Claude 3 Opus (Latest)' },
        { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet (v2)' },
        { id: 'claude-3-5-sonnet-20240620', name: 'Claude 3.5 Sonnet (v1)' },
        { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku' },
        { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' }
      ];
      return NextResponse.json({ models: standardAnthropicModels });
    }

    // Standardize URL: strip trailing slashes
    let modelsUrl = baseURL.trim();
    if (modelsUrl.endsWith('/')) {
      modelsUrl = modelsUrl.slice(0, -1);
    }
    
    if (isOllamaUrl) {
      // Strip /v1 if present at the end
      if (modelsUrl.toLowerCase().endsWith('/v1')) {
        modelsUrl = modelsUrl.slice(0, -3);
      }
      // If it doesn't already end with /api/tags or /tags, append /api/tags
      if (!modelsUrl.toLowerCase().endsWith('/api/tags') && !modelsUrl.toLowerCase().endsWith('/tags')) {
        modelsUrl = `${modelsUrl}/api/tags`;
      }
    } else {
      // If it does not end with /models, append it.
      if (!modelsUrl.endsWith('/models')) {
        modelsUrl = `${modelsUrl}/models`;
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (apiKey && apiKey.trim()) {
      headers['Authorization'] = `Bearer ${apiKey.trim()}`;
    }

    const res = await fetch(modelsUrl, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!res.ok) {
      const errorText = await res.text();
      return NextResponse.json(
        { error: `Failed to fetch models from server: ${res.statusText}. Details: ${errorText.substring(0, 300)}` },
        { status: res.status }
      );
    }

    const responseText = await res.text();
    if (!responseText.trim()) {
      return NextResponse.json(
        { error: `Failed to fetch models: The server at ${modelsUrl} returned an empty response.` },
        { status: 500 }
      );
    }

    let data: any;
    try {
      data = JSON.parse(responseText);
    } catch (parseError: any) {
      return NextResponse.json(
        { error: `Failed to parse JSON from ${modelsUrl}. Server responded with: "${responseText.substring(0, 150)}..."` },
        { status: 500 }
      );
    }
    
    // Handle standard formats: { data: [ { id: "..." } ] } or [ "model1", "model2" ]
    let models: Array<{ id: string; name: string }> = [];
    
    if (data && Array.isArray(data.models)) {
      // Explicitly support Ollama output structure: { models: [ { name: "...", model: "..." } ] }
      models = data.models.map((item: any) => ({
        id: item.model || item.name || (typeof item === 'string' ? item : ''),
        name: item.name || item.model || (typeof item === 'string' ? item : ''),
      }));
    } else if (data && Array.isArray(data.data)) {
      models = data.data.map((item: any) => ({
        id: item.id,
        name: item.id,
      }));
    } else if (Array.isArray(data)) {
      models = data.map((item: any) => ({
        id: typeof item === 'string' ? item : item.id || item.name,
        name: typeof item === 'string' ? item : item.name || item.id,
      }));
    } else if (data && typeof data === 'object') {
      // Check if it's an object with keys matching model lists (some endpoints return { models: [...] })
      const keyWithArray = Object.keys(data).find(key => Array.isArray(data[key]));
      if (keyWithArray) {
        models = data[keyWithArray].map((item: any) => ({
          id: typeof item === 'string' ? item : item.id || item.name,
          name: typeof item === 'string' ? item : item.name || item.id,
        }));
      }
    }

    if (models.length === 0) {
      return NextResponse.json({ error: 'No models found in the API response.' }, { status: 404 });
    }

    return NextResponse.json({ models });
  } catch (error: any) {
    console.error('Error fetching models:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
