import type { VideoProject } from '@/types/agent-city';

export function buildProjectMarkdown(project: VideoProject): string {
  const lines: string[] = [];
  const created = new Date(project.created_at).toLocaleString('he-IL');

  lines.push(`# Agent City GLOBAL — Production Pack`);
  lines.push('');
  lines.push(`- **נושא (Topic):** ${project.topic}`);
  lines.push(`- **סגנון (Style):** ${project.style}`);
  lines.push(`- **סטטוס (Status):** ${project.status}`);
  lines.push(`- **תאריך יצירה:** ${created}`);
  if (project.selected_idea) {
    lines.push(`- **English Title:** ${project.selected_idea.titleEnglish}`);
    lines.push(`- **Viral Score:** ${project.selected_idea.viralScore}/100`);
    lines.push(`- **Hook (EN):** ${project.selected_idea.hookEnglish}`);
    lines.push(`- **Loop Mechanic (EN):** ${project.selected_idea.loopMechanicEnglish}`);
    lines.push(`- **תקציר (HE):** ${project.selected_idea.summaryHebrew}`);
  }
  lines.push('');

  if (project.script_data) {
    lines.push(`## 1. Script & Scenes (${project.script_data.totalDurationSec}s — EN)`);
    lines.push('');
    if (project.script_data.loopConnectionNoteHebrew) {
      lines.push(`> **טיפ לופ (HE):** ${project.script_data.loopConnectionNoteHebrew}`);
      lines.push('');
    }
    lines.push(`### Full Narration (EN)`);
    lines.push(project.script_data.fullNarrationEnglish);
    lines.push('');
    lines.push(`### Scene Breakdown`);
    for (const scene of project.script_data.scenes) {
      lines.push(`#### Scene ${scene.sceneNumber} (${scene.durationSec}s)`);
      lines.push(`- **Visual (EN):** ${scene.visualEnglish}`);
      lines.push(`- **Narration (EN):** ${scene.narrationEnglish}`);
      lines.push(`- **On-Screen Text (EN):** ${scene.onScreenTextEnglish}`);
      lines.push('');
    }
  }

  if (project.visual_prompts) {
    lines.push(`## 2. Video Prompts (Google Flow / Veo)`);
    lines.push('');
    lines.push(`### Character & Style Bible (EN)`);
    lines.push('```text');
    lines.push(project.visual_prompts.characterAndStyleBibleEnglish);
    lines.push('```');
    lines.push('');
    lines.push(`### Visual Style`);
    lines.push(project.visual_prompts.visualStyle);
    lines.push('');
    for (const prompt of project.visual_prompts.scenePrompts) {
      lines.push(`#### Scene ${prompt.sceneNumber}`);
      lines.push('```text');
      lines.push(prompt.veoPromptEnglish);
      lines.push('```');
      if (prompt.directorNoteHebrew) {
        lines.push(`- **הערת בימוי (HE):** ${prompt.directorNoteHebrew}`);
      }
      lines.push('');
    }
  }

  if (project.distribution_data) {
    lines.push(`## 3. Distribution & Thumbnail (EN)`);
    lines.push('');
    lines.push(`### Viral Title Options (EN)`);
    for (const title of project.distribution_data.titlesEnglish) {
      lines.push(`- ${title}`);
    }
    lines.push('');
    lines.push(`### Description (EN)`);
    lines.push(project.distribution_data.descriptionEnglish);
    lines.push('');
    lines.push(`### Hashtags`);
    lines.push(project.distribution_data.hashtagsEnglish.join(' '));
    lines.push('');
    lines.push(`### Pinned Comment CTA (EN)`);
    lines.push(project.distribution_data.pinnedCommentCTAEnglish);
    lines.push('');
    lines.push(`### Thumbnail Prompt (Nano Banana / Gemini)`);
    lines.push('```text');
    lines.push(project.distribution_data.thumbnailPromptEnglish);
    lines.push('```');
    lines.push('');
    lines.push(`### טיפ אסטרטגיה (HE)`);
    lines.push(project.distribution_data.strategyTipHebrew);
    lines.push('');
  }

  return lines.join('\n');
}

export function buildProjectPlainText(project: VideoProject): string {
  const lines: string[] = [];
  const created = new Date(project.created_at).toLocaleString('he-IL');

  lines.push('==================================================');
  lines.push('עיר הסוכנים GLOBAL (Agent City Global) — תיק הפקה');
  lines.push('==================================================');
  lines.push(`נושא: ${project.topic}`);
  lines.push(`סגנון: ${project.style}`);
  lines.push(`סטטוס: ${project.status}`);
  lines.push(`תאריך: ${created}`);
  if (project.selected_idea) {
    lines.push(`English Title: ${project.selected_idea.titleEnglish}`);
    lines.push(`Viral Score: ${project.selected_idea.viralScore}/100`);
    lines.push(`Hook (EN): ${project.selected_idea.hookEnglish}`);
    lines.push(`Loop Mechanic (EN): ${project.selected_idea.loopMechanicEnglish}`);
    lines.push(`תקציר (HE): ${project.selected_idea.summaryHebrew}`);
  }
  lines.push('');

  if (project.script_data) {
    lines.push('--- 1. SCRIPT & SCENES (EN) ---');
    lines.push(`Total Duration: ${project.script_data.totalDurationSec}s`);
    if (project.script_data.loopConnectionNoteHebrew) {
      lines.push(`טיפ לופ (HE): ${project.script_data.loopConnectionNoteHebrew}`);
    }
    lines.push('');
    lines.push('Full Narration (EN):');
    lines.push(project.script_data.fullNarrationEnglish);
    lines.push('');
    for (const scene of project.script_data.scenes) {
      lines.push(`[Scene ${scene.sceneNumber} | ${scene.durationSec}s]`);
      lines.push(`Visual (EN): ${scene.visualEnglish}`);
      lines.push(`Narration (EN): ${scene.narrationEnglish}`);
      lines.push(`On-Screen Text (EN): ${scene.onScreenTextEnglish}`);
      lines.push('');
    }
  }

  if (project.visual_prompts) {
    lines.push('--- 2. VIDEO PROMPTS (GOOGLE FLOW / VEO) ---');
    lines.push('Character & Style Bible (EN):');
    lines.push(project.visual_prompts.characterAndStyleBibleEnglish);
    lines.push('');
    lines.push(`Visual Style: ${project.visual_prompts.visualStyle}`);
    lines.push('');
    for (const prompt of project.visual_prompts.scenePrompts) {
      lines.push(`[Scene ${prompt.sceneNumber}]`);
      lines.push(prompt.veoPromptEnglish);
      if (prompt.directorNoteHebrew) {
        lines.push(`הערת בימוי (HE): ${prompt.directorNoteHebrew}`);
      }
      lines.push('');
    }
  }

  if (project.distribution_data) {
    lines.push('--- 3. DISTRIBUTION & THUMBNAIL (EN) ---');
    lines.push('Titles (EN):');
    project.distribution_data.titlesEnglish.forEach((t, i) => lines.push(`${i + 1}. ${t}`));
    lines.push('');
    lines.push('Description (EN):');
    lines.push(project.distribution_data.descriptionEnglish);
    lines.push('');
    lines.push(`Hashtags: ${project.distribution_data.hashtagsEnglish.join(' ')}`);
    lines.push('');
    lines.push('Pinned Comment CTA (EN):');
    lines.push(project.distribution_data.pinnedCommentCTAEnglish);
    lines.push('');
    lines.push('Thumbnail Prompt (Nano Banana / Gemini):');
    lines.push(project.distribution_data.thumbnailPromptEnglish);
    lines.push('');
    lines.push(`טיפ אסטרטגיה (HE): ${project.distribution_data.strategyTipHebrew}`);
    lines.push('');
  }

  return lines.join('\n');
}

function sanitizeFileName(raw: string): string {
  return (
    raw
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '-')
      .replace(/\s+/g, '-')
      .slice(0, 48) || 'agent-city-global-pack'
  );
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([`\uFEFF${content}`], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportProjectFile(project: VideoProject, format: 'md' | 'txt'): void {
  const baseName = sanitizeFileName(project.selected_idea?.titleEnglish || project.topic);
  if (format === 'md') {
    downloadTextFile(`${baseName}.md`, buildProjectMarkdown(project), 'text/markdown');
  } else {
    downloadTextFile(`${baseName}.txt`, buildProjectPlainText(project), 'text/plain');
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
