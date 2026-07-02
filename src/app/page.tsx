'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Bot, 
  Eye, 
  EyeOff, 
  Send, 
  Menu, 
  Trash2, 
  Copy, 
  Check, 
  Settings, 
  RefreshCw, 
  AlertCircle, 
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  MessageCircle,
  Download,
  Maximize2,
  X,
  Gauge,
  Clock,
  Cpu,
  Sun,
  Moon
} from 'lucide-react';

interface Model {
  id: string;
  name: string;
}

interface MessageMetrics {
  ttft: number;     // Time to First Token (ms)
  speed: number;    // Tokens per second
  elapsed: number;  // Total elapsed time (seconds)
  tokens: number;   // Total token count
}

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  thinking?: string;
  imageUrl?: string;
  isGeneratingImage?: boolean;
  metrics?: MessageMetrics;
  route?: string;
}



const getRoutingStyle = (url: string, modelName: string) => {
  const urlLower = url.trim().toLowerCase();
  const isAnthropicUrl = urlLower.includes('anthropic.com') || urlLower.endsWith('/messages') || urlLower.includes('/v1/messages');
  const isClaudeModel = modelName.toLowerCase().startsWith('claude');
  const isAnthropicBroker = urlLower.includes('openai.com') || urlLower.includes('apishop.ai') || urlLower.includes('openrouter.ai') || urlLower.includes('deepseek.com');
  
  return isAnthropicUrl || (isClaudeModel && !isAnthropicBroker)
    ? 'Anthropic: /v1/messages'
    : 'OpenAI: /v1/chat/completions';
};

/* Custom Markdown & Code Block Renderer Component */
interface CodeBlockProps {
  language: string;
  content: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, content }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <pre>
      <div className="code-header">
        <span>{language.toUpperCase() || 'CODE'}</span>
        <button onClick={handleCopy} className="copy-btn">
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>
      <code>{content}</code>
    </pre>
  );
};

interface Base64ImageCardProps {
  dataUrl: string;
  mimeType: string;
  rawBase64: string;
  altText?: string;
  onZoom?: (url: string | null) => void;
}

const Base64ImageCard: React.FC<Base64ImageCardProps> = ({
  dataUrl,
  mimeType,
  rawBase64,
  altText,
  onZoom
}) => {
  const [showRaw, setShowRaw] = useState(false);
  const [copiedBase64, setCopiedBase64] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [copiedDataUrl, setCopiedDataUrl] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 900);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const estimatedSizeKB = Math.round((rawBase64.length * 0.75) / 1024 * 10) / 10;
  const formatName = mimeType.split('/')[1]?.toUpperCase() || 'IMAGE';

  const handleCopyBase64 = async () => {
    try {
      await navigator.clipboard.writeText(rawBase64);
      setCopiedBase64(true);
      setTimeout(() => setCopiedBase64(false), 2000);
    } catch (err) {
      console.error('Failed to copy base64 text', err);
    }
  };

  const handleCopyDataUrl = async () => {
    try {
      await navigator.clipboard.writeText(dataUrl);
      setCopiedDataUrl(true);
      setTimeout(() => setCopiedDataUrl(false), 2000);
    } catch (err) {
      console.error('Failed to copy Data URL', err);
    }
  };

  const handleCopyImage = async () => {
    try {
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob })
      ]);
      setCopiedImage(true);
      setTimeout(() => setCopiedImage(false), 2000);
    } catch (err) {
      console.warn('Direct image copy failed, copying data URL as fallback', err);
      handleCopyDataUrl();
    }
  };

  const handleDownload = () => {
    const extension = mimeType.split('/')[1] || 'png';
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `extracted_image_${Date.now()}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="base64-image-card">
      {/* Header Info */}
      <div className="base64-image-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <ImageIcon size={14} style={{ color: 'var(--accent-purple)' }} />
          <span style={{ fontWeight: 600 }}>{formatName} Image</span>
          <span>•</span>
          <span>{estimatedSizeKB} KB</span>
        </div>
        {altText && (
          <div style={{ fontStyle: 'italic', maxWidth: '50%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            Alt: {altText}
          </div>
        )}
      </div>

      {/* Image Preview / Error Area */}
      {hasError ? (
        <div 
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px 16px',
            background: 'rgba(239, 68, 68, 0.03)',
            color: '#ef4444',
            textAlign: 'center',
            gap: '8px',
            borderBottom: '1px solid var(--glass-border)',
          }}
        >
          <AlertCircle size={24} />
          <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>Malformed or incomplete image data</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            The image cannot be rendered, but you can still view or copy the raw base64 data below.
          </span>
        </div>
      ) : (
        <div 
          className="base64-image-card-preview"
          onClick={isMobile ? () => !hasError && onZoom && onZoom(dataUrl) : undefined}
          style={{ cursor: isMobile && !hasError ? 'pointer' : 'default' }}
          title={isMobile ? "Expand Image" : undefined}
        >
          <img 
            src={dataUrl} 
            alt={altText || "Extracted image"} 
            onError={() => setHasError(true)}
          />
          {!hasError && onZoom && (
            <button
              type="button"
              className="base64-image-card-zoom-btn"
              onClick={(e) => {
                if (isMobile) e.stopPropagation();
                onZoom(dataUrl);
              }}
              title="Fullscreen View"
            >
              <Maximize2 size={14} />
            </button>
          )}
        </div>
      )}

      {/* Actions Toolbar */}
      <div className="base64-image-card-actions">
        <div style={{ display: 'flex', gap: '6px' }}>
          {!hasError && (
            <>
              <button 
                type="button"
                onClick={handleCopyImage}
                className="base64-image-card-btn base64-image-card-btn-primary"
              >
                {copiedImage ? <Check size={12} /> : <Copy size={12} />}
                {copiedImage ? 'Image Copied!' : 'Copy Image'}
              </button>
              <button 
                type="button"
                onClick={handleDownload}
                className="base64-image-card-btn base64-image-card-btn-secondary"
              >
                <Download size={12} />
                Download
              </button>
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          <button 
            type="button"
            onClick={handleCopyBase64}
            className="base64-image-card-btn base64-image-card-btn-secondary"
          >
            {copiedBase64 ? <Check size={12} /> : <Copy size={12} />}
            {copiedBase64 ? 'Base64 Copied!' : 'Copy Base64'}
          </button>
          <button 
            type="button"
            onClick={() => setShowRaw(!showRaw)}
            className="base64-image-card-btn base64-image-card-btn-secondary"
            style={{
              background: showRaw ? 'rgba(99, 102, 241, 0.12)' : undefined,
              borderColor: showRaw ? 'rgba(99, 102, 241, 0.3)' : undefined,
              color: showRaw ? 'var(--accent-purple)' : undefined
            }}
          >
            {showRaw ? <EyeOff size={12} /> : <Eye size={12} />}
            {showRaw ? 'Hide Raw' : 'Show Raw'}
          </button>
        </div>
      </div>

      {/* Raw Base64 Text Area */}
      {showRaw && (
        <div className="base64-image-card-raw">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Raw Base64 Response Payload</span>
            <button 
              type="button"
              onClick={handleCopyDataUrl}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-purple)',
                cursor: 'pointer',
                fontSize: '0.7rem',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              {copiedDataUrl ? <Check size={10} /> : <Copy size={10} />}
              {copiedDataUrl ? 'Data URI Copied!' : 'Copy full Data URI'}
            </button>
          </div>
          <textarea
            readOnly
            value={rawBase64}
            rows={5}
            className="base64-image-card-textarea"
            onClick={(e) => (e.target as HTMLTextAreaElement).select()}
          />
        </div>
      )}
    </div>
  );
};

interface FormattedTextProps {
  text: string;
  isStreaming?: boolean;
  onZoom?: (url: string | null) => void;
}

interface ExtractedImage {
  id: string;
  dataUrl: string;
  mimeType: string;
  rawBase64: string;
  altText: string;
}

const FormattedText: React.FC<FormattedTextProps> = ({ text, isStreaming, onZoom }) => {
  if (!text) return null;

  // Try to extract all base64 images from the text
  const extractedImages: ExtractedImage[] = [];
  let isPreparingImage = false;

  const contentLower = text.toLowerCase();
  const hasBase64Signature = contentLower.includes('data:image/') || 
                             contentLower.includes('ivborw0kggo') || 
                             contentLower.includes('/9j/') ||
                             contentLower.includes('r0lgod') ||
                             contentLower.includes('uklgr') ||
                             contentLower.includes('phn2zy') ||
                             contentLower.includes('pd94bw') ||
                             contentLower.includes('base64,');

  let textWithoutImages = text;
  if (hasBase64Signature) {
    if (isStreaming) {
      // Find the first index of base64 indicators while streaming
      let firstIndex = -1;
      const markers = ['data:image/', 'ivborw0kggo', '/9j/', 'r0lgod', 'uklgr', 'phn2zy', 'pd94bw', 'base64,'];
      for (const marker of markers) {
        const idx = contentLower.indexOf(marker);
        if (idx !== -1 && (firstIndex === -1 || idx < firstIndex)) {
          firstIndex = idx;
        }
      }
      
      if (firstIndex !== -1) {
        let stripStart = firstIndex;
        const leadingText = text.slice(0, firstIndex);
        const markdownMatch = leadingText.match(/!\[.*?\]\(\s*$/);
        if (markdownMatch && markdownMatch.index !== undefined) {
          stripStart = markdownMatch.index;
        } else {
          const altMatch = leadingText.match(/!\[.*?\]\s*$/);
          if (altMatch && altMatch.index !== undefined) {
            stripStart = altMatch.index;
          }
        }
        textWithoutImages = text.slice(0, stripStart).trim();
      }
      isPreparingImage = true;
    } else {
      // Stream is complete, extract and substitute base64 blocks in-place
      // Regex detects prefixed base64 URIs and raw image base64 blocks
      const imageRegex = /(data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=\r\n]+)|((?:iVBORw0KGgo|R0lGODlh|R0lGODdh|UklGR|PHN2Zy|PD94bW|\/9j\/)[A-Za-z0-9+\/=\r\n]{100,})/g;
      
      let match;
      let tempText = text;
      const matches: { index: number; length: number; matchStr: string; isDataUrl: boolean }[] = [];
      
      while ((match = imageRegex.exec(text)) !== null) {
        matches.push({
          index: match.index,
          length: match[0].length,
          matchStr: match[0],
          isDataUrl: !!match[1]
        });
      }
      
      // Sort backwards to prevent index shift during replacement
      matches.sort((a, b) => b.index - a.index);
      
      const imageList: ExtractedImage[] = [];
      
      for (let i = 0; i < matches.length; i++) {
        const m = matches[i];
        const fullMatch = m.matchStr;
        const cleanBase64Full = fullMatch.replace(/[\s\n()]+/g, '');
        
        let dataUrl = '';
        let rawBase64 = '';
        let mimeType = 'image/png';
        
        if (m.isDataUrl) {
          const mimeMatch = cleanBase64Full.match(/data:(image\/(?:png|jpeg|jpg|webp|gif|svg\+xml));base64,(.*)/);
          if (mimeMatch) {
            mimeType = mimeMatch[1];
            rawBase64 = mimeMatch[2];
            dataUrl = cleanBase64Full;
          } else {
            dataUrl = cleanBase64Full;
            rawBase64 = cleanBase64Full.substring(cleanBase64Full.indexOf(';base64,') + 8);
          }
        } else {
          rawBase64 = cleanBase64Full;
          if (rawBase64.startsWith('/9j/')) {
            mimeType = 'image/jpeg';
          } else if (rawBase64.startsWith('R0lGODlh') || rawBase64.startsWith('R0lGODdh')) {
            mimeType = 'image/gif';
          } else if (rawBase64.startsWith('UklGR')) {
            mimeType = 'image/webp';
          } else if (rawBase64.startsWith('PHN2Zy') || rawBase64.startsWith('PD94bW')) {
            mimeType = 'image/svg+xml';
          }
          dataUrl = `data:${mimeType};base64,${rawBase64}`;
        }
        
        let replaceStart = m.index;
        let replaceEnd = m.index + m.length;
        let altText = '';
        
        let leadingText = text.slice(0, m.index);
        let trailingText = text.slice(m.index + m.length);

        // Check if the match is wrapped in a code block
        const codeBlockHeaderMatch = leadingText.match(/```[a-zA-Z0-9_-]*\s*\n\s*$/);
        const codeBlockFooterMatch = trailingText.match(/^\s*\n\s*```/);

        if (codeBlockHeaderMatch && codeBlockFooterMatch) {
          replaceStart = codeBlockHeaderMatch.index!;
          replaceEnd = replaceEnd + codeBlockFooterMatch[0].length;
          leadingText = text.slice(0, replaceStart);
          trailingText = text.slice(replaceEnd);
        }
        
        const markdownMatch = leadingText.match(/!\[([^\]]*)\]\(\s*$/);
        const hasClosingParen = trailingText.trim().startsWith(')');
        
        if (markdownMatch && hasClosingParen) {
          replaceStart = markdownMatch.index!;
          const closingParenOffset = trailingText.indexOf(')') + 1;
          replaceEnd = replaceEnd + closingParenOffset;
          altText = markdownMatch[1] || '';
        } else {
          const altOnlyMatch = leadingText.match(/!\[([^\]]*)\]\s*$/);
          if (altOnlyMatch) {
            replaceStart = altOnlyMatch.index!;
            altText = altOnlyMatch[1] || '';
          }
        }
        
        const imgId = `img_${matches.length - 1 - i}`;
        const placeholder = `%%IMAGE_PLACEHOLDER_${imgId}%%`;
        
        tempText = tempText.slice(0, replaceStart) + placeholder + tempText.slice(replaceEnd);
        
        imageList.push({
          id: imgId,
          dataUrl,
          mimeType,
          rawBase64,
          altText
        });
      }
      
      imageList.reverse();
      extractedImages.push(...imageList);
      textWithoutImages = tempText;
      
      // Fallback: If signature present but regex didn't extract any complete image, handle as malformed payload
      if (extractedImages.length === 0) {
        let firstIndex = -1;
        const markers = ['data:image/', 'ivborw0kggo', '/9j/', 'r0lgod', 'uklgr', 'phn2zy', 'pd94bw', 'base64,'];
        for (const marker of markers) {
          const idx = contentLower.indexOf(marker);
          if (idx !== -1 && (firstIndex === -1 || idx < firstIndex)) {
            firstIndex = idx;
          }
        }
        
        if (firstIndex !== -1) {
          const partialText = text.slice(firstIndex);
          const rawBlockMatch = partialText.match(/^[A-Za-z0-9+/=\s\r\n:;,]+/);
          if (rawBlockMatch) {
            const rawBlockStr = rawBlockMatch[0];
            const cleanRawBlock = rawBlockStr.replace(/[\s\n()]+/g, '');
            
            let dataUrl = '';
            let rawBase64 = '';
            let mimeType = 'image/png';
            
            if (cleanRawBlock.startsWith('data:')) {
              const mimeMatch = cleanRawBlock.match(/data:(image\/(?:png|jpeg|jpg|webp|gif|svg\+xml));base64,(.*)/);
              if (mimeMatch) {
                mimeType = mimeMatch[1];
                rawBase64 = mimeMatch[2];
                dataUrl = cleanRawBlock;
              } else {
                dataUrl = cleanRawBlock;
                const base64Idx = cleanRawBlock.indexOf(';base64,');
                rawBase64 = base64Idx !== -1 ? cleanRawBlock.substring(base64Idx + 8) : cleanRawBlock;
              }
            } else {
              rawBase64 = cleanRawBlock;
              if (rawBase64.startsWith('/9j/')) {
                mimeType = 'image/jpeg';
              } else if (rawBase64.startsWith('R0lGODlh') || rawBase64.startsWith('R0lGODdh')) {
                mimeType = 'image/gif';
              } else if (rawBase64.startsWith('UklGR')) {
                mimeType = 'image/webp';
              } else if (rawBase64.startsWith('PHN2Zy') || rawBase64.startsWith('PD94bW')) {
                mimeType = 'image/svg+xml';
              }
              dataUrl = `data:${mimeType};base64,${rawBase64}`;
            }
            
            let replaceStart = firstIndex;
            let replaceEnd = firstIndex + rawBlockStr.length;
            
            let leadingText = text.slice(0, firstIndex);
            let trailingText = text.slice(replaceEnd);

            const codeBlockHeaderMatch = leadingText.match(/```[a-zA-Z0-9_-]*\s*\n\s*$/);
            const codeBlockFooterMatch = trailingText.match(/^\s*\n\s*```/);

            if (codeBlockHeaderMatch && codeBlockFooterMatch) {
              replaceStart = codeBlockHeaderMatch.index!;
              replaceEnd = replaceEnd + codeBlockFooterMatch[0].length;
              leadingText = text.slice(0, replaceStart);
              trailingText = text.slice(replaceEnd);
            }

            const markdownMatch = leadingText.match(/!\[([^\]]*)\]\(\s*$/);
            const hasClosingParen = trailingText.trim().startsWith(')');
            let altText = '';
            
            if (markdownMatch && hasClosingParen) {
              replaceStart = markdownMatch.index!;
              const closingParenOffset = trailingText.indexOf(')') + 1;
              replaceEnd = replaceEnd + closingParenOffset;
              altText = markdownMatch[1] || '';
            }
            
            const imgId = 'malformed_0';
            textWithoutImages = text.slice(0, replaceStart) + `%%IMAGE_PLACEHOLDER_${imgId}%%` + text.slice(replaceEnd);
            
            extractedImages.push({
              id: imgId,
              dataUrl,
              mimeType,
              rawBase64,
              altText
            });
          }
        }
      }
    }
  }

  // Split by code blocks and image placeholders
  const parts = textWithoutImages.split(/(```[\s\S]*?```|%%IMAGE_PLACEHOLDER_[a-zA-Z0-9_]+%%)/g);
  
  const renderFormattedTextBody = (partString: string, partIdx: number) => {
    if (!partString) return null;

    if (partString.startsWith('```')) {
      const match = partString.match(/```(\w*)\n([\s\S]*?)```/);
      const language = match ? match[1] : '';
      const code = match ? match[2] : partString.slice(3, -3);
      return (
        <CodeBlock 
          key={partIdx} 
          language={language || 'code'} 
          content={code} 
        />
      );
    } else if (partString.startsWith('%%IMAGE_PLACEHOLDER_') && partString.endsWith('%%')) {
      const imgId = partString.substring(20, partString.length - 2);
      const img = extractedImages.find(item => item.id === imgId);
      if (!img) return null;
      return (
        <Base64ImageCard
          key={partIdx}
          dataUrl={img.dataUrl}
          mimeType={img.mimeType}
          rawBase64={img.rawBase64}
          altText={img.altText}
          onZoom={onZoom}
        />
      );
    } else {
      const lines = partString.split('\n');
      const elements: React.ReactNode[] = [];
      let currentListItems: React.ReactNode[] = [];
      let listType: 'ul' | 'ol' | null = null;
      let listKey = 0;

      const flushList = () => {
        if (currentListItems.length > 0) {
          if (listType === 'ul') {
            elements.push(<ul key={`ul-${partIdx}-${listKey}`}>{...currentListItems}</ul>);
          } else if (listType === 'ol') {
            elements.push(<ol key={`ol-${partIdx}-${listKey}`}>{...currentListItems}</ol>);
          }
          currentListItems = [];
          listType = null;
          listKey++;
        }
      };

      const parseInlineFormatting = (inlineText: string) => {
        const tokens = inlineText.split(/(\*\*.*?\*\*|`.*?`)/g);
        return tokens.map((token, tokenIdx) => {
          if (token.startsWith('**') && token.endsWith('**')) {
            return <strong key={tokenIdx}>{token.slice(2, -2)}</strong>;
          } else if (token.startsWith('`') && token.endsWith('`')) {
            return <code key={tokenIdx}>{token.slice(1, -1)}</code>;
          }
          return token;
        });
      };

      lines.forEach((line, lineIdx) => {
        const trimmedLine = line.trim();
        if (trimmedLine.startsWith('### ')) {
          flushList();
          elements.push(<h3 key={`h3-${lineIdx}`}>{parseInlineFormatting(trimmedLine.slice(4))}</h3>);
        } else if (trimmedLine.startsWith('## ')) {
          flushList();
          elements.push(<h2 key={`h2-${lineIdx}`}>{parseInlineFormatting(trimmedLine.slice(3))}</h2>);
        } else if (trimmedLine.startsWith('# ')) {
          flushList();
          elements.push(<h1 key={`h1-${lineIdx}`}>{parseInlineFormatting(trimmedLine.slice(2))}</h1>);
        } else if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
          if (listType !== 'ul') {
            flushList();
            listType = 'ul';
          }
          currentListItems.push(
            <li key={`li-u-${lineIdx}`}>
              {parseInlineFormatting(trimmedLine.slice(2))}
            </li>
          );
        } else if (/^\d+\.\s/.test(trimmedLine)) {
          if (listType !== 'ol') {
            flushList();
            listType = 'ol';
          }
          const contentStart = trimmedLine.indexOf('.') + 1;
          currentListItems.push(
            <li key={`li-o-${lineIdx}`}>
              {parseInlineFormatting(trimmedLine.slice(contentStart).trim())}
            </li>
          );
        } else if (trimmedLine === '') {
          flushList();
          elements.push(<div key={`space-${lineIdx}`} style={{ height: '8px' }} />);
        } else {
          flushList();
          elements.push(<p key={`p-${lineIdx}`}>{parseInlineFormatting(line)}</p>);
        }
      });

      flushList();
      return <React.Fragment key={partIdx}>{elements}</React.Fragment>;
    }
  };

  return (
    <div className="markdown-content">
      {textWithoutImages ? parts.map((part, idx) => renderFormattedTextBody(part, idx)) : null}
      
      {/* SKELETON LOADER WHILE STREAMING/PREPARING BASE64 */}
      {isPreparingImage && (
        <div className="image-message-card skeleton-loading" style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '320px' }}>
          <div className="image-wrapper-element pulse-generating" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '240px', background: 'rgba(99,102,241,0.04)', borderRadius: '8px', border: '1px dashed var(--glass-border)' }}>
            <RefreshCw size={24} className="animate-spin" style={{ animation: 'spin 1.5s linear infinite', color: 'var(--text-secondary)' }} />
          </div>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Preparing image...</span>
        </div>
      )}
    </div>
  );
};

export default function Home() {
  // Track whether localStorage values have been loaded
  const [hydrated, setHydrated] = useState(false);

  // Configuration Settings State — initialized with defaults, hydrated from localStorage below
  const [baseURL, setBaseURL] = useState('');
  const [apiKey, setApiKey] = useState('');

  // Derived styling flag: true if base URL targets Anthropic direct or ends with messages path
  const isAnthropicStyle = baseURL.toLowerCase().includes('anthropic.com') || baseURL.endsWith('/messages') || baseURL.includes('/v1/messages');
  const [showApiKey, setShowApiKey] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [useCustomModel, setUseCustomModel] = useState(false);
  

  
  // Advanced Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('You are a helpful, direct, and intelligent AI assistant.');
  const [temperature, setTemperature] = useState<number | null>(null);
  const [maxTokens, setMaxTokens] = useState<number | null>(null);



  // UI State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  // Collapsed states of thinking panels per message
  const [collapsedThinking, setCollapsedThinking] = useState<Record<string, boolean>>({});

  // Lightbox overlay state
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // ─── Hydrate settings from localStorage on mount ───
  useEffect(() => {
    try {
      const saved = localStorage.getItem('localtester_settings');
      if (saved) {
        const s = JSON.parse(saved);
        if (s.baseURL) setBaseURL(s.baseURL);
        if (s.apiKey) setApiKey(s.apiKey);
        if (s.selectedModel) setSelectedModel(s.selectedModel);
        if (s.customModel) setCustomModel(s.customModel);
        if (s.useCustomModel === true) setUseCustomModel(true);
        if (s.systemPrompt !== undefined) setSystemPrompt(s.systemPrompt);
        if (s.temperature !== undefined) setTemperature(s.temperature);
        if (s.maxTokens !== undefined) setMaxTokens(s.maxTokens);
        if (s.isDarkMode === true) setIsDarkMode(true);
      }
    } catch {
      // localStorage not available or corrupted — use defaults
    }
    setHydrated(true);
  }, []);

  // ─── Persist settings to localStorage whenever they change ───
  useEffect(() => {
    if (!hydrated) return; // don't write defaults before hydration
    try {
      localStorage.setItem('localtester_settings', JSON.stringify({
        baseURL,
        apiKey,
        selectedModel,
        customModel,
        useCustomModel,
        systemPrompt,
        temperature,
        maxTokens,
        isDarkMode,
      }));
    } catch {
      // quota exceeded or private browsing — silently ignore
    }
  }, [hydrated, baseURL, apiKey, selectedModel, customModel, useCustomModel, systemPrompt, temperature, maxTokens, isDarkMode]);

  // Initialize sidebar state based on screen size - only on mount, not on every resize
  useEffect(() => {
    if (window.innerWidth <= 900) {
      setIsSidebarCollapsed(true);
    } else {
      setIsSidebarCollapsed(false);
    }
  }, []); // empty dep array = runs once on mount only

  // Toggle sidebar function
  const handleToggleSidebar = (open: boolean) => {
    console.log('Toggle sidebar to:', open);
    setIsSidebarCollapsed(!open);
  };

  // Dark mode toggle effect
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  // Chat History State
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputPrompt, setInputPrompt] = useState('');

  // Refs for Chat Auto-Scroll and Input Autofocus
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);



  // Scroll to bottom whenever messages list grows or thinking updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, collapsedThinking]);

  // Auto-grow input text area
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [inputPrompt]);

  // Fetch Models Handler
  const handleFetchModels = async () => {
    setIsLoadingModels(true);
    setErrorMessage(null);
    setModels([]);
    setSelectedModel('');

    try {
      const response = await fetch('/api/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseURL, apiKey }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch models');
      }

      if (data.models && data.models.length > 0) {
        setModels(data.models);
        setSelectedModel(data.models[0].id);
      } else {
        throw new Error('No models returned from endpoint.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred while fetching models.');
    } finally {
      setIsLoadingModels(false);
    }
  };

  // Toggle thinking panels collapse
  const toggleThinking = (msgId: string) => {
    setCollapsedThinking(prev => ({
      ...prev,
      [msgId]: !prev[msgId]
    }));
  };

  // Chat completion streaming or image generation trigger
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    const activeModel = useCustomModel ? customModel.trim() : selectedModel;
    const prompt = inputPrompt.trim();

    if (!prompt || isStreaming) return;

    if (!activeModel) {
      setErrorMessage('Please select a model or enter a custom model name first.');
      return;
    }

    const userMessageId = Math.random().toString(36).substring(7);
    const userMessage: Message = {
      id: userMessageId,
      role: 'user',
      content: prompt,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputPrompt('');
    setErrorMessage(null);

    const assistantMessageId = Math.random().toString(36).substring(7);



    // ==========================================
    // CHAT MODE (NDJSON STREAM WITH LATENCY METRICS)
    // ==========================================
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const routeStr = getRoutingStyle(baseURL, activeModel);

    const initialAssistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      thinking: '',
      route: routeStr,
      metrics: {
        ttft: 0,
        speed: 0,
        elapsed: 0,
        tokens: 0
      }
    };
    
    setMessages(prev => [...prev, initialAssistantMessage]);

    // Track latencies
    const requestStartTime = Date.now();
    let firstTokenReceived = false;
    let ttftVal = 0;
    let tokensGenerated = 0;
    let thinkingStream = '';
    let contentStream = '';

    let timerInterval: any = null;

    try {
      // Start real-time metrics timer
      timerInterval = setInterval(() => {
        const elapsedMs = Date.now() - requestStartTime;
        setMessages(prev => {
          return prev.map(msg => {
            if (msg.id === assistantMessageId) {
              const speed = firstTokenReceived && tokensGenerated > 0
                ? tokensGenerated / ((elapsedMs - ttftVal) / 1000 || 0.1)
                : 0;
              return {
                ...msg,
                metrics: {
                  ttft: firstTokenReceived ? ttftVal : elapsedMs,
                  speed: Math.round(speed * 10) / 10,
                  elapsed: Math.round(elapsedMs / 100) / 10,
                  tokens: tokensGenerated
                }
              };
            }
            return msg;
          });
        });
      }, 100);

      const apiMessages = [];
      if (systemPrompt.trim()) {
        apiMessages.push({ role: 'system' as const, content: systemPrompt.trim() });
      }
      
      updatedMessages.forEach(msg => {
        let cleanContent = msg.content;
        if (cleanContent) {
          // Remove data URLs (base64 with mime prefix)
          cleanContent = cleanContent.replace(/data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=\s\n]+/g, '[Generated Image]');
          // Remove raw base64 blobs: long sequences of base64 chars WITHOUT normal spaces/punctuation
          // Real text has spaces/punctuation frequently; base64 is dense alphanumeric blocks
          cleanContent = cleanContent.replace(/(?:^|\n)(?:[A-Za-z0-9+/]{60,}[=]{0,2}\s*\n?){10,}/gm, '\n[Generated Image]\n');
          // Safety: if content is still excessively long (leftover base64), truncate
          if (cleanContent.length > 15000) {
            cleanContent = cleanContent.substring(0, 15000) + '\n[Content truncated]';
          }
        }
        apiMessages.push({ role: msg.role, content: cleanContent });
      });

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseURL,
          apiKey,
          model: activeModel,
          messages: apiMessages,
          temperature: temperature !== null ? temperature : undefined,
          maxTokens: maxTokens !== null ? maxTokens : undefined,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed with status ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Response body is not readable');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        if (!firstTokenReceived) {
          firstTokenReceived = true;
          ttftVal = Date.now() - requestStartTime;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          try {
            const parsed = JSON.parse(trimmed);
            tokensGenerated++;

            if (parsed.type === 'thinking') {
              thinkingStream += parsed.text;
            } else if (parsed.type === 'content') {
              contentStream += parsed.text;
            }

            const elapsedMs = Date.now() - requestStartTime;
            const elapsedSec = elapsedMs / 1000;
            // Speed calculation tokens per second (excluding the initial TTFT layout)
            const speed = tokensGenerated / (elapsedSec - (ttftVal / 1000) || 0.1);

            setMessages(prev => {
              return prev.map(msg => {
                if (msg.id === assistantMessageId) {
                  return { 
                    ...msg, 
                    content: contentStream,
                    thinking: thinkingStream,
                    metrics: {
                      ttft: ttftVal,
                      speed: Math.round(speed * 10) / 10,
                      elapsed: Math.round(elapsedMs / 100) / 10,
                      tokens: tokensGenerated
                    }
                  };
                }
                return msg;
              });
            });
          } catch (e) {
            // Ignore partial parse failures
          }
        }
      }

    } catch (err: any) {
      if (err.name === 'AbortError') {
        setErrorMessage(null);
      } else {
        setErrorMessage(err.message || 'Error occurred during streaming.');
        setMessages(prev => prev.filter(msg => msg.id !== assistantMessageId));
      }
    } finally {
      if (timerInterval) {
        clearInterval(timerInterval);
      }
      abortControllerRef.current = null;
      setIsStreaming(false);
      textareaRef.current?.focus();
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setErrorMessage(null);
  };

  return (
    <div className="app-container">
      {/* Sidebar Overlay for Mobile - only render when sidebar is open */}
      {!isSidebarCollapsed && (
        <div 
          className="sidebar-overlay active"
          onClick={() => setIsSidebarCollapsed(true)}
        />
      )}

      {/* Configuration Sidebar */}
      <aside className={`sidebar glass-panel ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <h1 className="logo">
            <Sparkles size={20} className="logo-icon" />
            LLM Tester
          </h1>
          <button 
            className="toggle-sidebar-btn" 
            onClick={() => setIsSidebarCollapsed(true)}
            title="Collapse Sidebar"
            type="button"
            aria-label="Close sidebar"
          >
            <Menu size={18} />
          </button>
        </div>

        <div className="form-group">
          <label className="form-label">BASE URL</label>
          <input 
            type="text" 
            className="form-input"
            value={baseURL}
            onChange={(e) => setBaseURL(e.target.value)}
            placeholder="https://api.openai.com/v1"
          />
        </div>

        <div className="form-group">
          <label className="form-label">API KEY (OPTIONAL)</label>
          <div className="input-container">
            <input 
              type={showApiKey ? "text" : "password"} 
              className="form-input"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={isAnthropicStyle ? "sk-ant-..." : "sk-..."}
            />
            <button 
              type="button" 
              className="password-toggle"
              onClick={() => setShowApiKey(!showApiKey)}
            >
              {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button 
          className="btn btn-primary"
          onClick={handleFetchModels}
          disabled={isLoadingModels}
        >
          {isLoadingModels ? (
            <>
              <RefreshCw size={16} className="animate-spin" style={{ animation: 'spin 1.5s linear infinite' }} />
              Fetching models...
            </>
          ) : (
            'Fetch Available Models'
          )}
        </button>

        {/* Model Selection */}
        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label">CHOOSE MODEL</label>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={useCustomModel} 
                onChange={(e) => setUseCustomModel(e.target.checked)} 
              />
              Custom Name
            </label>
          </div>

          {useCustomModel ? (
            <input 
              type="text" 
              className="form-input"
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              placeholder="e.g. gpt-4o-mini"
            />
          ) : (
            <select 
              className="form-select"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              disabled={models.length === 0}
            >
              {models.length === 0 ? (
                <option value="">No models loaded</option>
              ) : (
                models.map(model => (
                  <option key={model.id} value={model.id}>{model.name}</option>
                ))
              )}
            </select>
          )}
        </div>

        {/* Toggle Advanced Settings */}
        <div className="form-group" style={{ marginTop: '4px' }}>
          <button 
            type="button"
            className="btn btn-secondary" 
            style={{ width: '100%', justifyContent: 'space-between', padding: '10px' }}
            onClick={() => setShowSettings(!showSettings)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Settings size={16} />
              Advanced Parameters
            </span>
            {showSettings ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        {showSettings && (
          <div className="advanced-settings-panel">
            <div className="form-group">
              <label className="form-label">SYSTEM PROMPT</label>
              <textarea 
                className="form-input"
                style={{ resize: 'vertical', minHeight: '60px' }}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label className="form-label">TEMPERATURE: {temperature !== null ? temperature : 'Model Default'}</label>
                <button 
                  type="button"
                  className="reset-default-btn"
                  onClick={() => setTemperature(null)}
                  disabled={temperature === null}
                  title={temperature === null ? 'Using Default' : 'Reset to Default'}
                >
                  <RefreshCw size={13} className="reset-default-icon" />
                  <span className="reset-default-text">{temperature === null ? 'Using Default' : 'Reset to Default'}</span>
                </button>
              </div>
              <input 
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={temperature !== null ? temperature : 1.0}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                style={{ 
                  width: '100%', 
                  cursor: 'pointer',
                  opacity: temperature === null ? 0.5 : 1
                }}
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label className="form-label">MAX TOKENS: {maxTokens !== null ? maxTokens : 'Model Default'}</label>
                <button 
                  type="button"
                  className="reset-default-btn"
                  onClick={() => setMaxTokens(null)}
                  disabled={maxTokens === null}
                  title={maxTokens === null ? 'Using Default' : 'Reset to Default'}
                >
                  <RefreshCw size={13} className="reset-default-icon" />
                  <span className="reset-default-text">{maxTokens === null ? 'Using Default' : 'Reset to Default'}</span>
                </button>
              </div>
              <input 
                type="number"
                className="form-input"
                min="1"
                max="32768"
                value={maxTokens !== null ? maxTokens : ''}
                placeholder="Model Default (e.g. 4096)"
                onChange={(e) => setMaxTokens(e.target.value === '' ? null : parseInt(e.target.value, 10) || null)}
                style={{
                  opacity: maxTokens === null ? 0.7 : 1
                }}
              />
            </div>
          </div>
        )}

        <div style={{ marginTop: 'auto' }}>
          <button 
            className="btn btn-secondary" 
            style={{ width: '100%', gap: '8px', color: '#ef4444' }}
            onClick={handleClearChat}
            disabled={messages.length === 0}
          >
            <Trash2 size={16} />
            Clear Conversation
          </button>
        </div>
      </aside>

      {/* Main Chat Interface */}
      <main className="chat-area">
        {/* Navigation bar */}
        <nav className="chat-navbar">
          <div className="nav-left">
            {isSidebarCollapsed && (
              <button 
                className="toggle-sidebar-btn" 
                onClick={() => setIsSidebarCollapsed(false)}
                type="button"
                aria-label="Open sidebar"
              >
                <Menu size={22} />
              </button>
            )}
            <span className="nav-title">
              {useCustomModel 
                ? (customModel ? `Custom: ${customModel}` : 'LLM Tester') 
                : (selectedModel ? `Model: ${selectedModel}` : 'LLM Tester')}
            </span>
          </div>

          <div className="nav-right">
            <button
              className="toggle-sidebar-btn"
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {(useCustomModel ? customModel : selectedModel) ? (
              <span className="status-badge">
                <span className="status-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                <span className="status-text">Ready</span>
              </span>
            ) : (
              <span className="status-badge disconnected">
                <span className="status-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                <span className="status-text">Configure Connection</span>
              </span>
            )}
          </div>
        </nav>

        {/* Message Panel */}
        <div className="messages-container">
          {errorMessage && (
            <div className="glass-panel error-toast" style={{ display: 'flex', gap: '10px', padding: '12px 16px', background: 'rgba(239, 68, 68, 0.08)', borderColor: 'rgba(239, 68, 68, 0.25)', color: '#b91c1c', borderRadius: '12px', alignItems: 'center' }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.9rem' }}>{errorMessage}</span>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="empty-chat">
              <Bot className="empty-chat-icon" />
              <h2>Welcome to LLM Tester</h2>
              <p>Configure your OpenAI or Anthropic provider on the left sidebar, fetch your models, and start chatting or generating images in a beautiful glassmorphic experience.</p>
              {isSidebarCollapsed && (
                <button 
                  className="btn btn-primary" 
                  style={{ marginTop: '10px' }}
                  onClick={() => setIsSidebarCollapsed(false)}
                >
                  Configure Server Settings
                </button>
              )}
            </div>
          ) : (
            messages.map((message, index) => (
              <div 
                key={message.id} 
                className={`message-wrapper ${message.role === 'user' ? 'user' : 'assistant'}`}
              >
                <div className="message-meta-area">
                  <div className="avatar">
                    {message.role === 'user' ? 'U' : <Bot size={16} />}
                  </div>
                  <div className="message-bubble">
                    {message.role === 'user' ? (
                      <div style={{ whiteSpace: 'pre-wrap' }}>{message.content}</div>
                    ) : (
                      <>
                        {/* 1. THINKING PROCESS BOX FOR REASONING MODELS */}
                        {message.thinking && (
                          <div className="thinking-container">
                            <div className="thinking-header" onClick={() => toggleThinking(message.id)}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Cpu size={14} className={isStreaming && message.thinking && !message.content ? 'pulse-generating' : ''} />
                                Thinking Process
                              </span>
                              {collapsedThinking[message.id] ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                            </div>
                            {!collapsedThinking[message.id] && (
                              <div className="thinking-content">
                                {message.thinking}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 2. CHAT CONTENT */}
                        <FormattedText 
                          text={message.content} 
                          isStreaming={isStreaming && index === messages.length - 1}
                          onZoom={setLightboxUrl} 
                        />
                      </>
                    )}
                  </div>
                </div>

                {/* 4. PERFORMANCE STATISTICS BADGE BAR */}
                {message.role === 'assistant' && message.metrics && message.metrics.tokens > 0 && (
                  <div className="metrics-pill">
                    {message.route && (
                      <>
                        <div className="metric-item">
                          <Bot size={11} />
                          Route: <span className="metric-value">{message.route}</span>
                        </div>
                        <span className="metric-divider">|</span>
                      </>
                    )}
                    <div className="metric-item">
                      <Clock size={11} />
                      TTFT: <span className="metric-value">{message.metrics.ttft}ms</span>
                    </div>
                    <span className="metric-divider">|</span>
                    <div className="metric-item">
                      <Gauge size={11} />
                      Speed: <span className="metric-value">{message.metrics.speed} t/s</span>
                    </div>
                    <span className="metric-divider">|</span>
                    <div className="metric-item">
                      <Cpu size={11} />
                      Tokens: <span className="metric-value">{message.metrics.tokens}</span>
                    </div>
                    <span className="metric-divider">|</span>
                    <div className="metric-item">
                      Elapsed: <span className="metric-value">{message.metrics.elapsed}s</span>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* User Input Form */}
        <div className="input-bar-container">
          <form onSubmit={handleSendMessage} className="input-bar">
            <textarea 
              ref={textareaRef}
              rows={1}
              className="chat-input"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isStreaming
                  ? 'Processing request...' 
                  : (selectedModel || customModel) 
                    ? `Message ${useCustomModel ? customModel : selectedModel}...`
                    : 'Configure server in sidebar to begin chatting'
              }
              disabled={!(selectedModel || customModel) || isStreaming}
            />
            {isStreaming ? (
              <button 
                type="button" 
                className="stop-btn"
                onClick={handleStopGeneration}
                title="Stop Generating"
              >
                <div style={{ width: '12px', height: '12px', backgroundColor: 'currentColor', borderRadius: '2px' }} />
              </button>
            ) : (
              <button 
                type="submit" 
                className="send-btn"
                disabled={!inputPrompt.trim() || !(selectedModel || customModel)}
                title="Send Message"
              >
                <Send size={16} />
              </button>
            )}
          </form>
        </div>
      </main>

      {/* Embedded CSS spinner keyframe injection for models reload */}
      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Fullscreen Lightbox Zoom Overlay */}
      {lightboxUrl && (
        <div className="lightbox-overlay" onClick={() => setLightboxUrl(null)}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="lightbox-download-btn" 
              onClick={() => {
                const link = document.createElement('a');
                link.href = lightboxUrl;
                let ext = 'png';
                if (lightboxUrl.startsWith('data:')) {
                  const matchMime = lightboxUrl.match(/data:(image\/(?:png|jpeg|jpg|webp|gif|svg\+xml));base64,/);
                  if (matchMime) {
                    ext = matchMime[1].split('/')[1] || 'png';
                    if (ext === 'svg+xml') ext = 'svg';
                  }
                }
                link.download = `fullscreen_image_${Date.now()}.${ext}`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              title="Download Image"
            >
              <Download size={18} />
            </button>
            <button className="lightbox-close" onClick={() => setLightboxUrl(null)}>
              <X size={18} />
            </button>
            <img src={lightboxUrl} alt="Zoomed view" className="lightbox-image" />
          </div>
        </div>
      )}
    </div>
  );
}
