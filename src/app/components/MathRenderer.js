"use client";
import React, { useEffect, useRef } from 'react';
import 'katex/dist/katex.min.css';
import { InlineMath, BlockMath } from 'react-katex';

// Clean up common mojibake/encoding issues
function cleanTextEncoding(text) {
    if (!text) return text;

    // 1. Fix specific block/box artifacts (Bidirectional control chars misinterpretation)
    let cleaned = text
        .replace(/â\u0081¦/g, '') // Remove specific artifact 1
        .replace(/â\u0081©/g, '') // Remove specific artifact 2
        .replace(/â\u20ac/g, '')  // Remove currency artifact
        .replace(/â\u00A6/g, '')  // Remove broken bar artifact
        .replace(/â\s*¦/g, '')    // Remove 'â ¦' pattern
        .replace(/â\s*©/g, '')    // Remove 'â ©' pattern
        .replace(/\[\s*â\s*¦\s*\]/g, '') // Remove [â ¦] brackets
        .replace(/â\u0080\u0093/g, '–') // En-dash
        .replace(/â\u0080\u0094/g, '—') // Em-dash
        .replace(/â\u0080\u0098/g, "'") // Left single quote
        .replace(/â\u0080\u0099/g, "'") // Right single quote
        .replace(/â\u0080\u009C/g, '"') // Left double quote
        .replace(/â\u0080\u009D/g, '"'); // Right double quote

    // 2. Standard Greek/Symbol repairs
    cleaned = cleaned
        // Multiplication sign
        .replace(/Ã—/g, '×')
        .replace(/\u00c3\u0097/g, '×')
        // Division sign
        .replace(/Ã·/g, '÷')
        .replace(/\u00c3\u00b7/g, '÷')
        // Angstrom/ring A
        .replace(/Ã…/g, 'Å')
        .replace(/\u00c3\u2026/g, 'Å')
        .replace(/â„«/g, 'Å')
        // Degree symbol
        .replace(/Â°/g, '°')
        .replace(/\u00c2\u00b0/g, '°')
        // Micro sign  
        .replace(/Âµ/g, 'µ')
        .replace(/\u00c2\u00b5/g, 'µ')
        // Delta (triangle)
        .replace(/â–³/g, 'Δ')
        .replace(/\u00e2\u0096\u00b3/g, 'Δ')
        // Greek letters
        .replace(/Ï€/g, 'π')
        .replace(/\u00cf\u0080/g, 'π')
        .replace(/Î¸/g, 'θ')
        .replace(/\u00ce\u00b8/g, 'θ')
        .replace(/Î»/g, 'λ')
        .replace(/\u00ce\u00bb/g, 'λ')
        .replace(/Ï‰/g, 'ω')
        .replace(/Î©/g, 'Ω')
        .replace(/Î±/g, 'α')
        .replace(/Î²/g, 'β')
        .replace(/Î³/g, 'γ')
        // Arrows
        .replace(/â†'/g, '→')
        .replace(/â†/g, '←')
        .replace(/â†'/g, '↑')
        .replace(/â†"/g, '↓')
        // Math operators
        .replace(/âˆ'/g, '−')
        .replace(/â‰¤/g, '≤')
        .replace(/â‰¥/g, '≥')
        .replace(/âˆž/g, '∞')
        .replace(/Â±/g, '±')
        // Cleanup NBSP artifacts
        .replace(/Â /g, ' ')
        .replace(/Â(?=[^a-zA-Z])/g, '')
        .replace(/\u00c2/g, '');

    return cleaned;
}

// Helper to fix common LaTeX syntax errors before rendering
function fixLatexSyntax(latex) {
    if (!latex) return latex;

    let fixed = latex;

    // 1. Fix \text {} spacing (common in datasets)
    // "\text { for }" -> "\text{ for }"
    fixed = fixed.replace(/\\text\s+\{/g, '\\text{');

    // 2. Fix unescaped % signs (comments in latex, need to be \%)
    // Avoid matching if it's already an escape sequence like \%
    fixed = fixed.replace(/([^\\])%/g, '$1\\%');

    // 3. Balance \left and \right if only one is missing
    const leftCount = (fixed.match(/\\left/g) || []).length;
    const rightCount = (fixed.match(/\\right/g) || []).length;

    // Simple heuristic: if we have \left but missing \right, add a \right. at the end
    // detailed balancing is complex, but this covers 90% of truncation errors
    if (leftCount > rightCount) {
        fixed += ' \\right.';
    }

    return fixed;
}

// Decode HTML entities
function decodeHTMLEntities(text) {
    if (typeof document === 'undefined') {
        return text;
    }
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
}

// MathML Content Component - robustly triggers MathJax with React.memo to prevent re-render reverts
const MathMLContent = React.memo(({ html }) => {
    const containerRef = useRef(null);

    useEffect(() => {
        const typeset = async () => {
            if (!containerRef.current) return;

            // If MathJax is available
            if (typeof window !== 'undefined' && window.MathJax && (window.MathJax.typesetPromise || window.MathJax.Hub)) {
                try {
                    // Ensure startup promise is resolved
                    if (window.MathJax.startup && window.MathJax.startup.promise) {
                        await window.MathJax.startup.promise;
                    }

                    if (window.MathJax.typesetPromise) {
                        // MathJax 3
                        await window.MathJax.typesetPromise([containerRef.current]);
                    } else if (window.MathJax.Hub) {
                        // MathJax 2 legacy
                        window.MathJax.Hub.Queue(["Typeset", window.MathJax.Hub, containerRef.current]);
                    }
                } catch (err) {
                    console.error('MathJax typeset failed:', err);
                }
            } else {
                // Retry if MathJax/script not loaded yet (simple poll)
                setTimeout(typeset, 200);
            }
        };

        // Trigger typesetting
        requestAnimationFrame(() => typeset());

    }, [html]);

    return (
        <span
            ref={containerRef}
            className="math-content mathml-content inline-block"
            // We purposefully leave the innerHTML here. MathJax will process it in-place.
            // React.memo prevents re-renders unless actual content changes.
            dangerouslySetInnerHTML={{ __html: html }}
            style={{
                visibility: 'visible',
                minHeight: '1em'
            }}
        />
    );
}, (prevProps, nextProps) => prevProps.html === nextProps.html);
MathMLContent.displayName = 'MathMLContent';

const MathRenderer = ({ text }) => {
    if (!text) return null;

    try {
        // Clean encoding issues first
        let cleanedText = cleanTextEncoding(text);

        // Decode HTML entities (important for consistency)
        let decodedText = decodeHTMLEntities(cleanedText);

        // Check if the entire content is wrapped in a question div - if so, extract and process
        const divMatch = decodedText.match(/^<div\s+class="question">([\s\S]*)<\/div>$/);
        if (divMatch) {
            decodedText = divMatch[1];
        }

        // CRITICAL FIX: explicit check for MathML before stripping <br> or other structure
        // If content has <math>, we treat it as HTML/MathML and preserve structure
        if (decodedText.includes('<math')) {
            // Do NOT replace <br> here, as it breaks HTML structure for non-math parts
            return <MathMLContent html={decodedText} />;
        }

        // For non-MathML content, we can clean up newlines for text/LaTeX processing
        decodedText = decodedText.replace(/<br\s*\/?>/gi, '\n');

        // Check if it's purely a LaTeX block (starts with \begin and ends with \end)
        // If so, we render as BlockMath directly to support multiline envs without $...$
        const trimmed = decodedText.trim();
        const isPureLatex = /^\\begin\{(aligned|array|cases|matrix|pmatrix|bmatrix)\}[\s\S]*\\end\{\1\}$/.test(trimmed);

        if (isPureLatex) {
            let cleanText = trimmed;
            cleanText = fixLatexSyntax(cleanText);
            return (
                <div className="math-content overflow-x-auto my-2">
                    <BlockMath math={cleanText} renderError={(error) => {
                        // Fallback for block math: nice red text
                        return <span className="text-red-500 font-mono text-sm block p-2 border border-red-200 bg-red-50 rounded">{cleanText}</span>;
                    }} />
                </div>
            );
        }

        // Process mixed text/math
        return <div className="math-content">{renderMixedContent(decodedText)}</div>;
    } catch (e) {
        console.error('Render error:', e);
        // Fallback: just render as HTML
        return <div dangerouslySetInnerHTML={{ __html: text }} />;
    }
};

// Main render function for mixed content
function renderMixedContent(text) {
    if (!text) return null;

    // Normalize \( ... \) to $ ... $ and \[ ... \] to $$ ... $$
    let normalizedText = text.replace(/\\\(([\s\S]+?)\\\)/g, '$$$1$$');
    normalizedText = normalizedText.replace(/\\\[([\s\S]+?)\\\]/g, '$$$$$1$$$$');

    const parts = [];
    let key = 0;

    // Step 1: Split by Display Math ($$...$$)
    const displayRegex = /\$\$([\s\S]+?)\$\$/g;
    let lastIndex = 0;
    let match;

    while ((match = displayRegex.exec(normalizedText)) !== null) {
        if (match.index > lastIndex) {
            const textChunk = normalizedText.substring(lastIndex, match.index);
            parts.push(...processInlineAndRaw(textChunk, key));
            key += 1000;
        }

        const mathContent = fixLatexSyntax(match[1]);
        parts.push(
            <div key={key++} className="math-block my-4 overflow-x-auto">
                <BlockMath math={mathContent} renderError={(e) => <span className="text-red-500 font-mono text-xs">{match[1]}</span>} />
            </div>
        );

        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < normalizedText.length) {
        const textChunk = normalizedText.substring(lastIndex);
        parts.push(...processInlineAndRaw(textChunk, key));
    }

    return parts;
}

// Step 2: Process Text chunks for Inline Math ($...$) AND Raw Latex (\begin...)
function processInlineAndRaw(text, startKey) {
    const parts = [];
    let key = startKey;

    // We search for Inline Math ($...$) FIRST. 
    // This allows \begin inside $...$ to remain as inline math.
    // [^\$]+ ensures we don't accidentally match across multiple math segments if one is unclosed, 
    // though strict latex usually allows escaped $. We stick to the simple regex that worked before.
    const inlineRegex = /\$([^\$]+?)\$/g;

    let lastIndex = 0;
    let match;

    while ((match = inlineRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            const beforeMath = text.substring(lastIndex, match.index);
            parts.push(...processRawLatex(beforeMath, key));
            key += 100;
        }

        const mathContent = fixLatexSyntax(match[1]);
        parts.push(
            <span key={key++} className="inline-math">
                <InlineMath math={mathContent} renderError={(e) => <span className="text-gray-600 font-serif italic">{match[1]}</span>} />
            </span>
        );

        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        const remaining = text.substring(lastIndex);
        parts.push(...processRawLatex(remaining, key));
    }

    return parts;
}

// Step 3: Process remaining text for Raw Latex Blocks AND Markdown Styles (**bold**, *italic*)
function processRawLatex(text, startKey) {
    const parts = [];
    let key = startKey;

    // Regex for \begin{env}...\end{env}
    // Captures: 1=env name
    const rawLatexRegex = /\\begin\{([a-zA-Z]+)\*?\}[\s\S]*?\\end\{\1\*?\}/g;

    let lastIndex = 0;
    let match;

    while ((match = rawLatexRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            const plainText = text.substring(lastIndex, match.index);
            parts.push(...processMarkdown(plainText, key));
            key += 100;
        }

        const mathContent = fixLatexSyntax(match[0]);
        // Render raw latex blocks found in text as Display Math
        parts.push(
            <div key={key++} className="math-block my-4 overflow-x-auto">
                <BlockMath math={mathContent} renderError={(e) => <span className="text-red-500 font-mono text-xs">{match[0]}</span>} />
            </div>
        );

        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        parts.push(...processMarkdown(text.substring(lastIndex), key));
    }

    return parts;
}

// Step 4: Simple Markdown Processor for **bold** and *italic*
function processMarkdown(text, startKey) {
    const parts = [];
    let key = startKey;

    if (!text) return parts;

    // Split by **...** for bold
    const boldRegex = /\*\*([^\*]+?)\*\*/g;
    let lastIndex = 0;
    let match;

    while ((match = boldRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            // Process non-bold text for italics
            parts.push(...processItalic(text.substring(lastIndex, match.index), key));
            key += 10;
        }

        // Bold text
        parts.push(<strong key={key++} className="font-bold">{match[1]}</strong>);
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        parts.push(...processItalic(text.substring(lastIndex), key));
    }

    return parts;
}

// Step 5: Process *italic*
function processItalic(text, startKey) {
    const parts = [];
    let key = startKey;

    if (!text) return parts;

    const italicRegex = /\*([^\*]+?)\*/g;
    let lastIndex = 0;
    let match;

    while ((match = italicRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            parts.push(<span key={key++} dangerouslySetInnerHTML={{ __html: text.substring(lastIndex, match.index) }} />);
        }

        parts.push(<em key={key++} className="italic">{match[1]}</em>);
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        parts.push(<span key={key++} dangerouslySetInnerHTML={{ __html: text.substring(lastIndex) }} />);
    }

    return parts;
}

export default MathRenderer;
