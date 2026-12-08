/**
 * Script normalizer & metadata extractor (ported directly from BilMotionSvg src/utils/codeNormalizer.ts)
 */
export function normalizeAnimationCode(code) {
  if (!code || typeof code !== 'string') return '';
  let trimmed = code.trim();
  trimmed = trimmed.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  if (/<script[^>]*>[\s\S]*?<\/script>/i.test(trimmed)) {
    trimmed = trimmed.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, '$1').trim();
  }

  const codeBlockMatch = trimmed.match(/```+(?:javascript|js|html|svg)?\s*([\s\S]*?)```+/i);
  if (codeBlockMatch) {
    trimmed = codeBlockMatch[1].trim();
  } else {
    const openFenceMatch = trimmed.match(/```+(?:javascript|js|html|svg)?\s*\n?([\s\S]*)$/i);
    if (openFenceMatch && !trimmed.startsWith('`')) {
      trimmed = openFenceMatch[1].trim();
    } else {
      trimmed = trimmed.replace(/```+(?:javascript|js|html|svg)?\s*\n?/gi, '').replace(/```+/gi, '').trim();
    }
  }
  trimmed = trimmed.replace(/^javascript\s*\n/i, '').trim();
  trimmed = trimmed.replace(/^\s*import\s+(?:(?:\*\s+as\s+[\w$]+)|(?:\{[\s\S]*?\})|(?:[\w$]+))\s+from\s+['"][^'"]+['"];?\s*$/gm, '');
  trimmed = trimmed.replace(/^\s*import\s+['"][^'"]+['"];?\s*$/gm, '').trim();

  const codeStartRegex = /(?:\/\*|\/\/)\s*\[OBJECT:|^(?:const|let|var|function|\(ctx|ctx\.)|(?:\(+|\(\s*\(+)?\s*(?:async\s+)?(?:\([^)]*\)|[a-zA-Z_$][\w$]*)\s*=>/im;
  const headerMatch = trimmed.search(codeStartRegex);
  if (headerMatch > 0) {
    const prefix = trimmed.slice(0, headerMatch).trim();
    if (!prefix.includes(';') && !prefix.includes('=') && !prefix.includes('{')) {
      trimmed = trimmed.slice(headerMatch).trim();
    }
  }

  const commentRegex = /^(\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\r\n]*[\r\n]+)\s*)*/;
  const match = trimmed.match(commentRegex);
  const header = match ? match[0] : '';
  let body = trimmed.slice(header.length).trim();

  if (body.startsWith('return ')) body = body.slice(7).trim();
  else if (body.startsWith('export default ')) body = body.slice(15).trim();

  const startWrapperRegex = /^(?:(?:const|let|var)\s+[a-zA-Z_$][\w$]*\s*=\s*)?(?:\(+|\(\s*\(+)?\s*(?:async\s+)?(?:(?:\((?:[^)]*)\)|[a-zA-Z_$][\w$]*)\s*=>|function\s*(?:[a-zA-Z_$][\w$]*)?\s*\([^)]*\))\s*\{/;
  const startMatch = body.match(startWrapperRegex);

  const finalizeCode = (c) => {
    let res = c.replace(/(ctx\.(?:fillStyle|strokeStyle|shadowColor)\s*=\s*)(rgba?\s*\([^)]*\))(?!\s*["'])/gi, '$1"$2"');
    res = res.replace(/ctx\.(fillStyle|strokeStyle|shadowColor)\s*=\s*['"]?[^'";\n]*?(#[0-9a-fA-F]{3,8})[^'";\n]*?['"]?;?/gi, 'ctx.$1 = "$2";');
    res = res.replace(/(?:^|\n)\s*(?:const|let|var)\s+t\s*=\s*[^;\n]+;?/gi, '\n// (t parameter is already in scope)\n');
    res = res.replace(/(?:^|\n)\s*(?:const|let|var)\s+ctx\s*=\s*[^;\n]+;?/gi, '\n// (ctx parameter is already in scope)\n');
    res = res.replace(/(?:^|\n)\s*(?:const|let|var)\s+opts\s*=\s*[^;\n]+;?/gi, '\n// (opts parameter is already in scope)\n');
    res = res.replace(/(?:\/\*|\/\/)\s*\[OBJECT:\s*(?:Bayangan(?:\s*(?:Lantai|Bawah|Objek|Tanah|Dasar|Alas|Kartu|Lonjong|Elips))?|Ground\s*(?:Drop\s*)?(?:Oval\s*)?Shadow|Floor\s*(?:Drop\s*)?(?:Oval\s*)?Shadow|Drop\s*Shadow|Base\s*Shadow|Oval\s*Shadow|Shadow\s*Ellipse)[^\]]*\]\s*(?:\*\/)?[\s\S]*?(?=(?:\/\*|\/\/)\s*\[OBJECT:|$)/gi, '');

    if (/\bT\b/.test(res) && !/(?:const|let|var|function)\s+T\b/.test(res)) {
      const fnHeaderMatch = res.match(/^([\s\S]*?(?:=>|function\s*\([^)]*\))\s*\{)/);
      if (fnHeaderMatch) {
        res = res.slice(0, fnHeaderMatch[0].length) + '\n  const T = typeof t !== "undefined" ? t : 0;\n' + res.slice(fnHeaderMatch[0].length);
      } else {
        res = 'const T = typeof t !== "undefined" ? t : 0;\n' + res;
      }
    }
    return res;
  };

  if (startMatch) {
    const inner = body.slice(startMatch[0].length);
    let depth = 1;
    let inString = null;
    let inComment = null;
    let escape = false;
    let cutIndex = -1;

    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      const next = inner[i + 1];
      if (escape) { escape = false; continue; }
      if (inString) {
        if (ch === '\\') escape = true;
        else if (ch === inString) inString = null;
        continue;
      }
      if (inComment === '//') { if (ch === '\n') inComment = null; continue; }
      if (inComment === '/*') { if (ch === '*' && next === '/') { inComment = null; i++; } continue; }
      if (ch === '/' && next === '/') { inComment = '//'; i++; continue; }
      if (ch === '/' && next === '*') { inComment = '/*'; i++; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { inString = ch; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) { cutIndex = i; break; }
      }
    }

    if (cutIndex !== -1) {
      const afterClosing = inner.slice(cutIndex + 1).trim();
      const stripNoise = (str) => str.replace(/\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, '').replace(/[\s;)\]}]*/g, '').trim();
      if (!afterClosing || stripNoise(afterClosing).length === 0) {
        return finalizeCode((header ? header.trim() + '\n' : '') + inner.slice(0, cutIndex).trim());
      }
    } else {
      let fallback = inner.trim();
      if (/[\s;)\]}]+$/.test(fallback)) {
        fallback = fallback.replace(/\s*\([^)]*\)\s*;?$/, '');
        fallback = fallback.replace(/(?:\}\s*\)?|\)\s*\}|\}\s*\)\s*\}|\}\s*\)\s*\)\s*|\}\s*)+\s*;?\s*$/, '');
        return finalizeCode((header ? header.trim() + '\n' : '') + fallback.trim());
      }
    }
  }

  return finalizeCode((header ? header.trim() + '\n' : '') + body);
}

export function extractScriptMetadata(code) {
  const meta = {};
  if (!code || typeof code !== 'string') return meta;
  const nameMatch = code.match(/(?:\/\*|\/\/)\s*\[OBJECT:\s*([^\]\r\n]+)\]/i);
  if (nameMatch?.[1]) meta.name = nameMatch[1].trim();

  const durationMatch =
    code.match(/(?:Duration|Durasi):\s*([\d.]+)\s*s?/i) ||
    code.match(/(?:const|let|var)\s+(?:DURATION|duration|totalDuration|totalDur)\s*=\s*(?:opts\.duration\s*\|\|\s*)?([\d.]+)/i) ||
    code.match(/opts\.duration\s*\|\|\s*([\d.]+)/i) ||
    code.match(/\btl\.duration\s*\(\s*([\d.]+)\s*\)/i);
  if (durationMatch?.[1]) {
    const d = parseFloat(durationMatch[1]);
    if (!Number.isNaN(d) && d > 0) meta.duration = d;
  }

  const dimTagMatch = code.match(/(?:\/\*|\/\/)\s*\[(?:DIMENSIONS?|RESOLUTION|UKURAN|SIZE):\s*(\d+)\s*[xX*:,]\s*(\d+)\]/i);
  if (dimTagMatch) {
    meta.width = parseInt(dimTagMatch[1], 10);
    meta.height = parseInt(dimTagMatch[2], 10);
  }
  return meta;
}
