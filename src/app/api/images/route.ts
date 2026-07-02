import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { baseURL, apiKey, prompt, size, model } = await request.json();

    if (!baseURL) {
      return NextResponse.json({ error: 'Base URL is required' }, { status: 400 });
    }
    if (!prompt) {
      return NextResponse.json({ error: 'Image prompt is required' }, { status: 400 });
    }

    const modelName = model || 'dall-e-3';

    let targetUrl = baseURL.trim();
    if (targetUrl.endsWith('/')) {
      targetUrl = targetUrl.slice(0, -1);
    }

    // Format URL for standard OpenAI image generation path
    if (!targetUrl.endsWith('/images/generations') && !targetUrl.endsWith('/v1/images/generations')) {
      targetUrl = `${targetUrl}/v1/images/generations`;
    } else if (targetUrl.endsWith('/images/generations') && !targetUrl.includes('/v1/')) {
      // Ensure /v1 is present
      targetUrl = targetUrl.replace('/images/generations', '/v1/images/generations');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (apiKey && apiKey.trim()) {
      headers['Authorization'] = `Bearer ${apiKey.trim()}`;
    }

    const body = {
      prompt: prompt.trim(),
      n: 1,
      size: size || '1024x1024',
      response_format: 'url',
      model: modelName,
    };

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    if (!res.ok) {
      const errorText = await res.text();
      return NextResponse.json(
        { error: `Image provider error: ${res.statusText}. Details: ${errorText.substring(0, 300)}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    let imageUrl = '';

    // Parse the OpenAI response schema: typically { data: [ { url: "..." } ] }
    if (data && Array.isArray(data.data) && data.data.length > 0) {
      imageUrl = data.data[0].url || data.data[0].b64_json || '';
    } else if (data && typeof data === 'object') {
      // Fallbacks in case the provider returns a different key
      imageUrl = data.url || data.imageUrl || data.image || '';
    }

    if (!imageUrl) {
      return NextResponse.json({ error: 'No image URL returned from provider.' }, { status: 404 });
    }

    // Ensure raw base64 strings are prefixed correctly so they render as data URIs
    if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('data:')) {
      let mime = 'image/png';
      if (imageUrl.startsWith('/9j/')) {
        mime = 'image/jpeg';
      } else if (imageUrl.startsWith('R0lGOD')) {
        mime = 'image/gif';
      } else if (imageUrl.startsWith('UklGR')) {
        mime = 'image/webp';
      }
      imageUrl = `data:${mime};base64,${imageUrl}`;
    }

    return NextResponse.json({ imageUrl });
  } catch (error: any) {
    console.error('Error in image generation proxy:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
