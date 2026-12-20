(() => {
  'use strict';

  const own = (object, key) => object != null && Object.prototype.hasOwnProperty.call(object, key);

  function allFields(brief) {
    if (Array.isArray(brief?.stages)) {
      return brief.stages.flatMap(stage => Array.isArray(stage.fields) ? stage.fields : []);
    }
    return Array.isArray(brief?.fields) ? brief.fields : [];
  }

  function body(value) {
    if (typeof value !== 'string') return '';
    const normalized = value.replace(/\r\n?|\u2028|\u2029/g, '\n').replace(/\u0000/g, '');
    if (!normalized.trim()) return '';
    return normalized.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, '');
  }

  function singleLine(value) {
    return body(value).replace(/\s+/g, ' ').trim();
  }

  function heading(text) {
    return text.replace(/[\\`*_\[\]<>~#!|]/g, '\\$&');
  }

  function title(brief, values) {
    const authored = own(values, 'title') ? singleLine(values.title) : '';
    return authored || singleLine(brief?.title) || 'CUDA case study';
  }

  function markdown(brief, values) {
    const seen = new Set(['title', '__proto__', 'constructor', 'prototype']);
    const sections = [];
    let incomplete = !(own(values, 'title') && singleLine(values.title));
    for (const field of allFields(brief)) {
      const key = field?.key;
      const label = singleLine(field?.label);
      if (typeof key !== 'string' || !key || seen.has(key) || !label) continue;
      seen.add(key);
      const answer = own(values, key) ? body(values[key]) : '';
      if (!answer && field.required === false) continue;
      if (!answer) incomplete = true;
      sections.push(`## ${heading(label)}\n\n${answer || '_To write._'}`);
    }
    const blocks = [`# ${heading(title(brief, values))}`];
    if (incomplete) blocks.push('_Draft in progress._');
    blocks.push(...sections);

    // Append auto-detected hardware/environment line cleanly inside the auto-generated footer
    const envKey = brief?.envKey;
    const envVal = envKey && own(values, envKey) ? singleLine(values[envKey]) : '';
    const footer = typeof brief?.exportFooter === 'string' ? brief.exportFooter.trim() : '';
    if (footer) {
      if (envVal) {
        const lines = footer.split('\n');
        const insertAt = lines.findIndex(l => l.startsWith('- '));
        const envBullet = `- **Measured hardware & runtime:** ${envVal}`;
        if (insertAt !== -1) lines.splice(insertAt, 0, envBullet);
        else lines.push('', envBullet);
        blocks.push(lines.join('\n'));
      } else {
        blocks.push(footer);
      }
    } else if (envVal) {
      blocks.push(`## Hardware & Environment\n\n${envVal}`);
    }

    return blocks.join('\n\n') + '\n';
  }

  function filename(brief, values) {
    if (typeof brief?.exportFilename === 'string' && brief.exportFilename.trim()) {
      return brief.exportFilename.trim();
    }
    let stem = title(brief, values).normalize('NFKC').toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-+|-+$/g, '');
    stem = Array.from(stem).slice(0, 80).join('').replace(/-+$/g, '') || 'case-study';
    if (/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(stem)) stem = `case-study-${stem}`;
    return `${stem}.md`;
  }

  window.PublicationExport = Object.freeze({ allFields, markdown, filename });
})();
